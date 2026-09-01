import {
  Injectable,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PolicyVerdict } from '@prisma/client';
import * as crypto from 'crypto';
import { PrismaService } from '../../common/prisma/prisma.service';
import { PolicyEvaluatorService } from './services/policy-evaluator.service';
import { EvaluatePolicyDto } from './dto/evaluate-policy.dto';
import {
  PolicyDecisionResponseDto,
  PolicyCheckResultDto,
} from './dto/policy-decision-response.dto';
import {
  UpdateComplianceRuleDto,
  ComplianceRuleResponseDto,
} from './dto/compliance-rule.dto';
import {
  RuleEvaluationContext,
  AuthorizationPayload,
} from './types/policy-guard.types';

@Injectable()
export class PolicyGuardService {
  private readonly logger = new Logger(PolicyGuardService.name);
  private readonly hmacSecret: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly evaluator: PolicyEvaluatorService,
    private readonly configService: ConfigService,
  ) {
    this.hmacSecret = this.configService.get<string>(
      'POLICY_GUARD_HMAC_SECRET',
      'dev_policy_guard_hmac_secret_revivepay_2026',
    );
  }

  /**
   * Deterministically evaluates untrusted recovery proposals against all compliance rules
   */
  async evaluateProposal(
    organizationId: string,
    dto: EvaluatePolicyDto,
    currentTime?: Date,
  ): Promise<PolicyDecisionResponseDto> {
    const now = currentTime || new Date();

    // 1. Load recovery case with related payment, subscription, customer, and mandate
    const recoveryCase = await this.prisma.recoveryCase.findFirst({
      where: {
        id: dto.recoveryCaseId,
        organizationId,
      },
      include: {
        payment: {
          include: {
            subscription: {
              include: {
                customer: {
                  include: {
                    mandates: {
                      orderBy: { createdAt: 'desc' },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!recoveryCase) {
      throw new NotFoundException(
        `RecoveryCase '${dto.recoveryCaseId}' not found within your organization`,
      );
    }

    // 2. Load tenant compliance rule thresholds
    const orgRules = await this.prisma.complianceRule.findMany({
      where: { organizationId },
    });

    const customThresholds: Record<string, string> = {};
    for (const r of orgRules) {
      if (r.isActive) {
        customThresholds[r.code] = r.thresholdValue;
      }
    }

    const customer = recoveryCase.payment?.subscription?.customer;
    const mandate = customer?.mandates?.[0] || null;
    const payment = recoveryCase.payment;

    const proposedAmountInPaise =
      dto.proposedAmountInPaise ?? payment?.amountInPaise ?? 0;

    // 3. Assemble complete evaluation context
    const context: RuleEvaluationContext = {
      organizationId,
      caseId: recoveryCase.id,
      customer: customer
        ? {
            id: customer.id,
            optedOut: customer.optedOut,
            name: customer.name,
          }
        : null,
      mandate: mandate
        ? {
            id: mandate.id,
            status: mandate.status,
            retryCount: mandate.retryCount,
            maxRetries: mandate.maxRetries,
            nextEligibleRetry: mandate.nextEligibleRetry,
          }
        : null,
      payment: payment
        ? {
            id: payment.id,
            amountInPaise: payment.amountInPaise,
          }
        : null,
      proposedAction: dto.proposedAction,
      proposedAmountInPaise,
      proposedExecutionTime: dto.proposedExecutionTime
        ? new Date(dto.proposedExecutionTime)
        : null,
      currentTime: now,
      customThresholds,
    };

    // 4. Run deterministic rule evaluation (No AI dependency)
    const evaluation = this.evaluator.evaluateAll(context);
    const decisionId = `dec_pol_${crypto.randomBytes(8).toString('hex')}`;

    // 5. Persist PolicyCheck records for each evaluated rule
    for (const check of evaluation.checks) {
      await this.prisma.policyCheck.create({
        data: {
          organizationId,
          caseId: recoveryCase.id,
          ruleCode: check.ruleCode,
          ruleName: check.ruleName,
          verdict: check.verdict,
          reason: check.reason,
          regulatoryCode: check.regulatoryCode || null,
        },
      });

      // If blocked, increment actionsBlockedCount on the corresponding rule definition
      if (check.verdict === PolicyVerdict.BLOCKED) {
        await this.prisma.complianceRule.updateMany({
          where: { organizationId, code: check.ruleCode },
          data: { actionsBlockedCount: { increment: 1 } },
        });
      }
    }

    // 6. Generate Authorization Token ONLY IF ALL RULES ARE APPROVED
    let authorizationToken: string | null = null;
    let expiresAt: Date | null = null;

    if (evaluation.verdict === PolicyVerdict.APPROVED) {
      const validForMs = 3600 * 1000; // 1 hour token lifetime
      expiresAt = new Date(now.getTime() + validForMs);

      const payload: AuthorizationPayload = {
        decisionId,
        organizationId,
        recoveryCaseId: recoveryCase.id,
        proposedAction: dto.proposedAction,
        amountInPaise: proposedAmountInPaise,
        issuedAt: now.getTime(),
        expiresAt: expiresAt.getTime(),
      };

      authorizationToken = this.generateAuthorizationToken(payload);

      this.logger.log(
        `[PolicyGuardService] Policy APPROVED for Case '${recoveryCase.id}'. Authorization token issued.`,
      );
    } else {
      this.logger.warn(
        `[PolicyGuardService] Policy BLOCKED for Case '${recoveryCase.id}'. Blocked rules: [${evaluation.blockedRules.join(', ')}]`,
      );
    }

    const checksDto: PolicyCheckResultDto[] = evaluation.checks.map((c) => ({
      ruleCode: c.ruleCode,
      ruleName: c.ruleName,
      verdict: c.verdict,
      reason: c.reason,
      regulatoryCode: c.regulatoryCode,
    }));

    return {
      decisionId,
      recoveryCaseId: recoveryCase.id,
      organizationId,
      verdict: evaluation.verdict,
      authorizationToken,
      checks: checksDto,
      blockedRules: evaluation.blockedRules,
      evaluatedAt: evaluation.evaluatedAt,
      expiresAt,
    };
  }

  /**
   * Retrieves all historical PolicyCheck records for a specific recovery case
   */
  async getCaseChecks(
    caseId: string,
    organizationId: string,
  ): Promise<PolicyCheckResultDto[]> {
    const checks = await this.prisma.policyCheck.findMany({
      where: {
        caseId,
        organizationId,
      },
      orderBy: { createdAt: 'desc' },
    });

    return checks.map((c) => ({
      ruleCode: c.ruleCode as any,
      ruleName: c.ruleName,
      verdict: c.verdict,
      reason: c.reason,
      regulatoryCode: c.regulatoryCode,
    }));
  }

  /**
   * Retrieves all configurable Compliance Rules for the tenant organization
   */
  async getRules(organizationId: string): Promise<ComplianceRuleResponseDto[]> {
    const rules = await this.prisma.complianceRule.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'asc' },
    });

    return rules.map((r) => ({
      id: r.id,
      organizationId: r.organizationId,
      code: r.code,
      name: r.name,
      description: r.description,
      thresholdValue: r.thresholdValue,
      enforcementMode: r.enforcementMode,
      isActive: r.isActive,
      actionsBlockedCount: r.actionsBlockedCount,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    }));
  }

  /**
   * Updates a compliance rule threshold or enforcement mode (ADMIN only)
   */
  async updateRule(
    id: string,
    organizationId: string,
    dto: UpdateComplianceRuleDto,
  ): Promise<ComplianceRuleResponseDto> {
    const existing = await this.prisma.complianceRule.findFirst({
      where: { id, organizationId },
    });

    if (!existing) {
      throw new NotFoundException(`ComplianceRule '${id}' not found in your organization`);
    }

    const updated = await this.prisma.complianceRule.update({
      where: { id },
      data: {
        thresholdValue: dto.thresholdValue ?? existing.thresholdValue,
        enforcementMode: dto.enforcementMode ?? existing.enforcementMode,
        isActive: dto.isActive ?? existing.isActive,
      },
    });

    return {
      id: updated.id,
      organizationId: updated.organizationId,
      code: updated.code,
      name: updated.name,
      description: updated.description,
      thresholdValue: updated.thresholdValue,
      enforcementMode: updated.enforcementMode,
      isActive: updated.isActive,
      actionsBlockedCount: updated.actionsBlockedCount,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    };
  }

  /**
   * Cryptographically signs and encodes an Authorization Payload into a tamper-evident token
   */
  private generateAuthorizationToken(payload: AuthorizationPayload): string {
    const dataStr = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const signature = crypto
      .createHmac('sha256', this.hmacSecret)
      .update(dataStr)
      .digest('base64url');

    return `revive_auth_${payload.decisionId}.${dataStr}.${signature}`;
  }

  /**
   * Verifies and decodes an Authorization Token for the future Phase 9 Executor
   */
  verifyAuthorizationToken(token: string): AuthorizationPayload | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3 || !parts[0].startsWith('revive_auth_')) {
        return null;
      }

      const [, dataStr, signature] = parts;
      const expectedSignature = crypto
        .createHmac('sha256', this.hmacSecret)
        .update(dataStr)
        .digest('base64url');

      if (signature !== expectedSignature) {
        return null; // Tampered token
      }

      const payload: AuthorizationPayload = JSON.parse(
        Buffer.from(dataStr, 'base64url').toString('utf8'),
      );

      // Verify expiration
      if (Date.now() > payload.expiresAt) {
        return null; // Expired token
      }

      return payload;
    } catch {
      return null;
    }
  }
}

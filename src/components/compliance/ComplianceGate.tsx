// ============================================================
// RevivePay — Compliance Gate Component
// ============================================================

import React from 'react';
import { ShieldCheck, ShieldX, ArrowDown, CheckCircle2, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ComplianceRuleCheck, ComplianceResult, RecoveryAction } from '@/types';
import { RECOVERY_ACTION_LABELS } from '@/lib/constants';

interface ComplianceGateProps {
  recommendation: RecoveryAction;
  result: ComplianceResult;
  rulesChecked: ComplianceRuleCheck[];
  reason?: string;
  className?: string;
}

export function ComplianceGate({ recommendation, result, rulesChecked, reason, className }: ComplianceGateProps) {
  const isApproved = result === 'approved';

  return (
    <div className={cn('', className)}>
      <div className="flex items-center gap-2 mb-4">
        {isApproved ? (
          <ShieldCheck className="w-5 h-5 text-emerald-600" />
        ) : (
          <ShieldX className="w-5 h-5 text-red-600" />
        )}
        <h3 className="text-sm font-semibold text-foreground">Compliance Gate</h3>
      </div>

      {/* Architecture Flow */}
      <div className="space-y-2 mb-4">
        {/* AI Recommendation */}
        <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3">
          <p className="text-[10px] font-medium uppercase tracking-wider text-indigo-600 mb-1">AI Recommendation</p>
          <p className="text-sm font-semibold text-indigo-900">{RECOVERY_ACTION_LABELS[recommendation]}</p>
        </div>

        <div className="flex justify-center">
          <ArrowDown className="w-4 h-4 text-muted-foreground/50" />
        </div>

        {/* Compliance Result */}
        <div className={cn(
          'border rounded-lg p-3',
          isApproved ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'
        )}>
          <p className={cn(
            'text-[10px] font-medium uppercase tracking-wider mb-1',
            isApproved ? 'text-emerald-600' : 'text-red-600'
          )}>
            Compliance Result
          </p>
          <div className="flex items-center gap-2">
            {isApproved ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <XCircle className="w-4 h-4 text-red-600" />
            )}
            <p className={cn(
              'text-sm font-bold',
              isApproved ? 'text-emerald-800' : 'text-red-800'
            )}>
              {isApproved ? '✓ APPROVED' : '❌ BLOCKED'}
            </p>
          </div>
          {!isApproved && reason && (
            <p className="text-xs text-red-700 mt-1">{reason}</p>
          )}
        </div>
      </div>

      {/* Rules Checked */}
      <div className="mb-4">
        <p className="text-xs font-medium text-muted-foreground mb-2">Rules Checked</p>
        <div className="space-y-1.5">
          {rulesChecked.map((rule) => (
            <div
              key={rule.ruleId}
              className={cn(
                'flex items-start gap-2 text-xs px-2.5 py-1.5 rounded-md',
                rule.passed ? 'bg-emerald-50' : 'bg-red-50'
              )}
            >
              {rule.passed ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 flex-shrink-0" />
              ) : (
                <XCircle className="w-3.5 h-3.5 text-red-600 mt-0.5 flex-shrink-0" />
              )}
              <div>
                <span className={cn('font-medium', rule.passed ? 'text-emerald-800' : 'text-red-800')}>
                  {rule.ruleName}
                </span>
                <p className={cn('text-[11px] mt-0.5', rule.passed ? 'text-emerald-700' : 'text-red-700')}>
                  {rule.reason}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Final Action */}
      <div className={cn(
        'border-t pt-3',
        isApproved ? 'border-emerald-200' : 'border-red-200'
      )}>
        <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground mb-1">Final Action</p>
        <p className={cn(
          'text-sm font-bold',
          isApproved ? 'text-emerald-700' : 'text-red-700'
        )}>
          {isApproved ? `${RECOVERY_ACTION_LABELS[recommendation].toUpperCase()} ALLOWED` : 'ESCALATE TO HUMAN'}
        </p>
      </div>
    </div>
  );
}

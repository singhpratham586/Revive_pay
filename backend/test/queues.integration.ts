/**
 * Run with npm run test:queues against migrated, disposable PostgreSQL and Redis.
 * All four workers are real. Each run owns one test organization and queue prefix.
 */
import 'reflect-metadata';
import { strict as assert } from 'node:assert';
import { createHmac, randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { QueueEvents } from 'bullmq';
import * as request from 'supertest';
import { HealthService } from '../src/modules/health/health.service';
import { PrismaService } from '../src/common/prisma/prisma.service';
import { QueueFactory } from '../src/queues/queue.factory';
import {
  BATCH_PROCESSOR_QUEUE as batch, COOLDOWN_TIMER_QUEUE as cooldown,
  QUEUE_NAMES, RECOVERY_EVALUATION_QUEUE as evaluation, SCHEDULED_RETRY_QUEUE as retry,
} from '../src/queues/queue.constants';
import { RecoveryQueueService } from '../src/queues/services/recovery-queue.service';
import { QueueHealthService } from '../src/queues/services/queue-health.service';
import { ExecutorService } from '../src/modules/executor/services/executor.service';
import { PolicyGuardService } from '../src/modules/policy-guard/policy-guard.service';
import { PAYMENT_PROVIDER } from '../src/modules/payments/interfaces/payment-provider.interface';
import { SandboxPaymentProvider } from '../src/modules/payments/providers/sandbox-payment.provider';
import { AuditVerifierService } from '../src/modules/audit/services/audit-verifier.service';
import type { JobExecutionResult } from '../src/queues/queue.types';

async function main() {
  const { TEST_DATABASE_URL, TEST_REDIS_URL } = process.env;
  assert(TEST_DATABASE_URL && TEST_REDIS_URL, 'Set TEST_DATABASE_URL and TEST_REDIS_URL to disposable services');
  const prefix = 'queue-test-' + randomUUID();
  const secret = randomUUID();
  Object.assign(process.env, {
    DATABASE_URL: TEST_DATABASE_URL, REDIS_URL: TEST_REDIS_URL, QUEUE_PREFIX: prefix,
    NODE_ENV: 'test', GEMINI_API_KEY: '', PAYMENT_WEBHOOK_SECRET: secret,
    JWT_SECRET: randomUUID(), JWT_REFRESH_SECRET: randomUUID(), POLICY_GUARD_HMAC_SECRET: randomUUID(),
  });
  const { AppModule } = await import('../src/app.module');
  const app = await NestFactory.create(AppModule, { logger: ['error'] });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  const prisma = app.get(PrismaService);
  const factory = app.get(QueueFactory);
  const jobs = app.get(RecoveryQueueService);
  const health = app.get(QueueHealthService);
  const events: QueueEvents[] = [];
  const completed: Array<{ queue: string; jobId: string; result: JobExecutionResult }> = [];
  const failed: string[] = [];
  const organizationId = randomUUID();
  let created = false;

  async function waitFor(queue: string, action: string, caseId?: string) {
    const end = Date.now() + 12000;
    while (Date.now() < end) {
      assert.deepEqual(failed, []);
      const match = completed.find(c => c.queue === queue && c.result.actionTaken === action &&
        (!caseId || c.result.caseId === caseId));
      if (match) {
        console.log('PASS', queue, action);
        return match;
      }
      await sleep(75);
    }
    throw new Error('Timed out waiting for ' + queue + ' / ' + action + ': ' + JSON.stringify(completed));
  }

  try {
    await app.init();
    assert(app.get(PAYMENT_PROVIDER) instanceof SandboxPaymentProvider, 'Sandbox payment provider required');
    for (const queue of QUEUE_NAMES) {
      const listener = new QueueEvents(queue, { connection: { url: TEST_REDIS_URL }, prefix });
      events.push(listener);
      listener.on('failed', ({ failedReason }) => failed.push(queue + ': ' + failedReason));
      listener.on('completed', ({ jobId, returnvalue }) => {
        const result = typeof returnvalue === 'string' ? JSON.parse(returnvalue) : returnvalue;
        completed.push({ queue, jobId, result });
      });
      await listener.waitUntilReady();
    }
    // Workers establish their blocking connections asynchronously during startup.
    const readyBy = Date.now() + 15000;
    let startup = await health.getQueuesHealth();
    while (startup.status !== 'healthy' && Date.now() < readyBy) {
      await sleep(250);
      startup = await health.getQueuesHealth();
    }
    assert.equal(startup.status, 'healthy', JSON.stringify(startup));
    const apiHealth = app.get(HealthService);
    const checks = await Promise.all([apiHealth.checkHealth(), apiHealth.checkHealth()]);
    assert(checks.every(h => h.redis === 'connected' && h.database === 'connected'));
    const batchQueue = await factory.getOrCreateQueue(batch);
    await batchQueue.pause();
    assert.equal((await health.getQueuesHealth()).status, 'degraded');
    await batchQueue.resume();
    console.log('PASS queue health and pause detection');

    await prisma.organization.create({ data: { id: organizationId, name: 'Queue test', slug: prefix, sandboxMode: true } });
    created = true;
    const customer = await prisma.customer.create({ data: {
      organizationId, name: 'Test', email: 'test@example.invalid',
    } });
    const subscription = await prisma.subscription.create({ data: {
      organizationId, customerId: customer.id, planName: 'Test', amountInPaise: 9900,
      billingCycle: 'MONTHLY', currentPeriodEnd: new Date(Date.now() + 86400000),
    } });
    await prisma.mandate.create({ data: {
      organizationId, customerId: customer.id, bankName: 'Sandbox', tokenRef: prefix,
      paymentMethod: 'UPI_AUTOPAY', maxAmountInPaise: 20000,
    } });
    const data = { organizationId, subscriptionId: subscription.id, amountInPaise: 9900 };
    const payment = await prisma.payment.create({ data });
    const event = { eventId: prefix, eventType: 'payment.failed', organizationId,
      payload: { paymentId: payment.id, errorCode: 'NETWORK_TIMEOUT' } };
    const signature = createHmac('sha256', secret).update(JSON.stringify(event)).digest('hex');
    const send = () => request(app.getHttpServer()).post('/webhooks/sandbox')
      .set('x-webhook-signature', signature).send(event).expect(200);
    assert.equal((await send()).body.duplicate, false);
    assert.equal((await send()).body.duplicate, true);
    const first = await prisma.recoveryCase.findUniqueOrThrow({ where: { paymentId: payment.id } });
    await waitFor(evaluation, 'SCHEDULED_RETRY', first.id);
    assert.equal(await prisma.aIDecision.count({ where: { organizationId } }), 1);
    const scheduled = await factory.getOrCreateQueue(retry);
    const delayed = await scheduled.getDelayed();
    assert.equal(delayed.length, 1);
    assert.equal(delayed[0].data.caseId, first.id);
    assert.equal(delayed[0].delay, 4 * 3600000);
    // Advance only this isolated four-hour test job. Other timers below run in real time.
    await delayed[0].promote();
    await waitFor(retry, 'READY_FOR_EXECUTION', first.id);
    assert.equal(await prisma.recoveryAttempt.count({ where: { organizationId } }), 0);

    // Explicit sandbox handoff. Queue readiness alone must never issue a debit.
    const auth = await app.get(PolicyGuardService).evaluateProposal(organizationId, {
      recoveryCaseId: first.id, proposedAction: 'DELAYED_RETRY', proposedAmountInPaise: 9900,
    });
    assert(auth.authorizationToken);
    const execution = await app.get(ExecutorService).executeRecovery({
      organizationId, recoveryCaseId: first.id, authorizationToken: auth.authorizationToken, idempotencyKey: prefix,
    });
    assert(execution.success);
    assert.match(execution.gatewayRefId!, /^rzp_test_/);
    console.log('PASS separate sandbox execution');

    const secondPayment = await prisma.payment.create({ data: { ...data, status: 'FAILED' } });
    const second = await prisma.recoveryCase.create({ data: { organizationId, paymentId: secondPayment.id } });
    const common = { organizationId, correlationId: prefix, createdAt: Date.now() };
    await jobs.enqueueBatch({ ...common, batchId: 'sample:1', caseIds: [first.id, second.id, second.id] });
    await waitFor(batch, 'BATCH_ENQUEUED');
    await waitFor(evaluation, 'DISCARDED', first.id);
    await waitFor(evaluation, 'SCHEDULED_RETRY', second.id);
    assert.equal(await scheduled.getDelayedCount(), 1);
    await prisma.customer.update({ where: { id: customer.id }, data: { optedOut: true } });
    const [pending] = await scheduled.getDelayed();
    await pending.promote();
    await waitFor(retry, 'ESCALATED', second.id);
    const saved = await prisma.recoveryCase.findUniqueOrThrow({ where: { id: second.id } });
    assert.equal(saved.status, 'ESCALATED');

    const thirdPayment = await prisma.payment.create({ data: { ...data, status: 'FAILED' } });
    const third = await prisma.recoveryCase.create({ data: { organizationId, paymentId: thirdPayment.id } });
    const cooldownEndsAt = Date.now() + 750;
    const timer = { ...common, caseId: third.id, attemptNumber: 1, cooldownEndsAt };
    assert.equal(await jobs.enqueueCooldown(timer, 750), await jobs.enqueueCooldown(timer, 750));
    const timers = await factory.getOrCreateQueue(cooldown);
    assert.equal(await timers.getDelayedCount(), 1);
    await waitFor(cooldown, 'EVALUATION_RE_ENQUEUED', third.id);
    assert(Date.now() >= cooldownEndsAt - 50);
    await waitFor(evaluation, 'STOPPED', third.id);
    assert.equal(await prisma.recoveryAttempt.count({ where: { organizationId } }), 1);
    assert.equal(completed.filter(c => c.queue === cooldown).length, 1);
    assert.equal(completed.filter(c => c.queue === evaluation).length, 4);
    assert.deepEqual(failed, []);
    const report = await health.getQueuesHealth();
    assert.equal(report.status, 'healthy');
    for (const q of report.queues) assert.equal(q.active + q.waiting + q.delayed + q.failed, 0);
    console.log('PASS all four queues drained, no failures or duplicate attempts');
    const audit = await app.get(AuditVerifierService).verifyChain(organizationId);
    assert.equal(audit.valid, true, audit.reason);
    assert.equal(audit.recordsChecked, 1);
    console.log('PASS sandbox recovery audit verified');
  } finally {
    await Promise.all(events.map(e => e.close()));
    for (const name of QUEUE_NAMES) {
      const queue = await factory.getOrCreateQueue(name);
      assert.equal(queue.opts.prefix, prefix);
      await queue.obliterate({ force: false });
    }
    if (created) await prisma.organization.delete({ where: { id: organizationId } });
    await app.close();
  }
}

const timeout = setTimeout(() => {
  console.error('Queue integration timed out. Check test Redis and PostgreSQL connectivity.');
  process.exit(1);
}, 90000);
main().then(() => clearTimeout(timeout)).catch(error => {
  console.error(error);
  process.exit(1);
});

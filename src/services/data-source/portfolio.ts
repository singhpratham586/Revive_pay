import type { RecoveryCase } from '@/types';
import type { RecoveryCaseDetailDto } from '../api/cases.api';
import { FAILURE_REASON_LABELS } from '@/lib/constants';

export interface CaseRow {
  id: string;
  name: string;
  plan?: string;
  paymentId?: string;
  amount: number;
  recovered: number;
  reason: string;
  status: string;
  stage: string;
  date: string;
  sample?: RecoveryCase;
}

export function sampleCase(c: RecoveryCase): CaseRow {
  return {
    id: c.id, name: c.customerName, plan: c.subscriptionPlan, amount: c.amount,
    recovered: c.recoveredAmount, reason: FAILURE_REASON_LABELS[c.failureReason],
    status: c.status, stage: c.currentStage, date: c.timestamps.detected, sample: c,
  };
}

export function liveCase(c: RecoveryCaseDetailDto): CaseRow {
  const amount = (c.payment?.amountInPaise ?? 0) / 100;
  const stage = c.currentStage.toLowerCase();
  return {
    id: c.id, paymentId: c.paymentId,
    name: c.payment?.subscription?.customer?.name ?? c.id,
    plan: c.payment?.subscription?.planName, amount,
    recovered: stage === 'recovered' ? (c.recoveredAmountInPaise || Math.round(amount * 100)) / 100 : 0,
    reason: (c.payment?.failureReason || c.failureReason || 'Unspecified').replace(/_/g, ' '),
    status: c.status.toLowerCase(), stage, date: c.createdAt,
  };
}

export function summarize(rows: CaseRow[]) {
  let recovered = 0, atRisk = 0, settled = 0, active = 0, escalated = 0;
  const failures = new Map<string, number>();
  for (const row of rows) {
    if (row.stage === 'recovered') {
      settled++;
      recovered += Math.round(row.recovered * 100);
    } else {
      atRisk += Math.round(row.amount * 100);
      if (row.stage === 'escalated') escalated++;
      else if (!['churned', 'stopped'].includes(row.stage)) active++;
    }
    failures.set(row.reason, (failures.get(row.reason) ?? 0) + 1);
  }
  return {
    recovered: recovered / 100, atRisk: atRisk / 100, settled, active, escalated,
    total: rows.length, rate: rows.length ? +(settled * 100 / rows.length).toFixed(1) : 0,
    failures: [...failures].sort((a,b) => b[1] - a[1]),
  };
}

export function dailyTotals(rows: CaseRow[], days: number) {
  const today = new Date();
  const buckets = new Map<string, CaseRow[]>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    buckets.set(d.toDateString(), []);
  }
  for (const row of rows) buckets.get(new Date(row.date).toDateString())?.push(row);
  return [...buckets].map(([day, bucket]) => ({
    ...summarize(bucket),
    date: new Date(day).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
  }));
}

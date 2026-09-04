// ============================================================
// RevivePay — Constants & Configuration
// ============================================================

import type { FailureReason, RecoveryAction, PaymentMethod, SubscriptionPlan } from '@/types';

export const APP_NAME = 'RevivePay';
export const APP_TAGLINE = 'Recover failed payments. Revive lost revenue.';
export const APP_TITLE = 'RevivePay — AI Revenue Recovery';

// ============================================================
// Plan Pricing
// ============================================================

export const PLAN_AMOUNTS: Record<SubscriptionPlan, number[]> = {
  Starter: [249, 499],
  Professional: [799, 999],
  Business: [1499, 2499],
  Enterprise: [4999, 9999],
};

// ============================================================
// Labels
// ============================================================

export const FAILURE_REASON_LABELS: Record<FailureReason, string> = {
  insufficient_balance: 'Insufficient Balance',
  bank_technical_failure: 'Bank Technical Failure',
  expired_card: 'Expired Card',
  mandate_lapsed: 'Mandate Lapsed',
  customer_opted_out: 'Customer Opted Out',
  payment_timeout: 'Payment Timeout',
};

export const RECOVERY_ACTION_LABELS: Record<RecoveryAction, string> = {
  delayed_retry: 'Delayed Retry',
  immediate_retry: 'Immediate Retry',
  payment_link: 'Payment Link',
  payment_method_update: 'Payment Method Update',
  reminder_notification: 'Reminder Notification',
  human_escalation: 'Human Escalation',
  stop_automation: 'Stop Automation',
  fallback_method: 'Fallback Payment Method',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  upi_autopay: 'UPI Autopay',
  nach_debit: 'NACH Debit',
  card_recurring: 'Card Recurring',
  emandate: 'eMandate',
  wallet_autopay: 'Wallet Autopay',
};

export const STATUS_LABELS: Record<string, string> = {
  at_risk: 'At Risk',
  diagnosing: 'Diagnosing',
  recovering: 'Recovering',
  recovered: 'Recovered',
  escalated: 'Escalated',
  churned: 'Churned',
  stopped: 'Stopped',
};

export const STAGE_LABELS: Record<string, string> = {
  detected: 'Detected',
  diagnosing: 'Diagnosing',
  diagnosed: 'Diagnosed',
  deciding: 'Deciding',
  decided: 'AI Decision Made',
  compliance_check: 'Compliance Check',
  compliance_approved: 'Compliance Approved',
  compliance_blocked: 'Compliance Blocked',
  action_executing: 'Action Executing',
  action_executed: 'Action Executed',
  verifying: 'Verifying',
  recovered: 'Recovered',
  escalated: 'Escalated',
  churned: 'Churned',
  stopped: 'Stopped',
};

// ============================================================
// Recovery Strategy Mapping
// ============================================================

export const FAILURE_TO_ACTION: Record<FailureReason, RecoveryAction> = {
  insufficient_balance: 'delayed_retry',
  bank_technical_failure: 'immediate_retry',
  expired_card: 'payment_method_update',
  mandate_lapsed: 'fallback_method',
  customer_opted_out: 'stop_automation',
  payment_timeout: 'immediate_retry',
};

// ============================================================
// Decision Factors
// ============================================================

export const DECISION_FACTORS: Record<FailureReason, string[]> = {
  insufficient_balance: [
    'Customer successfully paid previous cycles',
    'Similar failures recovered after delayed retry in 72% of cases',
    'Mandate is active and valid',
    'Amount is within automated recovery threshold',
    'Customer has not opted out of automated recovery',
  ],
  bank_technical_failure: [
    'Failure is due to bank infrastructure, not customer account',
    'Historical success rate for immediate retry: 68%',
    'Bank outage typically resolves within 2 hours',
    'Mandate is active and valid',
    'No customer-initiated cancellation detected',
  ],
  expired_card: [
    'Card on file has expired',
    'Customer has alternate payment methods available',
    'Payment link has 64% success rate for this cohort',
    'Customer engagement score is high',
    'Proactive notification improves conversion by 23%',
  ],
  mandate_lapsed: [
    'Mandate has lapsed or been revoked',
    'Automated retry is not permitted without active mandate',
    'Fallback payment method may be available',
    'Customer contact recommended for re-authorization',
    'Regulatory compliance requires human review',
  ],
  customer_opted_out: [
    'Customer has explicitly opted out of automated recovery',
    'Regulatory requirement: all automated actions must stop',
    'Customer preference must be respected',
    'Manual outreach only with customer consent',
    'Compliance engine enforces immediate stop',
  ],
  payment_timeout: [
    'Payment gateway timed out — no charge confirmed',
    'No duplicate charge risk detected',
    'Immediate retry safe within cooldown window',
    'Gateway health check passed',
    'Amount within automated threshold',
  ],
};

// ============================================================
// Compliance Rules
// ============================================================

export const COMPLIANCE_RULES_CONFIG = [
  {
    id: 'rule-001',
    name: 'Maximum Retry Limit',
    description: 'Prevents automated payment retries after the configured threshold to avoid excessive debit attempts.',
    threshold: '3 Attempts',
    category: 'retry_limit' as const,
  },
  {
    id: 'rule-002',
    name: 'Mandate Validity',
    description: 'Ensures automated recovery only proceeds when an active, valid mandate exists for the payment method.',
    threshold: 'Active Mandate Required',
    category: 'mandate' as const,
  },
  {
    id: 'rule-003',
    name: 'Notification Window',
    description: 'Requires customer notification before any automated retry attempt, as per RBI guidelines.',
    threshold: '24 Hours Prior Notice',
    category: 'notification' as const,
  },
  {
    id: 'rule-004',
    name: 'Customer Opt-Out',
    description: 'Immediately halts all automated recovery actions when a customer opts out of recurring payments.',
    threshold: 'Immediate Stop',
    category: 'opt_out' as const,
  },
  {
    id: 'rule-005',
    name: 'High-Value Threshold',
    description: 'Requires human approval for recovery actions on payments exceeding the configured amount threshold.',
    threshold: '₹5,000',
    category: 'threshold' as const,
  },
  {
    id: 'rule-006',
    name: 'Retry Cooldown Period',
    description: 'Enforces a minimum waiting period between consecutive retry attempts to prevent rapid-fire debits.',
    threshold: '4 Hours Minimum',
    category: 'cooldown' as const,
  },
];

// ============================================================
// Simulation Defaults
// ============================================================

export const DEFAULT_SIMULATION_CONFIG = {
  totalCases: 500,
  speed: 'normal' as const,
  batchSize: 5,
};

export const SPEED_INTERVALS: Record<string, number> = {
  slow: 800,
  normal: 300,
  fast: 80,
};

// ============================================================
// Colors
// ============================================================

export const STATUS_COLORS: Record<string, string> = {
  at_risk: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20',
  diagnosing: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20',
  recovering: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20',
  recovered: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20',
  escalated: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/10 dark:text-orange-400 dark:border-orange-500/20',
  churned: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20',
  stopped: 'bg-gray-50 text-gray-600 border-gray-200 dark:bg-gray-500/10 dark:text-gray-400 dark:border-gray-500/20',
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20',
  blocked: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20',
  pending: 'bg-gray-50 text-gray-600 border-gray-200 dark:bg-gray-500/10 dark:text-gray-400 dark:border-gray-500/20',
};

export const FAILURE_COLORS: Record<FailureReason, string> = {
  insufficient_balance: '#f59e0b',
  bank_technical_failure: '#6366f1',
  expired_card: '#ef4444',
  mandate_lapsed: '#8b5cf6',
  customer_opted_out: '#6b7280',
  payment_timeout: '#3b82f6',
};

// ============================================================
// Navigation
// ============================================================

export const NAV_ITEMS = [
  { label: 'Overview', path: '/', icon: 'LayoutDashboard' },
  { label: 'Recovery Cases', path: '/cases', icon: 'FileSearch' },
  { label: 'Subscriptions', path: '/subscriptions', icon: 'Repeat' },
  { label: 'Mandates', path: '/mandates', icon: 'FileCheck' },
  { label: 'AI Decisions', path: '/ai-decisions', icon: 'Brain' },
  { label: 'Compliance', path: '/compliance', icon: 'ShieldCheck' },
  { label: 'Audit Trail', path: '/audit', icon: 'ScrollText' },
  { label: 'Analytics', path: '/analytics', icon: 'BarChart3' },
  { label: 'Demo Simulator', path: '/simulator', icon: 'Play' },
  { label: 'Settings', path: '/settings', icon: 'Settings' },
];

// ============================================================
// Indian Names
// ============================================================

export const INDIAN_FIRST_NAMES = [
  'Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Reyansh', 'Sai', 'Arnav',
  'Dhruv', 'Kabir', 'Kian', 'Darsh', 'Ishaan', 'Shaurya', 'Atharv', 'Advait',
  'Pranav', 'Aarush', 'Kiaan', 'Rishi', 'Ananya', 'Priya', 'Diya', 'Aisha',
  'Saanvi', 'Myra', 'Aadhya', 'Ira', 'Anika', 'Navya', 'Sanya', 'Kiara',
  'Meera', 'Zara', 'Nisha', 'Riya', 'Kavya', 'Tara', 'Ishita', 'Anvi',
  'Rahul', 'Amit', 'Vikram', 'Rohit', 'Suresh', 'Rakesh', 'Nikhil', 'Deepak',
  'Sanjay', 'Manoj', 'Pooja', 'Sneha', 'Neha', 'Swati', 'Divya', 'Anjali',
  'Kritika', 'Manisha', 'Shruti', 'Rekha',
];

export const INDIAN_LAST_NAMES = [
  'Sharma', 'Patel', 'Gupta', 'Singh', 'Kumar', 'Verma', 'Joshi', 'Reddy',
  'Nair', 'Iyer', 'Bhat', 'Rao', 'Mehta', 'Chopra', 'Malhotra', 'Kapoor',
  'Srinivasan', 'Mukherjee', 'Banerjee', 'Deshpande', 'Kulkarni', 'Desai',
  'Shah', 'Thakur', 'Chauhan', 'Pillai', 'Menon', 'Saxena', 'Agarwal', 'Tiwari',
];

export const BANK_NAMES = [
  'HDFC Bank', 'ICICI Bank', 'SBI', 'Axis Bank', 'Kotak Mahindra',
  'Punjab National Bank', 'Bank of Baroda', 'Yes Bank', 'IndusInd Bank', 'Federal Bank',
];

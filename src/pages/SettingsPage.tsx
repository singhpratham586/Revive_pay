import React from 'react';
import { CreditCard, Brain, Shield, Bell, Check, ArrowRight, Settings as SettingsIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

export default function SettingsPage() {
  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
            System Configuration
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground mt-1 flex items-center gap-2">
          <SettingsIcon className="h-7 w-7 text-indigo-600 dark:text-indigo-400" />
          <span>Settings</span>
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Manage your RevivePay integrations, AI agent parameters, and compliance policies.</p>
      </div>

      <div className="grid grid-cols-1 gap-5">
        {/* Razorpay Integration */}
        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-border flex items-center space-x-3 bg-muted/20">
            <CreditCard className="text-indigo-500 h-5 w-5" />
            <h2 className="text-sm sm:text-base font-bold text-foreground">Razorpay Sandbox Gateway</h2>
          </div>
          <div className="p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase">Connection Status</p>
                <div className="flex items-center mt-1 gap-2">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                  <span className="text-xs font-bold text-foreground">Connected</span>
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase">Environment</p>
                <p className="text-xs font-bold text-amber-700 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 rounded-md inline-flex mt-1">
                  Sandbox Active
                </p>
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase">API Key Token</p>
              <div className="mt-1 flex rounded-lg shadow-sm">
                <input
                  type="password"
                  disabled
                  value="rzp_test_1234567890abcd"
                  className="flex-1 block w-full px-3 py-1.5 rounded-lg border border-border bg-muted/30 text-muted-foreground font-mono text-xs"
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">Connected to Razorpay Sandbox for tokenized recurring mandate debits.</p>
          </div>
        </div>

        {/* AI Agent Config */}
        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-border flex items-center space-x-3 bg-muted/20">
            <Brain className="text-indigo-500 h-5 w-5" />
            <h2 className="text-sm sm:text-base font-bold text-foreground">AI Recovery Agent Configuration</h2>
          </div>
          <div className="p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-3 rounded-lg border border-border bg-muted/20">
                <p className="text-[10px] font-semibold text-muted-foreground uppercase">Max Threshold</p>
                <p className="text-sm font-bold text-foreground mt-0.5">₹10,000</p>
              </div>
              <div className="p-3 rounded-lg border border-border bg-muted/20">
                <p className="text-[10px] font-semibold text-muted-foreground uppercase">Max Retry Cap</p>
                <p className="text-sm font-bold text-foreground mt-0.5">3 Attempts</p>
              </div>
              <div className="p-3 rounded-lg border border-border bg-muted/20">
                <p className="text-[10px] font-semibold text-muted-foreground uppercase">Cooldown Lock</p>
                <p className="text-sm font-bold text-foreground mt-0.5">4 Hours</p>
              </div>
              <div className="p-3 rounded-lg border border-border bg-muted/20">
                <p className="text-[10px] font-semibold text-muted-foreground uppercase">Auto-escalation</p>
                <div className="flex items-center mt-0.5 text-emerald-600 dark:text-emerald-400">
                  <Check className="h-4 w-4 mr-1" />
                  <span className="text-xs font-bold">Enforced</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Compliance Rules */}
        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-border flex items-center space-x-3 bg-muted/20">
            <Shield className="text-indigo-500 h-5 w-5" />
            <h2 className="text-sm sm:text-base font-bold text-foreground">Compliance Policy Controls</h2>
          </div>
          <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">Manage deterministic safety gates, opt-out policies, and RBI statutory rules.</p>
            <Link to="/compliance" className="flex items-center space-x-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0">
              <span>View Compliance Rules</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Notifications */}
        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-border flex items-center space-x-3 bg-muted/20">
            <Bell className="text-indigo-500 h-5 w-5" />
            <h2 className="text-sm sm:text-base font-bold text-foreground">Notification Channels</h2>
          </div>
          <div className="p-4 sm:p-5 space-y-3 divide-y divide-border">
            <div className="flex items-center justify-between pt-1">
              <div>
                <p className="text-xs font-semibold text-foreground">Email Alert Stream</p>
                <p className="text-[11px] text-muted-foreground">Daily executive summaries and high-risk escalation alerts.</p>
              </div>
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md">Enabled</span>
            </div>
            <div className="flex items-center justify-between pt-3">
              <div>
                <p className="text-xs font-semibold text-foreground">WhatsApp Pre-Debit Delivery</p>
                <p className="text-[11px] text-muted-foreground">Automated 24h statutory notice delivery via WhatsApp Business API.</p>
              </div>
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md">Connected</span>
            </div>
            <div className="flex items-center justify-between pt-3">
              <div>
                <p className="text-xs font-semibold text-foreground">Webhook Telemetry Endpoint</p>
                <p className="text-[11px] text-muted-foreground">Live dispatch of reconciled settlement logs to merchant backend.</p>
              </div>
              <span className="text-[11px] font-mono font-medium text-muted-foreground bg-muted/40 px-2 py-0.5 rounded-md">https://api.merchant.com/webhook/revivepay</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

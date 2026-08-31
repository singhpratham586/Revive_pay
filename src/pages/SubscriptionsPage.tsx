import React, { useState, useMemo } from 'react';
import { generateMockData } from '@/data/mockData';
import { KpiCard } from '@/components/shared/KpiCard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Search, Repeat, CreditCard, AlertTriangle, ShieldCheck } from 'lucide-react';
import { formatCurrency, cn } from '@/lib/utils';
import { PAYMENT_METHOD_LABELS } from '@/lib/constants';

export default function SubscriptionsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  
  const { subscriptions, customers } = useMemo(() => generateMockData(), []);

  const totalSubscriptions = 500;
  const atRisk = 500;
  const avgValue = 1249;

  const enrichedSubscriptions = useMemo(() => {
    return subscriptions.map(sub => {
      const customer = customers.find(c => c.id === sub.customerId);
      return { ...sub, customerName: customer?.name || 'Customer' };
    }).filter(sub => 
      sub.customerName.toLowerCase().includes(searchTerm.toLowerCase()) || 
      sub.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sub.plan.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [subscriptions, customers, searchTerm]);

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
            Subscription Operations
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground mt-1 flex items-center gap-2">
          <Repeat className="h-7 w-7 text-indigo-600 dark:text-indigo-400" />
          <span>Subscriptions</span>
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Manage recurring subscription plans, mandate linkage, and lifecycle states</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KpiCard title="Total Subscriptions" value={totalSubscriptions.toString()} icon={Repeat} />
        <KpiCard title="Revenue At Risk" value="₹4.20L" icon={AlertTriangle} variant="warning" />
        <KpiCard title="Avg Plan Value" value={formatCurrency(avgValue)} icon={CreditCard} />
        <KpiCard title="Payment Rails" value="5 Active" icon={ShieldCheck} variant="success" />
      </div>

      <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
        <div className="p-4 border-b border-border flex items-center justify-between gap-3 bg-muted/20">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by customer, plan, or subscription ID..."
              className="w-full pl-9 pr-4 py-1.5 border border-border rounded-lg text-xs bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-indigo-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <span className="text-xs text-muted-foreground font-medium">
            Showing {Math.min(enrichedSubscriptions.length, 25)} of {enrichedSubscriptions.length}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-muted/40 text-[11px] uppercase text-muted-foreground border-b border-border">
              <tr>
                <th className="px-4 py-3 font-semibold">Subscription ID</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Plan</th>
                <th className="px-4 py-3 font-semibold">Amount</th>
                <th className="px-4 py-3 font-semibold">Payment Rail</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Billing Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {enrichedSubscriptions.slice(0, 25).map((sub) => (
                <tr key={sub.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">{sub.id}</td>
                  <td className="px-4 py-3 font-medium text-foreground">{sub.customerName}</td>
                  <td className="px-4 py-3 text-muted-foreground">{sub.plan}</td>
                  <td className="px-4 py-3 font-semibold text-foreground">{formatCurrency(sub.amount)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{PAYMENT_METHOD_LABELS[sub.paymentMethod] || sub.paymentMethod}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={sub.status} size="sm" />
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {new Date(sub.nextBillingDate).toLocaleDateString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

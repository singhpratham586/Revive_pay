import React, { useMemo, useState } from 'react';
import { generateMockData } from '@/data/mockData';
import { KpiCard } from '@/components/shared/KpiCard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Search, FileText, AlertTriangle, FileWarning, StopCircle, RefreshCw, Filter } from 'lucide-react';
import { cn, formatCurrency } from '@/lib/utils';
import { PAYMENT_METHOD_LABELS } from '@/lib/constants';

export const MandatesPage: React.FC = () => {
  const mockData = useMemo(() => generateMockData(), []);
  
  const [activeTab, setActiveTab] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const tabs = ['All', 'Active', 'Expiring', 'Failed', 'Exhausted', 'Revoked'];

  const filteredMandates = useMemo(() => {
    let result = mockData.mandates.slice(0, 100);
    
    if (activeTab !== 'All') {
      const statusMap: Record<string, string> = {
        'Active': 'active',
        'Expiring': 'expiring',
        'Failed': 'failed',
        'Exhausted': 'exhausted',
        'Revoked': 'revoked'
      };
      result = result.filter(m => m.status === statusMap[activeTab]);
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(m => 
        m.id.toLowerCase().includes(q) || 
        m.customerId.toLowerCase().includes(q) ||
        m.customerName.toLowerCase().includes(q)
      );
    }

    return result;
  }, [mockData.mandates, activeTab, searchQuery]);

  return (
    <div className="flex flex-col gap-6 w-full pb-8">
      <div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
            Mandate Hub
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground mt-1">Mandate Operations</h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Manage e-mandates, recurring payment setups, and retries</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <KpiCard
          title="Active Mandates"
          value="8,420"
          icon={FileText}
          variant="success"
        />
        <KpiCard
          title="Expiring Soon"
          value="127"
          icon={RefreshCw}
          variant="warning"
        />
        <KpiCard
          title="Failed Mandates"
          value="310"
          icon={AlertTriangle}
          variant="danger"
        />
        <KpiCard
          title="Exhausted"
          value="42"
          icon={FileWarning}
          variant="danger"
        />
        <KpiCard
          title="Revoked"
          value="18"
          icon={StopCircle}
        />
      </div>

      <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden mt-2">
        <div className="flex flex-col md:flex-row justify-between items-center p-4 border-b border-border gap-3 bg-muted/20">
          <div className="flex overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  "px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap rounded-lg transition-colors",
                  activeTab === tab
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}
              >
                {tab}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 w-full md:w-auto">
            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input 
                type="text"
                placeholder="Search mandates, customers..."
                className="w-full pl-9 pr-4 py-1.5 text-xs border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-indigo-500"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-muted/40 text-[11px] uppercase text-muted-foreground border-b border-border">
                <th className="px-4 py-3 font-semibold">Mandate ID</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Amount</th>
                <th className="px-4 py-3 font-semibold">Method</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Retry Count</th>
                <th className="px-4 py-3 font-semibold">Next Eligible Retry</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredMandates.map(m => (
                <tr key={m.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-indigo-600 dark:text-indigo-400 font-semibold">{m.id}</td>
                  <td className="px-4 py-3 font-medium text-foreground">{m.customerName}</td>
                  <td className="px-4 py-3 font-semibold text-foreground">{m.amount ? formatCurrency(m.amount) : 'Varies'}</td>
                  <td className="px-4 py-3 text-muted-foreground">{PAYMENT_METHOD_LABELS[m.paymentMethod] || m.paymentMethod}</td>
                  <td className="px-4 py-3"><StatusBadge status={m.status} size="sm" /></td>
                  <td className="px-4 py-3 text-muted-foreground font-mono">{m.retryCount || 0}/{m.maxRetries || 3}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {m.nextEligibleRetry ? new Date(m.nextEligibleRetry).toLocaleDateString('en-IN') : '-'}
                  </td>
                </tr>
              ))}
              {filteredMandates.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                    No mandates found matching criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default MandatesPage;

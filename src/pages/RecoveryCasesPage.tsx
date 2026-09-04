// ============================================================
// RevivePay — Recovery Cases Page
// ============================================================

import React, { useEffect, useState, useMemo } from 'react';
import { generateMockData } from '@/data/mockData';
import { dataSource } from '@/services/data-source/dataSource';
import { useDataSource } from '@/hooks/useDataSource';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { CaseTimeline } from '@/components/cases/CaseTimeline';
import { ComplianceGate } from '@/components/compliance/ComplianceGate';
import { Search, X, CheckCircle2, ChevronLeft, ChevronRight, Filter } from 'lucide-react';
import type { RecoveryCase, RecoveryAction } from '@/types';
import { cn, formatCurrency } from '@/lib/utils';
import { FAILURE_REASON_LABELS, RECOVERY_ACTION_LABELS } from '@/lib/constants';

const TABS = [
  { label: 'All', value: 'all' },
  { label: 'At Risk', value: 'at_risk' },
  { label: 'Diagnosing', value: 'diagnosing' },
  { label: 'Recovering', value: 'recovering' },
  { label: 'Recovered', value: 'recovered' },
  { label: 'Escalated', value: 'escalated' },
  { label: 'Churned', value: 'churned' },
];

const PAGE_SIZE = 25;

export function RecoveryCasesPage() {
  const { mode, isLive } = useDataSource();
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCase, setSelectedCase] = useState<RecoveryCase | null>(null);
  const [page, setPage] = useState(0);
  const [sortField, setSortField] = useState<'id' | 'amount' | 'aiConfidence'>('id');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [rawCases, setRawCases] = useState<RecoveryCase[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    dataSource.getRecoveryCases({ stage: activeTab }).then((res) => {
      if (isMounted) {
        setRawCases(res.items as any);
        setIsLoading(false);
      }
    }).catch(() => {
      if (isMounted) setIsLoading(false);
    });

    return () => {
      isMounted = false;
    };
  }, [mode, activeTab]);

  const filteredCases = useMemo(() => {
    let result = rawCases.length > 0 ? [...rawCases] : [...generateMockData().cases];

    if (activeTab !== 'all') {
      result = result.filter(c => c.status === activeTab || c.currentStage === activeTab);
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(c =>
        c.id.toLowerCase().includes(q) ||
        c.customerName?.toLowerCase().includes(q) ||
        c.subscriptionPlan?.toLowerCase().includes(q)
      );
    }

    result.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'id') cmp = a.id.localeCompare(b.id);
      else if (sortField === 'amount') cmp = (a.amount || 0) - (b.amount || 0);
      else if (sortField === 'aiConfidence') cmp = (a.aiConfidence || 0) - (b.aiConfidence || 0);
      return sortDir === 'desc' ? -cmp : cmp;
    });

    return result;
  }, [rawCases, activeTab, searchQuery, sortField, sortDir]);

  const totalPages = Math.ceil(filteredCases.length / PAGE_SIZE) || 1;
  const paginatedCases = filteredCases.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const handleSort = (field: typeof sortField) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  return (
    <div className="relative flex flex-col gap-8 w-full pb-8 animate-fade-in">
      <div>
        <div className="flex items-center gap-2">
          <span className={cn(
            "px-2.5 py-0.5 rounded-full text-xs font-semibold border",
            isLive
              ? "bg-primary/10 text-primary border-primary/20"
              : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
          )}>
            {isLive ? 'Live Database Cases' : '500-Record Synthetic Dataset'}
          </span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground mt-1">
          Recovery Cases ({filteredCases.length})
        </h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Enterprise case management and deterministic lifecycle tracking
        </p>
      </div>

      {/* Tabs and Search */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div className="flex flex-wrap bg-muted rounded-lg p-0.5 border border-border">
          {TABS.map(tab => (
            <button
              key={tab.value}
              onClick={() => { setActiveTab(tab.value); setPage(0); }}
              className={cn(
                'px-3 py-1.5 text-xs font-medium rounded-md transition-colors',
                activeTab === tab.value
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search cases..."
            value={searchQuery}
            onChange={e => { setSearchQuery(e.target.value); setPage(0); }}
            className="w-full h-9 rounded-lg border border-border bg-background pl-9 pr-4 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-card rounded-lg border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/50 border-b border-border text-muted-foreground uppercase text-[10px] tracking-wider font-semibold">
              <tr>
                <th className="px-4 py-3 cursor-pointer hover:text-foreground" onClick={() => handleSort('id')}>Case ID</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3 cursor-pointer hover:text-foreground" onClick={() => handleSort('amount')}>Amount</th>
                <th className="px-4 py-3">Failure Reason</th>
                <th className="px-4 py-3 cursor-pointer hover:text-foreground" onClick={() => handleSort('aiConfidence')}>AI Confidence</th>
                <th className="px-4 py-3">Recommended Action</th>
                <th className="px-4 py-3">Compliance</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginatedCases.map(c => {
                const recAction = (c.aiRecommendation || 'delayed_retry') as RecoveryAction;
                const recLabel = RECOVERY_ACTION_LABELS[recAction] || recAction;
                return (
                  <tr
                    key={c.id}
                    onClick={() => setSelectedCase(c)}
                    className="hover:bg-muted cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 font-mono font-medium text-primary">{c.id}</td>
                    <td className="px-4 py-3 font-medium text-foreground">{c.customerName || 'Customer'}</td>
                    <td className="px-4 py-3 text-muted-foreground">{c.subscriptionPlan || 'Pro Plan'}</td>
                    <td className="px-4 py-3 font-semibold text-foreground">{formatCurrency(c.amount || 2499)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{FAILURE_REASON_LABELS[c.failureReason] || c.failureReason}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <div className="w-12 h-1.5 rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full bg-primary"
                            style={{ width: `${c.aiConfidence || 85}%` }}
                          />
                        </div>
                        <span className="font-mono text-[11px] text-muted-foreground">{c.aiConfidence || 85}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{recLabel}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={c.complianceResult || 'approved'} size="sm" />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={c.status || c.currentStage} size="sm" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-card">
          <p className="text-xs text-muted-foreground">
            Showing <span className="font-medium text-foreground">{page * PAGE_SIZE + 1}</span> to{' '}
            <span className="font-medium text-foreground">{Math.min((page + 1) * PAGE_SIZE, filteredCases.length)}</span> of{' '}
            <span className="font-medium text-foreground">{filteredCases.length}</span> cases
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(p => Math.max(0, p - 1))}
              disabled={page === 0}
              className="p-1.5 rounded-md border border-border text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50 transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className="p-1.5 rounded-md border border-border text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50 transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Case Details Drawer */}
      {selectedCase && (
        <div className="fixed inset-y-0 right-0 z-50 w-full max-w-lg bg-card border-l border-border shadow-lg p-6 overflow-y-auto flex flex-col gap-6 animate-slide-up">
          <div className="flex items-center justify-between pb-4 border-b border-border">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold text-primary">{selectedCase.id}</span>
                <StatusBadge status={selectedCase.status || selectedCase.currentStage} size="sm" />
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">{selectedCase.customerName}</p>
            </div>
            <button
              onClick={() => setSelectedCase(null)}
              className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="space-y-4">
            <div className="bg-muted/30 p-4 rounded-lg border border-border space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Amount:</span>
                <span className="font-bold text-foreground">{formatCurrency(selectedCase.amount || 2499)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Failure Reason:</span>
                <span className="font-medium text-foreground">{FAILURE_REASON_LABELS[selectedCase.failureReason] || selectedCase.failureReason}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Recommendation:</span>
                <span className="font-medium text-primary">
                  {RECOVERY_ACTION_LABELS[selectedCase.aiRecommendation || 'delayed_retry'] || selectedCase.aiRecommendation}
                </span>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Compliance Check</h4>
              <ComplianceGate
                recommendation={selectedCase.aiRecommendation || 'delayed_retry'}
                result={selectedCase.complianceResult || 'approved'}
                rulesChecked={selectedCase.complianceRulesChecked || []}
                reason={selectedCase.complianceReason}
              />
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Lifecycle Timeline</h4>
              <CaseTimeline events={selectedCase.timeline || []} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

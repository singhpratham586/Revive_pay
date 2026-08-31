// ============================================================
// RevivePay — Recovery Cases Page
// ============================================================

import React, { useMemo, useState } from 'react';
import { generateMockData } from '@/data/mockData';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { CaseTimeline } from '@/components/cases/CaseTimeline';
import { ComplianceGate } from '@/components/compliance/ComplianceGate';
import { Search, X, CheckCircle2, ChevronLeft, ChevronRight, Filter } from 'lucide-react';
import type { RecoveryCase, CaseStatus } from '@/types';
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
  const mockData = useMemo(() => generateMockData(), []);

  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCase, setSelectedCase] = useState<RecoveryCase | null>(null);
  const [page, setPage] = useState(0);
  const [sortField, setSortField] = useState<'id' | 'amount' | 'aiConfidence'>('id');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const filteredCases = useMemo(() => {
    let result = [...mockData.cases];

    if (activeTab !== 'all') {
      result = result.filter(c => c.status === activeTab);
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(c =>
        c.id.toLowerCase().includes(q) ||
        c.customerName.toLowerCase().includes(q) ||
        c.subscriptionPlan.toLowerCase().includes(q)
      );
    }

    result.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'id') cmp = a.id.localeCompare(b.id);
      else if (sortField === 'amount') cmp = a.amount - b.amount;
      else if (sortField === 'aiConfidence') cmp = a.aiConfidence - b.aiConfidence;
      return sortDir === 'desc' ? -cmp : cmp;
    });

    return result;
  }, [mockData.cases, activeTab, searchQuery, sortField, sortDir]);

  const totalPages = Math.ceil(filteredCases.length / PAGE_SIZE);
  const paginatedCases = filteredCases.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const handleSort = (field: typeof sortField) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  return (
    <div className="relative flex flex-col gap-6 w-full pb-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Recovery Cases <span className="text-muted-foreground font-normal text-lg ml-2">({filteredCases.length})</span>
        </h1>
      </div>

      <div className="bg-card rounded-xl border border-border shadow-sm">
        {/* Tabs + Search */}
        <div className="flex flex-col md:flex-row justify-between items-center p-4 border-b border-border gap-4">
          <div className="flex overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
            {TABS.map(tab => (
              <button
                key={tab.value}
                onClick={() => { setActiveTab(tab.value); setPage(0); }}
                className={cn(
                  'px-4 py-2 text-sm font-medium whitespace-nowrap border-b-2 transition-colors',
                  activeTab === tab.value
                    ? 'border-slate-900 text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search cases..."
              className="w-full pl-9 pr-4 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring bg-background"
              value={searchQuery}
              onChange={e => { setSearchQuery(e.target.value); setPage(0); }}
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-muted/50 text-[11px] uppercase text-muted-foreground border-b border-border">
                <th className="px-4 py-3 font-medium cursor-pointer hover:bg-muted" onClick={() => handleSort('id')}>
                  Case ID {sortField === 'id' && (sortDir === 'asc' ? '↑' : '↓')}
                </th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Subscription</th>
                <th className="px-4 py-3 font-medium cursor-pointer hover:bg-muted" onClick={() => handleSort('amount')}>
                  Amount {sortField === 'amount' && (sortDir === 'asc' ? '↑' : '↓')}
                </th>
                <th className="px-4 py-3 font-medium">Failure Reason</th>
                <th className="px-4 py-3 font-medium cursor-pointer hover:bg-muted" onClick={() => handleSort('aiConfidence')}>
                  AI Confidence {sortField === 'aiConfidence' && (sortDir === 'asc' ? '↑' : '↓')}
                </th>
                <th className="px-4 py-3 font-medium">Action</th>
                <th className="px-4 py-3 font-medium">Compliance</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {paginatedCases.map(c => (
                <tr
                  key={c.id}
                  onClick={() => setSelectedCase(c)}
                  className="hover:bg-muted/30 cursor-pointer transition-colors"
                >
                  <td className="px-4 py-3 font-mono text-xs text-indigo-600 font-medium">{c.id}</td>
                  <td className="px-4 py-3 font-medium text-foreground">{c.customerName}</td>
                  <td className="px-4 py-3 text-muted-foreground">{c.subscriptionPlan}</td>
                  <td className="px-4 py-3 text-foreground tabular-nums">₹{c.amount.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">{FAILURE_REASON_LABELS[c.failureReason]}</td>
                  <td className="px-4 py-3">
                    <span className={cn(
                      'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium tabular-nums',
                      c.aiConfidence >= 80 ? 'bg-emerald-50 text-emerald-700'
                        : c.aiConfidence >= 60 ? 'bg-amber-50 text-amber-700'
                        : 'bg-red-50 text-red-700'
                    )}>
                      {c.aiConfidence}%
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{RECOVERY_ACTION_LABELS[c.aiRecommendation]}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={c.complianceResult} size="sm" />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={c.status} size="sm" />
                  </td>
                </tr>
              ))}
              {paginatedCases.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-muted-foreground">
                    No recovery cases found matching criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-border text-sm text-muted-foreground">
          <div>Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, filteredCases.length)} of {filteredCases.length}</div>
          <div className="flex gap-1">
            <button
              className="p-1.5 border border-border rounded-md hover:bg-muted disabled:opacity-50 transition-colors"
              disabled={page === 0}
              onClick={() => setPage(p => p - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              className="p-1.5 border border-border rounded-md hover:bg-muted disabled:opacity-50 transition-colors"
              disabled={page >= totalPages - 1}
              onClick={() => setPage(p => p + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Detail Drawer */}
      {selectedCase && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-black/30" onClick={() => setSelectedCase(null)} />
          <div className="relative w-full max-w-xl bg-card shadow-xl h-full flex flex-col border-l border-border animate-in slide-in-from-right duration-300">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-lg font-bold text-foreground">{selectedCase.id}</h2>
                  <StatusBadge status={selectedCase.status} />
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  ₹{selectedCase.amount.toLocaleString('en-IN')} • {selectedCase.customerName} • {selectedCase.subscriptionPlan}
                </p>
              </div>
              <button onClick={() => setSelectedCase(null)} className="p-2 text-muted-foreground hover:bg-muted rounded-lg transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {/* AI Decision */}
              <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-4">
                <h3 className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-3">
                  Why Did RevivePay Choose This Action?
                </h3>
                <div className="flex items-center gap-6 mb-4">
                  <div>
                    <p className="text-[10px] text-indigo-600 uppercase">Confidence</p>
                    <p className="text-2xl font-bold text-indigo-900">{selectedCase.aiConfidence}%</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-indigo-600 uppercase">Recommendation</p>
                    <p className="text-sm font-semibold text-indigo-900">{RECOVERY_ACTION_LABELS[selectedCase.aiRecommendation]}</p>
                  </div>
                </div>
                <div className="space-y-1.5">
                  {selectedCase.aiDecisionFactors.map((factor, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-indigo-800">
                      <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600 mt-0.5 flex-shrink-0" />
                      <span>{factor}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Compliance Gate */}
              <div className="border border-border rounded-xl p-4">
                <ComplianceGate
                  recommendation={selectedCase.aiRecommendation}
                  result={selectedCase.complianceResult}
                  rulesChecked={selectedCase.complianceRulesChecked}
                  reason={selectedCase.complianceReason}
                />
              </div>

              {/* Timeline */}
              {selectedCase.timeline.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-3">Activity Timeline</h3>
                  <CaseTimeline events={selectedCase.timeline} />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default RecoveryCasesPage;

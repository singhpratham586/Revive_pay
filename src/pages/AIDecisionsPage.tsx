import React, { useState, useMemo } from 'react';
import { Search, BrainCircuit, CheckCircle, XCircle, ChevronRight, ShieldCheck, Check, AlertCircle } from 'lucide-react';
import { cn, formatCurrency } from '@/lib/utils';
import { generateMockData } from '@/data/mockData';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { AIDecision } from '@/types';

type FilterType = 'All' | 'Approved' | 'Blocked' | 'High Confidence' | 'Low Confidence';

export default function AIDecisionsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('All');
  const [selectedDecision, setSelectedDecision] = useState<AIDecision | null>(null);

  const mockData = useMemo(() => generateMockData(), []);
  
  const filteredDecisions = useMemo(() => {
    return mockData.aiDecisions.filter(decision => {
      const matchesSearch = 
        decision.id.toLowerCase().includes(searchTerm.toLowerCase()) || 
        decision.caseId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        decision.problem.toLowerCase().includes(searchTerm.toLowerCase());
      
      if (!matchesSearch) return false;

      switch (activeFilter) {
        case 'Approved':
          return decision.complianceResult === 'approved';
        case 'Blocked':
          return decision.complianceResult === 'blocked';
        case 'High Confidence':
          return decision.confidence >= 85;
        case 'Low Confidence':
          return decision.confidence < 60;
        default:
          return true;
      }
    });
  }, [mockData.aiDecisions, searchTerm, activeFilter]);

  const renderConfidenceBar = (score: number) => {
    let colorClass = 'bg-emerald-500';
    if (score < 60) colorClass = 'bg-red-500';
    else if (score < 80) colorClass = 'bg-amber-500';

    return (
      <div className="flex items-center gap-2">
        <div className="w-20 sm:w-24 h-2 bg-muted rounded-full overflow-hidden flex-shrink-0">
          <div className={cn("h-full rounded-full transition-all", colorClass)} style={{ width: `${score}%` }} />
        </div>
        <span className="text-xs font-mono font-medium text-foreground w-8">{score}%</span>
      </div>
    );
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto flex flex-col h-[calc(100vh-5rem)]">
      <div className="mb-5 flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
            Cognitive Diagnostics
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground mt-1 flex items-center gap-2">
          <BrainCircuit className="h-7 w-7 text-indigo-600 dark:text-indigo-400" />
          <span>AI Decision Center</span>
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Structured, auditable AI decisions with deterministic compliance validation</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-5 flex-1 min-h-0">
        {/* Main Table */}
        <div className={cn("flex flex-col flex-1 min-w-0 transition-all duration-300", selectedDecision ? "lg:w-2/3 lg:flex-none" : "")}>
          <div className="bg-card rounded-xl shadow-sm border border-border flex flex-col h-full overflow-hidden">
            <div className="p-4 border-b border-border flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center bg-muted/20">
              <div className="relative w-full sm:w-72 flex-shrink-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search by Decision ID or Case..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-1.5 border border-border bg-background rounded-lg text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(['All', 'Approved', 'Blocked', 'High Confidence', 'Low Confidence'] as FilterType[]).map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setActiveFilter(filter)}
                    className={cn(
                      "px-2.5 py-1 text-xs font-medium rounded-lg transition-colors border whitespace-nowrap",
                      activeFilter === filter
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                        : "bg-background text-muted-foreground border-border hover:bg-muted hover:text-foreground"
                    )}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto flex-1">
              <table className="w-full text-xs text-left">
                <thead className="text-[11px] text-muted-foreground uppercase bg-muted/40 border-b border-border sticky top-0 z-10">
                  <tr>
                    <th className="px-4 py-3 font-semibold whitespace-nowrap">Decision ID / Case</th>
                    <th className="px-4 py-3 font-semibold">Problem & Recommendation</th>
                    <th className="px-4 py-3 font-semibold">Confidence</th>
                    <th className="px-4 py-3 font-semibold">Compliance</th>
                    <th className="px-4 py-3 font-semibold">Action & Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredDecisions.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                        No decisions found matching your criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredDecisions.map((decision) => (
                      <tr 
                        key={decision.id} 
                        onClick={() => setSelectedDecision(decision)}
                        className={cn(
                          "hover:bg-muted/30 cursor-pointer transition-colors group",
                          selectedDecision?.id === decision.id ? "bg-indigo-500/10" : ""
                        )}
                      >
                        <td className="px-4 py-3 align-top">
                          <div className="font-mono text-xs text-indigo-600 dark:text-indigo-400 font-semibold">{decision.id}</div>
                          <div className="text-muted-foreground text-[11px] mt-0.5">{decision.caseId}</div>
                        </td>
                        <td className="px-4 py-3 align-top max-w-[240px]">
                          <div className="font-semibold text-foreground truncate" title={decision.problem}>{decision.problem}</div>
                          <div className="text-muted-foreground text-[11px] mt-0.5 truncate" title={decision.recommendationLabel}>
                            {decision.recommendationLabel}
                          </div>
                        </td>
                        <td className="px-4 py-3 align-top">
                          {renderConfidenceBar(decision.confidence)}
                        </td>
                        <td className="px-4 py-3 align-top">
                          <StatusBadge status={decision.complianceResult} size="sm" />
                        </td>
                        <td className="px-4 py-3 align-top">
                          <div className="text-foreground font-medium truncate">{decision.action}</div>
                          <div className="text-muted-foreground text-[11px] mt-0.5 truncate">{decision.outcome}</div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Detail Panel */}
        {selectedDecision && (
          <div className="w-full lg:w-1/3 flex-shrink-0 bg-card rounded-xl shadow-sm border border-border flex flex-col h-full overflow-hidden animate-in slide-in-from-right-4 duration-300">
            <div className="p-4 border-b border-border flex justify-between items-center bg-muted/20">
              <h3 className="font-bold text-foreground text-sm">Decision Rationale Detail</h3>
              <button 
                onClick={() => setSelectedDecision(null)}
                className="p-1 text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-colors"
              >
                <XCircle className="h-4 w-4" />
              </button>
            </div>
            
            <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
              <div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Decision Record</div>
                <div className="font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400">{selectedDecision.id} ({selectedDecision.caseId})</div>
              </div>

              {/* Compliance Gate Result */}
              <div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-1.5">Compliance Gate Result</div>
                <div className={cn(
                  "flex items-start gap-2.5 p-3 rounded-lg border",
                  selectedDecision.complianceResult === 'approved'
                    ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-400"
                    : "bg-red-500/10 border-red-500/20 text-red-700 dark:text-red-400"
                )}>
                  {selectedDecision.complianceResult === 'approved' ? (
                    <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-bold text-xs">
                      {selectedDecision.complianceResult === 'approved' ? '✓ Compliance Gate Approved' : '❌ Blocked by Compliance Gate'}
                    </div>
                    <div className="text-[11px] mt-0.5 opacity-90">{selectedDecision.complianceReason}</div>
                  </div>
                </div>
              </div>

              {/* WHY DID REVIVEPAY CHOOSE THIS ACTION */}
              <div className="p-3.5 rounded-lg border border-indigo-500/20 bg-indigo-500/5 space-y-3">
                <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                  Why Did RevivePay Choose This Action?
                </span>
                
                <div>
                  <span className="text-[11px] text-muted-foreground">Proposed Recommendation:</span>
                  <p className="text-xs font-bold text-foreground mt-0.5">{selectedDecision.recommendationLabel}</p>
                </div>
                
                <div>
                  <span className="text-[11px] text-muted-foreground">Decision Factor Weightings:</span>
                  <ul className="space-y-1.5 mt-1.5">
                    {selectedDecision.factors.map((factor, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-foreground">
                        <Check className="h-3.5 w-3.5 text-emerald-500 mt-0.5 shrink-0" />
                        <span>{factor}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                
                <div className="pt-2 border-t border-indigo-500/10 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                  <BrainCircuit className="h-3 w-3 text-indigo-500" />
                  <span>Auditable vector only. Hidden chain-of-thought is never exposed.</span>
                </div>
              </div>
              
              <div className="p-3 rounded-lg border border-border bg-muted/20">
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-1">Recovery Probability Model</div>
                {renderConfidenceBar(selectedDecision.confidence)}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

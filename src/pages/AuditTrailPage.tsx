import React, { useState, useEffect, useMemo } from 'react';
import { Search, History, User, Bot, Shield, FileCheck, ShieldCheck, AlertOctagon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { generateMockData } from '@/data/mockData';
import { dataSource } from '@/services/data-source/dataSource';
import { useDataSource } from '@/hooks/useDataSource';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { AuditEvent } from '@/types';

export default function AuditTrailPage() {
  const { isLive } = useDataSource();
  const [searchTerm, setSearchTerm] = useState('');
  const [actorFilter, setActorFilter] = useState('All');
  const [outcomeFilter, setOutcomeFilter] = useState('All');
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [rawAuditLogs, setRawAuditLogs] = useState<any[]>([]);
  const [failed, setFailed] = useState(false);
  const [verificationResult, setVerificationResult] = useState<any>(null);

  const mockData = useMemo(() => generateMockData(), []);

  useEffect(() => {
    let isMounted = true;

    if (!isLive) return;
    Promise.all([
      dataSource.getAuditLogs({ limit: 100 }),
      dataSource.verifyAuditChain().catch(() => null),
    ]).then(([logsRes, verifyRes]) => {
      if (isMounted) {
        if (logsRes && logsRes.items) {
          setRawAuditLogs(logsRes.items);
        }
        if (verifyRes) {
          setVerificationResult(verifyRes);
        }
      }
    }).catch(() => { if (isMounted) setFailed(true); });

    return () => {
      isMounted = false;
    };
  }, [isLive]);

  const auditEventsList = useMemo(() => {
    if (isLive) {
      return rawAuditLogs.map((log) => ({
        id: log.id,
        timestamp: log.timestamp,
        caseId: log.caseId || 'SYSTEM',
        entityId: log.caseId || log.id,
        entityType: 'RECOVERY_CASE',
        actor: log.actor?.toLowerCase().includes('ai') ? 'ai_agent' : 'compliance_engine',
        actorLabel: log.actor || 'System',
        decision: log.action?.replace(/_/g, ' ') || 'Action Logged',
        rationale: log.rationale || 'Deterministic audit ledger entry',
        complianceRule: 'Statutory Policy',
        outcome: /RECOVERED|SETTLED/.test(log.action) ? 'RECOVERED' : log.action?.includes('BLOCKED') ? 'BLOCKED' : log.action?.includes('FAIL') ? 'FAILED' : log.action?.includes('APPROVED') ? 'APPROVED' : 'Logged',
        previousHash: log.previousHash as string | undefined,
        signatureHash: log.signatureHash as string | undefined,
      }));
    }
    return mockData.auditEvents.map((evt) => ({
      ...evt,
      previousHash: undefined as string | undefined,
      signatureHash: undefined as string | undefined,
    }));
  }, [isLive, rawAuditLogs, mockData.auditEvents]);

  const filteredEvents = useMemo(() => {
    return auditEventsList.filter(event => {
      const matchesSearch = 
        (event.entityId || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (event.decision || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (event.rationale || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (event.caseId || '').toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesActor = actorFilter === 'All' || event.actorLabel === actorFilter || event.actor === actorFilter;
      const matchesOutcome = outcomeFilter === 'All' || (event.outcome || '').toLowerCase() === outcomeFilter.toLowerCase();

      return matchesSearch && matchesActor && matchesOutcome;
    }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [auditEventsList, searchTerm, actorFilter, outcomeFilter]);

  const getActorIcon = (actor: string) => {
    if (actor === 'ai_agent' || actor === 'AI Agent') return <Bot className="h-4 w-4 text-primary" />;
    if (actor === 'compliance_engine' || actor === 'Compliance Engine') return <Shield className="h-4 w-4 text-emerald-500" />;
    return <History className="h-4 w-4 text-muted-foreground" />;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return (
      <div className="font-mono text-xs text-foreground flex flex-col">
        <span>{date.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
        <span className="text-muted-foreground text-[10px]">{date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
      </div>
    );
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto h-[calc(100vh-5rem)] flex flex-col space-y-8">
      <div className="flex-shrink-0">
        <div className="flex items-center gap-2 mb-2">
          <span className={cn(
            "px-2.5 py-0.5 rounded-full text-xs font-semibold border",
            !isLive || !verificationResult ? "bg-muted text-muted-foreground" : verificationResult.valid
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
              : "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20"
          )}>
            {!isLive ? 'Simulated audit events' : failed ? 'Audit records unavailable' : !verificationResult ? 'Verification unavailable' : verificationResult.valid
              ? `Cryptographic Hash-Chain Valid (${verificationResult?.recordsChecked ?? filteredEvents.length} records verified)`
              : `Verification failed · ${verificationResult?.reason || 'Hash mismatch'}`}
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground mt-1 flex items-center gap-2">
          <History className="h-7 w-7 text-primary" />
          <span>Audit Trail</span>
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-500 inline" />
          <span>Every financial decision, compliance gate evaluation, and execution event is cryptographically traceable.</span>
        </p>
      </div>

      <div className="bg-card rounded-lg border border-border flex flex-col flex-1 min-h-0 overflow-hidden">
        {/* Filters */}
        <div className="p-4 border-b border-border bg-muted/20 flex flex-col md:flex-row gap-3 flex-shrink-0">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by case, entity, decision, rationale..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 border border-border bg-background rounded-lg text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="flex gap-2">
            <select
              value={actorFilter}
              onChange={(e) => setActorFilter(e.target.value)}
              className="px-3 py-1.5 border border-border bg-background rounded-lg text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="All">All Actors</option>
              <option value="AI Agent">AI Agent</option>
              <option value="Compliance Engine">Compliance Engine</option>
              <option value="System">System</option>
            </select>

            <select
              value={outcomeFilter}
              onChange={(e) => setOutcomeFilter(e.target.value)}
              className="px-3 py-1.5 border border-border bg-background rounded-lg text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="All">All Outcomes</option>
              <option value="Approved">Approved</option>
              <option value="Blocked">Blocked</option>
              <option value="Recovered">Recovered</option>
            </select>
          </div>
        </div>

        {/* Audit Table */}
        <div className="flex-1 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/40 sticky top-0 border-b border-border text-muted-foreground uppercase text-[10px] font-semibold tracking-wider">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Case ID</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Decision / Action</th>
                <th className="px-4 py-3">Rationale</th>
                <th className="px-4 py-3">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredEvents.map((evt) => (
                <React.Fragment key={evt.id}>
                  <tr
                    onClick={() => setExpandedRow(expandedRow === evt.id ? null : evt.id)}
                    className="hover:bg-muted/30 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 whitespace-nowrap">{formatDate(evt.timestamp)}</td>
                    <td className="px-4 py-3 font-mono font-medium text-primary">{evt.caseId}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 font-medium text-foreground">
                        {getActorIcon(evt.actor)}
                        <span>{evt.actorLabel}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-medium text-foreground">{evt.decision}</td>
                    <td className="px-4 py-3 text-muted-foreground line-clamp-1">{evt.rationale}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge status={evt.outcome?.toLowerCase() || 'approved'} size="sm" />
                    </td>
                  </tr>

                  {expandedRow === evt.id && (
                    <tr className="bg-muted/20">
                      <td colSpan={6} className="px-6 py-4 border-y border-border">
                        <div className="space-y-2 text-xs">
                          <div className="flex flex-col gap-1">
                            <span className="font-semibold text-muted-foreground uppercase text-[10px]">Full Audit Rationale:</span>
                            <p className="text-foreground bg-card p-3 rounded-lg border border-border">{evt.rationale}</p>
                          </div>
                          {evt.previousHash && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-2 font-mono text-[11px]">
                              <div className="bg-card p-2 rounded-lg border border-border">
                                <span className="text-muted-foreground text-[10px] block">Previous Block Hash:</span>
                                <span className="text-foreground truncate block">{evt.previousHash}</span>
                              </div>
                              <div className="bg-card p-2 rounded-lg border border-border">
                                <span className="text-muted-foreground text-[10px] block">Signature Hash (SHA-256):</span>
                                <span className="text-primary truncate block">{evt.signatureHash}</span>
                              </div>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

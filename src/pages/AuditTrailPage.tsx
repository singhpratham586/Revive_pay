import React, { useState, useMemo } from 'react';
import { Search, History, User, Bot, Shield, FileCheck, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { generateMockData } from '@/data/mockData';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { AuditEvent } from '@/types';

export default function AuditTrailPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [actorFilter, setActorFilter] = useState('All');
  const [outcomeFilter, setOutcomeFilter] = useState('All');
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  const mockData = useMemo(() => generateMockData(), []);

  const filteredEvents = useMemo(() => {
    return mockData.auditEvents.filter(event => {
      const matchesSearch = 
        event.entityId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.decision.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.rationale.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.caseId.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesActor = actorFilter === 'All' || event.actorLabel === actorFilter || event.actor === actorFilter;
      const matchesOutcome = outcomeFilter === 'All' || event.outcome.toLowerCase() === outcomeFilter.toLowerCase();

      return matchesSearch && matchesActor && matchesOutcome;
    }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [mockData.auditEvents, searchTerm, actorFilter, outcomeFilter]);

  const getActorIcon = (actor: string) => {
    if (actor === 'ai_agent' || actor === 'AI Agent') return <Bot className="h-4 w-4 text-indigo-500" />;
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
    <div className="p-4 sm:p-6 max-w-7xl mx-auto h-[calc(100vh-5rem)] flex flex-col">
      <div className="mb-5 flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            Immutable Audit Trail
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground mt-1 flex items-center gap-2">
          <History className="h-7 w-7 text-indigo-600 dark:text-indigo-400" />
          <span>Audit Trail</span>
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-500 inline" />
          <span>Every financial decision, compliance gate evaluation, and execution event is cryptographically traceable.</span>
        </p>
      </div>

      <div className="bg-card rounded-xl shadow-sm border border-border flex flex-col flex-1 min-h-0 overflow-hidden">
        {/* Filters */}
        <div className="p-4 border-b border-border bg-muted/20 flex flex-col md:flex-row gap-3 flex-shrink-0">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by case, entity, decision, rationale..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 border border-border bg-background rounded-lg text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          
          <div className="flex gap-2">
            <div className="flex items-center gap-2 bg-background border border-border rounded-lg px-2.5 py-1">
              <span className="text-xs text-muted-foreground font-medium">Actor:</span>
              <select 
                className="text-xs bg-transparent border-none focus:outline-none text-foreground font-medium cursor-pointer"
                value={actorFilter}
                onChange={(e) => setActorFilter(e.target.value)}
              >
                <option value="All" className="bg-card text-foreground">All Actors</option>
                <option value="AI Agent" className="bg-card text-foreground">AI Agent</option>
                <option value="Compliance Engine" className="bg-card text-foreground">Compliance Engine</option>
                <option value="System" className="bg-card text-foreground">System</option>
              </select>
            </div>
            
            <div className="flex items-center gap-2 bg-background border border-border rounded-lg px-2.5 py-1">
              <span className="text-xs text-muted-foreground font-medium">Outcome:</span>
              <select 
                className="text-xs bg-transparent border-none focus:outline-none text-foreground font-medium cursor-pointer"
                value={outcomeFilter}
                onChange={(e) => setOutcomeFilter(e.target.value)}
              >
                <option value="All" className="bg-card text-foreground">All Outcomes</option>
                <option value="Scheduled" className="bg-card text-foreground">Scheduled</option>
                <option value="Approved" className="bg-card text-foreground">Approved</option>
                <option value="Blocked" className="bg-card text-foreground">Blocked</option>
                <option value="Escalated" className="bg-card text-foreground">Escalated</option>
                <option value="Recovered" className="bg-card text-foreground">Recovered</option>
              </select>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-auto flex-1">
          <table className="w-full text-xs text-left">
            <thead className="text-[11px] text-muted-foreground uppercase bg-muted/40 border-b border-border sticky top-0 z-10">
              <tr>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">Timestamp</th>
                <th className="px-4 py-3 font-semibold">Actor & Entity</th>
                <th className="px-4 py-3 font-semibold">Decision & Rationale</th>
                <th className="px-4 py-3 font-semibold">Rule Applied</th>
                <th className="px-4 py-3 font-semibold text-right">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredEvents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                    No audit events found matching criteria.
                  </td>
                </tr>
              ) : (
                filteredEvents.map((event) => (
                  <React.Fragment key={event.id}>
                    <tr 
                      onClick={() => setExpandedRow(expandedRow === event.id ? null : event.id)}
                      className={cn(
                        "hover:bg-muted/30 cursor-pointer transition-colors",
                        expandedRow === event.id ? "bg-indigo-500/10" : ""
                      )}
                    >
                      <td className="px-4 py-3 align-top whitespace-nowrap">
                        {formatDate(event.timestamp)}
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="flex items-center gap-1.5 font-semibold text-foreground">
                          {getActorIcon(event.actor)}
                          <span>{event.actorLabel || event.actor}</span>
                        </div>
                        <div className="text-muted-foreground text-[10px] mt-0.5 font-mono">{event.entityId} ({event.caseId})</div>
                      </td>
                      <td className="px-4 py-3 align-top max-w-[280px]">
                        <div className="font-semibold text-foreground truncate" title={event.decision}>{event.decision}</div>
                        <div className="text-muted-foreground text-[11px] mt-0.5 truncate" title={event.rationale}>{event.rationale}</div>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground bg-muted/40 px-2 py-0.5 rounded border border-border font-mono">
                          <Shield className="h-3 w-3 text-muted-foreground" />
                          <span>{event.complianceRule}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3 align-top text-right">
                        <StatusBadge status={event.action.toLowerCase() === 'blocked' ? 'blocked' : 'approved'} size="sm" />
                      </td>
                    </tr>
                    {expandedRow === event.id && (
                      <tr>
                        <td colSpan={5} className="p-0 border-b border-border">
                          <div className="bg-muted/20 px-5 py-4 text-xs animate-in slide-in-from-top-2 duration-200 space-y-3">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                               <div className="space-y-2">
                                  <div>
                                    <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Full Decision Record</span>
                                    <p className="text-foreground font-semibold text-xs mt-0.5">{event.decision}</p>
                                  </div>
                                  <div>
                                    <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Detailed Rationale</span>
                                    <p className="text-foreground p-2.5 bg-background border border-border rounded-lg mt-0.5">{event.rationale}</p>
                                  </div>
                               </div>
                               <div className="space-y-2">
                                  <div className="flex justify-between items-start p-2.5 bg-background border border-border rounded-lg">
                                      <div>
                                         <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Event ID</span>
                                         <p className="font-mono text-indigo-600 dark:text-indigo-400 font-bold text-xs">{event.id}</p>
                                      </div>
                                      <div className="text-right">
                                         <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Action Result</span>
                                         <div className="mt-0.5"><StatusBadge status={event.action.toLowerCase() === 'blocked' ? 'blocked' : 'approved'} size="sm" /></div>
                                      </div>
                                  </div>
                                  <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 rounded-lg flex gap-2 items-start">
                                      <Shield className="h-4 w-4 text-indigo-500 flex-shrink-0 mt-0.5" />
                                      <div>
                                         <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">Compliance Gate Rule</span>
                                         <p className="text-foreground text-xs font-semibold">{event.complianceRule}</p>
                                      </div>
                                  </div>
                               </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

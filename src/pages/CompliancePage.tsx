import React, { useState, useEffect, useMemo } from 'react';
import { ShieldCheck, ShieldAlert, Activity, CheckCircle, FileText, ArrowRight, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { generateMockData } from '@/data/mockData';
import { dataSource } from '@/services/data-source/dataSource';
import { useDataSource } from '@/hooks/useDataSource';
import { KpiCard } from '@/components/shared/KpiCard';
import { StatusBadge } from '@/components/shared/StatusBadge';

export default function CompliancePage() {
  const { isLive } = useDataSource();
  const mockData = useMemo(() => generateMockData(), []);
  const [expandedRule, setExpandedRule] = useState<string | null>(null);
  const [rules, setRules] = useState<any[]>(isLive ? [] : mockData.complianceRules);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let isMounted = true;
    dataSource.getPolicyRules().then((res) => {
      if (isMounted && res && res.length > 0) {
        setRules(res);
      }
    }).catch(() => { if (isMounted) setFailed(true); });

    return () => {
      isMounted = false;
    };
  }, [isLive]);

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-8 animate-fade-in">
      {/* Banner */}
      <div className="bg-card rounded-lg p-5 sm:p-6 border border-border flex items-center gap-4 text-foreground">
        <div className="bg-primary/10 p-3 rounded-full flex-shrink-0">
          <ShieldCheck className="h-8 w-8 text-primary" />
        </div>
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className={cn(
              "px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider",
              isLive ? "bg-primary/10 text-primary" : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
            )}>
              {isLive ? 'Live Policy Guard Service' : 'Simulator Mode'}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Compliance Center</h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-0.5 font-medium">AI decisions cannot bypass the Compliance Engine.</p>
        </div>
      </div>

      {failed && <p role="alert">Unable to load policy rules. Check the connection and your access.</p>}
      {!isLive && (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KpiCard
          title="Compliance Violations"
          value="0"
          icon={ShieldAlert}
          variant="success"
          description="0 unauthorized debits"
        />
        <KpiCard
          title="Blocked Actions"
          value="27"
          icon={XCircle}
          variant="danger"
          description="Enforced by rules"
        />
        <KpiCard
          title="Approved Actions"
          value="393"
          icon={CheckCircle}
          variant="success"
          description="Authorized & valid"
        />
        <KpiCard
          title="Human Reviews"
          value="40"
          icon={Activity}
          description="Policy limit escalations"
        />
      </div>

      )}
      {/* Architecture Vis */}
      <div className="bg-card p-5 sm:p-6 rounded-lg border border-border">
        <h2 className="text-sm font-semibold text-foreground mb-4">Financial Control Architecture</h2>
        <div className="flex flex-col md:flex-row items-center justify-center gap-4 py-2">
          <div className="bg-primary/10 border border-primary/20 p-4 rounded-lg flex flex-col items-center w-48">
            <Activity className="h-6 w-6 text-primary mb-2" />
            <span className="font-semibold text-foreground text-center text-sm">1. AI Decision<br/>Agent</span>
          </div>
          
          <ArrowRight className="h-5 w-5 text-muted-foreground hidden md:block" />
          <div className="h-5 w-px bg-border md:hidden block" />

          <div className="bg-card border border-border p-4 rounded-lg flex flex-col items-center w-56 relative overflow-hidden group">
            <ShieldCheck className="h-7 w-7 text-primary mb-2 relative z-10" />
            <span className="font-bold text-foreground text-center text-sm relative z-10">2. COMPLIANCE GATE</span>
            <span className="text-[10px] text-muted-foreground mt-0.5 relative z-10 font-mono">Deterministic Rules</span>
          </div>

          <ArrowRight className="h-5 w-5 text-muted-foreground hidden md:block" />
          <div className="h-5 w-px bg-border md:hidden block" />

          <div className="flex flex-col gap-2.5 w-48">
             <div className="bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-lg flex items-center justify-center gap-2">
               <CheckCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
               <span className="font-semibold text-emerald-700 dark:text-emerald-400 text-xs">Action Allowed</span>
             </div>
             <div className="bg-destructive/10 border border-destructive/20 p-2.5 rounded-lg flex items-center justify-center gap-2">
               <XCircle className="h-4 w-4 text-destructive" />
               <span className="font-semibold text-destructive text-xs">Action Blocked</span>
             </div>
          </div>
        </div>
      </div>

      {/* Rules Table */}
      <div className="bg-card rounded-lg border border-border overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-border bg-muted/20 flex justify-between items-center">
          <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <span>Active Financial & Statutory Policies</span>
          </h2>
        </div>
        
        <div className="divide-y divide-border">
          {rules.map((rule) => (
            <div key={rule.id} className="flex flex-col">
              <div 
                className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-muted/50 cursor-pointer transition-colors"
                onClick={() => setExpandedRule(expandedRule === rule.id ? null : rule.id)}
              >
                <div className="flex items-center gap-3 flex-1">
                  <div className="bg-muted p-2 rounded-lg">
                    <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm text-foreground">{rule.name}</h3>
                    <p className="text-xs text-muted-foreground line-clamp-1">{rule.description}</p>
                  </div>
                </div>
                
                <div className="flex flex-wrap items-center gap-3 text-xs flex-shrink-0">
                  <StatusBadge status={rule.status || (rule.isActive ? 'active' : 'inactive')} size="sm" />
                  <span className="bg-muted text-muted-foreground px-2.5 py-0.5 rounded-md text-[11px] font-medium border border-border">
                    {rule.enforcement || rule.enforcementMode || 'AUTOMATIC'}
                  </span>
                  <div className="flex items-center gap-1.5 text-muted-foreground bg-muted/50 px-2 py-1 rounded border border-border">
                    <span className="font-bold text-destructive">{rule.actionsBlockedToday || rule.actionsBlockedCount || 0}</span>
                    <span className="text-[11px]">{isLive ? 'blocked' : 'blocked today'}</span>
                  </div>
                </div>
              </div>
              
              {expandedRule === rule.id && (
                <div className="p-4 bg-muted/20 border-t border-border text-xs animate-in slide-in-from-top-2 duration-200">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="col-span-2 space-y-3">
                      <div>
                        <span className="block text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Description</span>
                        <p className="text-foreground">{rule.description}</p>
                      </div>
                      <div>
                        <span className="block text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Threshold Parameter</span>
                        <p className="text-foreground font-semibold font-mono">{rule.threshold || rule.thresholdValue}</p>
                      </div>
                    </div>
                    
                    <div className="bg-card p-4 rounded-lg border border-border space-y-3">
                      <div>
                        <span className="block text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Enforcement Mode</span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                          <span className="font-semibold text-foreground uppercase text-xs">{rule.enforcement || rule.enforcementMode}</span>
                        </div>
                      </div>
                      <div>
                        <span className="block text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">{isLive ? 'Actions blocked' : 'Violations Blocked Today'}</span>
                        <div className="text-2xl font-bold text-destructive">{rule.actionsBlockedToday || rule.actionsBlockedCount || 0}</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

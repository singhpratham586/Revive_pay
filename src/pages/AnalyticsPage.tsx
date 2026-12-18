import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useDataSource } from '@/hooks/useDataSource';
import { dataSource } from '@/services/data-source/dataSource';
import { dailyTotals, summarize, type CaseRow } from '@/services/data-source/portfolio';
import type { DashboardOverviewData } from '@/services/data-source/types';
import { PAYMENT_METHOD_LABELS, RECOVERY_ACTION_LABELS, STATUS_LABELS } from '@/lib/constants';
import { formatCurrencyFull } from '@/lib/utils';
import { AgentHealthPanel } from '@/components/dashboard/AgentHealthPanel';

function Comparison({ title, rows, group, distribution }: {
  title: string;
  distribution?: boolean;
  rows: CaseRow[];
  group: (row: CaseRow) => string;
}) {
  const buckets = new Map<string, CaseRow[]>();
  for (const row of rows) {
    const key = group(row);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(row);
  }
  return (
    <section className="panel">
      <div className="panel-title"><h2>{title}</h2></div>
      {[...buckets].sort((a,b) => b[1].length - a[1].length).map(([name, items]) => {
        const {rate, recovered, settled} = summarize(items);
        return (
          <div className="mt-5 text-sm" key={name}>
            <div className="flex justify-between gap-3 font-medium">
              <span className="break-words min-w-0">{name}</span><span>{distribution ? +(items.length * 100 / rows.length).toFixed(1) : rate}%</span>
            </div>
            <div className="my-2 rounded-full h-2 bg-muted"><div className="bg-primary rounded-full h-full" style={{width: (distribution ? items.length * 100 / rows.length : rate) + '%'}} /></div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{distribution ? items.length + ' cases' : settled + ' of ' + items.length + ' recovered'}</span><span>{formatCurrencyFull(distribution ? items.reduce((sum,c) => sum + c.amount,0) : recovered)}</span>
            </div>
          </div>
        );
      })}
    </section>
  );
}

export default function AnalyticsPage() {
  const { isLive, rows, error } = useDataSource();
  const [failed, setFailed] = useState(false);
  const [overview, setOverview] = useState<DashboardOverviewData | null>(null);

  useEffect(() => {
    let active = true;
    dataSource.getDashboardOverview().then(data => {
      if (active) setOverview(data);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [isLive]);

  if (failed) return <p role="alert">Analytics unavailable. Check your connection and sign-in.</p>;
  if (!overview) return <p role="status">Loading analytics…</p>;
  const metrics = [
    ['Recovered', overview.revenueRecoveredFormatted],
    ['At risk', overview.revenueAtRiskFormatted],
    ['Recovery rate', overview.recoveryRate + '%'],
    ['Active cases', overview.activeRecoveryCases],
    ['Escalations', overview.humanEscalations],
  ];

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-semibold">Recovery analytics</h1>
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
        {metrics.map(([name,value]) => <div className="panel" key={name}>
          <p className="text-sm text-muted-foreground">{name}</p>
          <strong className="block text-xl mt-2 font-semibold tracking-tight">{value}</strong>
        </div>)}
      </div>
      {error && <p role="alert">Case breakdowns unavailable.</p>}
      {rows.length > 0 && <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="panel lg:col-span-2">
          <div className="panel-title">
            <h2>Last seven days</h2>
            <Link to="/cases" className="go" aria-label="View cases"><ArrowUpRight size={18} /></Link>
          </div>
          <div className="legend"><span><i />Recovered</span><span><i />At risk</span></div>
          <div className="h-60 pt-5">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyTotals(rows,7)} margin={{top:5, right:10, left:0,bottom:0}}>
                <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="var(--line)" />
                <XAxis dataKey="date" stroke="var(--sub)" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--sub)" fontSize={11} tickFormatter={formatCurrencyFull} width={64} tickLine={false} axisLine={false} />
                <Tooltip formatter={(value: number) => formatCurrencyFull(value)}
                  contentStyle={{ backgroundColor:'var(--paper)', borderRadius:'12px', border:'1px solid var(--line)' }} />
                <Area type="monotone" dataKey="atRisk" name="At risk" stroke="var(--sand)" strokeDasharray="4 4" strokeWidth={2} fill="transparent" />
                <Area type="monotone" dataKey="recovered" name="Recovered" stroke="var(--ink)" fill="var(--ink)" fillOpacity={.13} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
        <Comparison title="Recovery by failure reason" rows={rows} group={row => row.reason} />
        <Comparison title="Cases by status" rows={rows} distribution group={row => STATUS_LABELS[row.status] ?? row.status} />
        {!isLive && <>
          <Comparison title="Recovery by payment method" rows={rows} group={row => PAYMENT_METHOD_LABELS[row.sample!.paymentMethod]} />
          <Comparison title="Recovery by recommendation" rows={rows} group={row => RECOVERY_ACTION_LABELS[row.sample!.aiRecommendation]} />
          <section className="panel lg:col-span-2">
            <details><summary className="cursor-pointer font-medium mb-2">Simulated service health</summary>
              <AgentHealthPanel items={overview.agentHealth} casesProcessing={overview.activeRecoveryCases} />
            </details>
          </section>
        </>}
      </div>}
    </div>
  );
}

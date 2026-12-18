import { ArrowUpRight, Banknote, CircleAlert, Layers3, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatCurrencyFull } from '@/lib/utils';
import type { dailyTotals, summarize } from '@/services/data-source/portfolio';
import { curve } from './RevenueChart';

type Totals = ReturnType<typeof summarize>;

function Ribbon() {
  return <svg viewBox="0 0 320 160" preserveAspectRatio="none" className="ribbon" aria-hidden="true">
    {Array.from({ length: 45 }, (_, i) => (
      <path key={i} d={`M${-30+i*3} ${150+i*2} C140 ${60+i*3} ${196+i} ${244-i*3} 244 ${75+i*2} S${381-i} ${-34+i*2} 380 -66`} />
    ))}
  </svg>;
}

function Mini({ series, bars }: { series: number[]; bars: boolean }) {
  const max = Math.max(...series, 1);
  const path = curve(series, max, 88, 38);
  return (
    <svg viewBox="-2 -3 92 44" aria-hidden="true" className="mini">
      {bars ? series.map((value,i) => (
        <g key={i}>
          <rect x={i*12} y={0} rx={3} width={6} height={38} fill="currentColor" opacity=".12" />
          <rect x={i*12} y={38 - value*38/max} rx={3} width={6} height={value*38/max} fill="currentColor" />
        </g>
      )) : <path d={path} fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />}
    </svg>
  );
}

export function OverviewMetrics({ totals: t, days }: { totals: Totals; days: ReturnType<typeof dailyTotals> }) {
  const week = days.slice(-7);
  const count = (n: number) => n === 1 ? '1 payment' : n + ' payments';
  const tiles = [
    { icon: Banknote, label: 'Revenue recovered', value: formatCurrencyFull(t.recovered), caption: count(t.settled), to: 'recovered' },
    { icon: CircleAlert, label: 'Revenue at risk', value: formatCurrencyFull(t.atRisk), caption: count(t.total - t.settled), to: 'unsettled', series: week.map(d => d.atRisk) },
    { icon: Layers3, label: 'Active cases', value: t.active, caption: 'In progress', to: 'active', series: week.map(d => d.active) },
    { icon: UsersRound, label: 'Escalations', value: t.escalated, caption: 'For review', to: 'escalated', series: week.map(d => d.escalated) },
  ];
  return (
    <div className="metrics">
      {tiles.map(({ icon: Icon, label, value, caption, to, series }) => (
        <Link className={'panel metric ' + to} key={to} to={'/cases?status=' + to}>
          {to === 'recovered' && <Ribbon />}
          <h2><span><Icon size={18} /></span>{label}</h2>
          <strong>{value}</strong>
          <small>{caption}</small>
          {series && <Mini series={series} bars={to === 'active'} />}
        </Link>
      ))}
    </div>
  );
}

export function RecoveryRate({ totals }: { totals: Totals }) {
  const angle = Math.PI * totals.rate / 100;
  return (
    <section className="panel rate">
      <div className="panel-title">
        <h2>Recovery rate</h2>
        <Link aria-label="View analytics" to="/analytics" className="go"><ArrowUpRight size={18} /></Link>
      </div>
      <div className="gauge">
        <svg viewBox="0 0 260 144" aria-hidden="true">
          <defs>
            <linearGradient id="gauge-color">
              <stop stopColor="#a2c4b5" /><stop offset="1" stopColor="var(--ink)" />
            </linearGradient>
          </defs>
          <path d="M19 130 A111 111 0 0 1 241 130" stroke="hsl(var(--muted))" strokeWidth="31" fill="none" />
          <path d="M19 130 A111 111 0 0 1 241 130" pathLength="100" strokeDasharray={totals.rate + ' 100'}
            stroke="url(#gauge-color)" strokeWidth="31" fill="none" />
          {Array.from({length: 41}, (_,i) => <path key={i} transform={'rotate('+i*4.5+' 130 130)'}
            d={i % 5 === 0 ? 'M37 130h7' : 'M37 130h3'} stroke="currentColor" opacity=".32" />)}
          <line x1={130 - Math.cos(angle)*86} x2={130 - Math.cos(angle)*129}
            y1={130 - Math.sin(angle)*86} y2={130 - Math.sin(angle)*129} stroke="currentColor" strokeWidth={3.2} strokeLinecap="round" />
        </svg>
        <strong>{totals.total ? totals.rate + '%' : '—'}</strong>
      </div>
      <div className="rate-bottom">
        <div><span>Recovered</span><b>{totals.settled}</b></div>
        <div><span>Total cases</span><b>{totals.total}</b></div>
      </div>
    </section>
  );
}

export function FailureList({ totals }: { totals: Totals }) {
  const top = totals.failures.slice(0, 3);
  const other = totals.total - top.reduce((sum, [, n]) => sum + n, 0);
  if (other) top.push(['Other', other]);
  return (
    <section className="panel reasons">
      <div className="panel-title"><h2>Failure reasons</h2><Link aria-label="Explore cases" className="go" to="/cases"><ArrowUpRight size={18} /></Link></div>
      {!top.length && <p className="text-sm my-6">No failures recorded.</p>}
      <div className="distribution" aria-hidden="true">
        {top.map(([reason, n]) => <i key={reason} style={{ flex: n }} />)}
      </div>
      <ul>{top.map(([reason, n]) => (
        <li key={reason}><i /><span>{reason}</span><b>{+(100*n/totals.total).toFixed(1)}%</b></li>
      ))}</ul>
    </section>
  );
}

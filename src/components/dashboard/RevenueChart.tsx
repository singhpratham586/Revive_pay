import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { formatCurrencyFull } from '@/lib/utils';
import type { dailyTotals } from '@/services/data-source/portfolio';

type Days = ReturnType<typeof dailyTotals>;
const measures = ['recovered', 'atRisk'] as const;

// Horizontal tangents at the samples keep the curve inside the reported range.
export function curve(values: number[], max: number, width: number, height: number) {
  const step = width / Math.max(1, values.length - 1);
  const y = (i: number) => height - height * values[i] / max;
  let path = 'M 0 ' + y(0);
  for (let i = 1; i < values.length; i++) {
    const x = i * step;
    path += ' C ' + [x - step * .55, y(i - 1), x - step * .45, y(i), x, y(i)].join(' ');
  }
  return path;
}

function groupDays(days: Days, period: number) {
  const size = period === 30 ? 3 : 1;
  const points = [];
  for (let start = days.length - period; start < days.length; start += size) {
    const group = days.slice(start, start + size);
    points.push({
      date: group[0].date, range: size === 1 ? group[0].date : group[0].date + ' – ' + group[size - 1].date,
      recovered: group.reduce((sum, d) => sum + d.recovered, 0),
      atRisk: group.reduce((sum, d) => sum + d.atRisk, 0),
    });
  }
  return points;
}

function axisStep(max: number) {
  const unit = 10 ** Math.floor(Math.log10(Math.max(1, max) / 4));
  return ([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(n => n * unit * 4 >= max) ?? 10) * unit;
}

export function RevenueChart({ days }: { days: Days }) {
  const [period, setPeriod] = useState(30);
  const [active, setActive] = useState<number | null>(null);
  const points = groupDays(days, period);
  const step = axisStep(Math.max(...points.flatMap(p => [p.recovered, p.atRisk])));
  const top = step * 4;
  const pos = (i: number) => 100 * i / (points.length - 1) + '%';
  const tick = (n: number) => '₹' + (n >= 1000 ? +(n / 1000).toFixed(2) + 'k' : +n.toFixed(2));
  const current = active === null ? null : points[active];

  return (
    <section className="panel trend">
      <div className="panel-title">
        <h2>Revenue trends</h2>
        <label className="range-select">
          <select aria-label="Revenue chart period" value={period} onChange={e => {setPeriod(+e.target.value); setActive(null);}}>
            {[7, 14, 30].map(d => <option key={d} value={d}>Last {d} days</option>)}
          </select>
          <ChevronDown size={14} />
        </label>
      </div>
      <div className="legend">
        <span><i />Recovered</span><span><i />At risk</span>
        {period === 30 && <small>3-day totals</small>}
      </div>
      <div className={period === 7 ? "plot short-period" : "plot"} role="group" aria-label="Revenue by date" onMouseLeave={() => setActive(null)}>
        {[0,1,2,3,4].map(i => <div className="grid-rule" key={i} style={{ bottom: i*25 + '%' }}><span>{tick(step*i)}</span></div>)}
        <svg viewBox="0 0 600 190" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="wash" x2="0" y2="1">
              <stop stopColor="var(--ink)" stopOpacity=".22" />
              <stop offset="1" stopColor="var(--ink)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {measures.map(key => {
            const path = curve(points.map(p => p[key]), top, 600, 190);
            return <g key={key}>
              {key === 'recovered' && <path d={path + ' L600 190 H0 Z'} fill="url(#wash)" />}
              <path d={path} fill="none" stroke={key === 'recovered' ? 'var(--ink)' : 'var(--sand)'}
                strokeWidth={key === 'recovered' ? 2.7 : 2.1} vectorEffect="non-scaling-stroke"
                strokeDasharray={key === 'atRisk' ? '5 5' : undefined} strokeLinecap="round" />
            </g>;
          })}
        </svg>
        {points.map((p,i) => <div key={i} className="datum" style={{ left: pos(i), width: 100/(points.length-1) + '%' }}>
          <button onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setActive(i)}
            onKeyDown={e => { if (e.key === 'Escape') setActive(null); }} onBlur={() => setActive(null)}
            aria-label={p.range + ', recovered ' + formatCurrencyFull(p.recovered) + ', at risk ' + formatCurrencyFull(p.atRisk)} />
          {(i === points.length - 1 || (i % (period === 7 ? 1 : 2) === 0 && i < points.length - 2)) &&
            <small>{i === points.length - 1 ? days[days.length - 1].date : p.date}</small>}
        </div>)}
        {current && active !== null && <div className="plot-focus" style={{ left: pos(active) }}>
          {measures.map(key => <i key={key} style={{ bottom: current[key] / top * 100 + '%' }} />)}
          <div className="plot-tip" style={active >= points.length/2 ? {right: 10} : {left: 10}}>
            <strong>{current.range}</strong>
            <span>Recovered <b>{formatCurrencyFull(current.recovered)}</b></span>
            <span>At risk <b>{formatCurrencyFull(current.atRisk)}</b></span>
          </div>
        </div>}
      </div>
    </section>
  );
}

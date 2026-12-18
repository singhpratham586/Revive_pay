import { Link, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { STATUS_LABELS, RECOVERY_ACTION_LABELS } from '@/lib/constants';
import { formatCurrencyFull } from '@/lib/utils';
import type { CaseRow } from '@/services/data-source/portfolio';
import { useDataSource } from '@/hooks/useDataSource';

export type SortField = 'date' | 'id' | 'amount' | 'confidence';

export function CaseStatus({ status }: { status: string }) {
  return <span className={'case-status ' + status}><i />{STATUS_LABELS[status] ?? status}</span>;
}

interface Props {
  rows: CaseRow[];
  compact?: boolean;
  sort?: { field: SortField; asc: boolean };
  onSort?: (key: SortField) => void;
}

export function CaseTable({ rows, compact, sort, onSort }: Props) {
  const { isLive } = useDataSource();
  const [params] = useSearchParams();

  function heading(label: string, field: SortField) {
    const Icon = sort?.field === field ? (sort.asc ? ArrowUp : ArrowDown) : ChevronsUpDown;
    return <th>{onSort ? <button onClick={() => onSort(field)}>{label}<Icon size={13} /></button> : label}</th>;
  }

  if (!rows.length) return <p className="text-sm text-muted-foreground p-6">No matching cases.</p>;
  return (
    <div className="table-scroll">
      <table className={compact ? 'cases compact' : 'cases'}>
        <thead><tr>
          {!compact && heading('Case ID', 'id')}
          {(!isLive || compact) && <th>{isLive ? 'Case ID' : 'Customer'}</th>}
          {heading('Amount', 'amount')}
          <th className="reason">Failure reason</th>
          {!compact && !isLive && <>
            {heading('Confidence', 'confidence')}<th>Recommendation</th><th>Compliance</th>
          </>}
          {!compact && heading('Detected', 'date')}
          <th>Status</th>
        </tr></thead>
        <tbody>
          {rows.map((row, i) => {
            const query = new URLSearchParams(compact ? undefined : params);
            query.set('case', row.id);
            const to = '/cases?' + query;
            return (
              <tr key={row.id}>
                {!compact && <td><Link className="case-link" to={to}>{row.id}</Link></td>}
                {(!isLive || compact) && <td>
                  <Link to={to} className="customer" tabIndex={compact ? 0 : -1}>
                    {!isLive && <span aria-hidden="true" className={'initials tint-' + i % 4}>
                      {row.name.split(' ').map(w => w[0]).slice(0, 2).join('')}
                    </span>}
                    <span>{row.name}{!compact && <small className="block text-muted-foreground">{row.plan}</small>}</span>
                  </Link>
                </td>}
                <td>{formatCurrencyFull(row.amount)}</td>
                <td className="reason">{row.reason}</td>
                {!compact && !isLive && <>
                  <td>{row.sample?.aiConfidence}%</td>
                  <td>{row.sample && RECOVERY_ACTION_LABELS[row.sample.aiRecommendation]}</td>
                  <td>{row.sample?.complianceResult}</td>
                </>}
                {!compact && <td>{new Date(row.date).toLocaleDateString('en-GB',{day: 'numeric', month: 'short'})}</td>}
                <td><CaseStatus status={row.status} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

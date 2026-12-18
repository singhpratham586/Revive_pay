import { useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { CaseTable, CaseStatus, SortField } from '@/components/cases/CaseTable';
import { ComplianceGate } from '@/components/compliance/ComplianceGate';
import { CaseTimeline } from '@/components/cases/CaseTimeline';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useDataSource } from '@/hooks/useDataSource';
import { formatCurrencyFull } from '@/lib/utils';
import { STATUS_LABELS, STAGE_LABELS, RECOVERY_ACTION_LABELS } from '@/lib/constants';
import type { CaseRow } from '@/services/data-source/portfolio';

function CaseDetails({ row, close }: { row: CaseRow; close: () => void }) {
  const c = row.sample;
  const facts = [
    ['Amount', formatCurrencyFull(row.amount)],
    ['Detected', new Date(row.date).toLocaleString('en-IN')],
    ['Failure reason', row.reason],
    ['Stage', STAGE_LABELS[row.stage] || row.stage.replace(/_/g, ' ')],
    ['Payment ID', row.paymentId],
    ['Plan', row.plan],
    ['Recommendation', c && RECOVERY_ACTION_LABELS[c.aiRecommendation]],
  ];
  return (
    <Dialog open onOpenChange={open => { if (!open) close(); }}>
      <DialogContent className="modal details">
        <DialogTitle className="pr-6 break-words">{row.name}</DialogTitle>
        <DialogDescription>{row.id}</DialogDescription>
        <CaseStatus status={row.status} />
        <dl>{facts.map(([key, value]) => value && <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
        {c && <>
          <h3>Compliance check</h3>
          <ComplianceGate recommendation={c.aiRecommendation} result={c.complianceResult}
            rulesChecked={c.complianceRulesChecked} reason={c.complianceReason} />
          <h3>Case history</h3>
          <CaseTimeline events={c.timeline} />
        </>}
      </DialogContent>
    </Dialog>
  );
}

const PAGE_SIZE = 25;
const filters: Record<string, string> = { all: 'All cases', active: 'Active', unsettled: 'Unrecovered', ...STATUS_LABELS };

export function RecoveryCasesPage() {
  const { rows } = useDataSource();
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const status = params.get('status') ?? 'all';
  const selected = rows.find(c => c.id === params.get('case'));
  const [sort, setSort] = useState<{ field: SortField; asc: boolean }>({ field: 'date', asc: false });

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (!value) next.delete(key);
    else next.set(key, value);
    if (key !== 'case' && key !== 'page') next.delete('page');
    setParams(next, { replace: true });
  }

  const result = rows.filter(row => {
    if (status === 'active') {
      if (['recovered', 'stopped', 'churned', 'escalated'].includes(row.stage)) return false;
    } else if (status === 'unsettled') {
      if (row.stage === 'recovered') return false;
    } else if (status !== 'all' && status !== row.status) return false;
    return [row.name, row.plan, row.id, row.paymentId, row.reason].join(' ').toLowerCase().includes(query.trim().toLowerCase());
  });
  result.sort((a,b) => {
    const key = sort.field;
    const cmp = key === 'amount' ? a.amount - b.amount : key === 'confidence' ?
      (a.sample?.aiConfidence ?? 0) - (b.sample?.aiConfidence ?? 0) : a[key].localeCompare(b[key]);
    return sort.asc ? cmp : -cmp;
  });

  const pages = Math.ceil(result.length / PAGE_SIZE) || 1;
  const page = Math.max(1, Math.min(pages, parseInt(params.get('page') || '1', 10) || 1));
  const start = (page - 1) * PAGE_SIZE;
  return (
    <section className="panel case-list">
      <div className="panel-title"><h1>Recovery cases <span>({result.length})</span></h1></div>
      <div className="filters">
        <label><Search size={17} /><input type="search" aria-label="Filter cases" placeholder="Filter by name, ID or reason" value={query} onChange={e => update('q', e.target.value)} /></label>
        <select aria-label="Case status" value={status} onChange={e => update('status', e.target.value)}>
          {Object.entries(filters).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </div>
      <CaseTable rows={result.slice(start,start+PAGE_SIZE)} sort={sort} onSort={field => {
        setSort({field, asc: field === sort.field ? !sort.asc : true});
        update('page', '1');
      }} />
      <div className="pagination">
        <span>{result.length ? start + 1 : 0}–{Math.min(result.length, start + PAGE_SIZE)} of {result.length}</span>
        <button disabled={page <= 1} aria-label="Previous page" onClick={() => update('page',String(page - 1))}><ChevronLeft size={18} /></button>
        <button disabled={page >= pages} aria-label="Next page" onClick={() => update('page',String(page + 1))}><ChevronRight size={18} /></button>
      </div>
      {selected && <CaseDetails row={selected} close={() => update('case', '')} />}
    </section>
  );
}

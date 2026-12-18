import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useDataSource } from '@/hooks/useDataSource';
import { dailyTotals, summarize } from '@/services/data-source/portfolio';
import { OverviewMetrics, RecoveryRate, FailureList } from '@/components/dashboard/OverviewMetrics';
import { RevenueChart } from '@/components/dashboard/RevenueChart';
import { CaseTable } from '@/components/cases/CaseTable';

export function OverviewPage() {
  const { rows } = useDataSource();
  const totals = useMemo(() => summarize(rows), [rows]);
  const days = useMemo(() => dailyTotals(rows, 30), [rows]);

  return (
    <div className="overview">
      <OverviewMetrics totals={totals} days={days} />
      <RevenueChart days={days} />
      <RecoveryRate totals={totals} />
      <section className="panel recent">
        <div className="panel-title">
          <h2>Recent cases</h2>
          <Link to="/cases">View all <ArrowRight size={15} /></Link>
        </div>
        <CaseTable rows={rows.slice(0, 4)} compact />
      </section>
      <FailureList totals={totals} />
    </div>
  );
}

import { NavLink, Link } from 'react-router-dom';
import {
  LayoutGrid, Files, Repeat2, FileCheck2, BrainCircuit, ShieldCheck,
  ScrollText, ChartNoAxesColumn, CirclePlay, Settings2, ChevronsUpDown, Database, Layers,
} from 'lucide-react';
import { demoOnly } from '@/services/api/config';
import { useDataSource } from '@/hooks/useDataSource';

export const groups = [
  { label: 'Workspace', pages: [
    { path: '/', label: 'Overview', icon: LayoutGrid },
    { path: '/cases', label: 'Recovery cases', icon: Files },
    { path: '/subscriptions', label: 'Subscriptions', icon: Repeat2 },
    { path: '/mandates', label: 'Mandates', icon: FileCheck2 },
  ] },
  { label: 'Insights', pages: [
    { path: '/analytics', label: 'Analytics', icon: ChartNoAxesColumn },
    { path: '/ai-decisions', label: 'AI decisions', icon: BrainCircuit },
    { path: '/compliance', label: 'Compliance', icon: ShieldCheck },
    { path: '/audit', label: 'Audit trail', icon: ScrollText },
  ] },
  { label: 'Tools', pages: [
    { path: '/simulator', label: 'Simulator', icon: CirclePlay },
    { path: '/settings', label: 'Settings', icon: Settings2 },
  ] },
];

export function Sidebar({ onSource, onClose }: { onSource: () => void; onClose?: () => void }) {
  const { isLive, connectionStatus, error } = useDataSource();
  return (
    <aside className="rail">
      <Link className="brand" to="/" onClick={onClose}><img width="37" height="37" src="/revive.svg" alt="" />RevivePay</Link>
      <nav aria-label="Main">
        {groups.map(group => (
          <div key={group.label}>
            <h2>{group.label}</h2>
            {group.pages.map(({ path, label, icon: Icon }) => (
              <NavLink key={path} to={path} onClick={onClose} end>
                <Icon size={18} strokeWidth={1.75} />{label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <button className="source" onClick={onSource} aria-label={demoOnly ? 'About the demo' : 'Change data source'}>
        <span className="source-icon">{isLive ? <Database size={19} /> : <Layers size={20} />}</span>
        <span>{isLive ? 'Live backend' : 'Simulator'}<small>{isLive ? (error ? 'Check sign-in' : connectionStatus) : 'Demo data'}</small></span>
        <ChevronsUpDown size={16} />
      </button>
    </aside>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Bell, Search, Moon, Sun, Menu, Play, CalendarDays, ArrowUpRight } from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useTheme } from '@/hooks/useTheme';
import { useDataSource } from '@/hooks/useDataSource';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger, DropdownMenuItem, DropdownMenuLabel } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

export function Header({ onMenu }: { onMenu: () => void }) {
  const { theme, toggleTheme } = useTheme();
  const { rows, isLive, refresh, error } = useDataSource();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [read, setRead] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const search = useRef<HTMLInputElement>(null);
  const overview = pathname === '/';
  const alerts = rows.filter(row => row.status === 'escalated').slice(0, 4);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || (event.target as HTMLElement).closest('input, textarea, select, [contenteditable]')) return;
      event.preventDefault();
      if (search.current?.offsetWidth) search.current.focus();
      else setOpen(true);
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    navigate('/cases?q=' + encodeURIComponent(query.trim()));
    setOpen(false);
    setQuery('');
    search.current?.blur();
  }

  const placeholder = isLive ? 'Search cases…' : 'Search cases, customers…';
  return (
    <header className="toolbar">
      <button className="round mobile-nav" aria-label="Open navigation" onClick={onMenu}><Menu size={20} /></button>
      <div className={overview ? "headline" : "headline inner-head"}>
        {overview ? <>
          <h1>Recovery overview</h1>
          <p><CalendarDays size={14} />{new Intl.DateTimeFormat('en-GB', {dateStyle: 'full'}).format(new Date())}</p>
        </> : <Link to="/" className="brand"><img width="30" height="30" src="/revive.svg" alt="" />RevivePay</Link>}
      </div>
      <form className="toolbar-search" onSubmit={submit} role="search">
        <Search size={17} />
        <input type="search" ref={search} aria-label="Search cases and customers" placeholder={placeholder}
          value={query} onChange={e => setQuery(e.target.value)} />
        <kbd>/</kbd>
      </form>
      <Dialog open={open} onOpenChange={setOpen}>
        <button className="round small-search" aria-label="Search cases" onClick={() => setOpen(true)}><Search size={18} /></button>
        <DialogContent className="modal">
          <DialogTitle>Find a case</DialogTitle>
          <form onSubmit={submit} className="grid gap-4">
            <input type="search" placeholder={placeholder} value={query} onChange={e => setQuery(e.target.value)} aria-label="Case search" />
            <button className="pill-action">Search</button>
          </form>
        </DialogContent>
      </Dialog>
      <button className="round theme" aria-label={theme === 'light' ? 'Dark theme' : 'Light theme'} onClick={toggleTheme}>
        {theme === 'light' ? <Moon size={18} /> : <Sun size={19} />}
      </button>
      <DropdownMenu onOpenChange={value => { if (value) setRead(true); }}>
        <DropdownMenuTrigger className="round" aria-label="Notifications">
          <Bell size={19} />{!read && alerts.length > 0 && <span className="bell-dot" />}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72 p-2 rounded-2xl">
          <DropdownMenuLabel>Recent escalations</DropdownMenuLabel>
          {alerts.map(c => <DropdownMenuItem key={c.id} asChild>
            <Link className="justify-between" to={'/cases?case=' + encodeURIComponent(c.id)}>
              <span className="truncate">{c.name}<small className="block text-muted-foreground">{c.reason}</small></span>
              <ArrowUpRight size={16} />
            </Link>
          </DropdownMenuItem>)}
          {!alerts.length && <p className="text-xs px-2 py-3">{error ? 'Notifications unavailable' : 'No escalations'}</p>}
          {isLive && <DropdownMenuItem onSelect={refresh}>Refresh workspace</DropdownMenuItem>}
        </DropdownMenuContent>
      </DropdownMenu>
      {pathname !== '/simulator' && <Link className="pill-action launch" to="/simulator" aria-label="Run simulation"><Play size={14} fill="currentColor" /><span>Run simulation</span></Link>}
    </header>
  );
}

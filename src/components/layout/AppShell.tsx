import { Suspense, useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { DataSourceContext, useDataSource, useWorkspace } from '@/hooks/useDataSource';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { login, logout } from '@/services/api/auth.api';
import { apiConfig, demoOnly } from '@/services/api/config';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

function SourceDialog({ close }: { close: () => void }) {
  const { isLive, setMode, error, refresh } = useDataSource();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  if (demoOnly) {
    return (
      <Dialog open onOpenChange={open => { if (!open) close(); }}>
        <DialogContent className="modal">
          <DialogTitle>RevivePay demo</DialogTitle>
          <DialogDescription>
            Explore 500 sample recovery cases or run a simulation. Payments and customer details are simulated.
          </DialogDescription>
          <Link className="pill-action" to="/simulator" onClick={close}>Open simulator</Link>
          <button className="py-2" onClick={close}>Continue exploring</button>
        </DialogContent>
      </Dialog>
    );
  }

  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    try {
      await login({ email: String(form.get('email')).trim(), password: String(form.get('password')) });
      setMode('LIVE_BACKEND');
      close();
    } catch {
      setFailed(true);
      setPending(false);
    }
  }

  return (
    <Dialog open onOpenChange={open => { if (!open && !pending) close(); }}>
      <DialogContent className="modal">
        <DialogTitle>{isLive && !error ? 'Live backend' : 'Connect to RevivePay'}</DialogTitle>
        <DialogDescription className="break-words">{apiConfig.getBaseUrl()}</DialogDescription>
        {(!isLive || error) ? (
          <form onSubmit={signIn} className="grid gap-4">
            <label>Email<input name="email" autoComplete="username" type="email" required /></label>
            <label>Password<input name="password" autoComplete="current-password" type="password" required /></label>
            {failed && <p role="alert">Sign-in failed. Check your credentials and the API connection.</p>}
            <button className="pill-action" disabled={pending}>{pending ? 'Connecting…' : 'Sign in to live backend'}</button>
          </form>
        ) : <button className="pill-action" onClick={() => { refresh(); close(); }}>Refresh data</button>}
        <button disabled={pending} className="py-2" onClick={async () => {
          if (isLive) {
            setPending(true);
            await logout();
            setMode('SIMULATOR');
          }
          close();
        }}>{isLive ? 'Sign out and use simulator' : 'Continue with demo data'}</button>
      </DialogContent>
    </Dialog>
  );
}

export function AppShell() {
  const [menu, setMenu] = useState(false);
  const [source, setSource] = useState(false);
  const workspace = useWorkspace();
  const { pathname } = useLocation();
  const sample = ['/ai-decisions','/mandates','/subscriptions','/settings','/simulator'].includes(pathname);
  const needsCases = ['/', '/cases'].includes(pathname);
  function changeSource() { setMenu(false); setSource(true); }

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = 'RevivePay — Revenue recovery';
  }, [pathname]);

  return (
    <DataSourceContext.Provider value={workspace}>
      <div className="workspace">
        <div className="desktop-rail"><Sidebar onSource={changeSource} /></div>
        <Dialog open={menu} onOpenChange={setMenu}>
          <DialogContent className="rail-dialog" aria-describedby={undefined}>
            <DialogTitle className="sr-only">Navigation</DialogTitle>
            <Sidebar onSource={changeSource} onClose={() => setMenu(false)} />
          </DialogContent>
        </Dialog>
        <main className="workspace-main">
          <Header key={workspace.mode} onMenu={() => setMenu(true)} />
          {workspace.isLive && sample && <p className="notice">Simulator preview · This page uses demo data only.</p>}
          {workspace.isLive && workspace.connectionStatus === 'error' &&
            <p className="notice">Backend health is degraded. Some services may be unavailable.</p>}
          {needsCases && workspace.error ? (
            <section className="panel p-7">
              <h2>Live cases unavailable</h2>
              <p className="my-3">Check the API connection or sign in again.</p>
              <div className="flex gap-4"><button className="pill-action" onClick={changeSource}>Data source</button>
              <button onClick={workspace.refresh}>Retry</button></div>
            </section>
          ) : needsCases && workspace.loading ? <p role="status">Loading cases…</p> :
            <div key={workspace.revision} className={pathname === '/' ? '' : 'workspace-page'}><Suspense fallback={<p role="status">Loading…</p>}><Outlet /></Suspense></div>}
        </main>
        {source && <SourceDialog close={() => setSource(false)} />}
      </div>
    </DataSourceContext.Provider>
  );
}

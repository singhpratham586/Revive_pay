import React, { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    document.title = 'RevivePay — AI Revenue Recovery';
  }, []);

  const getHeaderInfo = () => {
    const path = location.pathname;
    const routeMap: Record<string, { title: string; breadcrumbs: { label: string; href?: string }[] }> = {
      '/': { title: 'Revenue Recovery Overview', breadcrumbs: [] },
      '/cases': { title: 'Recovery Cases', breadcrumbs: [{ label: 'Operations' }, { label: 'Recovery Cases' }] },
      '/subscriptions': { title: 'Subscriptions', breadcrumbs: [{ label: 'Operations' }, { label: 'Subscriptions' }] },
      '/mandates': { title: 'Mandates', breadcrumbs: [{ label: 'Operations' }, { label: 'Mandates' }] },
      '/ai-decisions': { title: 'AI Decision Center', breadcrumbs: [{ label: 'Intelligence' }, { label: 'AI Decisions' }] },
      '/compliance': { title: 'Compliance Center', breadcrumbs: [{ label: 'Governance' }, { label: 'Compliance' }] },
      '/audit': { title: 'Audit Trail', breadcrumbs: [{ label: 'Governance' }, { label: 'Audit Trail' }] },
      '/analytics': { title: 'Analytics', breadcrumbs: [{ label: 'Reports' }, { label: 'Analytics' }] },
      '/simulator': { title: 'Demo Simulator', breadcrumbs: [{ label: 'Interactive' }, { label: 'Simulator' }] },
      '/settings': { title: 'Settings', breadcrumbs: [{ label: 'System' }, { label: 'Settings' }] },
    };
    return routeMap[path] || { title: 'RevivePay', breadcrumbs: [] };
  };

  const { title, breadcrumbs } = getHeaderInfo();

  return (
    <div className="flex h-screen w-full bg-background text-foreground overflow-hidden">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      
      <div className="flex flex-1 flex-col lg:pl-64 h-full min-w-0">
        <Header 
          title={title} 
          breadcrumbs={breadcrumbs} 
          onMenuClick={() => setMobileOpen(true)} 
        />
        
        <main className="flex-1 overflow-y-auto fintech-gradient-hero p-4 sm:p-7 lg:p-9">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>

      <Toaster position="top-right" richColors closeButton />
    </div>
  );
}

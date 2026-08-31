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

  // Simple title mapping based on path for the header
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
      '/simulator': { title: 'Demo Simulator', breadcrumbs: [{ label: 'Demo' }, { label: 'Simulator' }] },
      '/settings': { title: 'Settings', breadcrumbs: [{ label: 'System' }, { label: 'Settings' }] },
    };
    return routeMap[path] || { title: 'RevivePay', breadcrumbs: [] };
  };

  const { title, breadcrumbs } = getHeaderInfo();

  return (
    <div className="flex h-screen w-full bg-background text-foreground overflow-hidden">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      
      <div className="flex flex-1 flex-col lg:pl-[260px]">
        <Header 
          title={title} 
          breadcrumbs={breadcrumbs} 
          onMenuClick={() => setMobileOpen(true)} 
        />
        
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      <Toaster position="top-right" richColors />
    </div>
  );
}

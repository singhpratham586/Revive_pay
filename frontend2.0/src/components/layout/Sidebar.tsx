import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  FileSearch, 
  Repeat, 
  FileCheck, 
  Brain, 
  ShieldCheck, 
  ScrollText, 
  BarChart3, 
  Play, 
  Settings,
  Activity,
  User,
  ShieldAlert,
  ChevronRight
} from 'lucide-react';
import { NAV_ITEMS } from '@/lib/constants';
import { cn } from '@/lib/utils';

const IconMap = {
  LayoutDashboard,
  FileSearch,
  Repeat,
  FileCheck,
  Brain,
  ShieldCheck,
  ScrollText,
  BarChart3,
  Play,
  Settings
};

interface SidebarProps {
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export function Sidebar({ mobileOpen, setMobileOpen }: SidebarProps) {
  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden transition-opacity"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Modern Fintech Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-card border-r border-border transition-transform duration-200 ease-in-out lg:translate-x-0 flex flex-col justify-between select-none",
        mobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
      )}>
        {/* Top Branding Section */}
        <div>
          <div className="flex h-16 items-center px-6 border-b border-border/70">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/25">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-base font-bold tracking-tight text-foreground font-sans flex items-center gap-1.5">
                  RevivePay
                  <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-semibold tracking-wider">
                    v2.0
                  </span>
                </span>
                <span className="text-[11px] text-muted-foreground font-medium">Revenue Recovery</span>
              </div>
            </div>
          </div>

          <div className="px-5 py-3 text-[11px] text-muted-foreground font-medium border-b border-border/40 bg-muted/20">
            Automated Recurring Protection
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1 overflow-y-auto max-h-[calc(100vh-280px)]">
            {NAV_ITEMS.map((item) => {
              const Icon = IconMap[item.icon as keyof typeof IconMap] || LayoutDashboard;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) => cn(
                    "group relative flex items-center justify-between rounded-lg px-3 py-2.5 text-xs font-semibold transition-all duration-150",
                    isActive 
                      ? "bg-primary/10 text-primary dark:bg-primary/15" 
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  )}
                >
                  {({ isActive }) => (
                    <>
                      <div className="flex items-center gap-3">
                        <Icon className={cn(
                          "h-4 w-4 shrink-0 transition-colors",
                          isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                        )} />
                        <span>{item.label}</span>
                      </div>
                      {isActive && (
                        <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom Environment & Operator Info */}
        <div className="p-3.5 border-t border-border/70 space-y-3 bg-muted/10">
          <div className="rounded-lg border border-border/60 bg-card p-2.5 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground font-medium">Engine</span>
              <span className="flex items-center gap-1.5 text-success font-semibold">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
                </span>
                Operational
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground font-medium">Gateway</span>
              <span className="text-[10px] font-mono font-medium text-foreground bg-muted px-1.5 py-0.5 rounded">
                Razorpay Sandbox
              </span>
            </div>
          </div>

          {/* User Profile */}
          <div className="flex items-center gap-3 p-2 rounded-lg bg-card border border-border/60">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold text-xs">
              PS
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-foreground">Pratham Singh Bisht</p>
              <p className="truncate text-[10px] font-medium text-muted-foreground">Platform Admin</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

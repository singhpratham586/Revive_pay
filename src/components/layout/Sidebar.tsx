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
  ShieldAlert
} from 'lucide-react';
import { NAV_ITEMS } from '@/lib/constants';
import { cn } from '@/lib/utils';

// Icon mapping dictionary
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
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={cn(
        "fixed inset-y-0 left-0 z-50 w-[260px] bg-slate-900 text-white transition-transform duration-300 ease-in-out lg:translate-x-0",
        mobileOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex h-full flex-col">
          {/* Brand/Logo Area */}
          <div className="flex h-16 shrink-0 items-center px-6 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500">
                <ShieldAlert className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-bold tracking-tight">RevivePay</span>
            </div>
          </div>
          
          <div className="px-6 py-4">
            <p className="text-xs font-medium text-slate-400">
              Recover failed payments.<br/>Revive lost revenue.
            </p>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto px-4 py-2 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = IconMap[item.icon as keyof typeof IconMap] || LayoutDashboard;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) => cn(
                    "group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                    isActive 
                      ? "bg-slate-800 text-white border-l-2 border-indigo-500" 
                      : "text-slate-300 hover:bg-slate-800/50 hover:text-white"
                  )}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          {/* Bottom Section */}
          <div className="shrink-0 border-t border-slate-800 p-4 space-y-4 bg-slate-900/50">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                </span>
                System Operational
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Activity className="h-3 w-3 text-indigo-400" />
                Razorpay Sandbox — Connected
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-800/50 p-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-700">
                <User className="h-4 w-4 text-slate-300" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="truncate text-sm font-semibold text-white">Pratham Singh Bisht</p>
                <p className="truncate text-xs text-indigo-400 font-medium">Platform Admin</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

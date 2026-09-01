import React from 'react';
import { Search, Bell, Menu, ChevronRight, Server, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { useDataSource } from '@/hooks/useDataSource';
import { cn } from '@/lib/utils';

export interface Breadcrumb {
  label: string;
  href?: string;
}

interface HeaderProps {
  title: string;
  breadcrumbs?: Breadcrumb[];
  onMenuClick?: () => void;
}

export function Header({ title, breadcrumbs, onMenuClick }: HeaderProps) {
  const { mode, setMode, isLive, connectionStatus } = useDataSource();

  const toggleMode = () => {
    setMode(isLive ? 'SIMULATOR' : 'LIVE_BACKEND');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-border bg-card/95 backdrop-blur px-4 sm:px-6 transition-colors">
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 -ml-2 text-muted-foreground hover:text-foreground rounded-md hover:bg-muted"
        >
          <Menu className="h-5 w-5" />
        </button>
        
        <div className="flex flex-col">
          {breadcrumbs && breadcrumbs.length > 0 && (
            <div className="hidden sm:flex items-center text-xs text-muted-foreground mb-0.5">
              {breadcrumbs.map((bc, idx) => (
                <React.Fragment key={idx}>
                  {bc.href ? (
                    <Link to={bc.href} className="hover:text-foreground">
                      {bc.label}
                    </Link>
                  ) : (
                    <span>{bc.label}</span>
                  )}
                  {idx < breadcrumbs.length - 1 && (
                    <ChevronRight className="h-3 w-3 mx-1" />
                  )}
                </React.Fragment>
              ))}
            </div>
          )}
          <h1 className="text-lg sm:text-xl font-semibold text-foreground tracking-tight">{title}</h1>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <div className="relative hidden md:block">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search payments, cases..."
            className="h-9 w-56 lg:w-64 rounded-lg border border-border bg-background pl-9 pr-4 text-xs text-foreground placeholder:text-muted-foreground focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        {/* Mode Switcher Toggle Button */}
        <button
          onClick={toggleMode}
          title={`Click to switch to ${isLive ? 'In-Browser Simulator' : 'Live NestJS Backend'}`}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-medium transition-colors shadow-sm',
            isLive
              ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20'
              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20',
          )}
        >
          {isLive ? (
            <>
              <span className="relative flex h-2 w-2">
                <span className={cn(
                  'animate-ping absolute inline-flex h-full w-full rounded-full opacity-75',
                  connectionStatus === 'connected' ? 'bg-emerald-400' : 'bg-amber-400'
                )} />
                <span className={cn(
                  'relative inline-flex rounded-full h-2 w-2',
                  connectionStatus === 'connected' ? 'bg-emerald-500' : 'bg-amber-500'
                )} />
              </span>
              <Server className="h-3 w-3" />
              <span>Live API</span>
            </>
          ) : (
            <>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <Play className="h-3 w-3 fill-current" />
              <span>Simulator</span>
            </>
          )}
        </button>

        {/* Theme Toggle Button */}
        <ThemeToggle />
        
        <button className="relative p-2 text-muted-foreground hover:bg-muted hover:text-foreground rounded-lg border border-border transition-colors">
          <Bell className="h-4 w-4" />
          <span className="absolute top-1 right-1 flex h-1.5 w-1.5">
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
          </span>
        </button>

        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 font-semibold text-xs">
          RP
        </div>
      </div>
    </header>
  );
}

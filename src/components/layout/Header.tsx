import React from 'react';
import { Search, Bell, Menu, ChevronRight, Server, Play, ShieldCheck } from 'lucide-react';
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
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-border/80 bg-background/80 backdrop-blur-md px-4 sm:px-8 transition-colors">
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 -ml-2 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors"
          aria-label="Open sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>
        
        <div className="flex flex-col">
          {breadcrumbs && breadcrumbs.length > 0 && (
            <div className="hidden sm:flex items-center text-[11px] font-medium text-muted-foreground mb-0.5">
              {breadcrumbs.map((bc, idx) => (
                <React.Fragment key={idx}>
                  {bc.href ? (
                    <Link to={bc.href} className="hover:text-foreground transition-colors">
                      {bc.label}
                    </Link>
                  ) : (
                    <span>{bc.label}</span>
                  )}
                  {idx < breadcrumbs.length - 1 && (
                    <ChevronRight className="h-3 w-3 mx-1 text-muted-foreground/60" />
                  )}
                </React.Fragment>
              ))}
            </div>
          )}
          <h1 className="text-lg sm:text-xl font-bold text-foreground tracking-tight">{title}</h1>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3.5">
        {/* Search Input with modern shortcut */}
        <div className="relative hidden md:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search cases, customers..."
            className="h-9 w-52 lg:w-64 rounded-lg border border-border bg-card/60 pl-8 pr-8 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:bg-card focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
          />
          <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none rounded border border-border bg-muted px-1.5 py-0.5 text-[9px] font-mono text-muted-foreground">
            /
          </kbd>
        </div>

        {/* Live Backend / Simulator Mode Toggle Pill */}
        <button
          onClick={toggleMode}
          title={`Click to switch to ${isLive ? 'In-Browser Simulator' : 'Live NestJS Backend'}`}
          className={cn(
            'flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold transition-all duration-200 hover:scale-[1.02]',
            isLive
              ? 'bg-primary/10 border-primary/25 text-primary hover:bg-primary/15'
              : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/15',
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
              <Server className="h-3.5 w-3.5" />
              <span>Live API</span>
            </>
          ) : (
            <>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <Play className="h-3 w-3 fill-current" />
              <span>Simulator Mode</span>
            </>
          )}
        </button>

        {/* Theme Toggle Button */}
        <ThemeToggle />
        
        {/* Notifications */}
        <button 
          className="relative p-2 text-muted-foreground hover:bg-card hover:text-foreground rounded-lg border border-border/70 transition-colors"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
          <span className="absolute top-1.5 right-1.5 flex h-1.5 w-1.5">
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary"></span>
          </span>
        </button>

        {/* Org/Avatar Mini Badge */}
        <div className="hidden sm:flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20 font-bold text-xs">
          RP
        </div>
      </div>
    </header>
  );
}

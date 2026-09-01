import React, { useState, useEffect } from 'react';
import { BarChart as BarChartIcon, TrendingUp, DollarSign, Clock, Users, ArrowUpRight } from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  AreaChart, Area 
} from 'recharts';
import { KpiCard } from '@/components/shared/KpiCard';
import { dataSource } from '@/services/data-source/dataSource';
import { useDataSource } from '@/hooks/useDataSource';
import { DashboardOverviewData } from '@/services/data-source/types';
import { formatCurrency } from '@/lib/utils';

export default function AnalyticsPage() {
  const { isLive } = useDataSource();
  const [overview, setOverview] = useState<DashboardOverviewData | null>(null);

  useEffect(() => {
    let isMounted = true;
    dataSource.getDashboardOverview().then((res) => {
      if (isMounted && res) {
        setOverview(res);
      }
    }).catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [isLive]);

  const revenueData = [
    { name: 'Mon', atRisk: 120000, recovered: 35000 },
    { name: 'Tue', atRisk: 150000, recovered: 80000 },
    { name: 'Wed', atRisk: 180000, recovered: 110000 },
    { name: 'Thu', atRisk: 160000, recovered: 125000 },
    { name: 'Fri', atRisk: 210000, recovered: 140000 },
    { name: 'Sat', atRisk: 250000, recovered: 165000 },
    { name: 'Sun', atRisk: 180000, recovered: 165000 },
  ];

  const failureReasonData = [
    { name: 'Insufficient Balance', rate: 72 },
    { name: 'Bank Failure', rate: 68 },
    { name: 'Expired Card', rate: 58 },
    { name: 'Mandate Lapsed', rate: 45 },
  ];

  const paymentMethodData = [
    { name: 'UPI Autopay', rate: 71 },
    { name: 'NACH Debit', rate: 65 },
    { name: 'Card Recurring', rate: 62 },
    { name: 'eMandate', rate: 55 },
    { name: 'Wallet', rate: 48 },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            {isLive ? 'Live Analytics & Financial Telemetry' : 'Simulator Financial Impact'}
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground mt-1 flex items-center gap-2">
          <BarChartIcon className="h-7 w-7 text-indigo-600 dark:text-indigo-400" />
          <span>Analytics & ROI</span>
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Measurable recurring revenue impact & control group lift</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <KpiCard
          title="Revenue At Risk"
          value={overview?.revenueAtRiskFormatted || "₹12.5L"}
          icon={DollarSign}
          variant="warning"
          description="Last 30 days"
        />
        <KpiCard
          title="Revenue Recovered"
          value={overview?.revenueRecoveredFormatted || "₹8.2L"}
          icon={TrendingUp}
          variant="success"
          trend="up"
          trendValue="+12%"
          comparison="vs baseline"
        />
        <KpiCard
          title="Recovery Rate"
          value={`${overview?.recoveryRate || 65.6}%`}
          icon={TrendingUp}
          trend="up"
          trendValue="+5.2pp"
        />
        <KpiCard
          title="Avg Recovery Time"
          value="3.4 hrs"
          icon={Clock}
          description="Autonomous resolution"
        />
        <KpiCard
          title="Human Escalation"
          value="8.2%"
          icon={Users}
          description="Policy limits hit"
        />
      </div>

      {/* Control Group Comparison */}
      <div className="bg-slate-900 dark:bg-slate-950 rounded-2xl p-6 sm:p-8 shadow-xl relative overflow-hidden border border-slate-800">
        <div className="relative z-10">
          <h2 className="text-base sm:text-lg font-bold text-white mb-6 uppercase tracking-wider text-center md:text-left flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-emerald-400" />
            <span>RevivePay Impact Analysis vs Unmanaged Baseline</span>
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
             <div className="flex gap-4 flex-col sm:flex-row">
                <div className="bg-slate-800/80 rounded-xl p-5 border border-slate-700 flex-1">
                   <div className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1.5">Without RevivePay</div>
                   <div className="text-3xl sm:text-4xl font-extrabold text-slate-300">31<span className="text-2xl text-slate-500">%</span></div>
                   <div className="text-xs text-slate-400 mt-1.5">Industry Standard Recovery</div>
                </div>
                
                <div className="bg-emerald-950/60 rounded-xl p-5 border border-emerald-500/40 flex-1 shadow-[0_0_25px_rgba(16,185,129,0.15)]">
                   <div className="text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-1.5 flex items-center gap-2">
                      <span>With RevivePay</span>
                      <span className="relative flex h-2 w-2">
                         <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                         <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                      </span>
                   </div>
                   <div className="text-3xl sm:text-4xl font-extrabold text-emerald-400">67<span className="text-2xl text-emerald-500/70">%</span></div>
                   <div className="text-xs text-emerald-300/80 mt-1.5">AI Autonomous Recovery</div>
                </div>
             </div>
             
             <div className="bg-indigo-600 dark:bg-indigo-700 rounded-xl p-6 shadow-lg flex flex-col justify-center items-center text-center border border-indigo-500 relative overflow-hidden h-full">
                <div className="relative z-10">
                   <div className="text-indigo-200 font-semibold mb-1 uppercase tracking-wider text-xs">Performance Lift</div>
                   <div className="text-4xl sm:text-5xl font-black text-white mb-3">+36 percentage points</div>
                   
                   <div className="bg-indigo-800/60 rounded-lg py-2.5 px-4 border border-indigo-400/30 backdrop-blur-sm">
                      <div className="text-indigo-200 text-[10px] uppercase tracking-wider font-semibold">Estimated Monthly Additional Revenue</div>
                      <div className="text-xl sm:text-2xl font-black text-emerald-300">₹3.40 Lakhs <span className="text-indigo-200 text-xs font-normal">/ mo</span></div>
                   </div>
                </div>
             </div>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Chart */}
        <div className="bg-card p-5 sm:p-6 rounded-xl border border-border shadow-sm col-span-1 lg:col-span-2">
          <h3 className="text-base font-bold text-foreground mb-4">Revenue At Risk vs Recovered</h3>
          <div className="h-64 sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorAtRisk" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorRecovered" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} tickFormatter={(val) => `₹${val/1000}k`} />
                <Tooltip 
                  formatter={(val: number) => [`₹${val.toLocaleString('en-IN')}`, '']}
                  contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '0.5rem' }}
                />
                <Area type="monotone" dataKey="atRisk" name="Revenue At Risk" stroke="#f59e0b" fillOpacity={1} fill="url(#colorAtRisk)" strokeWidth={2} />
                <Area type="monotone" dataKey="recovered" name="Revenue Recovered" stroke="#10b981" fillOpacity={1} fill="url(#colorRecovered)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Failure Reason Bar Chart */}
        <div className="bg-card p-5 sm:p-6 rounded-xl border border-border shadow-sm">
          <h3 className="text-base font-bold text-foreground mb-4">Recovery Rate by Failure Reason</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={failureReasonData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                <XAxis type="number" domain={[0, 100]} stroke="hsl(var(--muted-foreground))" fontSize={11} tickFormatter={(val) => `${val}%`} />
                <YAxis type="category" dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                <Tooltip 
                  formatter={(val: number) => [`${val}%`, 'Recovery Rate']}
                  contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '0.5rem' }}
                />
                <Bar dataKey="rate" fill="#6366f1" radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Payment Method Bar Chart */}
        <div className="bg-card p-5 sm:p-6 rounded-xl border border-border shadow-sm">
          <h3 className="text-base font-bold text-foreground mb-4">Recovery Rate by Payment Method</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={paymentMethodData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                <XAxis type="number" domain={[0, 100]} stroke="hsl(var(--muted-foreground))" fontSize={11} tickFormatter={(val) => `${val}%`} />
                <YAxis type="category" dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                <Tooltip 
                  formatter={(val: number) => [`${val}%`, 'Recovery Rate']}
                  contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '0.5rem' }}
                />
                <Bar dataKey="rate" fill="#10b981" radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

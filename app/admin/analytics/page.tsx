'use client';

import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Users, DollarSign, BookOpen, RefreshCw, ArrowUpRight } from 'lucide-react';

interface AnalyticsData {
  totalCourses: number;
  totalStudents: number;
  totalRevenue: number;
  recentEnrollments: any[];
}

interface ProviderData {
  provider: string | null;
  _sum: { amountPaid: number | null };
  _count: number;
}

const PROVIDER_COLORS: Record<string, string> = {
  ZAAD: '',
  EDAHAB: '',
  EVC_PLUS: '',
  STRIPE: '',
  MANUAL: 'from-sky',
  GOLIS_SAHAL: '',
};

export default function AdminAnalyticsPage() {
  const [stats, setStats] = useState<AnalyticsData | null>(null);
  const [providers, setProviders] = useState<ProviderData[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [overviewRes, providersRes] = await Promise.all([
        fetch('/api/admin/analytics?type=overview'),
        fetch('/api/admin/analytics?type=providers'),
      ]);
      const overviewData = await overviewRes.json();
      const providersData = await providersRes.json();
      setStats(overviewData);
      setProviders(providersData.providerBreakdown || []);
    } catch {
      // no-op
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Start on the next tick so the effect body sets no state synchronously.
    const t = setTimeout(() => void fetchAll(), 0);
    return () => clearTimeout(t);
  }, []);

  const totalProviderRevenue = providers.reduce((sum, p) => sum + (p._sum.amountPaid || 0), 0);

  return (
    <div className="space-y-8 font-sans">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <BarChart3 size={22} className="text-brand-coral" /> Analytics & Revenue
          </h1>
          <p className="text-sm text-white/60 mt-1">Platform performance, revenue breakdown, and student insights</p>
        </div>
        <button onClick={fetchAll} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-white/75 text-xs font-bold hover:bg-white/10 transition-all">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-32 text-white/60 text-sm">
          <RefreshCw size={16} className="animate-spin mr-2" /> Loading analytics…
        </div>
      ) : (
        <>
          {/* KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Courses', value: stats?.totalCourses || 0, icon: BookOpen, color: 'text-sky', bg: 'bg-sky/10 border-sky/20' },
              { label: 'Total Students', value: (stats?.totalStudents || 0).toLocaleString(), icon: Users, color: 'text-sky', bg: 'bg-sky/10 border-sky/20' },
              { label: 'Total Revenue', value: `$${(stats?.totalRevenue || 0).toLocaleString()}`, icon: DollarSign, color: 'text-sky', bg: 'bg-sky/10 border-sky/20' },
              { label: 'Recent Sales', value: stats?.recentEnrollments?.length || 0, icon: TrendingUp, color: 'text-sky', bg: 'bg-sky/10 border-sky/20' },
            ].map(({ label, value, icon: Icon, color, bg }) => (
              <div key={label} className="p-5 rounded-container border border-white/10 bg-white/[0.03] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white/60 uppercase tracking-wider">{label}</span>
                  <div className={`p-2 rounded-xl border ${bg}`}>
                    <Icon size={16} className={color} />
                  </div>
                </div>
                <p className={`text-3xl font-black ${color}`}>{value}</p>
              </div>
            ))}
          </div>

          {/* Payment Provider Breakdown */}
          {providers.length > 0 && (
            <div className="rounded-container border border-white/10 bg-white/[0.02] p-6">
              <h2 className="text-lg font-extrabold text-white mb-5 flex items-center gap-2">
                <DollarSign size={18} className="text-sky" /> Revenue by Payment Provider
              </h2>
              <div className="space-y-4">
                {providers
                  .sort((a, b) => (b._sum.amountPaid || 0) - (a._sum.amountPaid || 0))
                  .map((p) => {
                    const name = p.provider || 'Unknown';
                    const revenue = p._sum.amountPaid || 0;
                    const pct = totalProviderRevenue > 0 ? Math.round((revenue / totalProviderRevenue) * 100) : 0;
                    const gradient = PROVIDER_COLORS[name] || 'from-sky';
                    return (
                      <div key={name} className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-bold text-white">{name}</span>
                          <div className="flex items-center gap-3 text-right">
                            <span className="text-white/60 text-xs">{p._count} sales</span>
                            <span className="font-extrabold text-sky">${revenue.toLocaleString()}</span>
                            <span className="text-white/50 text-xs w-8 text-right">{pct}%</span>
                          </div>
                        </div>
                        <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${gradient} transition-all duration-700`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* Recent Enrollments Table */}
          {stats?.recentEnrollments && stats.recentEnrollments.length > 0 && (
            <div className="rounded-container border border-white/10 bg-white/[0.02] p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                  <TrendingUp size={18} className="text-sky" /> Recent Completed Sales
                </h2>
                <a href="/admin/enrollments" className="text-xs font-bold text-sky hover:text-sky flex items-center gap-1">
                  View All <ArrowUpRight size={12} />
                </a>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-xs font-bold text-white/60 uppercase tracking-wider">
                      <th className="text-left pb-3">Student</th>
                      <th className="text-left pb-3">Course</th>
                      <th className="text-right pb-3">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {stats.recentEnrollments.map((enr: any) => (
                      <tr key={enr.id} className="hover:bg-white/[0.02]">
                        <td className="py-3">
                          <p className="font-bold text-white">{enr.user?.name}</p>
                          <p className="text-xs text-white/60">{enr.user?.email}</p>
                        </td>
                        <td className="py-3 text-white/75 text-xs">{enr.course?.title}</td>
                        <td className="py-3 text-right font-bold text-sky">${enr.amountPaid || 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

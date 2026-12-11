import React, { useMemo, useState } from 'react';
import { DatabaseState } from '../../types/restaurant';

interface AdminAnalyticsViewProps {
  db: DatabaseState;
}

export const AdminAnalyticsView: React.FC<AdminAnalyticsViewProps> = ({ db }) => {
  const [salesGranularity, setSalesGranularity] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const analytics = useMemo(() => {
    const validOrders = db.orders.filter((o) => o.status !== 'Cancelled');
    const totalRevenue = validOrders.reduce((s, o) => s + o.totalInr, 0);
    const totalOrders = db.orders.length;
    const totalReservations = db.reservations.length;
    const customers = db.users.filter((u) => u.role === 'CUSTOMER');
    const avgOrderValue = validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0;
    const pendingOrders = db.orders.filter(
      (o) => o.status !== 'Completed' && o.status !== 'Cancelled'
    ).length;
    const pendingReservations = db.reservations.filter((r) => r.status === 'Pending').length;

    // Dish popularity & category breakdown
    const dishMap = new Map<string, { name: string; category: string; units: number; revenue: number }>();
    const categoryMap = new Map<string, { category: string; revenue: number; units: number }>();

    for (const order of validOrders) {
      for (const line of order.items) {
        const existingDish = dishMap.get(line.menuItemId) || {
          name: line.name,
          category: line.category,
          units: 0,
          revenue: 0,
        };
        existingDish.units += line.quantity;
        existingDish.revenue += line.priceInr * line.quantity;
        dishMap.set(line.menuItemId, existingDish);

        const existingCat = categoryMap.get(line.category) || {
          category: line.category,
          revenue: 0,
          units: 0,
        };
        existingCat.units += line.quantity;
        existingCat.revenue += line.priceInr * line.quantity;
        categoryMap.set(line.category, existingCat);
      }
    }

    const popularDishes = Array.from(dishMap.values()).sort((a, b) => b.units - a.units);
    const categoryAnalysis = Array.from(categoryMap.values()).sort((a, b) => b.revenue - a.revenue);
    const topDishName = popularDishes[0]?.name || 'No orders yet';

    // Daily revenue (last 7 days)
    const now = new Date();
    const dailySeries: { label: string; value: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const dayKey = d.toISOString().split('T')[0];
      const dayRev = validOrders
        .filter((o) => o.createdAt.startsWith(dayKey))
        .reduce((s, o) => s + o.totalInr, 0);
      dailySeries.push({
        label: d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' }),
        value: dayRev,
      });
    }

    // Weekly sales (last 4 weeks)
    const weeklySeries: { label: string; value: number }[] = [];
    for (let w = 3; w >= 0; w--) {
      const start = new Date(now);
      start.setDate(now.getDate() - (w + 1) * 7 + 1);
      start.setHours(0, 0, 0, 0);
      const end = new Date(now);
      end.setDate(now.getDate() - w * 7);
      end.setHours(23, 59, 59, 999);
      const rev = validOrders
        .filter((o) => {
          const dt = new Date(o.createdAt);
          return dt >= start && dt <= end;
        })
        .reduce((s, o) => s + o.totalInr, 0);
      weeklySeries.push({
        label: w === 0 ? 'This Week' : `${w}w Ago`,
        value: rev,
      });
    }

    // Monthly sales & customer growth (last 6 months)
    const monthlySeries: { label: string; value: number }[] = [];
    const customerGrowthSeries: { label: string; value: number }[] = [];
    for (let m = 5; m >= 0; m--) {
      const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
      const y = d.getFullYear();
      const mon = d.getMonth();
      const label = d.toLocaleDateString('en-IN', { month: 'short' });

      const rev = validOrders
        .filter((o) => {
          const dt = new Date(o.createdAt);
          return dt.getFullYear() === y && dt.getMonth() === mon;
        })
        .reduce((s, o) => s + o.totalInr, 0);
      monthlySeries.push({ label, value: rev });

      const endOfMonth = new Date(y, mon + 1, 0, 23, 59, 59, 999);
      const cumulativeCustomers = customers.filter(
        (c) => new Date(c.createdAt) <= endOfMonth
      ).length;
      customerGrowthSeries.push({ label, value: cumulativeCustomers });
    }

    return {
      totalRevenue,
      totalOrders,
      totalReservations,
      customerCount: customers.length,
      avgOrderValue,
      topDishName,
      pendingOrders,
      pendingReservations,
      popularDishes,
      categoryAnalysis,
      dailySeries,
      weeklySeries,
      monthlySeries,
      customerGrowthSeries,
    };
  }, [db]);

  const activeSeries =
    salesGranularity === 'daily'
      ? analytics.dailySeries
      : salesGranularity === 'weekly'
      ? analytics.weeklySeries
      : analytics.monthlySeries;

  const maxSalesVal = Math.max(1, ...activeSeries.map((s) => s.value));
  const maxGrowthVal = Math.max(1, ...analytics.customerGrowthSeries.map((s) => s.value));
  const maxCatVal = Math.max(1, ...analytics.categoryAnalysis.map((c) => c.revenue));

  const kpis = [
    { label: 'Total Revenue', value: `₹${analytics.totalRevenue.toLocaleString('en-IN')}` },
    { label: 'Total Orders', value: String(analytics.totalOrders) },
    { label: 'Total Reservations', value: String(analytics.totalReservations) },
    { label: 'Registered Customers', value: String(analytics.customerCount) },
    { label: 'Average Order Value', value: `₹${analytics.avgOrderValue.toLocaleString('en-IN')}` },
    { label: 'Most Popular Dish', value: analytics.topDishName, isText: true },
    { label: 'Pending Orders', value: String(analytics.pendingOrders) },
    { label: 'Pending Reservations', value: String(analytics.pendingReservations) },
  ];

  return (
    <div className="space-y-8">
      {/* 8 Live KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="p-5 rounded-xl bg-[#141418] border border-white/10 flex flex-col justify-between"
          >
            <p className="text-xs text-[#9E998E] font-medium">{kpi.label}</p>
            <p
              className={`mt-2 font-semibold text-[#F5F2EB] ${
                kpi.isText
                  ? 'text-base font-display line-clamp-1 text-[#D4AF37]'
                  : 'text-2xl font-mono tabular-nums text-[#D4AF37]'
              }`}
              title={kpi.value}
            >
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Revenue Charts + Customer Growth */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Daily / Weekly / Monthly Sales Chart */}
        <div className="lg:col-span-7 p-6 rounded-xl bg-[#141418] border border-white/10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#F5F2EB]">
                Revenue Performance
              </h2>
              <p className="text-xs text-[#9E998E] mt-0.5">
                Calculated from live non-cancelled orders in INR
              </p>
            </div>
            <div className="flex items-center p-1 bg-[#0B0B0D] border border-white/10 rounded-lg">
              {(['daily', 'weekly', 'monthly'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setSalesGranularity(g)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${
                    salesGranularity === g
                      ? 'bg-[#D4AF37] text-[#0B0B0D]'
                      : 'text-[#9E998E] hover:text-[#F5F2EB]'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="h-56 flex items-end gap-3 pt-4 border-b border-white/10 pb-2">
            {activeSeries.map((pt) => {
              const heightPct = Math.max(4, Math.round((pt.value / maxSalesVal) * 100));
              return (
                <div key={pt.label} className="flex-1 flex flex-col items-center justify-end h-full group">
                  <span className="text-[11px] font-mono tabular-nums text-[#D4AF37] mb-1.5 opacity-90">
                    {pt.value > 0 ? `₹${pt.value.toLocaleString('en-IN')}` : '₹0'}
                  </span>
                  <div className="w-full max-w-[44px] flex-1 flex items-end">
                    <div
                      className="w-full rounded-t bg-[#D4AF37]/80 group-hover:bg-[#E5C76B] transition-colors"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex justify-between gap-3 text-[11px] text-[#9E998E] text-center">
            {activeSeries.map((pt) => (
              <span key={pt.label} className="flex-1 truncate">
                {pt.label}
              </span>
            ))}
          </div>
        </div>

        {/* Customer Growth Chart */}
        <div className="lg:col-span-5 p-6 rounded-xl bg-[#141418] border border-white/10 space-y-6">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F5F2EB]">
              Customer Growth
            </h2>
            <p className="text-xs text-[#9E998E] mt-0.5">
              Cumulative registered guests (last 6 months)
            </p>
          </div>

          <div className="h-56 flex items-end gap-3 pt-4 border-b border-white/10 pb-2">
            {analytics.customerGrowthSeries.map((pt) => {
              const heightPct = Math.max(6, Math.round((pt.value / maxGrowthVal) * 100));
              return (
                <div key={pt.label} className="flex-1 flex flex-col items-center justify-end h-full">
                  <span className="text-[11px] font-mono tabular-nums text-[#F5F2EB] mb-1.5">
                    {pt.value}
                  </span>
                  <div className="w-full max-w-[36px] flex-1 flex items-end">
                    <div
                      className="w-full rounded-t bg-white/25 hover:bg-[#D4AF37] transition-colors"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex justify-between gap-3 text-[11px] text-[#9E998E] text-center">
            {analytics.customerGrowthSeries.map((pt) => (
              <span key={pt.label} className="flex-1 truncate">
                {pt.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Category Analysis & Popular Products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl bg-[#141418] border border-white/10 space-y-5">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F5F2EB]">
              Order Category Analysis
            </h2>
            <p className="text-xs text-[#9E998E] mt-0.5">Revenue &amp; units by culinary category</p>
          </div>

          {analytics.categoryAnalysis.length === 0 ? (
            <p className="text-sm text-[#9E998E]">No order data recorded yet.</p>
          ) : (
            <div className="space-y-4">
              {analytics.categoryAnalysis.map((cat) => {
                const pct = Math.round((cat.revenue / maxCatVal) * 100);
                return (
                  <div key={cat.category} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#F5F2EB]">{cat.category}</span>
                      <span className="font-mono tabular-nums text-[#D4AF37]">
                        ₹{cat.revenue.toLocaleString('en-IN')} ({cat.units} sold)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#0B0B0D] rounded-full overflow-hidden">
                      <div className="h-full bg-[#D4AF37]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-6 rounded-xl bg-[#141418] border border-white/10 space-y-5">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F5F2EB]">
              Popular Products Analysis
            </h2>
            <p className="text-xs text-[#9E998E] mt-0.5">Top-performing menu items by units sold</p>
          </div>

          {analytics.popularDishes.length === 0 ? (
            <p className="text-sm text-[#9E998E]">No dish sales recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-left text-xs text-[#9E998E]">
                    <th className="pb-2.5 font-medium">Dish</th>
                    <th className="pb-2.5 font-medium text-right">Units</th>
                    <th className="pb-2.5 font-medium text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {analytics.popularDishes.slice(0, 6).map((dish) => (
                    <tr key={dish.name} className="h-10">
                      <td className="py-2 pr-3">
                        <p className="text-[#F5F2EB] font-medium line-clamp-1">{dish.name}</p>
                        <p className="text-[11px] text-[#9E998E]">{dish.category}</p>
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums text-[#F5F2EB]">
                        {dish.units}
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums text-[#D4AF37]">
                        ₹{dish.revenue.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

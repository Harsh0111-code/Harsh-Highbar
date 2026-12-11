import React, { useState } from 'react';
import { useRestaurant } from '../../context/RestaurantContext';
import { getMembershipTier } from '../../lib/crypto';
import { OrderStatus, ReservationStatus, TableRecord } from '../../types/restaurant';

const ORDER_STATUSES: OrderStatus[] = [
  'Order Received',
  'Confirmed',
  'Preparing',
  'Ready',
  'Completed',
  'Cancelled',
];

export const AdminOrdersView: React.FC = () => {
  const { db, updateOrderStatus } = useRestaurant();
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');

  if (!db) return null;

  const orders =
    statusFilter === 'All'
      ? db.orders
      : db.orders.filter((o) => o.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setStatusFilter('All')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg border ${
            statusFilter === 'All'
              ? 'bg-[#D4AF37] border-[#D4AF37] text-[#0B0B0D]'
              : 'bg-[#141418] border-white/10 text-[#9E998E]'
          }`}
        >
          All ({db.orders.length})
        </button>
        {ORDER_STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border ${
              statusFilter === st
                ? 'bg-[#D4AF37] border-[#D4AF37] text-[#0B0B0D]'
                : 'bg-[#141418] border-white/10 text-[#9E998E]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {orders.length === 0 ? (
        <div className="p-12 text-center rounded-xl bg-[#141418] border border-white/10 text-sm text-[#9E998E]">
          No orders in this status.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="p-5 rounded-xl bg-[#141418] border border-white/10 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-[#D4AF37]">{order.orderNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#9E998E]">
                      {order.orderType}
                      {order.tableNumber ? ` (Table ${order.tableNumber})` : ''}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#9E998E] font-mono tabular-nums">
                      {new Date(order.createdAt).toLocaleString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-[#F5F2EB] mt-1">
                    {order.customerName} · {order.customerPhone}
                  </h3>
                  <p className="text-xs text-[#9E998E] mt-0.5">
                    {order.paymentMethod} ({order.paymentStatus})
                    {order.loyaltyCredited && ' · Loyalty Points Credited'}
                  </p>
                </div>

                <div className="text-right">
                  <p className="font-mono tabular-nums text-lg font-semibold text-[#D4AF37]">
                    ₹{order.totalInr.toLocaleString('en-IN')}
                  </p>
                  <select
                    value={order.status}
                    onChange={(e) => updateOrderStatus(order.id, e.target.value as OrderStatus)}
                    className="mt-2 px-3 py-1.5 bg-[#0B0B0D] border border-white/15 rounded-lg text-xs text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                    aria-label={`Order ${order.orderNumber} status`}
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#F5F2EB]/85">
                {order.items.map((line) => (
                  <div key={line.menuItemId} className="flex justify-between">
                    <span>
                      {line.quantity} × {line.name}
                    </span>
                    <span className="font-mono tabular-nums text-[#9E998E]">
                      ₹{(line.priceInr * line.quantity).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>

              {order.notes && (
                <p className="text-xs text-amber-300/90">Kitchen Note: {order.notes}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const AdminReservationsView: React.FC = () => {
  const { db, updateReservation, saveTable } = useRestaurant();
  const [tableNumber, setTableNumber] = useState('');
  const [zone, setZone] = useState<TableRecord['zone']>('Main Dining');
  const [capacity, setCapacity] = useState(4);

  if (!db) return null;

  const handleAddTable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tableNumber.trim()) return;
    saveTable({
      tableNumber: tableNumber.trim().toUpperCase(),
      zone,
      capacity,
      isActive: true,
    });
    setTableNumber('');
  };

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#F5F2EB]">
          Reservation Queue ({db.reservations.length})
        </h2>
        <div className="space-y-3">
          {db.reservations.map((res) => (
            <div
              key={res.id}
              className="p-5 rounded-xl bg-[#141418] border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono font-semibold text-[#D4AF37]">
                    {res.reservationCode}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#F5F2EB] font-mono tabular-nums">
                    {res.date} at {res.timeSlot}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#9E998E]">{res.guests} Guests</span>
                </div>
                <p className="text-sm font-semibold text-[#F5F2EB]">
                  {res.customerName} ({res.customerPhone})
                </p>
                {res.specialRequests && (
                  <p className="text-xs text-[#9E998E]">Note: {res.specialRequests}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={res.tableId}
                  onChange={(e) => updateReservation(res.id, { tableId: e.target.value })}
                  className="px-3 py-1.5 bg-[#0B0B0D] border border-white/15 rounded-lg text-xs text-[#F5F2EB]"
                  aria-label="Assigned table"
                >
                  {db.tables.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.tableNumber} ({t.zone}, {t.capacity}p)
                    </option>
                  ))}
                </select>

                <select
                  value={res.status}
                  onChange={(e) =>
                    updateReservation(res.id, { status: e.target.value as ReservationStatus })
                  }
                  className="px-3 py-1.5 bg-[#0B0B0D] border border-white/15 rounded-lg text-xs text-[#F5F2EB]"
                  aria-label="Reservation status"
                >
                  {(['Pending', 'Confirmed', 'Completed', 'Cancelled'] as ReservationStatus[]).map(
                    (st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Floor Table Management */}
      <div className="p-6 rounded-xl bg-[#141418] border border-white/10 space-y-5">
        <h2 className="font-display text-xl font-semibold text-[#F5F2EB]">
          Restaurant Floor Tables ({db.tables.length})
        </h2>
        <form onSubmit={handleAddTable} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={tableNumber}
            onChange={(e) => setTableNumber(e.target.value)}
            placeholder="Table e.g. T-08"
            className="px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB]"
          />
          <select
            value={zone}
            onChange={(e) => setZone(e.target.value as TableRecord['zone'])}
            className="px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB]"
          >
            <option value="Main Dining">Main Dining</option>
            <option value="Highbar Lounge">Highbar Lounge</option>
            <option value="Private Booth">Private Booth</option>
            <option value="Chef Counter">Chef Counter</option>
          </select>
          <input
            type="number"
            min={1}
            max={16}
            value={capacity}
            onChange={(e) => setCapacity(Number(e.target.value))}
            className="px-3 py-2 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB]"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-xs rounded-lg hover:bg-[#E5C76B]"
          >
            Add Table
          </button>
        </form>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {db.tables.map((t) => (
            <div
              key={t.id}
              className="p-3.5 rounded-lg bg-[#0B0B0D] border border-white/10 flex items-center justify-between"
            >
              <div>
                <p className="font-mono text-sm font-semibold text-[#F5F2EB]">{t.tableNumber}</p>
                <p className="text-xs text-[#9E998E]">
                  {t.zone} · {t.capacity} seats
                </p>
              </div>
              <button
                type="button"
                onClick={() => saveTable({ ...t, isActive: !t.isActive })}
                className={`text-xs font-medium ${t.isActive ? 'text-emerald-400' : 'text-[#9E998E]'}`}
              >
                {t.isActive ? 'Active' : 'Disabled'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const AdminCustomersView: React.FC = () => {
  const { db } = useRestaurant();
  if (!db) return null;

  const customers = db.users.filter((u) => u.role === 'CUSTOMER');

  return (
    <div className="p-6 rounded-xl bg-[#141418] border border-white/10 space-y-5">
      <div>
        <h2 className="font-display text-xl font-semibold text-[#F5F2EB]">
          Registered Customers ({customers.length})
        </h2>
        <p className="text-xs text-[#9E998E] mt-1">
          Customer directory with membership tiers, order counts, and lifetime value.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/10 text-left text-xs text-[#9E998E]">
              <th className="pb-3 font-medium">Customer</th>
              <th className="pb-3 font-medium">Contact</th>
              <th className="pb-3 font-medium">Tier</th>
              <th className="pb-3 font-medium text-right">Points</th>
              <th className="pb-3 font-medium text-right">Orders</th>
              <th className="pb-3 font-medium text-right">Lifetime Spend</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {customers.map((cust) => {
              const custOrders = db.orders.filter(
                (o) => o.userId === cust.id && o.status !== 'Cancelled'
              );
              const totalSpend = custOrders.reduce((s, o) => s + o.totalInr, 0);
              const tier = getMembershipTier(cust.lifetimePoints);

              return (
                <tr key={cust.id} className="h-12">
                  <td className="py-2.5 pr-4">
                    <p className="font-medium text-[#F5F2EB]">{cust.name}</p>
                    <p className="text-xs text-[#9E998E] font-mono">{cust.referralCode}</p>
                  </td>
                  <td className="py-2.5 pr-4 text-xs text-[#9E998E]">
                    <p>{cust.email}</p>
                    <p>{cust.phone}</p>
                  </td>
                  <td className="py-2.5 pr-4 text-xs text-[#D4AF37] font-medium">{tier}</td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-[#F5F2EB]">
                    {cust.loyaltyPoints}
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-[#F5F2EB]">
                    {custOrders.length}
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-[#D4AF37]">
                    ₹{totalSpend.toLocaleString('en-IN')}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, Users, CheckCircle2, AlertCircle } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import { TIME_SLOTS } from '../data/seed';
import { ReservationRecord } from '../types/restaurant';
import { AppRoute } from '../components/Navbar';

interface ReservationsPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const ReservationsPage: React.FC<ReservationsPageProps> = ({ onNavigate }) => {
  const {
    db,
    currentUser,
    getAvailableTablesForSlot,
    createReservation,
    updateReservation,
  } = useRestaurant();

  const today = new Date().toISOString().split('T')[0];
  const [date, setDate] = useState(today);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[2]);
  const [guests, setGuests] = useState(2);
  const [selectedTableId, setSelectedTableId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedRes, setSubmittedRes] = useState<ReservationRecord | null>(null);

  useEffect(() => {
    if (currentUser) {
      setCustomerName(currentUser.name);
      setCustomerPhone(currentUser.phone);
      setCustomerEmail(currentUser.email);
    }
  }, [currentUser]);

  const availableTables = useMemo(() => {
    return getAvailableTablesForSlot(date, timeSlot, guests);
  }, [date, timeSlot, guests, getAvailableTablesForSlot]);

  useEffect(() => {
    if (availableTables.length > 0) {
      if (!availableTables.some((t) => t.id === selectedTableId)) {
        setSelectedTableId(availableTables[0].id);
      }
    } else {
      setSelectedTableId('');
    }
  }, [availableTables, selectedTableId]);

  if (!db) return null;

  const myReservations = currentUser
    ? db.reservations.filter((r) => r.userId === currentUser.id)
    : [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!currentUser) {
      onNavigate('auth');
      return;
    }

    const res = await createReservation({
      customerName,
      customerPhone,
      customerEmail,
      date,
      timeSlot,
      guests,
      tableId: selectedTableId,
      specialRequests,
    });

    if (!res.ok) {
      setErrorMsg(res.error || 'Could not complete reservation.');
      return;
    }

    if (res.data) {
      setSubmittedRes(res.data);
      setSpecialRequests('');
    }
  };

  return (
    <div className="bg-[#0B0B0D] min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="pb-8 border-b border-white/10">
          <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
            HARSH HIGHBAR Hospitality
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#F5F2EB] mt-2">
            Table Reservations
          </h1>
          <p className="text-sm text-[#9E998E] mt-2 max-w-2xl">
            Reserve seating across our Main Dining room, Highbar Lounge, Private Booths, or Chef’s Counter. Availability updates in real time to prevent double-booking.
          </p>
        </div>

        <div className="py-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Booking Form */}
          <div className="lg:col-span-7 bg-[#141418] border border-white/10 rounded-2xl p-6 sm:p-8">
            {submittedRes ? (
              <div className="space-y-6">
                <div className="flex items-center gap-3 text-[#D4AF37]">
                  <CheckCircle2 className="w-6 h-6" />
                  <span className="font-mono text-sm font-semibold">{submittedRes.reservationCode}</span>
                </div>
                <h2 className="font-display text-3xl text-[#F5F2EB]">Reservation Requested</h2>
                <p className="text-sm text-[#9E998E] leading-relaxed">
                  We have reserved <strong className="text-[#F5F2EB]">Table {submittedRes.tableNumber}</strong> for{' '}
                  <strong className="text-[#F5F2EB]">{submittedRes.guests} guests</strong> on{' '}
                  <strong className="text-[#F5F2EB]">{submittedRes.date}</strong> at{' '}
                  <strong className="text-[#F5F2EB]">{submittedRes.timeSlot}</strong>. Current status:{' '}
                  <strong className="text-[#D4AF37]">{submittedRes.status}</strong>.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSubmittedRes(null)}
                    className="px-5 py-2.5 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-sm rounded-lg hover:bg-[#E5C76B]"
                  >
                    Book Another Table
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('account')}
                    className="px-5 py-2.5 border border-white/15 text-[#F5F2EB] text-sm rounded-lg hover:border-[#D4AF37]"
                  >
                    View My Bookings
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
                  Select Date, Seating &amp; Guest Details
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#9E998E] mb-1.5">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#D4AF37]" />
                        Date
                      </span>
                    </label>
                    <input
                      type="date"
                      min={today}
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full px-3 py-2.5 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#9E998E] mb-1.5">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
                        Time Slot
                      </span>
                    </label>
                    <select
                      value={timeSlot}
                      onChange={(e) => setTimeSlot(e.target.value)}
                      className="w-full px-3 py-2.5 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                    >
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#9E998E] mb-1.5">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-[#D4AF37]" />
                        Guests
                      </span>
                    </label>
                    <select
                      value={guests}
                      onChange={(e) => setGuests(Number(e.target.value))}
                      className="w-full px-3 py-2.5 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? 'Guest' : 'Guests'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Live Available Table Selection */}
                <div>
                  <label className="block text-xs font-medium text-[#9E998E] mb-2">
                    Available Tables for {date} at {timeSlot} ({availableTables.length} open)
                  </label>
                  {availableTables.length === 0 ? (
                    <div className="p-4 rounded-lg bg-[#1D1214] border border-red-500/40 text-sm text-red-200 flex items-center gap-2.5">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>
                        All tables accommodating {guests} guests are booked for this slot. Please try a different time or date.
                      </span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {availableTables.map((table) => {
                        const selected = selectedTableId === table.id;
                        return (
                          <button
                            key={table.id}
                            type="button"
                            onClick={() => setSelectedTableId(table.id)}
                            className={`p-3.5 rounded-lg border text-left transition-colors ${
                              selected
                                ? 'bg-[#D4AF37]/15 border-[#D4AF37] text-[#F5F2EB]'
                                : 'bg-[#0B0B0D] border-white/10 text-[#9E998E] hover:border-white/30'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-sm font-semibold text-[#F5F2EB]">
                                {table.tableNumber}
                              </span>
                              <span className="text-xs font-mono tabular-nums text-[#D4AF37]">
                                Up to {table.capacity} Guests
                              </span>
                            </div>
                            <p className="text-xs mt-1">{table.zone}</p>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#9E998E] mb-1.5">Full Name</label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full px-3 py-2.5 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#9E998E] mb-1.5">Phone Number</label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+91 98..."
                      className="w-full px-3 py-2.5 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#9E998E] mb-1.5">Email Address</label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3 py-2.5 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#9E998E] mb-1.5">
                    Special Requests (Occasion, Seating, Dietary)
                  </label>
                  <textarea
                    rows={3}
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    placeholder="Anniversary celebration, high-chair, or chef dietary notes..."
                    className="w-full px-3 py-2.5 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                {errorMsg && (
                  <div className="p-3 rounded-lg bg-red-950/50 border border-red-500/40 text-sm text-red-200">
                    {errorMsg}
                  </div>
                )}

                {currentUser ? (
                  <button
                    type="submit"
                    disabled={availableTables.length === 0}
                    className="w-full py-3.5 px-6 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-sm rounded-lg hover:bg-[#E5C76B] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Confirm Reservation Request
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate('auth')}
                    className="w-full py-3.5 px-6 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-sm rounded-lg hover:bg-[#E5C76B] transition-colors"
                  >
                    Sign In to Reserve a Table
                  </button>
                )}
              </form>
            )}
          </div>

          {/* Right Column: Lounge Zones & Customer's Active Reservations */}
          <div className="lg:col-span-5 space-y-6">
            <div className="p-6 rounded-2xl bg-[#141418] border border-white/10 space-y-4">
              <h3 className="font-display text-xl font-semibold text-[#F5F2EB]">
                Dining Zones &amp; Etiquette
              </h3>
              <ul className="space-y-3 text-sm text-[#9E998E]">
                <li>
                  <strong className="text-[#F5F2EB]">Main Dining:</strong> Intimate candlelit tables beside the open charcoal hearth.
                </li>
                <li>
                  <strong className="text-[#F5F2EB]">Highbar Lounge:</strong> Front-row mixology seating overlooking our backlit amber cellar.
                </li>
                <li>
                  <strong className="text-[#F5F2EB]">Private Booths:</strong> Semi-secluded velvet banquettes for 6–8 guests.
                </li>
                <li>
                  <strong className="text-[#F5F2EB]">Chef Counter:</strong> Direct view of final plating and tasting course preparation.
                </li>
              </ul>
            </div>

            <div className="p-6 rounded-2xl bg-[#141418] border border-white/10 space-y-4">
              <h3 className="font-display text-xl font-semibold text-[#F5F2EB]">
                Your Upcoming Reservations
              </h3>
              {!currentUser ? (
                <p className="text-sm text-[#9E998E]">
                  Sign in to view your reservation history and manage bookings.
                </p>
              ) : myReservations.length === 0 ? (
                <p className="text-sm text-[#9E998E]">
                  You have no reservations yet. Submit the form to reserve your first table.
                </p>
              ) : (
                <div className="space-y-3">
                  {myReservations.map((res) => (
                    <div
                      key={res.id}
                      className="p-4 rounded-xl bg-[#0B0B0D] border border-white/10 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono text-[#D4AF37] font-semibold">
                          {res.reservationCode}
                        </span>
                        <span
                          className={`font-medium ${
                            res.status === 'Confirmed'
                              ? 'text-emerald-400'
                              : res.status === 'Cancelled'
                              ? 'text-red-400'
                              : res.status === 'Completed'
                              ? 'text-[#9E998E]'
                              : 'text-amber-400'
                          }`}
                        >
                          Status: {res.status}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-[#F5F2EB]">
                        {res.date} · {res.timeSlot} · Table {res.tableNumber} ({res.guests} guests)
                      </p>
                      {res.specialRequests && (
                        <p className="text-xs text-[#9E998E]">{res.specialRequests}</p>
                      )}
                      {(res.status === 'Pending' || res.status === 'Confirmed') && (
                        <button
                          type="button"
                          onClick={() => updateReservation(res.id, { status: 'Cancelled' })}
                          className="text-xs text-red-400 hover:underline pt-1"
                        >
                          Cancel Reservation
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

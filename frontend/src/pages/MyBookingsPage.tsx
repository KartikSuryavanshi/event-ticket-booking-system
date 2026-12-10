import {
  Armchair,
  CalendarCheck2,
  CalendarDays,
  MapPin,
  Ticket,
  TicketX,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { PageLoader } from '../components/Spinner';
import { getErrorMessage } from '../lib/api';
import { getCategoryMeta } from '../lib/categories';
import { bookingsApi } from '../lib/endpoints';
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatRelativeDay,
  isEventPast,
} from '../lib/format';
import type { Booking } from '../lib/types';

function statusBadge(status: Booking['status']) {
  if (status === 'CONFIRMED') {
    return 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100';
  }
  return 'bg-slate-100 text-slate-500 ring-1 ring-slate-200';
}

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setBookings(await bookingsApi.mine());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const updated = await bookingsApi.cancel(cancelTarget.id);
      setBookings((current) =>
        current.map((booking) => (booking.id === updated.id ? updated : booking)),
      );
      toast.success('Booking cancelled and seats released.');
      setCancelTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  const confirmed = bookings.filter((booking) => booking.status === 'CONFIRMED');
  const upcoming = confirmed.filter((booking) => !isEventPast(booking.event.dateTime));
  const spent = confirmed.reduce((total, booking) => total + booking.totalPrice, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">My Bookings</h1>
          <p className="mt-1 text-slate-500">
            Every ticket you&apos;ve reserved, all in one place.
          </p>
        </div>
        <Link
          to="/events"
          className="inline-flex w-fit items-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
        >
          <Ticket className="h-4 w-4" />
          Browse events
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: 'Total bookings', value: bookings.length, icon: Ticket },
          { label: 'Upcoming', value: upcoming.length, icon: CalendarCheck2 },
          { label: 'Total spent', value: formatCurrency(spent), icon: Armchair },
        ].map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-400">{label}</p>
              <p className="text-xl font-bold text-slate-900">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {loading ? (
        <PageLoader label="Loading your bookings…" />
      ) : error ? (
        <EmptyState
          icon={<XCircle className="h-7 w-7" />}
          title="Could not load bookings"
          description={error}
          action={
            <button
              type="button"
              onClick={() => void load()}
              className="rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Try again
            </button>
          }
        />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={<TicketX className="h-7 w-7" />}
          title="No bookings yet"
          description="When you book an event, your tickets will show up here."
          action={
            <Link
              to="/events"
              className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              <Ticket className="h-4 w-4" />
              Find an event
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((booking, index) => {
            const meta = getCategoryMeta(booking.event.category);
            const { Icon } = meta;
            const cancellable =
              booking.status === 'CONFIRMED' && !isEventPast(booking.event.dateTime);

            return (
              <article
                key={booking.id}
                className="animate-fade-in overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-soft"
                style={{ animationDelay: `${index * 40}ms` }}
              >
                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                  <div
                    className={`flex h-20 w-full shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${meta.gradient} text-white sm:w-20`}
                  >
                    <Icon className="h-8 w-8" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-lg font-semibold text-slate-900">
                        {booking.event.name}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${statusBadge(
                          booking.status,
                        )}`}
                      >
                        {booking.status === 'CONFIRMED' ? 'Confirmed' : 'Cancelled'}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-slate-400" />
                        {booking.event.venue}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="h-4 w-4 text-slate-400" />
                        {formatDateTime(booking.event.dateTime)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      Booked {formatDate(booking.bookedAt)} · Ref #{booking.id.slice(-6).toUpperCase()}
                      {booking.status === 'CONFIRMED' && (
                        <span className="ml-2 font-medium text-slate-500">
                          {formatRelativeDay(booking.event.dateTime)}
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-6 sm:flex-col sm:items-end sm:justify-center sm:gap-2">
                    <div className="text-right">
                      <p className="text-xs uppercase tracking-wide text-slate-400">
                        {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}
                      </p>
                      <p className="text-xl font-bold text-slate-900">
                        {formatCurrency(booking.totalPrice)}
                      </p>
                    </div>
                    {cancellable ? (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(booking)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
                      >
                        <TicketX className="h-4 w-4" />
                        Cancel
                      </button>
                    ) : (
                      <span className="text-xs font-medium text-slate-400">
                        {booking.status === 'CANCELLED'
                          ? 'Refunded'
                          : 'Event started'}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel this booking?"
        description={
          cancelTarget
            ? `${cancelTarget.tickets} ticket(s) for ${cancelTarget.event.name} will be released and ${formatCurrency(
                cancelTarget.totalPrice,
              )} refunded. This cannot be undone.`
            : ''
        }
        confirmLabel="Cancel booking"
        cancelLabel="Keep booking"
        danger
        loading={cancelling}
        onConfirm={() => void handleCancel()}
        onClose={() => setCancelTarget(null)}
      />
    </div>
  );
}

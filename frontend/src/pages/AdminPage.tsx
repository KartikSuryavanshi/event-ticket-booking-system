import {
  Armchair,
  CalendarDays,
  CircleSlash,
  Pencil,
  Plus,
  Ticket,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { EventFormModal } from '../components/EventFormModal';
import { PageLoader } from '../components/Spinner';
import { getErrorMessage } from '../lib/api';
import { getCategoryMeta } from '../lib/categories';
import { eventsApi } from '../lib/endpoints';
import { formatCurrency, formatDateTime, isEventPast } from '../lib/format';
import type { EventItem } from '../lib/types';

function sortByDate(events: EventItem[]): EventItem[] {
  return [...events].sort(
    (a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime(),
  );
}

export function AdminPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await eventsApi.search({ includePast: true });
      setEvents(sortByDate(data));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const upsert = (saved: EventItem) => {
    setEvents((current) => {
      const exists = current.some((event) => event.id === saved.id);
      const next = exists
        ? current.map((event) => (event.id === saved.id ? saved : event))
        : [...current, saved];
      return sortByDate(next);
    });
  };

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (event: EventItem) => {
    setEditing(event);
    setFormOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await eventsApi.remove(deleteTarget.id);
      setEvents((current) => current.filter((event) => event.id !== deleteTarget.id));
      toast.success('Event deleted.');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const upcomingCount = events.filter((event) => !isEventPast(event.dateTime)).length;
  const soldOutCount = events.filter((event) => event.seatsAvailable <= 0).length;

  const stats = [
    { label: 'Total events', value: events.length, icon: Ticket },
    { label: 'Upcoming', value: upcomingCount, icon: TrendingUp },
    { label: 'Sold out', value: soldOutCount, icon: CircleSlash },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Manage events</h1>
          <p className="mt-1 text-slate-500">
            Create, edit, delete events and top up available seats.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex w-fit items-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Add event
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, icon: Icon }) => (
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
        <PageLoader label="Loading events…" />
      ) : error ? (
        <EmptyState
          icon={<CircleSlash className="h-7 w-7" />}
          title="Could not load events"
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
      ) : events.length === 0 ? (
        <EmptyState
          icon={<Ticket className="h-7 w-7" />}
          title="No events yet"
          description="Create your first event to start selling tickets."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              <Plus className="h-4 w-4" />
              Add event
            </button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-soft">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-semibold">Event</th>
                  <th className="px-5 py-3 font-semibold">Category</th>
                  <th className="px-5 py-3 font-semibold">Date &amp; time</th>
                  <th className="px-5 py-3 font-semibold">Price</th>
                  <th className="px-5 py-3 font-semibold">Seats</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((event) => {
                  const meta = getCategoryMeta(event.category);
                  const { Icon } = meta;
                  const past = isEventPast(event.dateTime);
                  const soldOut = event.seatsAvailable <= 0;
                  return (
                    <tr key={event.id} className="transition hover:bg-slate-50/60">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">{event.name}</p>
                        <p className="font-mono text-xs text-slate-400">{event.code}</p>
                        <p className="mt-0.5 text-xs text-slate-400">{event.venue}</p>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${meta.badgeClass}`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          {meta.label}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                        {formatDateTime(event.dateTime)}
                        {past && (
                          <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                            Past
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-700">
                        {formatCurrency(event.ticketPrice)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`font-semibold ${
                            soldOut ? 'text-rose-600' : 'text-emerald-600'
                          }`}
                        >
                          {event.seatsAvailable}
                        </span>
                        <span className="ml-1 text-xs text-slate-400">
                          {soldOut ? 'sold out' : 'left'}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSeatsEvent(event)}
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-brand-50 hover:text-brand-600"
                            title="Add seats"
                          >
                            <Armchair className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(event)}
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                            title="Edit event"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(event)}
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                            title="Delete event"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex items-center gap-2 border-t border-slate-100 px-5 py-3 text-xs text-slate-400">
            <CalendarDays className="h-4 w-4" />
            Showing all events, including past ones.
          </div>
        </div>
      )}

      <EventFormModal
        open={formOpen}
        initial={editing}
        onClose={() => setFormOpen(false)}
        onSaved={upsert}
      />

      <AddSeatsModal
        event={seatsEvent}
        open={Boolean(seatsEvent)}
        onClose={() => setSeatsEvent(null)}
        onSaved={upsert}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this event?"
        description={
          deleteTarget
            ? `"${deleteTarget.name}" and all of its bookings will be permanently removed. This cannot be undone.`
            : ''
        }
        confirmLabel="Delete event"
        danger
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

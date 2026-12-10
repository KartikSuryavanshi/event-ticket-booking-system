import { CalendarX2, RefreshCw, SearchX, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { BookingModal } from '../components/BookingModal';
import { EmptyState } from '../components/EmptyState';
import { EventCard } from '../components/EventCard';
import { SearchFilters } from '../components/SearchFilters';
import { PageLoader } from '../components/Spinner';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../lib/api';
import { eventsApi } from '../lib/endpoints';
import type { Booking, EventItem, EventSearchParams } from '../lib/types';

export function EventsPage() {
  const { user, isAdmin } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeFilters, setActiveFilters] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);

  const loadUpcoming = useCallback(async () => {
    setLoading(true);
    setError(null);
    setActiveFilters(false);
    try {
      setEvents(await eventsApi.list());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUpcoming();
  }, [loadUpcoming]);

  const handleSearch = async (params: EventSearchParams) => {
    setSearching(true);
    setError(null);
    setActiveFilters(true);
    try {
      setEvents(await eventsApi.search(params));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSearching(false);
    }
  };

  const openBooking = (event: EventItem) => {
    setSelectedEvent(event);
    setBookingOpen(true);
  };

  const handleBooked = (booking: Booking) => {
    setEvents((current) =>
      current.map((event) =>
        event.id === booking.eventId
          ? { ...event, seatsAvailable: event.seatsAvailable - booking.tickets }
          : event,
      ),
    );
  };

  const firstName = user?.name.split(' ')[0] ?? 'there';

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 via-brand-600 to-violet-700 px-6 py-8 text-white shadow-card sm:px-10 sm:py-10">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-20 right-24 h-48 w-48 rounded-full bg-fuchsia-400/20 blur-3xl" />
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide backdrop-blur">
            <Sparkles className="h-3.5 w-3.5" />
            {events.length} upcoming event{events.length === 1 ? '' : 's'}
          </span>
          <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
            Hey {firstName}, find your next experience.
          </h1>
          <p className="mt-2 max-w-xl text-white/80">
            Browse what&apos;s happening around you, reserve your seats and keep every
            booking in one place.
          </p>
          {isAdmin && (
            <p className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-sm text-white/90">
              You&apos;re signed in as an admin — manage events from the{' '}
              <span className="font-semibold">Manage</span> tab.
            </p>
          )}
        </div>
      </section>

      <SearchFilters
        onSearch={handleSearch}
        onReset={loadUpcoming}
        loading={searching}
      />

      {loading ? (
        <PageLoader label="Loading events…" />
      ) : error ? (
        <EmptyState
          icon={<CalendarX2 className="h-7 w-7" />}
          title="Could not load events"
          description={error}
          action={
            <button
              type="button"
              onClick={() => void loadUpcoming()}
              className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              <RefreshCw className="h-4 w-4" />
              Try again
            </button>
          }
        />
      ) : events.length === 0 ? (
        <EmptyState
          icon={<SearchX className="h-7 w-7" />}
          title={activeFilters ? 'No events match your filters' : 'No upcoming events yet'}
          description={
            activeFilters
              ? 'Try adjusting your search terms, dates or price range.'
              : 'Check back soon — new events are added regularly.'
          }
          action={
            activeFilters ? (
              <button
                type="button"
                onClick={() => void loadUpcoming()}
                className="rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Clear filters
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event, index) => (
            <EventCard key={event.id} event={event} onBook={openBooking} index={index} />
          ))}
        </div>
      )}

      <BookingModal
        event={selectedEvent}
        open={bookingOpen}
        onClose={() => setBookingOpen(false)}
        onSuccess={handleBooked}
      />
    </div>
  );
}

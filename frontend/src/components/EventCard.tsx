import { Armchair, CalendarDays, MapPin, Ticket } from 'lucide-react';
import { getCategoryMeta } from '../lib/categories';
import { formatCurrency, formatDateTime, formatRelativeDay, isEventPast } from '../lib/format';
import type { EventItem } from '../lib/types';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
  index?: number;
}

export function EventCard({ event, onBook, index = 0 }: EventCardProps) {
  const meta = getCategoryMeta(event.category);
  const { Icon } = meta;
  const isPast = isEventPast(event.dateTime);
  const isSoldOut = event.seatsAvailable <= 0;
  const disabled = isPast || isSoldOut;

  return (
    <article
      className="group flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-xl animate-fade-in"
      style={{ animationDelay: `${index * 40}ms` }}
    >
      <div className={`relative flex h-28 items-center justify-between bg-gradient-to-br ${meta.gradient} px-5 text-white`}>
        <div className="flex flex-col gap-1">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide">
            <Icon className="h-3.5 w-3.5" />
            {meta.label}
          </span>
          <span className="text-xs font-mono font-medium text-white/80">{event.code}</span>
        </div>
        <Icon className="h-14 w-14 text-white/25" strokeWidth={1.5} />
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div>
          <h3 className="line-clamp-2 text-lg font-semibold text-slate-900">{event.name}</h3>
          <div className="mt-2 flex items-center gap-1.5 text-sm text-slate-500">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
            <CalendarDays className="h-4 w-4 shrink-0 text-slate-400" />
            <span>{formatDateTime(event.dateTime)}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-600">
            <Armchair className="h-3.5 w-3.5" />
            {isSoldOut ? 'Sold out' : `${event.seatsAvailable} seats left`}
          </span>
          <span
            className={`rounded-full px-2.5 py-1 font-medium ${
              isPast ? 'bg-slate-100 text-slate-500' : 'bg-emerald-50 text-emerald-600'
            }`}
          >
            {formatRelativeDay(event.dateTime)}
          </span>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-400">From</p>
            <p className="text-xl font-bold text-slate-900">
              {formatCurrency(event.ticketPrice)}
            </p>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onBook(event)}
            className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-soft transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
          >
            <Ticket className="h-4 w-4" />
            {isPast ? 'Ended' : isSoldOut ? 'Sold out' : 'Book'}
          </button>
        </div>
      </div>
    </article>
  );
}

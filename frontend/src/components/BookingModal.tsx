import { Minus, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../lib/api';
import { eventsApi } from '../lib/endpoints';
import { formatCurrency, formatDateTime } from '../lib/format';
import type { Booking, EventItem } from '../lib/types';
import { Spinner } from './Spinner';
import { Modal } from './Modal';

interface BookingModalProps {
  event: EventItem | null;
  open: boolean;
  onClose: () => void;
  onSuccess: (booking: Booking) => void;
}

export function BookingModal({ event, open, onClose, onSuccess }: BookingModalProps) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) setTickets(1);
  }, [open, event?.id]);

  if (!event) return null;

  const max = Math.max(event.seatsAvailable, 1);
  const clamped = Math.min(Math.max(tickets, 1), max);
  const total = event.ticketPrice * clamped;

  const change = (delta: number) => {
    setTickets((current) => Math.min(Math.max(current + delta, 1), max));
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const booking = await eventsApi.book(event.id, clamped);
      toast.success(`Booked ${clamped} ticket${clamped > 1 ? 's' : ''} for ${event.name}!`);
      onSuccess(booking);
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Book your tickets"
      description={event.name}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || event.seatsAvailable <= 0}
            className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {submitting && <Spinner className="h-4 w-4" />}
            Confirm booking
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">When</span>
            <span className="font-medium text-slate-700">{formatDateTime(event.dateTime)}</span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-slate-400">Price per ticket</span>
            <span className="font-medium text-slate-700">{formatCurrency(event.ticketPrice)}</span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-slate-400">Seats available</span>
            <span className="font-medium text-slate-700">{event.seatsAvailable}</span>
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Number of tickets
          </label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => change(-1)}
              disabled={clamped <= 1}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Decrease tickets"
            >
              <Minus className="h-4 w-4" />
            </button>
            <input
              type="number"
              min={1}
              max={max}
              value={clamped}
              onChange={(event_) => {
                const next = Number(event_.target.value);
                if (Number.isFinite(next)) setTickets(next);
              }}
              className="h-11 w-20 rounded-xl border border-slate-200 text-center text-lg font-semibold text-slate-900 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
            />
            <button
              type="button"
              onClick={() => change(1)}
              disabled={clamped >= max}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Increase tickets"
            >
              <Plus className="h-4 w-4" />
            </button>
            <span className="ml-auto text-sm text-slate-400">Max {max}</span>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-brand-100 bg-brand-50 px-4 py-3">
          <span className="text-sm font-medium text-brand-700">Total</span>
          <span className="text-2xl font-bold text-brand-700">{formatCurrency(total)}</span>
        </div>
      </div>
    </Modal>
  );
}

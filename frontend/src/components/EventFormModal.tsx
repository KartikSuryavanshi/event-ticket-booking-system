import { useEffect, useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../lib/api';
import { CATEGORY_OPTIONS, getCategoryMeta } from '../lib/categories';
import { eventsApi } from '../lib/endpoints';
import { defaultEventDateLocal, toDateTimeLocal } from '../lib/format';
import type { EventItem } from '../lib/types';
import { Modal } from './Modal';
import { Spinner } from './Spinner';

interface EventFormModalProps {
  open: boolean;
  initial: EventItem | null;
  onClose: () => void;
  onSaved: (event: EventItem) => void;
}

interface FormState {
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: string;
  seatsAvailable: string;
}

function emptyForm(): FormState {
  return {
    code: '',
    name: '',
    venue: '',
    category: 'concert',
    dateTime: defaultEventDateLocal(),
    ticketPrice: '',
    seatsAvailable: '',
  };
}

function fromEvent(event: EventItem): FormState {
  return {
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    dateTime: toDateTimeLocal(event.dateTime),
    ticketPrice: String(event.ticketPrice),
    seatsAvailable: String(event.seatsAvailable),
  };
}

export function EventFormModal({ open, initial, onClose, onSaved }: EventFormModalProps) {
  const [form, setForm] = useState<FormState>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setForm(initial ? fromEvent(initial) : emptyForm());
    setError(null);
  }, [open, initial]);

  const update = (key: keyof FormState, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const payload = {
        code: form.code.trim(),
        name: form.name.trim(),
        venue: form.venue.trim(),
        category: form.category,
        dateTime: new Date(form.dateTime).toISOString(),
        ticketPrice: Number(form.ticketPrice),
        seatsAvailable: Number(form.seatsAvailable),
      };
      const saved = initial
        ? await eventsApi.update(initial.id, payload)
        : await eventsApi.create(payload);
      toast.success(initial ? 'Event updated.' : 'Event created.');
      onSaved(saved);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'h-11 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-900 outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-100';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit event' : 'Create a new event'}
      description={
        initial
          ? 'Update the details below. The event code must remain unique.'
          : 'Fill in the details to publish a new event.'
      }
      maxWidth="max-w-2xl"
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
            type="submit"
            form="event-form"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:bg-slate-300"
          >
            {submitting && <Spinner className="h-4 w-4" />}
            {initial ? 'Save changes' : 'Create event'}
          </button>
        </>
      }
    >
      <form id="event-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">
              Event code
            </span>
            <input
              required
              value={form.code}
              onChange={(event) => update('code', event.target.value)}
              placeholder="SUMMER-2026"
              className={`${inputClass} font-mono uppercase`}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">Category</span>
            <select
              value={form.category}
              onChange={(event) => update('category', event.target.value)}
              className={inputClass}
            >
              {CATEGORY_OPTIONS.map((category) => (
                <option key={category} value={category}>
                  {getCategoryMeta(category).label}
                </option>
              ))}
            </select>
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-sm font-medium text-slate-700">Event name</span>
            <input
              required
              value={form.name}
              onChange={(event) => update('name', event.target.value)}
              placeholder="Summer Music Festival"
              className={inputClass}
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-sm font-medium text-slate-700">Venue</span>
            <input
              required
              value={form.venue}
              onChange={(event) => update('venue', event.target.value)}
              placeholder="Central Park Arena"
              className={inputClass}
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-sm font-medium text-slate-700">
              Date &amp; time
            </span>
            <input
              required
              type="datetime-local"
              value={form.dateTime}
              onChange={(event) => update('dateTime', event.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">
              Ticket price (USD)
            </span>
            <input
              required
              type="number"
              min={0}
              step="0.01"
              value={form.ticketPrice}
              onChange={(event) => update('ticketPrice', event.target.value)}
              placeholder="75.00"
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">
              Seats available
            </span>
            <input
              required
              type="number"
              min={0}
              step="1"
              value={form.seatsAvailable}
              onChange={(event) => update('seatsAvailable', event.target.value)}
              placeholder="200"
              className={inputClass}
            />
          </label>
        </div>
      </form>
    </Modal>
  );
}

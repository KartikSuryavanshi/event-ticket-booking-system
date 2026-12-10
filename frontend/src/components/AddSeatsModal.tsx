import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../lib/api';
import { eventsApi } from '../lib/endpoints';
import type { EventItem } from '../lib/types';
import { Modal } from './Modal';
import { Spinner } from './Spinner';

interface AddSeatsModalProps {
  event: EventItem | null;
  open: boolean;
  onClose: () => void;
  onSaved: (event: EventItem) => void;
}

const QUICK_AMOUNTS = [10, 50, 100];

export function AddSeatsModal({ event, open, onClose, onSaved }: AddSeatsModalProps) {
  const [seats, setSeats] = useState('10');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) setSeats('10');
  }, [open, event?.id]);

  if (!event) return null;

  const amount = Number(seats);
  const valid = Number.isInteger(amount) && amount >= 1;

  const handleSubmit = async () => {
    if (!valid) {
      toast.error('Enter a whole number of at least 1 seat.');
      return;
    }
    setSubmitting(true);
    try {
      const updated = await eventsApi.addSeats(event.id, amount);
      toast.success(`Added ${amount} seats to ${event.name}.`);
      onSaved(updated);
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
      title="Add seats"
      description={event.name}
      maxWidth="max-w-md"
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
            disabled={submitting || !valid}
            className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:bg-slate-300"
          >
            {submitting && <Spinner className="h-4 w-4" />}
            Add seats
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm">
          <span className="text-slate-500">Currently available</span>
          <span className="font-semibold text-slate-800">{event.seatsAvailable} seats</span>
        </div>

        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-slate-700">
            How many seats to add?
          </span>
          <input
            type="number"
            min={1}
            step={1}
            value={seats}
            onChange={(event_) => setSeats(event_.target.value)}
            className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-900 outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
          />
        </label>

        <div className="flex gap-2">
          {QUICK_AMOUNTS.map((quick) => (
            <button
              key={quick}
              type="button"
              onClick={() => setSeats(String(quick))}
              className="rounded-full border border-slate-200 px-4 py-1.5 text-sm font-medium text-slate-600 transition hover:border-brand-300 hover:text-brand-600"
            >
              +{quick}
            </button>
          ))}
        </div>

        {valid && (
          <p className="text-sm text-slate-500">
            New total will be{' '}
            <span className="font-semibold text-slate-800">
              {event.seatsAvailable + amount} seats
            </span>
            .
          </p>
        )}
      </div>
    </Modal>
  );
}

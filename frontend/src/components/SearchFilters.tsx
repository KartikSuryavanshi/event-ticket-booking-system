import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { CATEGORY_OPTIONS, getCategoryMeta } from '../lib/categories';
import type { EventSearchParams } from '../lib/types';
import { Spinner } from './Spinner';

interface SearchFiltersProps {
  onSearch: (params: EventSearchParams) => void;
  onReset: () => void;
  loading?: boolean;
}

interface FormState {
  name: string;
  venue: string;
  category: string;
  dateFrom: string;
  dateTo: string;
  minPrice: string;
  maxPrice: string;
}

const EMPTY: FormState = {
  name: '',
  venue: '',
  category: '',
  dateFrom: '',
  dateTo: '',
  minPrice: '',
  maxPrice: '',
};

export function SearchFilters({ onSearch, onReset, loading = false }: SearchFiltersProps) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [expanded, setExpanded] = useState(false);

  const update = (key: keyof FormState, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const params: EventSearchParams = {};
    if (form.name.trim()) params.name = form.name.trim();
    if (form.venue.trim()) params.venue = form.venue.trim();
    if (form.category) params.category = form.category;
    if (form.dateFrom) params.dateFrom = `${form.dateFrom}T00:00:00.000`;
    if (form.dateTo) params.dateTo = `${form.dateTo}T23:59:59.999`;
    if (form.minPrice.trim()) params.minPrice = Number(form.minPrice);
    if (form.maxPrice.trim()) params.maxPrice = Number(form.maxPrice);
    onSearch(params);
  };

  const handleReset = () => {
    setForm(EMPTY);
    onReset();
  };

  const inputClass =
    'h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-100';

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-soft sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={form.name}
            onChange={(event) => update('name', event.target.value)}
            placeholder="Search events by name…"
            className={`${inputClass} pl-10`}
            aria-label="Search by event name"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </button>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:bg-slate-300"
          >
            {loading ? <Spinner className="h-4 w-4" /> : <Search className="h-4 w-4" />}
            Search
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-sm">
            <span className="mb-1 block font-medium text-slate-600">Venue</span>
            <input
              value={form.venue}
              onChange={(event) => update('venue', event.target.value)}
              placeholder="Any venue"
              className={inputClass}
            />
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium text-slate-600">Category</span>
            <select
              value={form.category}
              onChange={(event) => update('category', event.target.value)}
              className={inputClass}
            >
              <option value="">All categories</option>
              {CATEGORY_OPTIONS.map((category) => (
                <option key={category} value={category}>
                  {getCategoryMeta(category).label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium text-slate-600">From date</span>
            <input
              type="date"
              value={form.dateFrom}
              onChange={(event) => update('dateFrom', event.target.value)}
              className={inputClass}
            />
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium text-slate-600">To date</span>
            <input
              type="date"
              value={form.dateTo}
              onChange={(event) => update('dateTo', event.target.value)}
              className={inputClass}
            />
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium text-slate-600">Min price</span>
            <input
              type="number"
              min={0}
              value={form.minPrice}
              onChange={(event) => update('minPrice', event.target.value)}
              placeholder="$0"
              className={inputClass}
            />
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium text-slate-600">Max price</span>
            <input
              type="number"
              min={0}
              value={form.maxPrice}
              onChange={(event) => update('maxPrice', event.target.value)}
              placeholder="Any"
              className={inputClass}
            />
          </label>
          <div className="sm:col-span-2 lg:col-span-3">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <RotateCcw className="h-4 w-4" />
              Reset filters
            </button>
          </div>
        </div>
      )}
    </form>
  );
}

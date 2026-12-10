import {
  Clapperboard,
  Music,
  Presentation,
  Sparkles,
  Trophy,
  type LucideIcon,
} from 'lucide-react';

export interface CategoryMeta {
  label: string;
  Icon: LucideIcon;
  badgeClass: string;
  gradient: string;
  ring: string;
}

const CATEGORY_META: Record<string, CategoryMeta> = {
  concert: {
    label: 'Concert',
    Icon: Music,
    badgeClass: 'bg-fuchsia-100 text-fuchsia-700',
    gradient: 'from-fuchsia-500 to-purple-600',
    ring: 'ring-fuchsia-200',
  },
  conference: {
    label: 'Conference',
    Icon: Presentation,
    badgeClass: 'bg-sky-100 text-sky-700',
    gradient: 'from-sky-500 to-blue-600',
    ring: 'ring-sky-200',
  },
  sports: {
    label: 'Sports',
    Icon: Trophy,
    badgeClass: 'bg-emerald-100 text-emerald-700',
    gradient: 'from-emerald-500 to-teal-600',
    ring: 'ring-emerald-200',
  },
  theatre: {
    label: 'Theatre',
    Icon: Clapperboard,
    badgeClass: 'bg-amber-100 text-amber-700',
    gradient: 'from-amber-500 to-orange-600',
    ring: 'ring-amber-200',
  },
};

const FALLBACK: CategoryMeta = {
  label: 'Event',
  Icon: Sparkles,
  badgeClass: 'bg-indigo-100 text-indigo-700',
  gradient: 'from-indigo-500 to-violet-600',
  ring: 'ring-indigo-200',
};

export const CATEGORY_OPTIONS = ['concert', 'conference', 'sports', 'theatre'] as const;

export function getCategoryMeta(category: string): CategoryMeta {
  return CATEGORY_META[category.toLowerCase()] ?? { ...FALLBACK, label: category };
}

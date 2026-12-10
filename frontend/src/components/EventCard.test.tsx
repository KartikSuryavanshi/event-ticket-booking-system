import { render, screen } from '@testing-library/react';
import { EventCard } from './EventCard';
import type { EventItem } from '../lib/types';

function buildEvent(overrides: Partial<EventItem> = {}): EventItem {
  return {
    id: 'evt_1',
    code: 'SUMMER-2026',
    name: 'Summer Music Festival',
    venue: 'Central Park Arena',
    category: 'concert',
    dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    ticketPrice: 75.5,
    seatsAvailable: 10,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

describe('EventCard', () => {
  it('renders event details and an enabled book button', () => {
    render(<EventCard event={buildEvent()} onBook={() => undefined} />);

    expect(screen.getByText('Summer Music Festival')).toBeInTheDocument();
    expect(screen.getByText('Central Park Arena')).toBeInTheDocument();
    expect(screen.getByText('$75.50')).toBeInTheDocument();
    expect(screen.getByText('10 seats left')).toBeInTheDocument();

    const button = screen.getByRole('button', { name: /book/i });
    expect(button).toBeEnabled();
  });

  it('disables the button when sold out', () => {
    render(
      <EventCard event={buildEvent({ seatsAvailable: 0 })} onBook={() => undefined} />,
    );

    expect(screen.getAllByText('Sold out').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('disables the button for events that already started', () => {
    render(
      <EventCard
        event={buildEvent({ dateTime: new Date(Date.now() - 60_000).toISOString() })}
        onBook={() => undefined}
      />,
    );

    expect(screen.getByRole('button', { name: /ended/i })).toBeDisabled();
  });
});

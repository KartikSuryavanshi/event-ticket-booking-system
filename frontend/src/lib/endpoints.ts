import type { Booking, EventItem, EventSearchParams, EventPayload, AuthResponse, User } from './types';
import api from './api';

export const authApi = {
  async register(payload: { name: string; email: string; password: string }): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>('/auth/register', payload);
    return data;
  },
  async login(payload: { email: string; password: string }): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>('/auth/login', payload);
    return data;
  },
  async me(): Promise<User> {
    const { data } = await api.get<{ user: User }>('/auth/me');
    return data.user;
  },
};

export const eventsApi = {
  async list(): Promise<EventItem[]> {
    const { data } = await api.get<EventItem[]>('/events');
    return data;
  },
  async search(params: EventSearchParams): Promise<EventItem[]> {
    const query: Record<string, string | number | boolean> = {};
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        query[key] = value;
      }
    });
    const { data } = await api.get<EventItem[]>('/events/search', { params: query });
    return data;
  },
  async get(id: string): Promise<EventItem> {
    const { data } = await api.get<EventItem>(`/events/${id}`);
    return data;
  },
  async create(payload: EventPayload): Promise<EventItem> {
    const { data } = await api.post<EventItem>('/events', payload);
    return data;
  },
  async update(id: string, payload: Partial<EventPayload>): Promise<EventItem> {
    const { data } = await api.put<EventItem>(`/events/${id}`, payload);
    return data;
  },
  async remove(id: string): Promise<void> {
    await api.delete(`/events/${id}`);
  },
  async addSeats(id: string, seats: number): Promise<EventItem> {
    const { data } = await api.post<EventItem>(`/events/${id}/add-seats`, { seats });
    return data;
  },
  async book(id: string, tickets: number): Promise<Booking> {
    const { data } = await api.post<Booking>(`/events/${id}/book`, { tickets });
    return data;
  },
};

export const bookingsApi = {
  async mine(): Promise<Booking[]> {
    const { data } = await api.get<Booking[]>('/bookings/me');
    return data;
  },
  async cancel(id: string): Promise<Booking> {
    const { data } = await api.post<Booking>(`/bookings/${id}/cancel`);
    return data;
  },
};

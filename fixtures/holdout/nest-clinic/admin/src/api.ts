const BASE_URL = import.meta.env.VITE_API_URL as string;

export interface AdminAppointment {
  id: string;
  startsAt: string;
  status: 'pending_payment' | 'confirmed' | 'cancelled';
  patientName: string;
  practitionerName: string;
}

export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`Request failed with status ${status}`);
  }
}

let accessToken: string | null = null;

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    signal: AbortSignal.timeout(10_000),
    headers: {
      'content-type': 'application/json',
      ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
    },
  });
  if (!response.ok) throw new ApiError(response.status);
  return (await response.json()) as T;
}

export async function login(email: string, password: string): Promise<void> {
  const result = await request<{ accessToken: string; role: string }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  if (result.role !== 'admin') throw new ApiError(403);
  accessToken = result.accessToken;
}

export const listAppointments = (page: number, limit: number) =>
  request<AdminAppointment[]>(`/admin/appointments?page=${page}&limit=${limit}`);

export const cancelAppointment = (id: string) =>
  request<unknown>(`/admin/appointments/${encodeURIComponent(id)}/cancel`, { method: 'PATCH' });

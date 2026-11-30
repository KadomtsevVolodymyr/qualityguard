import { apiBaseUrl } from "../config";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export type Review = { id: string; author: string; body: string };

export type Product = {
  id: string;
  name: string;
  priceCents: number;
  imageUrl: string;
  category: string;
  descriptionHtml: string;
  reviews: Review[];
};

export type ListParams = { page: number; query: string; category: string; sort: string };

export type OrderInput = {
  email: string;
  address: string;
  city: string;
  postalCode: string;
  cardToken: string;
  items: { id: string; quantity: number }[];
};

const REQUEST_TIMEOUT_MS = 15000;

export async function request<T>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  init.signal?.addEventListener("abort", () => controller.abort());
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, { ...init, headers, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) throw new ApiError(response.status, `Request failed: ${response.status}`);
  return (await response.json()) as T;
}

export function listProducts(params: ListParams, signal?: AbortSignal): Promise<Product[]> {
  const search = new URLSearchParams({
    page: String(params.page),
    q: params.query,
    category: params.category,
    sort: params.sort,
  });
  return request<Product[]>(`/products?${search.toString()}`, { signal });
}

export function getProduct(id: string, signal?: AbortSignal): Promise<Product> {
  return request<Product>(`/products/${encodeURIComponent(id)}`, { signal });
}

export function placeOrder(order: OrderInput, token?: string): Promise<{ orderId: string }> {
  return request<{ orderId: string }>("/orders", { method: "POST", body: JSON.stringify(order) }, token);
}

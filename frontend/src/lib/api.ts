export type Role = 'admin' | 'user';
export interface User { id: number; name: string; email: string; role: Role; phone?: string | null; company?: string | null; is_active?: number; created_at?: string; inquiries?: number }
export interface Service { id: number; slug: string; title: string; category: string; tagline: string; description: string; icon: string; image_url: string; features: string[]; deliverables: string[]; starting_price: number; is_active: boolean; is_featured: boolean; sort_order: number; created_at: string; related?: Service[] }
export interface Plan { id: number; name: string; tagline: string; monthly_price: number; currency: string; billing_note: string; features: string[]; is_popular: boolean; is_active: boolean; sort_order: number }
export interface CaseStudy { id: number; slug: string; title: string; client_name: string; industry: string; service: string; summary: string; challenge: string; solution: string; results: string[]; image_url: string; is_featured: boolean; is_active: boolean; sort_order: number; created_at: string; related?: CaseStudy[] }
export interface Testimonial { id: number; client_name: string; role: string; company: string; quote: string; rating: number; avatar_url: string; is_active: boolean; sort_order: number }
export interface Inquiry { id: number; user_id: number | null; type: 'contact' | 'quote'; name: string; email: string; phone?: string; company?: string; website?: string; service_id: number | null; plan_id: number | null; service_title?: string; plan_name?: string; budget?: string; subject: string; message: string; status: string; admin_note?: string; created_at: string; updated_at?: string }
export interface Paged<T> { data: T[]; page: number; limit: number; total: number; pages: number }

const BASE = (import.meta.env.VITE_API_URL as string | undefined) || '';
export const getToken = () => localStorage.getItem('amplivo_token');
export const setToken = (t: string | null) => (t ? localStorage.setItem('amplivo_token', t) : localStorage.removeItem('amplivo_token'));

export class ApiError extends Error { status: number; constructor(msg: string, status: number) { super(msg); this.status = status; } }

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers || {}) },
    });
  } catch { throw new ApiError('Cannot reach the server. Please try again in a moment.', 0); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError((data as any).error || `Request failed (${res.status})`, res.status);
  return data as T;
}
export const qs = (params: Record<string, string | number | undefined>) => {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') p.set(k, String(v)); });
  const s = p.toString(); return s ? `?${s}` : '';
};
export const money = (n: number, currency = 'PKR') => `${currency} ${Number(n || 0).toLocaleString('en-PK')}`;
export const fmtDate = (s?: string) => (s ? new Date(s.replace(' ', 'T') + (s.includes('Z') ? '' : 'Z')).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
export const STATUS_LABEL: Record<string, string> = { new: 'New', in_review: 'In review', quoted: 'Quoted', accepted: 'Accepted', closed: 'Closed' };
export const STATUS_STYLE: Record<string, string> = {
  new: 'bg-coral/15 text-coral', in_review: 'bg-violet/15 text-violet', quoted: 'bg-amber-100 text-amber-700',
  accepted: 'bg-emerald-100 text-emerald-700', closed: 'bg-ink/10 text-ink/50',
};

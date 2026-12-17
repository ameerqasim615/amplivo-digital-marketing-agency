import { useState, type ReactNode } from 'react';
import { Star, ChevronLeft, ChevronRight, SearchX, AlertTriangle, Search, Share2, MousePointerClick, Code2, Palette, PenLine, Mail, BarChart3, Sparkles, Megaphone, TrendingUp, Globe, Video, Target } from 'lucide-react';

export const FALLBACK_IMG = 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1200&q=80';
export function Img({ src, alt, className, eager }: { src?: string; alt: string; className?: string; eager?: boolean }) {
  const [err, setErr] = useState(false);
  return <img src={err || !src ? FALLBACK_IMG : src} alt={alt} loading={eager ? "eager" : "lazy"} onError={() => setErr(true)} className={className} />;
}
const ICONS: Record<string, any> = { Search, Share2, MousePointerClick, Code2, Palette, PenLine, Mail, BarChart3, Sparkles, Megaphone, TrendingUp, Globe, Video, Target };
export function ServiceIcon({ name, className = 'h-6 w-6' }: { name: string; className?: string }) {
  const Icon = ICONS[name] || Sparkles;
  return <Icon className={className} />;
}
export function Stars({ rating, className = 'h-4 w-4' }: { rating: number; className?: string }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={`${className} ${i <= rating ? 'fill-amber-400 text-amber-400' : 'fill-ink/10 text-ink/10'}`} />
      ))}
    </span>
  );
}
export function SectionHead({ eyebrow, title, sub, dark }: { eyebrow: string; title: ReactNode; sub?: string; dark?: boolean }) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <span className={`badge ${dark ? 'bg-white/10 text-peach' : 'bg-violet/10 text-violet'}`}>{eyebrow}</span>
      <h2 className={`mt-4 font-display text-3xl font-extrabold leading-tight sm:text-4xl lg:text-[2.75rem] ${dark ? 'text-white' : 'text-ink'}`}>{title}</h2>
      {sub && <p className={`mt-4 text-base leading-relaxed ${dark ? 'text-white/70' : 'text-ink/60'}`}>{sub}</p>}
    </div>
  );
}
export function Pagination({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <div className="mt-10 flex items-center justify-center gap-2">
      <button className="btn-ghost !px-3" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></button>
      {Array.from({ length: pages }, (_, i) => i + 1).filter((p) => p === 1 || p === pages || Math.abs(p - page) <= 1).map((p, i, arr) => (
        <span key={p} className="flex items-center gap-2">
          {i > 0 && arr[i - 1] !== p - 1 && <span className="text-ink/40">…</span>}
          <button onClick={() => onPage(p)} className={`h-10 w-10 rounded-full text-sm font-bold transition ${p === page ? 'grad-bg text-white' : 'border-2 border-ink/10 bg-white hover:border-violet'}`}>{p}</button>
        </span>
      ))}
      <button className="btn-ghost !px-3" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></button>
    </div>
  );
}
export function Empty({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="card flex flex-col items-center px-6 py-16 text-center">
      <SearchX className="h-12 w-12 text-violet/40" />
      <h3 className="mt-4 font-display text-xl font-bold">{title}</h3>
      {sub && <p className="mt-2 max-w-md text-sm text-ink/55">{sub}</p>}
    </div>
  );
}
export function CardSkeleton({ n = 6 }: { n?: number }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="card overflow-hidden"><div className="skeleton h-48" /><div className="space-y-3 p-6"><div className="skeleton h-5 w-2/3 rounded" /><div className="skeleton h-4 w-full rounded" /><div className="skeleton h-4 w-1/2 rounded" /></div></div>
      ))}
    </div>
  );
}
export function ConfirmModal({ open, title, message, confirmLabel = 'Delete', busy, onCancel, onConfirm }: {
  open: boolean; title: string; message: string; confirmLabel?: string; busy?: boolean; onCancel: () => void; onConfirm: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={title}>
      <div className="rise w-full max-w-md rounded-[1.75rem] bg-white p-7 shadow-2xl">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100"><AlertTriangle className="h-6 w-6 text-red-600" /></div>
        <h3 className="mt-4 font-display text-xl font-bold">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-ink/60">{message}</p>
        <div className="mt-6 flex gap-3">
          <button className="btn-ghost flex-1" onClick={onCancel} disabled={busy}>Cancel</button>
          <button className="flex-1 rounded-full bg-red-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-red-700 disabled:opacity-50" onClick={onConfirm} disabled={busy}>
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
export function Modal({ open, title, onClose, children, wide }: { open: boolean; title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-ink/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={title}>
      <div className={`rise my-8 w-full ${wide ? 'max-w-3xl' : 'max-w-xl'} rounded-[1.75rem] bg-white p-6 shadow-2xl sm:p-8`}>
        <div className="mb-5 flex items-center justify-between">
          <h3 className="font-display text-xl font-bold">{title}</h3>
          <button onClick={onClose} aria-label="Close" className="rounded-full bg-ink/5 px-3 py-1.5 text-sm font-bold hover:bg-ink/10">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

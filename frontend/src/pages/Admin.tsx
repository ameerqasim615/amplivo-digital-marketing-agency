import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  LayoutDashboard, Sparkles, CreditCard, Briefcase, Star, Inbox, Users, Plus, Search,
  Pencil, Trash2, Menu, X, TrendingUp, Eye, EyeOff,
} from 'lucide-react';
import { api, fmtDate, money, qs, STATUS_LABEL, STATUS_STYLE, type Paged } from '../lib/api';
import { useApp } from '../context/AppContext';
import { Logo } from '../components/layout';
import { ConfirmModal, Empty, Modal, Pagination, Stars } from '../components/ui';

type Tab = 'overview' | 'services' | 'pricing' | 'portfolio' | 'testimonials' | 'inquiries' | 'users';
const TABS: { id: Tab; label: string; icon: any }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'services', label: 'Services', icon: Sparkles },
  { id: 'pricing', label: 'Pricing plans', icon: CreditCard },
  { id: 'portfolio', label: 'Case studies', icon: Briefcase },
  { id: 'testimonials', label: 'Testimonials', icon: Star },
  { id: 'inquiries', label: 'Inquiries & quotes', icon: Inbox },
  { id: 'users', label: 'Users', icon: Users },
];
interface Field { key: string; label: string; type?: 'text' | 'textarea' | 'number' | 'checkbox' | 'list' | 'url'; required?: boolean; hint?: string }
interface EntityCfg { endpoint: string; singular: string; fields: Field[]; columns: { label: string; render: (r: any) => React.ReactNode }[] }
const ENTITIES: Record<string, EntityCfg> = {
  services: {
    endpoint: '/api/admin/services', singular: 'Service',
    fields: [
      { key: 'title', label: 'Title', required: true }, { key: 'category', label: 'Category', required: true },
      { key: 'tagline', label: 'Tagline' }, { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'icon', label: 'Icon name', hint: 'Search, Share2, MousePointerClick, Code2, Palette, PenLine, Mail, BarChart3, Sparkles, Megaphone, TrendingUp, Globe, Video, Target' },
      { key: 'image_url', label: 'Image URL', type: 'url' }, { key: 'starting_price', label: 'Starting price (PKR)', type: 'number' },
      { key: 'features', label: 'Features (one per line)', type: 'list' }, { key: 'deliverables', label: 'Deliverables (one per line)', type: 'list' },
      { key: 'sort_order', label: 'Sort order', type: 'number' },
      { key: 'is_featured', label: 'Featured on homepage', type: 'checkbox' }, { key: 'is_active', label: 'Active (visible)', type: 'checkbox' },
    ],
    columns: [
      { label: 'Service', render: (r) => <span><strong className="font-display">{r.title}</strong><span className="block text-xs text-ink/50">{r.category} · /{r.slug}</span></span> },
      { label: 'From', render: (r) => money(r.starting_price) },
      { label: 'Featured', render: (r) => r.is_featured ? <span className="badge bg-lime/50">Yes</span> : '—' },
      { label: 'Visible', render: (r) => r.is_active ? <Eye className="h-4 w-4 text-emerald-600" /> : <EyeOff className="h-4 w-4 text-ink/35" /> },
    ],
  },
  pricing: {
    endpoint: '/api/admin/pricing', singular: 'Pricing plan',
    fields: [
      { key: 'name', label: 'Plan name', required: true }, { key: 'tagline', label: 'Tagline' },
      { key: 'monthly_price', label: 'Monthly price', type: 'number', required: true },
      { key: 'currency', label: 'Currency' }, { key: 'billing_note', label: 'Billing note' },
      { key: 'features', label: 'Features (one per line)', type: 'list' },
      { key: 'sort_order', label: 'Sort order', type: 'number' },
      { key: 'is_popular', label: 'Most popular', type: 'checkbox' }, { key: 'is_active', label: 'Active (visible)', type: 'checkbox' },
    ],
    columns: [
      { label: 'Plan', render: (r) => <span><strong className="font-display">{r.name}</strong><span className="block text-xs text-ink/50">{r.tagline}</span></span> },
      { label: 'Price', render: (r) => `${money(r.monthly_price, r.currency)} / mo` },
      { label: 'Popular', render: (r) => r.is_popular ? <span className="badge bg-violet/15 text-violet">Popular</span> : '—' },
      { label: 'Visible', render: (r) => r.is_active ? <Eye className="h-4 w-4 text-emerald-600" /> : <EyeOff className="h-4 w-4 text-ink/35" /> },
    ],
  },
  portfolio: {
    endpoint: '/api/admin/portfolio', singular: 'Case study',
    fields: [
      { key: 'title', label: 'Title', required: true }, { key: 'client_name', label: 'Client name' },
      { key: 'industry', label: 'Industry' }, { key: 'service', label: 'Services used' },
      { key: 'summary', label: 'Summary', type: 'textarea' }, { key: 'challenge', label: 'Challenge', type: 'textarea' },
      { key: 'solution', label: 'Solution', type: 'textarea' }, { key: 'results', label: 'Results (one per line)', type: 'list' },
      { key: 'image_url', label: 'Image URL', type: 'url' }, { key: 'sort_order', label: 'Sort order', type: 'number' },
      { key: 'is_featured', label: 'Featured', type: 'checkbox' }, { key: 'is_active', label: 'Active (visible)', type: 'checkbox' },
    ],
    columns: [
      { label: 'Case study', render: (r) => <span><strong className="font-display">{r.client_name || r.title}</strong><span className="block max-w-xs truncate text-xs text-ink/50">{r.title}</span></span> },
      { label: 'Industry', render: (r) => r.industry },
      { label: 'Top result', render: (r) => r.results?.[0] ? <span className="badge bg-lime/50 normal-case tracking-normal">{r.results[0]}</span> : '—' },
      { label: 'Visible', render: (r) => r.is_active ? <Eye className="h-4 w-4 text-emerald-600" /> : <EyeOff className="h-4 w-4 text-ink/35" /> },
    ],
  },
  testimonials: {
    endpoint: '/api/admin/testimonials', singular: 'Testimonial',
    fields: [
      { key: 'client_name', label: 'Client name', required: true }, { key: 'role', label: 'Role' },
      { key: 'company', label: 'Company' }, { key: 'quote', label: 'Quote', type: 'textarea', required: true },
      { key: 'rating', label: 'Rating (1-5)', type: 'number' }, { key: 'avatar_url', label: 'Avatar URL', type: 'url' },
      { key: 'sort_order', label: 'Sort order', type: 'number' }, { key: 'is_active', label: 'Active (visible)', type: 'checkbox' },
    ],
    columns: [
      { label: 'Client', render: (r) => <span><strong className="font-display">{r.client_name}</strong><span className="block text-xs text-ink/50">{r.role} · {r.company}</span></span> },
      { label: 'Rating', render: (r) => <Stars rating={r.rating} /> },
      { label: 'Quote', render: (r) => <span className="block max-w-sm truncate text-ink/65">“{r.quote}”</span> },
      { label: 'Visible', render: (r) => r.is_active ? <Eye className="h-4 w-4 text-emerald-600" /> : <EyeOff className="h-4 w-4 text-ink/35" /> },
    ],
  },
};

export default function AdminPage() {
  const { user, authLoading } = useApp();
  const [tab, setTab] = useState<Tab>('overview');
  const [sidebar, setSidebar] = useState(false);
  if (authLoading) return <div className="flex min-h-screen items-center justify-center font-semibold text-ink/50">Loading admin…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  const go = (t: Tab) => { setTab(t); setSidebar(false); };
  return (
    <div className="flex min-h-screen bg-sand/50">
      {/* sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-72 transform bg-ink p-6 transition lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${sidebar ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between">
          <Logo dark />
          <button className="rounded-xl bg-white/10 p-2 text-white lg:hidden" onClick={() => setSidebar(false)} aria-label="Close sidebar"><X className="h-5 w-5" /></button>
        </div>
        <p className="mt-2 text-xs font-bold uppercase tracking-wider text-cream/40">Admin panel</p>
        <nav className="mt-7 space-y-1.5" aria-label="Admin">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => go(t.id)}
              className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-bold transition ${tab === t.id ? 'grad-bg text-white shadow-lg' : 'text-cream/70 hover:bg-white/8 hover:text-white'}`}>
              <t.icon className="h-5 w-5" /> {t.label}
            </button>
          ))}
        </nav>
        <div className="mt-10 rounded-3xl bg-white/6 p-5 text-sm text-cream/70">
          <p className="font-display font-bold text-white">{user.name}</p>
          <p className="mt-0.5 text-xs">{user.email}</p>
          <Link to="/" className="mt-4 inline-block rounded-full bg-coral px-4 py-2 text-xs font-extrabold text-white">View website</Link>
        </div>
      </aside>
      {sidebar && <button aria-label="Close menu" className="fixed inset-0 z-30 bg-ink/50 lg:hidden" onClick={() => setSidebar(false)} />}
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-10">
        <div className="mb-8 flex items-center gap-4">
          <button className="rounded-2xl border-2 border-ink/10 bg-white p-2.5 lg:hidden" onClick={() => setSidebar(true)} aria-label="Open sidebar"><Menu className="h-5 w-5" /></button>
          <div>
            <h1 className="font-display text-3xl font-extrabold">{TABS.find((t) => t.id === tab)?.label}</h1>
            <p className="text-sm text-ink/55">Real database content — changes go live immediately.</p>
          </div>
        </div>
        {tab === 'overview' && <Overview go={go} />}
        {(tab === 'services' || tab === 'pricing' || tab === 'portfolio' || tab === 'testimonials') && <EntityManager key={tab} cfg={ENTITIES[tab]} />}
        {tab === 'inquiries' && <InquiriesManager />}
        {tab === 'users' && <UsersManager />}
      </main>
    </div>
  );
}

function Overview({ go }: { go: (t: Tab) => void }) {
  const { toast } = useApp();
  const [d, setD] = useState<any>(null);
  useEffect(() => { api('/api/admin/stats').then(setD).catch((e) => toast(e.message, 'error')); }, [toast]);
  if (!d) return <div className="card p-12 text-center font-semibold text-ink/50">Loading statistics…</div>;
  const s = d.stats;
  const cards = [
    { label: 'Users', value: s.users, tab: 'users' as Tab }, { label: 'Services', value: s.services, tab: 'services' as Tab },
    { label: 'Pricing plans', value: s.plans, tab: 'pricing' as Tab }, { label: 'Case studies', value: s.case_studies, tab: 'portfolio' as Tab },
    { label: 'Testimonials', value: s.testimonials, tab: 'testimonials' as Tab }, { label: 'Avg. rating', value: s.avg_rating ? `${s.avg_rating}/5` : '—', tab: 'testimonials' as Tab },
    { label: 'Total inquiries', value: s.inquiries, tab: 'inquiries' as Tab }, { label: 'New inquiries', value: s.new_inquiries, tab: 'inquiries' as Tab },
    { label: 'Quote requests', value: s.quote_requests, tab: 'inquiries' as Tab },
  ];
  return (
    <div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {cards.map((c) => (
          <button key={c.label} onClick={() => go(c.tab)} className="card p-6 text-left transition hover:-translate-y-1">
            <TrendingUp className="h-6 w-6 text-violet" />
            <p className="mt-3 font-display text-3xl font-extrabold">{c.value}</p>
            <p className="text-sm font-semibold text-ink/55">{c.label}</p>
          </button>
        ))}
      </div>
      <div className="mt-8 grid items-start gap-6 xl:grid-cols-2">
        <section className="card p-7">
          <h2 className="font-display text-xl font-extrabold">Latest inquiries</h2>
          <div className="mt-5 space-y-3">
            {d.recent_inquiries.map((i: any) => (
              <div key={i.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-ink/4 px-4 py-3">
                <span className="text-sm"><strong>{i.name}</strong> <span className="text-ink/50">· {i.subject || i.type}</span></span>
                <span className={`badge ${STATUS_STYLE[i.status]}`}>{STATUS_LABEL[i.status]}</span>
              </div>
            ))}
            {!d.recent_inquiries.length && <p className="text-sm text-ink/50">No inquiries yet.</p>}
          </div>
          <button className="btn-ghost mt-6" onClick={() => go('inquiries')}>Manage inquiries</button>
        </section>
        <section className="card p-7">
          <h2 className="font-display text-xl font-extrabold">Inquiries by status</h2>
          <div className="mt-5 space-y-3">
            {Object.keys(STATUS_LABEL).map((k) => {
              const n = d.by_status.find((x: any) => x.status === k)?.n || 0;
              const pct = s.inquiries ? Math.round((n / s.inquiries) * 100) : 0;
              return (
                <div key={k}>
                  <div className="flex justify-between text-sm font-bold"><span>{STATUS_LABEL[k]}</span><span>{n}</span></div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-ink/8"><div className="h-full rounded-full grad-bg" style={{ width: `${pct}%` }} /></div>
                </div>
              );
            })}
          </div>
          <h3 className="mt-8 font-display font-extrabold">Recent activity</h3>
          <ul className="mt-3 space-y-2 text-sm text-ink/60">
            {d.recent.map((a: any) => <li key={a.id}><strong className="text-ink">{a.user_name || 'Guest'}</strong> — {a.action} {a.entity ? `(${a.entity} #${a.entity_id ?? ''})` : ''} · {fmtDate(a.created_at)}</li>)}
          </ul>
        </section>
      </div>
    </div>
  );
}

function EntityManager({ cfg }: { cfg: EntityCfg }) {
  const { toast } = useApp();
  const [data, setData] = useState<Paged<any> | null>(null);
  const [search, setSearch] = useState(''); const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<any | null>(null); // null=closed, {}=new
  const [form, setForm] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<any | null>(null); const [delBusy, setDelBusy] = useState(false);
  const load = useCallback(() => {
    setLoading(true);
    api<Paged<any>>(`${cfg.endpoint}${qs({ search, page, limit: 10 })}`)
      .then(setData).catch((e) => toast(e.message, 'error')).finally(() => setLoading(false));
  }, [cfg.endpoint, search, page, toast]);
  useEffect(() => { const t = setTimeout(load, search ? 300 : 0); return () => clearTimeout(t); }, [load, search]);
  const openForm = (row: any | null) => {
    const f: Record<string, any> = {};
    cfg.fields.forEach((fd) => {
      if (row) f[fd.key] = fd.type === 'list' ? (row[fd.key] || []).join('\n') : row[fd.key] ?? '';
      else f[fd.key] = fd.type === 'checkbox' ? fd.key === 'is_active' : fd.type === 'number' ? 0 : '';
    });
    setForm(f); setEditing(row || {});
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setSaving(true);
    const payload: Record<string, any> = {};
    cfg.fields.forEach((fd) => {
      payload[fd.key] = fd.type === 'list' ? String(form[fd.key] || '').split('\n').map((x) => x.trim()).filter(Boolean)
        : fd.type === 'number' ? Number(form[fd.key]) || 0
        : fd.type === 'checkbox' ? !!form[fd.key] : form[fd.key];
    });
    try {
      const isNew = !editing?.id;
      const r = await api<{ message: string }>(isNew ? cfg.endpoint : `${cfg.endpoint}/${editing.id}`,
        { method: isNew ? 'POST' : 'PUT', body: JSON.stringify(payload) });
      toast(r.message); setEditing(null); load();
    } catch (err: any) { toast(err.message, 'error'); }
    finally { setSaving(false); }
  };
  const doDelete = async () => {
    if (!deleting) return; setDelBusy(true);
    try {
      const r = await api<{ message: string }>(`${cfg.endpoint}/${deleting.id}`, { method: 'DELETE' });
      toast(r.message); setDeleting(null); load();
    } catch (err: any) { toast(err.message, 'error'); }
    finally { setDelBusy(false); }
  };
  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink/35" />
          <input className="input !pl-12" placeholder={`Search ${cfg.singular.toLowerCase()}s…`} value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label="Search" />
        </div>
        <button className="btn-primary shrink-0" onClick={() => openForm(null)}><Plus className="h-5 w-5" /> Add {cfg.singular.toLowerCase()}</button>
      </div>
      <div className="card mt-6 overflow-x-auto">
        {loading ? <p className="p-12 text-center font-semibold text-ink/50">Loading…</p>
          : !data?.data.length ? <div className="p-6"><Empty title={`No ${cfg.singular.toLowerCase()}s found`} sub="Add your first one or clear the search." /></div>
          : (
            <table className="w-full min-w-[720px]">
              <thead className="border-b border-ink/8 bg-ink/3"><tr>
                {cfg.columns.map((c) => <th key={c.label} className="th">{c.label}</th>)}
                <th className="th text-right">Actions</th>
              </tr></thead>
              <tbody>
                {data.data.map((r) => (
                  <tr key={r.id} className="border-b border-ink/5 last:border-0 hover:bg-violet/4">
                    {cfg.columns.map((c) => <td key={c.label} className="td">{c.render(r)}</td>)}
                    <td className="td">
                      <div className="flex justify-end gap-2">
                        <button className="rounded-full bg-violet/10 p-2.5 text-violet hover:bg-violet hover:text-white" onClick={() => openForm(r)} aria-label={`Edit ${cfg.singular}`}><Pencil className="h-4 w-4" /></button>
                        <button className="rounded-full bg-red-50 p-2.5 text-red-600 hover:bg-red-600 hover:text-white" onClick={() => setDeleting(r)} aria-label={`Delete ${cfg.singular}`}><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
      </div>
      {data && <Pagination page={data.page} pages={data.pages} onPage={setPage} />}
      <Modal open={editing !== null} wide title={editing?.id ? `Edit ${cfg.singular.toLowerCase()}` : `Add ${cfg.singular.toLowerCase()}`} onClose={() => setEditing(null)}>
        <form onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
          {cfg.fields.map((fd) => (
            <div key={fd.key} className={fd.type === 'textarea' || fd.type === 'list' ? 'sm:col-span-2' : ''}>
              {fd.type === 'checkbox' ? (
                <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-ink/8 px-4 py-3.5 font-semibold">
                  <input type="checkbox" className="h-5 w-5 accent-[#7c3aed]" checked={!!form[fd.key]}
                    onChange={(e) => setForm({ ...form, [fd.key]: e.target.checked })} /> {fd.label}
                </label>
              ) : (
                <>
                  <label className="label" htmlFor={`f-${fd.key}`}>{fd.label}{fd.required ? ' *' : ''}</label>
                  {fd.type === 'textarea' || fd.type === 'list' ? (
                    <textarea id={`f-${fd.key}`} className="input min-h-24" required={fd.required} value={form[fd.key] ?? ''}
                      onChange={(e) => setForm({ ...form, [fd.key]: e.target.value })} />
                  ) : (
                    <input id={`f-${fd.key}`} className="input" type={fd.type === 'number' ? 'number' : fd.type === 'url' ? 'url' : 'text'}
                      required={fd.required} value={form[fd.key] ?? ''} onChange={(e) => setForm({ ...form, [fd.key]: e.target.value })} />
                  )}
                  {fd.hint && <p className="mt-1.5 text-xs text-ink/45">{fd.hint}</p>}
                </>
              )}
            </div>
          ))}
          <div className="flex gap-3 sm:col-span-2">
            <button type="button" className="btn-ghost flex-1" onClick={() => setEditing(null)}>Cancel</button>
            <button className="btn-primary flex-1" disabled={saving}>{saving ? 'Saving…' : editing?.id ? 'Save changes' : `Create ${cfg.singular.toLowerCase()}`}</button>
          </div>
        </form>
      </Modal>
      <ConfirmModal open={!!deleting} busy={delBusy} title={`Delete this ${cfg.singular.toLowerCase()}?`}
        message="This permanently removes it from the database and the public website. This cannot be undone."
        onCancel={() => setDeleting(null)} onConfirm={doDelete} />
    </div>
  );
}

function InquiriesManager() {
  const { toast } = useApp();
  const [data, setData] = useState<Paged<any> | null>(null);
  const [search, setSearch] = useState(''); const [status, setStatus] = useState(''); const [type, setType] = useState('');
  const [page, setPage] = useState(1); const [loading, setLoading] = useState(true);
  const [viewing, setViewing] = useState<any | null>(null); const [note, setNote] = useState(''); const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<any | null>(null); const [delBusy, setDelBusy] = useState(false);
  const load = useCallback(() => {
    setLoading(true);
    api<Paged<any>>(`/api/admin/inquiries${qs({ search, status, type, page, limit: 10 })}`)
      .then(setData).catch((e) => toast(e.message, 'error')).finally(() => setLoading(false));
  }, [search, status, type, page, toast]);
  useEffect(() => { const t = setTimeout(load, search ? 300 : 0); return () => clearTimeout(t); }, [load, search]);
  const update = async (id: number, patch: any) => {
    const r = await api<{ message: string }>(`/api/admin/inquiries/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
    toast(r.message); load();
  };
  const saveNote = async () => {
    if (!viewing) return; setSaving(true);
    try { await update(viewing.id, { status: viewing.status, admin_note: note }); setViewing(null); }
    catch (e: any) { toast(e.message, 'error'); }
    finally { setSaving(false); }
  };
  return (
    <div>
      <div className="flex flex-col gap-3 lg:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink/35" />
          <input className="input !pl-12" placeholder="Search name, email, company, message…" value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label="Search inquiries" />
        </div>
        <select className="input lg:w-48" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} aria-label="Filter type">
          <option value="">All types</option><option value="quote">Quotation requests</option><option value="contact">Contact messages</option>
        </select>
        <select className="input lg:w-48" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter status">
          <option value="">All statuses</option>
          {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <div className="card mt-6 overflow-x-auto">
        {loading ? <p className="p-12 text-center font-semibold text-ink/50">Loading…</p>
          : !data?.data.length ? <div className="p-6"><Empty title="No inquiries found" sub="New contact and quotation requests will appear here." /></div>
          : (
            <table className="w-full min-w-[860px]">
              <thead className="border-b border-ink/8 bg-ink/3"><tr>
                <th className="th">From</th><th className="th">Type</th><th className="th">Subject</th><th className="th">Date</th><th className="th">Status workflow</th><th className="th text-right">Actions</th>
              </tr></thead>
              <tbody>
                {data.data.map((i) => (
                  <tr key={i.id} className="border-b border-ink/5 last:border-0 hover:bg-violet/4">
                    <td className="td"><strong className="font-display">{i.name}</strong><span className="block text-xs text-ink/50">{i.email}{i.company ? ` · ${i.company}` : ''}</span></td>
                    <td className="td"><span className={`badge ${i.type === 'quote' ? 'bg-violet/12 text-violet' : 'bg-coral/15 text-coral'}`}>{i.type}</span></td>
                    <td className="td"><span className="block max-w-[220px] truncate">{i.subject || '—'}</span>
                      <span className="block text-xs text-ink/50">{i.service_title || i.plan_name || ''}</span></td>
                    <td className="td whitespace-nowrap">{fmtDate(i.created_at)}</td>
                    <td className="td">
                      <select className="rounded-full border-2 border-ink/10 bg-white px-3 py-1.5 text-sm font-bold" value={i.status}
                        aria-label="Inquiry status" onChange={(e) => update(i.id, { status: e.target.value }).catch((err) => toast(err.message, 'error'))}>
                        {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                    </td>
                    <td className="td"><div className="flex justify-end gap-2">
                      <button className="rounded-full bg-violet/10 px-4 py-2 text-xs font-extrabold text-violet hover:bg-violet hover:text-white"
                        onClick={() => { setViewing(i); setNote(i.admin_note || ''); }}>View</button>
                      <button className="rounded-full bg-red-50 p-2.5 text-red-600 hover:bg-red-600 hover:text-white" onClick={() => setDeleting(i)} aria-label="Delete inquiry"><Trash2 className="h-4 w-4" /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
      </div>
      {data && <Pagination page={data.page} pages={data.pages} onPage={setPage} />}
      <Modal open={!!viewing} wide title={viewing ? `${viewing.type === 'quote' ? 'Quotation' : 'Message'} #${viewing.id}` : ''} onClose={() => setViewing(null)}>
        {viewing && (
          <div>
            <div className="grid gap-4 text-sm sm:grid-cols-2">
              {[['Name', viewing.name], ['Email', viewing.email], ['Phone', viewing.phone || '—'], ['Company', viewing.company || '—'],
                ['Website', viewing.website || '—'], ['Budget', viewing.budget || '—'],
                ['Service', viewing.service_title || '—'], ['Plan', viewing.plan_name || '—']].map(([k, v]) => (
                <p key={k} className="rounded-2xl bg-ink/4 px-4 py-3"><span className="block text-xs font-extrabold uppercase tracking-wide text-ink/45">{k}</span>{v}</p>
              ))}
            </div>
            <h3 className="mt-6 font-display font-extrabold">{viewing.subject || 'Message'}</h3>
            <p className="mt-2 whitespace-pre-wrap leading-relaxed text-ink/70">{viewing.message}</p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div><label className="label" htmlFor="inq-status">Status</label>
                <select id="inq-status" className="input" value={viewing.status} onChange={(e) => setViewing({ ...viewing, status: e.target.value })}>
                  {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select></div>
              <div><label className="label" htmlFor="inq-note">Note for customer (visible in their dashboard)</label>
                <input id="inq-note" className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Quote sent — check your email" /></div>
            </div>
            <div className="mt-6 flex gap-3">
              <button className="btn-ghost flex-1" onClick={() => setViewing(null)}>Close</button>
              <button className="btn-primary flex-1" disabled={saving} onClick={saveNote}>{saving ? 'Saving…' : 'Save status & note'}</button>
            </div>
          </div>
        )}
      </Modal>
      <ConfirmModal open={!!deleting} busy={delBusy} title="Delete this inquiry?"
        message="The inquiry and its status history will be permanently removed."
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          setDelBusy(true);
          try { const r = await api<{ message: string }>(`/api/admin/inquiries/${deleting.id}`, { method: 'DELETE' }); toast(r.message); setDeleting(null); load(); }
          catch (e: any) { toast(e.message, 'error'); }
          finally { setDelBusy(false); }
        }} />
    </div>
  );
}

function UsersManager() {
  const { toast, user: me } = useApp();
  const [data, setData] = useState<Paged<any> | null>(null);
  const [search, setSearch] = useState(''); const [role, setRole] = useState(''); const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<any | null>(null); const [delBusy, setDelBusy] = useState(false);
  const load = useCallback(() => {
    setLoading(true);
    api<Paged<any>>(`/api/admin/users${qs({ search, role, page, limit: 10 })}`)
      .then(setData).catch((e) => toast(e.message, 'error')).finally(() => setLoading(false));
  }, [search, role, page, toast]);
  useEffect(() => { const t = setTimeout(load, search ? 300 : 0); return () => clearTimeout(t); }, [load, search]);
  const patch = async (id: number, body: any) => {
    try { const r = await api<{ message: string }>(`/api/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(body) }); toast(r.message); load(); }
    catch (e: any) { toast(e.message, 'error'); load(); }
  };
  return (
    <div>
      <div className="flex flex-col gap-3 lg:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink/35" />
          <input className="input !pl-12" placeholder="Search name, email, company…" value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label="Search users" />
        </div>
        <select className="input lg:w-48" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} aria-label="Filter role">
          <option value="">All roles</option><option value="admin">Admins</option><option value="user">Customers</option>
        </select>
      </div>
      <div className="card mt-6 overflow-x-auto">
        {loading ? <p className="p-12 text-center font-semibold text-ink/50">Loading…</p>
          : !data?.data.length ? <div className="p-6"><Empty title="No users found" /></div>
          : (
            <table className="w-full min-w-[820px]">
              <thead className="border-b border-ink/8 bg-ink/3"><tr>
                <th className="th">User</th><th className="th">Role</th><th className="th">Inquiries</th><th className="th">Joined</th><th className="th">Active</th><th className="th text-right">Actions</th>
              </tr></thead>
              <tbody>
                {data.data.map((u) => (
                  <tr key={u.id} className="border-b border-ink/5 last:border-0 hover:bg-violet/4">
                    <td className="td"><strong className="font-display">{u.name}{u.id === me?.id ? ' (you)' : ''}</strong>
                      <span className="block text-xs text-ink/50">{u.email}{u.company ? ` · ${u.company}` : ''}</span></td>
                    <td className="td">
                      <select className="rounded-full border-2 border-ink/10 bg-white px-3 py-1.5 text-sm font-bold" value={u.role}
                        disabled={u.id === me?.id} aria-label="User role" onChange={(e) => patch(u.id, { role: e.target.value })}>
                        <option value="user">Customer</option><option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="td">{u.inquiries}</td>
                    <td className="td whitespace-nowrap">{fmtDate(u.created_at)}</td>
                    <td className="td">
                      <button disabled={u.id === me?.id} onClick={() => patch(u.id, { is_active: u.is_active ? 0 : 1 })}
                        className={`badge ${u.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'} disabled:opacity-50`}>
                        {u.is_active ? 'Active' : 'Deactivated'}
                      </button>
                    </td>
                    <td className="td"><div className="flex justify-end">
                      <button disabled={u.id === me?.id} className="rounded-full bg-red-50 p-2.5 text-red-600 hover:bg-red-600 hover:text-white disabled:opacity-40"
                        onClick={() => setDeleting(u)} aria-label="Delete user"><Trash2 className="h-4 w-4" /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
      </div>
      {data && <Pagination page={data.page} pages={data.pages} onPage={setPage} />}
      <ConfirmModal open={!!deleting} busy={delBusy} title={`Delete ${deleting?.name || 'user'}?`}
        message="Their account will be permanently deleted. Their past inquiries remain, unlinked from the account."
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          setDelBusy(true);
          try { const r = await api<{ message: string }>(`/api/admin/users/${deleting.id}`, { method: 'DELETE' }); toast(r.message); setDeleting(null); load(); }
          catch (e: any) { toast(e.message, 'error'); }
          finally { setDelBusy(false); }
        }} />
    </div>
  );
}

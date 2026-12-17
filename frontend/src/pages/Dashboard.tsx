import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { FileText, MessageSquare, Clock3, CheckCircle2, Plus, Search, Save } from 'lucide-react';
import { api, fmtDate, qs, STATUS_LABEL, STATUS_STYLE, type Inquiry, type Paged } from '../lib/api';
import { useApp } from '../context/AppContext';
import { Page } from '../components/layout';
import { Empty, Pagination } from '../components/ui';

interface Stats { total: number; quotes: number; contacts: number; open: number; accepted: number }
export default function DashboardPage() {
  const { user, authLoading, toast, refreshUser } = useApp();
  const [stats, setStats] = useState<Stats | null>(null);
  const [data, setData] = useState<Paged<Inquiry> | null>(null);
  const [search, setSearch] = useState(''); const [type, setType] = useState(''); const [status, setStatus] = useState('');
  const [page, setPage] = useState(1); const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState({ name: '', phone: '', company: '' }); const [saving, setSaving] = useState(false);
  useEffect(() => { if (user) setProfile({ name: user.name, phone: user.phone || '', company: user.company || '' }); }, [user]);
  useEffect(() => {
    if (!user) return;
    api<{ stats: Stats }>('/api/me/stats').then((r) => setStats(r.stats)).catch(() => {});
  }, [user]);
  useEffect(() => {
    if (!user) return;
    setLoading(true);
    const t = setTimeout(() => {
      api<Paged<Inquiry>>(`/api/me/inquiries${qs({ search, type, status, page, limit: 8 })}`)
        .then(setData).catch((e) => toast(e.message, 'error')).finally(() => setLoading(false));
    }, search ? 300 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, search, type, status, page]);
  if (authLoading) return <Page><div className="mx-auto max-w-7xl px-4 py-20 text-center font-semibold text-ink/50">Loading your dashboard…</div></Page>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  const saveProfile = async (e: FormEvent) => {
    e.preventDefault(); setSaving(true);
    try {
      const r = await api<{ message: string }>('/api/auth/me', { method: 'PATCH', body: JSON.stringify(profile) });
      toast(r.message); await refreshUser();
    } catch (err: any) { toast(err.message, 'error'); }
    finally { setSaving(false); }
  };
  const cards = [
    { icon: FileText, label: 'Quotation requests', value: stats?.quotes ?? '—', color: 'bg-violet/12 text-violet' },
    { icon: MessageSquare, label: 'Contact messages', value: stats?.contacts ?? '—', color: 'bg-coral/15 text-coral' },
    { icon: Clock3, label: 'Open / in progress', value: stats?.open ?? '—', color: 'bg-amber-100 text-amber-700' },
    { icon: CheckCircle2, label: 'Accepted', value: stats?.accepted ?? '—', color: 'bg-emerald-100 text-emerald-700' },
  ];
  return (
    <Page>
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="badge bg-violet/10 text-violet">Client dashboard</span>
            <h1 className="mt-3 font-display text-4xl font-extrabold">Hello, {user.name.split(' ')[0]} 👋</h1>
            <p className="mt-2 text-ink/60">Track every quotation and message you have sent Amplivo, with live status updates.</p>
          </div>
          <Link to="/contact?type=quote" className="btn-primary"><Plus className="h-5 w-5" /> New quotation request</Link>
        </div>
        <div className="mt-9 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {cards.map((c) => (
            <div key={c.label} className="card p-6">
              <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${c.color}`}><c.icon className="h-6 w-6" /></span>
              <p className="mt-4 font-display text-3xl font-extrabold">{c.value}</p>
              <p className="text-sm font-semibold text-ink/55">{c.label}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 grid items-start gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink/35" />
                <input className="input !pl-12" placeholder="Search your requests…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label="Search requests" />
              </div>
              <select className="input sm:w-44" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} aria-label="Filter by type">
                <option value="">All types</option><option value="quote">Quotations</option><option value="contact">Messages</option>
              </select>
              <select className="input sm:w-44" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status">
                <option value="">All statuses</option>
                {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div className="mt-6 space-y-4">
              {loading ? <div className="card p-10 text-center font-semibold text-ink/50">Loading requests…</div>
                : !data?.data.length ? (
                  <Empty title="No requests yet" sub="Send a contact message or quotation request and it will appear here with live status tracking." />
                ) : data.data.map((i) => (
                  <article key={i.id} className="card p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="flex flex-wrap items-center gap-2">
                          <span className={`badge ${i.type === 'quote' ? 'bg-violet/12 text-violet' : 'bg-coral/15 text-coral'}`}>{i.type === 'quote' ? 'Quotation' : 'Message'}</span>
                          <span className={`badge ${STATUS_STYLE[i.status] || 'bg-ink/10'}`}>{STATUS_LABEL[i.status] || i.status}</span>
                          <span className="text-xs font-bold text-ink/40">#{i.id} · {fmtDate(i.created_at)}</span>
                        </p>
                        <h3 className="mt-2.5 font-display text-lg font-bold">{i.subject || (i.type === 'quote' ? 'Quotation request' : 'Contact message')}</h3>
                      </div>
                    </div>
                    <p className="mt-2 leading-relaxed text-ink/65">{i.message}</p>
                    <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold text-ink/55">
                      {i.service_title && <span className="rounded-full bg-ink/5 px-3 py-1.5">Service: {i.service_title}</span>}
                      {i.plan_name && <span className="rounded-full bg-ink/5 px-3 py-1.5">Plan: {i.plan_name}</span>}
                      {i.budget && <span className="rounded-full bg-ink/5 px-3 py-1.5">Budget: {i.budget}</span>}
                    </div>
                    {i.admin_note && (
                      <p className="mt-4 rounded-2xl bg-lime/25 px-4 py-3 text-sm"><strong>Amplivo note:</strong> {i.admin_note}</p>
                    )}
                  </article>
                ))}
            </div>
            {data && <Pagination page={data.page} pages={data.pages} onPage={setPage} />}
          </div>
          <aside className="card p-7">
            <h2 className="font-display text-xl font-extrabold">Your profile</h2>
            <p className="mt-1 text-sm text-ink/55">{user.email}</p>
            <form onSubmit={saveProfile} className="mt-6 space-y-4">
              <div><label className="label" htmlFor="p-name">Name</label>
                <input id="p-name" className="input" required minLength={2} value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></div>
              <div><label className="label" htmlFor="p-phone">Phone</label>
                <input id="p-phone" className="input" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></div>
              <div><label className="label" htmlFor="p-company">Company</label>
                <input id="p-company" className="input" value={profile.company} onChange={(e) => setProfile({ ...profile, company: e.target.value })} /></div>
              <button className="btn-dark w-full" disabled={saving}><Save className="h-4 w-4" /> {saving ? 'Saving…' : 'Save profile'}</button>
            </form>
            <div className="mt-7 rounded-3xl bg-violet/8 p-5">
              <h3 className="font-display font-bold">Status guide</h3>
              <ul className="mt-3 space-y-2 text-sm text-ink/65">
                <li><strong>New</strong> — received, queued for review.</li>
                <li><strong>In review</strong> — we are preparing your plan.</li>
                <li><strong>Quoted</strong> — detailed quote sent to your email.</li>
                <li><strong>Accepted</strong> — project confirmed. Welcome aboard!</li>
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </Page>
  );
}

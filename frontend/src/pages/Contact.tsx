import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Phone, MapPin, Clock, Send, FileText, MessageSquare, CheckCircle2 } from 'lucide-react';
import { api, type Paged, type Plan, type Service } from '../lib/api';
import { useApp } from '../context/AppContext';
import { Page, PageHero } from '../components/layout';

export default function ContactPage() {
  const [params, setParams] = useSearchParams();
  const type = params.get('type') === 'quote' ? 'quote' : 'contact';
  const { user, toast } = useApp();
  const nav = useNavigate();
  const [services, setServices] = useState<Service[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [form, setForm] = useState({ name: '', email: '', phone: '', company: '', website: '', budget: '', subject: '', message: '', service_id: params.get('service') || '', plan_id: params.get('plan') || '' });
  const [busy, setBusy] = useState(false);
  const [sentId, setSentId] = useState<number | null>(null);
  useEffect(() => {
    api<Paged<Service>>('/api/services?limit=50').then((r) => setServices(r.data)).catch(() => {});
    api<Paged<Plan>>('/api/pricing?limit=12').then((r) => setPlans(r.data)).catch(() => {});
  }, []);
  useEffect(() => {
    if (user) setForm((f) => ({ ...f, name: f.name || user.name, email: f.email || user.email, phone: f.phone || user.phone || '', company: f.company || user.company || '' }));
  }, [user]);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const switchType = (t: string) => { const p = new URLSearchParams(params); p.set('type', t); setParams(p); setSentId(null); };
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      const r = await api<{ id: number; message: string }>('/api/inquiries', {
        method: 'POST',
        body: JSON.stringify({
          type, name: form.name, email: form.email, phone: form.phone, company: form.company,
          website: form.website, budget: form.budget, subject: form.subject, message: form.message,
          service_id: form.service_id ? +form.service_id : undefined,
          plan_id: form.plan_id ? +form.plan_id : undefined,
        }),
      });
      setSentId(r.id); toast(r.message);
    } catch (err: any) { toast(err.message, 'error'); }
    finally { setBusy(false); }
  };
  return (
    <Page>
      <PageHero eyebrow={type === 'quote' ? 'Request a quotation' : 'Contact us'}
        title={type === 'quote' ? <>Get your free, detailed <span className="grad-text">quotation</span></> : <>Let us talk about <span className="grad-text">your growth</span></>}
        sub="Tell us where you are and where you want to be. We reply within one business day with next steps — no spam, no pressure." />
      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-5 lg:px-8">
        <aside className="space-y-5 lg:col-span-2">
          {[
            { icon: Mail, title: 'Email', text: 'hello@amplivo.demo' },
            { icon: Phone, title: 'Phone / WhatsApp', text: '+92 300 0000001' },
            { icon: MapPin, title: 'Studio', text: 'Gulberg III, Lahore, Pakistan' },
            { icon: Clock, title: 'Hours', text: 'Mon–Sat, 10am–7pm PKT' },
          ].map((c) => (
            <div key={c.title} className="card flex gap-4 p-6">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl grad-bg text-white"><c.icon className="h-6 w-6" /></span>
              <span><strong className="block font-display">{c.title}</strong><span className="text-sm text-ink/60">{c.text}</span></span>
            </div>
          ))}
          {!user && (
            <div className="rounded-[1.75rem] bg-ink p-7 text-cream">
              <h3 className="font-display text-lg font-bold text-white">Track your request</h3>
              <p className="mt-2 text-sm leading-relaxed text-cream/70">Create a free client account and follow your quotation status — new, in review, quoted, accepted — from your dashboard.</p>
              <Link to="/register" className="mt-5 inline-block rounded-full bg-coral px-6 py-3 text-sm font-extrabold text-white transition hover:-translate-y-0.5">Create free account</Link>
            </div>
          )}
        </aside>
        <div className="lg:col-span-3">
          <div className="mb-6 grid grid-cols-2 gap-2 rounded-full border-2 border-ink/8 bg-white p-1.5" role="tablist" aria-label="Form type">
            <button role="tab" aria-selected={type === 'contact'} onClick={() => switchType('contact')}
              className={`flex items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-extrabold transition ${type === 'contact' ? 'grad-bg text-white shadow' : 'text-ink/60 hover:text-violet'}`}>
              <MessageSquare className="h-4 w-4" /> Contact message
            </button>
            <button role="tab" aria-selected={type === 'quote'} onClick={() => switchType('quote')}
              className={`flex items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-extrabold transition ${type === 'quote' ? 'grad-bg text-white shadow' : 'text-ink/60 hover:text-violet'}`}>
              <FileText className="h-4 w-4" /> Quotation request
            </button>
          </div>
          {sentId ? (
            <div className="card flex flex-col items-center px-6 py-16 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-lime/50"><CheckCircle2 className="h-9 w-9 text-emerald-700" /></span>
              <h2 className="mt-5 font-display text-2xl font-extrabold">{type === 'quote' ? 'Quotation request received!' : 'Message sent!'}</h2>
              <p className="mt-2 max-w-md text-ink/60">Reference <strong>#{sentId}</strong>. Our team will reply to {form.email} within one business day.</p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                {user && <button className="btn-primary" onClick={() => nav('/dashboard')}>Track in my dashboard</button>}
                <button className="btn-ghost" onClick={() => { setSentId(null); setForm((f) => ({ ...f, subject: '', message: '' })); }}>Send another</button>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} className="card p-6 sm:p-8">
              <div className="grid gap-5 sm:grid-cols-2">
                <div><label className="label" htmlFor="name">Your name *</label>
                  <input id="name" className="input" required minLength={2} maxLength={80} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Sara Malik" /></div>
                <div><label className="label" htmlFor="email">Email *</label>
                  <input id="email" type="email" className="input" required value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="you@company.com" /></div>
                <div><label className="label" htmlFor="phone">Phone / WhatsApp</label>
                  <input id="phone" className="input" maxLength={30} value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+92 3xx xxxxxxx" /></div>
                <div><label className="label" htmlFor="company">Company / brand</label>
                  <input id="company" className="input" maxLength={100} value={form.company} onChange={(e) => set('company', e.target.value)} placeholder="Your business name" /></div>
                {type === 'quote' && (
                  <>
                    <div><label className="label" htmlFor="service">Service needed</label>
                      <select id="service" className="input" value={form.service_id} onChange={(e) => set('service_id', e.target.value)}>
                        <option value="">Not sure yet / full growth plan</option>
                        {services.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
                      </select></div>
                    <div><label className="label" htmlFor="plan">Pricing plan (optional)</label>
                      <select id="plan" className="input" value={form.plan_id} onChange={(e) => set('plan_id', e.target.value)}>
                        <option value="">Custom scope</option>
                        {plans.map((p) => <option key={p.id} value={p.id}>{p.name} — {p.currency} {p.monthly_price.toLocaleString()}/mo</option>)}
                      </select></div>
                    <div><label className="label" htmlFor="budget">Monthly budget</label>
                      <select id="budget" className="input" value={form.budget} onChange={(e) => set('budget', e.target.value)}>
                        <option value="">Select a range</option>
                        <option>Under PKR 50k / month</option><option>PKR 50k–100k / month</option>
                        <option>PKR 100k–200k / month</option><option>PKR 200k+ / month</option><option>One-time project</option>
                      </select></div>
                    <div><label className="label" htmlFor="website">Current website / social link</label>
                      <input id="website" className="input" maxLength={200} value={form.website} onChange={(e) => set('website', e.target.value)} placeholder="https://…" /></div>
                  </>
                )}
                <div className="sm:col-span-2"><label className="label" htmlFor="subject">Subject</label>
                  <input id="subject" className="input" maxLength={160} value={form.subject} onChange={(e) => set('subject', e.target.value)}
                    placeholder={type === 'quote' ? 'e.g. Quotation for SEO + ads for our store' : 'e.g. Question about social media packages'} /></div>
                <div className="sm:col-span-2"><label className="label" htmlFor="message">{type === 'quote' ? 'Tell us about your goals *' : 'Your message *'}</label>
                  <textarea id="message" className="input min-h-36" required minLength={5} maxLength={3000} value={form.message} onChange={(e) => set('message', e.target.value)}
                    placeholder="What do you sell, who buys it, and what does success look like in 6 months?" /></div>
              </div>
              <button className="btn-primary mt-7 w-full !py-4 !text-base" disabled={busy}>
                <Send className="h-5 w-5" /> {busy ? 'Sending…' : type === 'quote' ? 'Request my quotation' : 'Send message'}
              </button>
              <p className="mt-4 text-center text-xs text-ink/45">
                {user ? 'This request will appear in your client dashboard with live status tracking.' : 'Tip: log in first and this request will be tracked in your dashboard.'}
              </p>
            </form>
          )}
        </div>
      </section>
    </Page>
  );
}

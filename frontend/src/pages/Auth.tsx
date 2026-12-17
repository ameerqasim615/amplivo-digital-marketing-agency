import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, UserPlus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Page } from '../components/layout';
import { Img } from '../components/ui';

function Shell({ title, sub, children, footer }: { title: string; sub: string; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <Page>
      <section className="mx-auto grid max-w-6xl items-stretch gap-0 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div className="relative hidden overflow-hidden rounded-l-[2.5rem] lg:block">
          <Img src="https://images.unsplash.com/photo-1553877522-43269d4ea984?auto=format&fit=crop&w=1000&q=80" alt="Strategy session" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-plum/40 to-transparent" />
          <div className="relative flex h-full flex-col justify-end p-10">
            <p className="font-display text-3xl font-extrabold leading-tight text-white">Your growth, tracked in one dashboard.</p>
            <p className="mt-3 text-white/75">Quotation status, messages and next steps — always visible, never buried in email.</p>
          </div>
        </div>
        <div className="card rounded-[2.5rem] p-8 sm:p-10 lg:rounded-l-none">
          <h1 className="font-display text-3xl font-extrabold">{title}</h1>
          <p className="mt-2 text-ink/60">{sub}</p>
          {children}
          <div className="mt-7 border-t border-ink/8 pt-5 text-sm text-ink/60">{footer}</div>
        </div>
      </section>
    </Page>
  );
}
export function LoginPage() {
  const { login, toast } = useApp(); const nav = useNavigate();
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      const u = await login(email, password);
      toast(`Welcome back, ${u.name.split(' ')[0]}!`);
      nav(u.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err: any) { toast(err.message, 'error'); }
    finally { setBusy(false); }
  };
  return (
    <Shell title="Welcome back" sub="Log in to track your quotations and messages."
      footer={<>New to Amplivo? <Link to="/register" className="font-extrabold text-violet hover:text-coral">Create a free account</Link></>}>
      <form onSubmit={submit} className="mt-8 space-y-5">
        <div><label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" className="input" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" autoComplete="email" /></div>
        <div><label className="label" htmlFor="password">Password</label>
          <input id="password" type="password" className="input" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" autoComplete="current-password" /></div>
        <button className="btn-primary w-full !py-4" disabled={busy}><LogIn className="h-5 w-5" /> {busy ? 'Logging in…' : 'Log in'}</button>
      </form>
    </Shell>
  );
}
export function RegisterPage() {
  const { register, toast } = useApp(); const nav = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', company: '' });
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      const u = await register(form.name, form.email, form.password, form.phone, form.company);
      toast(`Account created — welcome, ${u.name.split(' ')[0]}!`);
      nav('/dashboard');
    } catch (err: any) { toast(err.message, 'error'); }
    finally { setBusy(false); }
  };
  return (
    <Shell title="Create your account" sub="Free forever. Track quotations, messages and project status."
      footer={<>Already have an account? <Link to="/login" className="font-extrabold text-violet hover:text-coral">Log in</Link></>}>
      <form onSubmit={submit} className="mt-8 space-y-5">
        <div><label className="label" htmlFor="name">Full name *</label>
          <input id="name" className="input" required minLength={2} maxLength={80} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Your name" autoComplete="name" /></div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div><label className="label" htmlFor="email">Email *</label>
            <input id="email" type="email" className="input" required value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="you@company.com" autoComplete="email" /></div>
          <div><label className="label" htmlFor="phone">Phone</label>
            <input id="phone" className="input" maxLength={30} value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+92 3xx xxxxxxx" autoComplete="tel" /></div>
        </div>
        <div><label className="label" htmlFor="company">Company / brand</label>
          <input id="company" className="input" maxLength={100} value={form.company} onChange={(e) => set('company', e.target.value)} placeholder="Your business name" autoComplete="organization" /></div>
        <div><label className="label" htmlFor="password">Password * (min. 8 characters)</label>
          <input id="password" type="password" className="input" required minLength={8} value={form.password} onChange={(e) => set('password', e.target.value)} placeholder="Choose a strong password" autoComplete="new-password" /></div>
        <button className="btn-primary w-full !py-4" disabled={busy}><UserPlus className="h-5 w-5" /> {busy ? 'Creating account…' : 'Create free account'}</button>
      </form>
    </Shell>
  );
}

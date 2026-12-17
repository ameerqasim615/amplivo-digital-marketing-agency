import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Zap, ArrowRight, Mail, Phone, MapPin, LayoutDashboard, ShieldCheck, LogOut } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function Logo({ dark }: { dark?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="Amplivo home">
      <span className="relative flex h-10 w-10 items-center justify-center rounded-2xl grad-bg font-display text-xl font-extrabold text-white shadow-lg shadow-violet/30">
        A<span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-coral ring-2 ring-cream" />
      </span>
      <span className={`font-display text-[1.35rem] font-extrabold tracking-tight ${dark ? 'text-white' : 'text-ink'}`}>amplivo<span className="text-coral">.</span></span>
    </Link>
  );
}
const LINKS = [
  { to: '/', label: 'Home' }, { to: '/about', label: 'About' }, { to: '/services', label: 'Services' },
  { to: '/pricing', label: 'Pricing' }, { to: '/work', label: 'Our Work' }, { to: '/contact', label: 'Contact' },
];
export function Header() {
  const { user, logout } = useApp();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const loc = useLocation(); const nav = useNavigate();
  useEffect(() => { setOpen(false); window.scrollTo({ top: 0 }); }, [loc.pathname]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on(); window.addEventListener('scroll', on); return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition ${scrolled ? 'bg-cream/90 shadow-[0_10px_40px_-20px_rgba(23,16,46,.4)] backdrop-blur-xl' : 'bg-transparent'}`}>
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Logo />
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.to === '/'} className={({ isActive }) => `rounded-full px-4 py-2 text-sm font-bold transition ${isActive ? 'bg-violet/10 text-violet' : 'text-ink/70 hover:text-violet'}`}>{l.label}</NavLink>
          ))}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          {user ? (
            <>
              <Link to={user.role === 'admin' ? '/admin' : '/dashboard'} className="btn-ghost !py-2">
                {user.role === 'admin' ? <ShieldCheck className="h-4 w-4" /> : <LayoutDashboard className="h-4 w-4" />}
                {user.role === 'admin' ? 'Admin' : 'Dashboard'}
              </Link>
              <button className="btn-ghost !py-2" onClick={() => { logout(); nav('/'); }}><LogOut className="h-4 w-4" /> Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" className="rounded-full px-4 py-2 text-sm font-bold text-ink/70 hover:text-violet">Log in</Link>
              <Link to="/contact?type=quote" className="btn-primary !py-2.5">Get a quote <ArrowRight className="h-4 w-4" /></Link>
            </>
          )}
        </div>
        <button className="rounded-2xl border-2 border-ink/10 bg-white p-2.5 lg:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu" aria-expanded={open}>
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {open && (
        <div className="border-t border-ink/5 bg-cream/95 px-4 pb-6 pt-2 backdrop-blur-xl lg:hidden">
          <nav className="flex flex-col" aria-label="Mobile">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.to === '/'} className={({ isActive }) => `rounded-2xl px-4 py-3 font-display text-lg font-bold ${isActive ? 'bg-violet/10 text-violet' : 'text-ink'}`}>{l.label}</NavLink>
            ))}
            <div className="mt-4 flex flex-wrap gap-2 px-2">
              {user ? (
                <>
                  <Link to={user.role === 'admin' ? '/admin' : '/dashboard'} className="btn-primary flex-1">{user.role === 'admin' ? 'Admin panel' : 'My dashboard'}</Link>
                  <button className="btn-ghost" onClick={() => { logout(); nav('/'); }}>Logout</button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn-ghost flex-1">Log in</Link>
                  <Link to="/contact?type=quote" className="btn-primary flex-1">Get a quote</Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
const MARQUEE = ['SEO', 'Social Media', 'PPC Ads', 'Web Development', 'Branding', 'Content', 'Email Automation', 'Analytics'];
export function Marquee() {
  const row = [...MARQUEE, ...MARQUEE];
  return (
    <div className="overflow-hidden bg-ink py-4" aria-hidden="true">
      <div className="marquee-track flex w-max items-center gap-8 pr-8">
        {[0, 1].map((half) => (
          <div key={half} className="flex items-center gap-8">
            {row.map((w, i) => (
              <span key={i} className="flex items-center gap-8 whitespace-nowrap font-display text-lg font-extrabold uppercase tracking-wide text-cream">
                {w} <Zap className="h-5 w-5 fill-coral text-coral" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
export function CtaBand() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-[2.5rem] grad-bg px-6 py-14 text-center sm:px-12">
        <div className="noise-dots absolute inset-0" />
        <div className="relative">
          <h2 className="mx-auto max-w-2xl font-display text-3xl font-extrabold leading-tight text-white sm:text-4xl">Ready to make your brand impossible to ignore?</h2>
          <p className="mx-auto mt-4 max-w-xl text-white/85">Tell us your goal. We will reply with a clear plan, honest pricing and a detailed quotation — no obligation.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/contact?type=quote" className="rounded-full bg-white px-7 py-3.5 text-sm font-extrabold text-grape shadow-xl transition hover:-translate-y-0.5">Request free quotation</Link>
            <Link to="/pricing" className="rounded-full border-2 border-white/50 px-7 py-3.5 text-sm font-extrabold text-white transition hover:bg-white/10">See pricing</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
export function Footer() {
  return (
    <footer className="bg-ink text-cream">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
        <div>
          <Logo dark />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-cream/65">A digital marketing agency for ambitious brands. SEO, social, PPC, web and branding — measured, reported, grown.</p>
        </div>
        <nav aria-label="Explore">
          <h3 className="font-display font-bold text-white">Explore</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-cream/65">
            {LINKS.map((l) => <li key={l.to}><Link className="hover:text-coral" to={l.to}>{l.label}</Link></li>)}
          </ul>
        </nav>
        <nav aria-label="Services">
          <h3 className="font-display font-bold text-white">Services</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-cream/65">
            <li><Link className="hover:text-coral" to="/services/search-engine-optimization">SEO</Link></li>
            <li><Link className="hover:text-coral" to="/services/social-media-marketing">Social Media</Link></li>
            <li><Link className="hover:text-coral" to="/services/pay-per-click-advertising">PPC Advertising</Link></li>
            <li><Link className="hover:text-coral" to="/services/web-development">Web Development</Link></li>
            <li><Link className="hover:text-coral" to="/services/branding-identity">Branding</Link></li>
          </ul>
        </nav>
        <div>
          <h3 className="font-display font-bold text-white">Get in touch</h3>
          <ul className="mt-4 space-y-3 text-sm text-cream/65">
            <li className="flex gap-2.5"><Mail className="h-4 w-4 shrink-0 text-coral" /> hello@amplivo.demo</li>
            <li className="flex gap-2.5"><Phone className="h-4 w-4 shrink-0 text-coral" /> +92 300 0000001</li>
            <li className="flex gap-2.5"><MapPin className="h-4 w-4 shrink-0 text-coral" /> Gulberg III, Lahore, Pakistan</li>
          </ul>
          <Link to="/register" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-peach hover:text-coral">Create client account <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-cream/45 sm:px-6 lg:px-8">
          <span>© {new Date().getFullYear()} Amplivo. Portfolio demo project — seeded demo content.</span>
          <span>Built with React · Cloudflare Workers · D1</span>
        </div>
      </div>
    </footer>
  );
}
export function Page({ children }: { children: ReactNode }) {
  return (<div className="min-h-screen"><Header /><main className="pt-[72px]">{children}</main><Footer /></div>);
}
export function PageHero({ eyebrow, title, sub }: { eyebrow: string; title: ReactNode; sub?: string }) {
  return (
    <section className="relative overflow-hidden bg-ink">
      <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-violet/40 blur-3xl" />
      <div className="absolute -bottom-32 right-0 h-80 w-80 rounded-full bg-coral/30 blur-3xl" />
      <div className="noise-dots absolute inset-0" />
      <div className="relative mx-auto max-w-7xl px-4 py-16 text-center sm:px-6 sm:py-20 lg:px-8">
        <span className="badge bg-white/10 text-peach">{eyebrow}</span>
        <h1 className="rise mx-auto mt-5 max-w-3xl font-display text-4xl font-extrabold leading-[1.08] text-white sm:text-5xl">{title}</h1>
        {sub && <p className="mx-auto mt-5 max-w-2xl leading-relaxed text-white/70">{sub}</p>}
      </div>
    </section>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, TrendingUp, Users, Star, Rocket, BadgeCheck, LineChart, Handshake, Play } from 'lucide-react';
import { api, type CaseStudy, type Paged, type Plan, type Service, type Testimonial } from '../lib/api';
import { Page, Marquee, CtaBand } from '../components/layout';
import { ServiceCard, CaseCard, PlanCard, TestimonialCard } from '../components/cards';
import { CardSkeleton, Img, SectionHead } from '../components/ui';

interface Meta { stats: { services: number; case_studies: number; testimonials: number; avg_rating: number; inquiries: number } }
export default function Home() {
  const [services, setServices] = useState<Service[]>([]);
  const [cases, setCases] = useState<CaseStudy[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [tests, setTests] = useState<Testimonial[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    Promise.all([
      api<Paged<Service>>('/api/services?featured=1&limit=6').catch(() => null),
      api<Paged<CaseStudy>>('/api/portfolio?limit=3').catch(() => null),
      api<Paged<Plan>>('/api/pricing?limit=3').catch(() => null),
      api<Paged<Testimonial>>('/api/testimonials?limit=3').catch(() => null),
      api<Meta>('/api/meta').catch(() => null),
    ]).then(([s, c, p, t, m]) => {
      if (s) setServices(s.data); if (c) setCases(c.data); if (p) setPlans(p.data);
      if (t) setTests(t.data); if (m) setMeta(m);
    }).finally(() => setLoading(false));
  }, []);
  const stats = [
    { icon: Rocket, value: `${meta?.stats.services ?? '—'}`, label: 'Growth services' },
    { icon: TrendingUp, value: `${meta?.stats.case_studies ?? '—'}`, label: 'Published case studies' },
    { icon: Star, value: meta?.stats.avg_rating ? `${meta.stats.avg_rating}/5` : '—', label: 'Average client rating' },
    { icon: Users, value: `${meta?.stats.inquiries ?? '—'}+`, label: 'Inquiries handled' },
  ];
  return (
    <Page>
      {/* hero */}
      <section className="relative overflow-hidden bg-ink">
        <div className="absolute -left-32 top-0 h-96 w-96 rounded-full bg-violet/45 blur-3xl" />
        <div className="absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-coral/35 blur-3xl" />
        <div className="noise-dots absolute inset-0" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:pb-28 lg:pt-24">
          <div className="rise">
            <span className="badge bg-white/10 text-peach"><BadgeCheck className="h-3.5 w-3.5" /> Digital marketing agency · Lahore & remote</span>
            <h1 className="mt-6 font-display text-[2.65rem] font-extrabold leading-[1.04] text-white sm:text-6xl">
              We make brands <span className="grad-text">impossible</span> to ignore.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/72">
              SEO, social media, PPC, websites and branding — one growth team, transparent reporting, and campaigns built around revenue, not vanity metrics.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to="/contact?type=quote" className="btn-primary !px-8 !py-4 !text-base">Get a free quotation <ArrowRight className="h-5 w-5" /></Link>
              <Link to="/work" className="inline-flex items-center gap-2 rounded-full border-2 border-white/30 px-7 py-4 text-base font-bold text-white transition hover:bg-white/10">
                <Play className="h-5 w-5 fill-coral text-coral" /> See our work
              </Link>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm font-semibold text-white/60">
              <span className="flex items-center gap-2"><Star className="h-4 w-4 fill-amber-400 text-amber-400" /> {meta?.stats.avg_rating ?? '5.0'}/5 client rating</span>
              <span>No lock-in contracts</span><span>Plain-English reporting</span>
            </div>
          </div>
          <div className="relative rise" style={{ animationDelay: '.15s' }}>
            <div className="overflow-hidden rounded-[2.5rem] border-4 border-white/15 shadow-2xl">
              <Img src="https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1200&q=80" alt="Amplivo team planning a campaign" eager className="h-[420px] w-full object-cover sm:h-[480px]" />
            </div>
            <div className="floaty absolute -left-3 top-8 rounded-3xl bg-white p-4 shadow-2xl sm:-left-8">
              <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-ink/50"><TrendingUp className="h-4 w-4 text-violet" /> Client revenue</p>
              <p className="font-display text-3xl font-extrabold text-ink">3.4x</p>
              <p className="text-xs font-semibold text-ink/50">StyleKart, in 6 months</p>
            </div>
            <div className="absolute -bottom-5 right-4 rounded-3xl bg-lime p-4 shadow-2xl sm:right-8">
              <p className="text-xs font-extrabold uppercase tracking-wide text-ink/60">Cost per lead</p>
              <p className="font-display text-3xl font-extrabold text-ink">−46%</p>
            </div>
          </div>
        </div>
      </section>
      <Marquee />
      {/* stats */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="card p-6 text-center">
              <s.icon className="mx-auto h-7 w-7 text-violet" />
              <p className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">{s.value}</p>
              <p className="mt-1 text-sm font-semibold text-ink/55">{s.label}</p>
            </div>
          ))}
        </div>
      </section>
      {/* services */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <SectionHead eyebrow="What we do" title={<>Every channel. <span className="grad-text">One growth team.</span></>}
          sub="Pick a single service or hand us the whole funnel. Either way you get strategy, execution and reporting that ties back to sales." />
        <div className="mt-12">{loading ? <CardSkeleton /> : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{services.map((s) => <ServiceCard key={s.id} s={s} />)}</div>)}
        </div>
        <div className="mt-10 text-center"><Link to="/services" className="btn-dark">View all services <ArrowRight className="h-4 w-4" /></Link></div>
      </section>
      {/* why us */}
      <section className="mt-16 bg-ink py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHead dark eyebrow="Why Amplivo" title="Marketing you can actually measure"
            sub="Most agencies report impressions. We report inquiries, orders and revenue — and show our working every month." />
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {[
              { icon: LineChart, title: 'Revenue-first reporting', text: 'Live dashboards plus a plain-English monthly report: spend, leads, sales and what we will do next.' },
              { icon: Handshake, title: 'No lock-in, ever', text: 'Month-to-month plans. We earn the renewal with results, not paperwork and exit clauses.' },
              { icon: Rocket, title: 'Launch in days', text: 'Tracking, creative and campaigns live within the first week — momentum while competitors plan.' },
            ].map((f) => (
              <div key={f.title} className="rounded-[1.75rem] border border-white/10 bg-white/5 p-8">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl grad-bg text-white"><f.icon className="h-7 w-7" /></span>
                <h3 className="mt-5 font-display text-xl font-bold text-white">{f.title}</h3>
                <p className="mt-2.5 leading-relaxed text-white/65">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      {/* work */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <SectionHead eyebrow="Case studies" title={<>Results our clients <span className="grad-text">brag about</span></>}
          sub="Real campaigns, real numbers. Open a case study to see the challenge, the plan and the outcome." />
        <div className="mt-12">{loading ? <CardSkeleton n={3} /> : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{cases.map((c) => <CaseCard key={c.id} c={c} />)}</div>)}
        </div>
        <div className="mt-10 text-center"><Link to="/work" className="btn-ghost">All case studies <ArrowRight className="h-4 w-4" /></Link></div>
      </section>
      {/* pricing preview */}
      <section className="bg-sand/60 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHead eyebrow="Pricing" title="Simple plans, serious growth" sub="Transparent monthly packages. Custom scopes quoted free — request a quotation any time." />
          <div className="mt-14 grid items-stretch gap-6 pt-4 lg:grid-cols-3">
            {plans.map((p) => <PlanCard key={p.id} p={p} />)}
          </div>
        </div>
      </section>
      {/* testimonials */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <SectionHead eyebrow="Client love" title="What brands say about us" />
        <div className="mt-12 grid gap-6 md:grid-cols-3">{tests.map((t) => <TestimonialCard key={t.id} t={t} />)}</div>
      </section>
      <CtaBand />
    </Page>
  );
}

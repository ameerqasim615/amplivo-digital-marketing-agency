import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, FlaskConical, BarChart3, Repeat, HeartHandshake, Target, Eye } from 'lucide-react';
import { api, type Paged, type Testimonial } from '../lib/api';
import { Page, PageHero, CtaBand } from '../components/layout';
import { TestimonialCard } from '../components/cards';
import { Img, SectionHead } from '../components/ui';

const PROCESS = [
  { icon: Compass, step: '01', title: 'Discover', text: 'We audit your funnel, market and competitors, then agree the one metric that matters most.' },
  { icon: Target, step: '02', title: 'Strategy', text: 'A channel plan with budgets, timelines and forecasts — approved by you before a rupee is spent.' },
  { icon: FlaskConical, step: '03', title: 'Launch & test', text: 'Campaigns, content and landing pages go live fast, with structured A/B tests from week one.' },
  { icon: BarChart3, step: '04', title: 'Measure', text: 'Live dashboard plus monthly plain-English reporting on leads, sales and return on spend.' },
  { icon: Repeat, step: '05', title: 'Scale', text: 'Winners get budget, losers get cut. Growth compounds month after month.' },
];
const VALUES = [
  { icon: Eye, title: 'Radical transparency', text: 'You see the same dashboard we do. No inflated screenshots, no hiding behind jargon.' },
  { icon: HeartHandshake, title: 'Partners, not vendors', text: 'We challenge briefs when the data says so, and celebrate your wins like our own.' },
  { icon: Target, title: 'Revenue over vanity', text: 'Followers are nice. Inquiries, bookings and orders pay salaries. We optimize for those.' },
];
export default function About() {
  const [tests, setTests] = useState<Testimonial[]>([]);
  useEffect(() => { api<Paged<Testimonial>>('/api/testimonials?limit=3').then((r) => setTests(r.data)).catch(() => {}); }, []);
  return (
    <Page>
      <PageHero eyebrow="About Amplivo" title={<>A small team with <span className="grad-text">outsized results</span></>}
        sub="Amplivo started with a simple frustration: great businesses losing to louder competitors. We fix that — with strategy, creative and media under one roof." />
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div className="relative">
          <div className="overflow-hidden rounded-[2.5rem] shadow-2xl">
            <Img src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80" alt="Amplivo team collaborating" className="h-[420px] w-full object-cover" />
          </div>
          <div className="absolute -bottom-6 left-6 rounded-3xl bg-ink px-6 py-5 text-cream shadow-2xl">
            <p className="font-display text-3xl font-extrabold">8 services</p>
            <p className="text-sm text-cream/65">one accountable team</p>
          </div>
        </div>
        <div>
          <span className="badge bg-violet/10 text-violet">Our story</span>
          <h2 className="mt-4 font-display text-3xl font-extrabold leading-tight sm:text-4xl">Built for businesses that are great at what they do — and tired of being invisible.</h2>
          <p className="mt-5 leading-relaxed text-ink/65">Restaurants with waitlist-worthy food, academies with brilliant teachers, stores with loyal customers — yet competitors with better marketing kept winning. Amplivo combines SEO, social, paid media, web and branding into one measurable growth system, so quality finally gets the attention it deserves.</p>
          <p className="mt-4 leading-relaxed text-ink/65">Every engagement runs on the same principles: track everything, report honestly, test relentlessly, and never lock a client into a contract we have not earned.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/work" className="btn-primary">See the proof <ArrowRight className="h-4 w-4" /></Link>
            <Link to="/contact" className="btn-ghost">Talk to us</Link>
          </div>
        </div>
      </section>
      <section className="bg-sand/60 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHead eyebrow="How we work" title="From first call to compounding growth" />
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {PROCESS.map((p) => (
              <div key={p.step} className="card relative overflow-hidden p-6">
                <span className="absolute -right-1 -top-3 font-display text-6xl font-extrabold text-violet/10">{p.step}</span>
                <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl grad-bg text-white"><p.icon className="h-6 w-6" /></span>
                <h3 className="relative mt-4 font-display text-lg font-bold">{p.title}</h3>
                <p className="relative mt-2 text-sm leading-relaxed text-ink/60">{p.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <SectionHead eyebrow="Our values" title="What we will not compromise" />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {VALUES.map((v) => (
            <div key={v.title} className="card p-8">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-coral/15 text-coral"><v.icon className="h-7 w-7" /></span>
              <h3 className="mt-5 font-display text-xl font-bold">{v.title}</h3>
              <p className="mt-2.5 leading-relaxed text-ink/60">{v.text}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
        <SectionHead eyebrow="Client voices" title="Hear it from the brands" />
        <div className="mt-12 grid gap-6 md:grid-cols-3">{tests.map((t) => <TestimonialCard key={t.id} t={t} />)}</div>
      </section>
      <CtaBand />
    </Page>
  );
}

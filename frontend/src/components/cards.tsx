import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Check, Crown } from 'lucide-react';
import { money, type CaseStudy, type Plan, type Service, type Testimonial } from '../lib/api';
import { Img, ServiceIcon, Stars } from './ui';

export function ServiceCard({ s }: { s: Service }) {
  return (
    <article className="card group flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_28px_60px_-24px_rgba(124,58,237,.45)]">
      <div className="relative h-44 overflow-hidden">
        <Img src={s.image_url} alt={s.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        <span className="badge absolute left-4 top-4 bg-white/90 text-grape">{s.category}</span>
        <span className="absolute -bottom-0 right-5 flex h-12 w-12 translate-y-1/2 items-center justify-center rounded-2xl grad-bg text-white shadow-lg">
          <ServiceIcon name={s.icon} />
        </span>
      </div>
      <div className="flex flex-1 flex-col p-6 pt-8">
        <h3 className="font-display text-lg font-bold leading-snug">{s.title}</h3>
        <p className="mt-1 text-sm font-semibold text-coral">{s.tagline}</p>
        <p className="mt-2.5 line-clamp-3 flex-1 text-sm leading-relaxed text-ink/60">{s.description}</p>
        <div className="mt-5 flex items-center justify-between border-t border-ink/5 pt-4">
          <span className="text-sm text-ink/55">from <strong className="font-display text-ink">{money(s.starting_price)}</strong></span>
          <Link to={`/services/${s.slug}`} className="inline-flex items-center gap-1.5 text-sm font-extrabold text-violet hover:text-coral">Explore <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </div>
    </article>
  );
}
export function CaseCard({ c }: { c: CaseStudy }) {
  return (
    <article className="card group overflow-hidden transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_28px_60px_-24px_rgba(255,107,87,.5)]">
      <Link to={`/work/${c.slug}`} className="relative block h-52 overflow-hidden">
        <Img src={c.image_url} alt={c.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        <span className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />
        <span className="badge absolute left-4 top-4 bg-white/90 text-grape">{c.industry}</span>
        <span className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
          <span className="font-display text-lg font-bold leading-snug text-white">{c.client_name}</span>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-coral text-white transition group-hover:rotate-45"><ArrowUpRight className="h-5 w-5" /></span>
        </span>
      </Link>
      <div className="p-6">
        <p className="text-xs font-extrabold uppercase tracking-wider text-violet">{c.service}</p>
        <h3 className="mt-2 font-display font-bold leading-snug"><Link to={`/work/${c.slug}`} className="hover:text-violet">{c.title}</Link></h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink/60">{c.summary}</p>
        {c.results[0] && <p className="mt-4 inline-block rounded-full bg-lime/40 px-3 py-1 text-sm font-extrabold text-ink">{c.results[0]}</p>}
      </div>
    </article>
  );
}
export function PlanCard({ p }: { p: Plan }) {
  const popular = p.is_popular;
  return (
    <article className={`relative flex flex-col rounded-[2rem] p-8 transition duration-300 hover:-translate-y-1.5 ${popular ? 'grad-bg text-white shadow-[0_30px_70px_-25px_rgba(124,58,237,.7)] lg:scale-[1.04]' : 'card'}`}>
      {popular && <span className="badge absolute -top-3.5 left-1/2 -translate-x-1/2 bg-lime text-ink shadow"><Crown className="h-3.5 w-3.5" /> Most popular</span>}
      <h3 className="font-display text-xl font-extrabold">{p.name}</h3>
      <p className={`mt-1.5 text-sm ${popular ? 'text-white/80' : 'text-ink/55'}`}>{p.tagline}</p>
      <p className="mt-6"><span className="font-display text-4xl font-extrabold">{money(p.monthly_price, p.currency)}</span>
        <span className={`text-sm font-semibold ${popular ? 'text-white/75' : 'text-ink/50'}`}> / {p.billing_note.replace('per ', '')}</span></p>
      <ul className="mt-7 flex-1 space-y-3">
        {p.features.map((f) => (
          <li key={f} className="flex gap-2.5 text-sm leading-relaxed">
            <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${popular ? 'bg-white/20' : 'bg-violet/10'}`}>
              <Check className={`h-3.5 w-3.5 ${popular ? 'text-white' : 'text-violet'}`} />
            </span>{f}
          </li>
        ))}
      </ul>
      <Link to={`/contact?type=quote&plan=${p.id}`} className={`mt-8 ${popular ? 'rounded-full bg-white px-6 py-3.5 text-center text-sm font-extrabold text-grape shadow-xl transition hover:-translate-y-0.5' : 'btn-dark w-full'}`}>
        Choose {p.name}
      </Link>
    </article>
  );
}
export function TestimonialCard({ t }: { t: Testimonial }) {
  return (
    <figure className="card flex h-full flex-col p-7">
      <Stars rating={t.rating} />
      <blockquote className="mt-4 flex-1 leading-relaxed text-ink/75">“{t.quote}”</blockquote>
      <figcaption className="mt-6 flex items-center gap-3 border-t border-ink/5 pt-5">
        <Img src={t.avatar_url} alt={t.client_name} className="h-12 w-12 rounded-full object-cover ring-2 ring-lilac" />
        <span><strong className="block font-display text-sm">{t.client_name}</strong>
          <span className="text-xs font-semibold text-ink/50">{t.role}{t.company ? ` · ${t.company}` : ''}</span></span>
      </figcaption>
    </figure>
  );
}

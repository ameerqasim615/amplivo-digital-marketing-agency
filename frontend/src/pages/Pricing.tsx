import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, HelpCircle } from 'lucide-react';
import { api, type Paged, type Plan } from '../lib/api';
import { Page, PageHero, CtaBand } from '../components/layout';
import { PlanCard } from '../components/cards';
import { CardSkeleton, Empty, SectionHead } from '../components/ui';

const INCLUDED = ['No lock-in contracts', 'Live KPI dashboard', 'Monthly plain-English report', 'Creative & copy included', 'Cancel any time', 'Free strategy call'];
const FAQ = [
  { q: 'Is ad spend included in the plan price?', a: 'No — plan prices cover our management, creative and reporting. Your ad budget is paid directly to Google/Meta/TikTok from your own accounts, so you keep full ownership and transparency.' },
  { q: 'Can I change or cancel my plan?', a: 'Yes. Plans are month-to-month with no lock-in. Upgrade, downgrade or cancel with 15 days notice.' },
  { q: 'What if I only need one service?', a: 'Every service is also available standalone — see starting prices on the Services page, or request a custom quotation.' },
  { q: 'How fast will we see results?', a: 'Paid campaigns usually produce leads in the first 1-2 weeks. SEO and organic social compound over 2-4 months. Your dashboard shows progress from day one.' },
];
export default function PricingPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  useEffect(() => {
    api<Paged<Plan>>('/api/pricing?limit=12').then((r) => setPlans(r.data))
      .catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, []);
  return (
    <Page>
      <PageHero eyebrow="Pricing" title={<>Plans that grow <span className="grad-text">with you</span></>}
        sub="Transparent monthly packages, no lock-in. Need something custom? Request a free quotation and we will scope it exactly." />
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        {loading ? <CardSkeleton n={3} /> : error ? <Empty title="Could not load pricing" sub={error} />
          : !plans.length ? <Empty title="No plans published yet" sub="Please contact us for a custom quotation." />
          : <div className="grid items-stretch gap-6 pt-4 lg:grid-cols-3">{plans.map((p) => <PlanCard key={p.id} p={p} />)}</div>}
        <div className="card mt-14 p-8">
          <h2 className="text-center font-display text-2xl font-extrabold">Every plan includes</h2>
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {INCLUDED.map((i) => (
              <p key={i} className="flex items-center gap-3 font-semibold text-ink/75">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-lime/50"><Check className="h-4 w-4" /></span>{i}
              </p>
            ))}
          </div>
          <p className="mt-8 text-center text-sm text-ink/55">Ad spend is billed separately by the ad platforms. Prices in PKR, exclusive of taxes.</p>
        </div>
      </section>
      <section className="mx-auto max-w-4xl px-4 pb-16 sm:px-6">
        <SectionHead eyebrow="FAQ" title="Pricing questions, answered" />
        <div className="mt-10 space-y-3">
          {FAQ.map((f, i) => (
            <div key={f.q} className="card overflow-hidden">
              <button className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left font-display font-bold" onClick={() => setOpenFaq(openFaq === i ? null : i)} aria-expanded={openFaq === i}>
                <span className="flex items-center gap-3"><HelpCircle className="h-5 w-5 shrink-0 text-violet" />{f.q}</span>
                <span className="text-2xl leading-none text-violet">{openFaq === i ? '−' : '+'}</span>
              </button>
              {openFaq === i && <p className="px-6 pb-6 pl-14 leading-relaxed text-ink/65">{f.a}</p>}
            </div>
          ))}
        </div>
        <p className="mt-8 text-center text-ink/60">Still unsure? <Link to="/contact" className="font-extrabold text-violet hover:text-coral">Ask us anything</Link> — we reply within one business day.</p>
      </section>
      <CtaBand />
    </Page>
  );
}

import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Search, ArrowLeft, ArrowRight, Flame, Lightbulb, Trophy } from 'lucide-react';
import { api, qs, type CaseStudy, type Paged } from '../lib/api';
import { Page, PageHero, CtaBand } from '../components/layout';
import { CaseCard } from '../components/cards';
import { CardSkeleton, Empty, Img, Pagination } from '../components/ui';

export function WorkPage() {
  const [data, setData] = useState<Paged<CaseStudy> | null>(null);
  const [industries, setIndustries] = useState<string[]>([]);
  const [search, setSearch] = useState(''); const [industry, setIndustry] = useState('');
  const [sort, setSort] = useState('sort'); const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  useEffect(() => { api<{ industries: string[] }>('/api/meta').then((m) => setIndustries(m.industries)).catch(() => {}); }, []);
  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => {
      api<Paged<CaseStudy>>(`/api/portfolio${qs({ search, industry, sort, page, limit: 6 })}`)
        .then((r) => { setData(r); setError(''); }).catch((e) => setError(e.message)).finally(() => setLoading(false));
    }, search ? 300 : 0);
    return () => clearTimeout(t);
  }, [search, industry, sort, page]);
  return (
    <Page>
      <PageHero eyebrow="Portfolio" title={<>Case studies with <span className="grad-text">receipts</span></>}
        sub="Every project below shows the challenge, what we did, and the measurable result. Filter by industry to find businesses like yours." />
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink/35" />
            <input className="input !pl-12" placeholder="Search case studies, clients, services…" value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label="Search case studies" />
          </div>
          <select className="input w-full lg:w-52" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} aria-label="Sort case studies">
            <option value="sort">Sort: Featured first</option>
            <option value="newest">Newest</option>
            <option value="title">Title A–Z</option>
          </select>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <button className={`chip ${industry === '' ? 'chip-active' : ''}`} onClick={() => { setIndustry(''); setPage(1); }}>All industries</button>
          {industries.map((i) => (
            <button key={i} className={`chip ${industry === i ? 'chip-active' : ''}`} onClick={() => { setIndustry(i); setPage(1); }}>{i}</button>
          ))}
        </div>
        {data && <p className="mt-6 text-sm font-semibold text-ink/50">{data.total} case stud{data.total === 1 ? 'y' : 'ies'} found</p>}
        <div className="mt-6">
          {loading ? <CardSkeleton /> : error ? <Empty title="Could not load case studies" sub={error} />
            : !data?.data.length ? <Empty title="No case studies match" sub="Try another industry or search term." />
            : <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{data.data.map((c) => <CaseCard key={c.id} c={c} />)}</div>}
        </div>
        {data && <Pagination page={data.page} pages={data.pages} onPage={setPage} />}
      </section>
      <CtaBand />
    </Page>
  );
}

export function WorkDetailPage() {
  const { slug } = useParams();
  const [c, setC] = useState<CaseStudy | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    setC(null); setError('');
    api<{ data: CaseStudy }>(`/api/portfolio/${slug}`).then((r) => setC(r.data)).catch((e) => setError(e.message));
  }, [slug]);
  return (
    <Page>
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <Link to="/work" className="inline-flex items-center gap-2 text-sm font-extrabold text-violet hover:text-coral"><ArrowLeft className="h-4 w-4" /> All case studies</Link>
        {error ? <div className="mt-8"><Empty title="Case study not found" sub={error} /></div>
          : !c ? <div className="mt-8"><CardSkeleton n={3} /></div>
          : (
            <>
              <div className="mt-8 flex flex-wrap gap-2">
                <span className="badge bg-violet/10 text-violet">{c.industry}</span>
                <span className="badge bg-coral/15 text-coral">{c.service}</span>
              </div>
              <h1 className="mt-4 max-w-4xl font-display text-4xl font-extrabold leading-tight sm:text-5xl">{c.title}</h1>
              <p className="mt-4 max-w-3xl text-lg leading-relaxed text-ink/65">{c.summary}</p>
              <div className="mt-10 overflow-hidden rounded-[2.5rem] shadow-2xl">
                <Img src={c.image_url} alt={c.title} className="h-[320px] w-full object-cover sm:h-[460px]" />
              </div>
              <div className="mt-10 grid gap-6 lg:grid-cols-3">
                <div className="card p-8 lg:col-span-1">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-coral/15 text-coral"><Flame className="h-6 w-6" /></span>
                  <h2 className="mt-4 font-display text-xl font-extrabold">The challenge</h2>
                  <p className="mt-2.5 leading-relaxed text-ink/65">{c.challenge}</p>
                </div>
                <div className="card p-8 lg:col-span-1">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet/12 text-violet"><Lightbulb className="h-6 w-6" /></span>
                  <h2 className="mt-4 font-display text-xl font-extrabold">What we did</h2>
                  <p className="mt-2.5 leading-relaxed text-ink/65">{c.solution}</p>
                </div>
                <div className="rounded-[1.75rem] bg-ink p-8 text-cream lg:col-span-1">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl grad-bg text-white"><Trophy className="h-6 w-6" /></span>
                  <h2 className="mt-4 font-display text-xl font-extrabold text-white">The results</h2>
                  <ul className="mt-4 space-y-3">
                    {c.results.map((r) => <li key={r} className="rounded-2xl bg-white/8 px-4 py-3 font-display font-bold text-lime">{r}</li>)}
                  </ul>
                </div>
              </div>
              <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-[2rem] bg-sand/70 p-8">
                <div>
                  <h2 className="font-display text-2xl font-extrabold">Want results like {c.client_name}?</h2>
                  <p className="mt-1 text-ink/60">Tell us about your business and we will map the fastest path to growth.</p>
                </div>
                <Link to="/contact?type=quote" className="btn-primary">Request quotation <ArrowRight className="h-4 w-4" /></Link>
              </div>
              {c.related && c.related.length > 0 && (
                <section className="mt-20">
                  <h2 className="font-display text-3xl font-extrabold">More case studies</h2>
                  <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{c.related.map((r) => <CaseCard key={r.id} c={r} />)}</div>
                </section>
              )}
            </>
          )}
      </section>
      <CtaBand />
    </Page>
  );
}

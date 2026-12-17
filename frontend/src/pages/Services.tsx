import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Search, Check, ArrowRight, ArrowLeft, PackageCheck } from 'lucide-react';
import { api, money, qs, type Paged, type Service } from '../lib/api';
import { Page, PageHero, CtaBand } from '../components/layout';
import { ServiceCard } from '../components/cards';
import { CardSkeleton, Empty, Img, Pagination, ServiceIcon } from '../components/ui';

export function ServicesPage() {
  const [data, setData] = useState<Paged<Service> | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [search, setSearch] = useState(''); const [category, setCategory] = useState('');
  const [sort, setSort] = useState('sort'); const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  useEffect(() => { api<{ categories: string[] }>('/api/meta').then((m) => setCategories(m.categories)).catch(() => {}); }, []);
  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => {
      api<Paged<Service>>(`/api/services${qs({ search, category, sort, page, limit: 9 })}`)
        .then((r) => { setData(r); setError(''); })
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    }, search ? 300 : 0);
    return () => clearTimeout(t);
  }, [search, category, sort, page]);
  return (
    <Page>
      <PageHero eyebrow="Services" title={<>Growth services, <span className="grad-text">priced honestly</span></>}
        sub="Search, filter and compare. Every service includes strategy, execution and monthly reporting." />
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink/35" />
            <input className="input !pl-12" placeholder="Search services… (e.g. SEO, ads, branding)" value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label="Search services" />
          </div>
          <select className="input w-full lg:w-56" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} aria-label="Sort services">
            <option value="sort">Sort: Recommended</option>
            <option value="price_asc">Price: Low to high</option>
            <option value="price_desc">Price: High to low</option>
            <option value="title">Title A–Z</option>
            <option value="newest">Newest</option>
          </select>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <button className={`chip ${category === '' ? 'chip-active' : ''}`} onClick={() => { setCategory(''); setPage(1); }}>All categories</button>
          {categories.map((c) => (
            <button key={c} className={`chip ${category === c ? 'chip-active' : ''}`} onClick={() => { setCategory(c); setPage(1); }}>{c}</button>
          ))}
        </div>
        {data && <p className="mt-6 text-sm font-semibold text-ink/50">{data.total} service{data.total === 1 ? '' : 's'} found</p>}
        <div className="mt-6">
          {loading ? <CardSkeleton /> : error ? <Empty title="Could not load services" sub={error} />
            : !data?.data.length ? <Empty title="No services match" sub="Try a different search or category." />
            : <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{data.data.map((s) => <ServiceCard key={s.id} s={s} />)}</div>}
        </div>
        {data && <Pagination page={data.page} pages={data.pages} onPage={setPage} />}
      </section>
      <CtaBand />
    </Page>
  );
}

export function ServiceDetailPage() {
  const { slug } = useParams();
  const [s, setS] = useState<Service | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    setS(null); setError('');
    api<{ data: Service }>(`/api/services/${slug}`).then((r) => setS(r.data)).catch((e) => setError(e.message));
  }, [slug]);
  return (
    <Page>
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <Link to="/services" className="inline-flex items-center gap-2 text-sm font-extrabold text-violet hover:text-coral"><ArrowLeft className="h-4 w-4" /> All services</Link>
        {error ? <div className="mt-8"><Empty title="Service not found" sub={error} /></div>
          : !s ? <div className="mt-8"><CardSkeleton n={3} /></div>
          : (
            <>
              <div className="mt-8 grid items-start gap-10 lg:grid-cols-5">
                <div className="lg:col-span-3">
                  <span className="badge bg-violet/10 text-violet">{s.category}</span>
                  <h1 className="mt-4 font-display text-4xl font-extrabold leading-tight sm:text-5xl">{s.title}</h1>
                  <p className="mt-3 font-display text-xl font-bold text-coral">{s.tagline}</p>
                  <p className="mt-5 text-lg leading-relaxed text-ink/65">{s.description}</p>
                  <h2 className="mt-10 font-display text-2xl font-extrabold">What is included</h2>
                  <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                    {s.features.map((f) => (
                      <li key={f} className="flex gap-3 rounded-2xl border border-ink/8 bg-white p-4 text-sm font-semibold">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-lime/50"><Check className="h-4 w-4" /></span>{f}
                      </li>
                    ))}
                  </ul>
                  {s.deliverables.length > 0 && (
                    <>
                      <h2 className="mt-10 flex items-center gap-2 font-display text-2xl font-extrabold"><PackageCheck className="h-6 w-6 text-violet" /> Deliverables</h2>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {s.deliverables.map((d) => <span key={d} className="rounded-full bg-violet/10 px-4 py-2 text-sm font-bold text-grape">{d}</span>)}
                      </div>
                    </>
                  )}
                </div>
                <aside className="lg:col-span-2">
                  <div className="overflow-hidden rounded-[2rem] shadow-xl">
                    <Img src={s.image_url} alt={s.title} className="h-64 w-full object-cover" />
                  </div>
                  <div className="card mt-5 p-7">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl grad-bg text-white"><ServiceIcon name={s.icon} /></span>
                    <p className="mt-4 text-sm font-semibold text-ink/55">Starting from</p>
                    <p className="font-display text-4xl font-extrabold">{money(s.starting_price)}</p>
                    <p className="mt-2 text-sm text-ink/55">Final quote depends on scope — request a free, detailed quotation.</p>
                    <Link to={`/contact?type=quote&service=${s.id}`} className="btn-primary mt-6 w-full">Request quotation <ArrowRight className="h-4 w-4" /></Link>
                    <Link to="/pricing" className="btn-ghost mt-3 w-full">Compare monthly plans</Link>
                  </div>
                </aside>
              </div>
              {s.related && s.related.length > 0 && (
                <section className="mt-20">
                  <h2 className="font-display text-3xl font-extrabold">Pairs well with</h2>
                  <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{s.related.map((r) => <ServiceCard key={r.id} s={r} />)}</div>
                </section>
              )}
            </>
          )}
      </section>
      <CtaBand />
    </Page>
  );
}

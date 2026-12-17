import { Hono } from 'hono';
import { cors } from 'hono/cors';

type Env = { DB: D1Database; JWT_SECRET?: string };
type Role = 'admin' | 'user';
type AuthUser = { id: number; name: string; email: string; role: Role };
type Vars = { user?: AuthUser };
const app = new Hono<{ Bindings: Env; Variables: Vars }>();

app.use('*', cors({ origin: (o) => o ?? '*', allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'], allowHeaders: ['Content-Type', 'Authorization'] }));
app.use('*', async (c, next) => { await next(); c.header('X-Content-Type-Options', 'nosniff'); c.header('X-Frame-Options', 'DENY'); c.header('Referrer-Policy', 'strict-origin-when-cross-origin'); });

/* crypto: PBKDF2 password hashing + HMAC-SHA256 JWT (WebCrypto only) */
const enc = new TextEncoder();
const b64 = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf as ArrayBuffer)));
const unb64 = (s: string) => Uint8Array.from(atob(s), (ch) => ch.charCodeAt(0));
const b64url = (s: string) => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = (s: string) => atob(s.replace(/-/g, '+').replace(/_/g, '/'));

async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 100_000, hash: 'SHA-256' }, key, 256);
  return `pbkdf2$100000$${b64(salt)}$${b64(bits)}`;
}
async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const salt = unb64(parts[2]);
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: parseInt(parts[1], 10), hash: 'SHA-256' }, key, 256);
  const expected = unb64(parts[3]); const actual = new Uint8Array(bits);
  if (expected.length !== actual.length) return false;
  let diff = 0; for (let i = 0; i < expected.length; i++) diff |= expected[i] ^ actual[i];
  return diff === 0;
}
async function signToken(user: AuthUser, secret: string): Promise<string> {
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = b64url(JSON.stringify({ sub: user.id, name: user.name, email: user.email, role: user.role, exp: Math.floor(Date.now() / 1000) + 7 * 24 * 3600 }));
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(`${header}.${payload}`));
  return `${header}.${payload}.${b64(sig).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
}
async function verifyToken(token: string, secret: string): Promise<AuthUser | null> {
  const parts = token.split('.'); if (parts.length !== 3) return null;
  try {
    const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    const sig = unb64(parts[2].replace(/-/g, '+').replace(/_/g, '/'));
    if (!(await crypto.subtle.verify('HMAC', key, sig, enc.encode(`${parts[0]}.${parts[1]}`)))) return null;
    const payload = JSON.parse(unb64url(parts[1]));
    if (!payload.sub || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return { id: payload.sub, name: payload.name, email: payload.email, role: payload.role };
  } catch { return null; }
}

const secret = (c: any) => c.env.JWT_SECRET || 'dev-only-change-me-in-production';
app.use('/api/*', async (c, next) => {
  const header = c.req.header('Authorization') || '';
  if (header.startsWith('Bearer ')) {
    const user = await verifyToken(header.slice(7), secret(c));
    if (user) {
      const row: any = await c.env.DB.prepare('SELECT id,name,email,role,is_active FROM users WHERE id=?').bind(user.id).first();
      if (row && row.is_active === 1) c.set('user', { id: row.id, name: row.name, email: row.email, role: row.role });
    }
  }
  await next();
});
const requireAuth = async (c: any, next: any) => { if (!c.get('user')) return c.json({ error: 'Please log in to continue.' }, 401); await next(); };
const requireAdmin = async (c: any, next: any) => {
  const u = c.get('user');
  if (!u) return c.json({ error: 'Please log in to continue.' }, 401);
  if (u.role !== 'admin') return c.json({ error: 'Admin access required.' }, 403);
  await next();
};
const hits = new Map<string, number[]>();
const rateLimit = async (c: any, next: any) => {
  const ip = c.req.header('CF-Connecting-IP') || 'local'; const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  if (arr.length >= 60) return c.json({ error: 'Too many attempts. Try again in a minute.' }, 429);
  arr.push(now); hits.set(ip, arr); await next();
};

/* validation + helpers */
const emailOk = (e: unknown) => typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 160;
const str = (v: unknown, min: number, max: number) => typeof v === 'string' && v.trim().length >= min && v.trim().length <= max;
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'item';
async function body(c: any) { try { return await c.req.json(); } catch { return {}; } }
async function log(db: D1Database, userId: number | null, action: string, entity = '', entityId: number | null = null) {
  try { await db.prepare('INSERT INTO activity_log (user_id,action,entity,entity_id) VALUES (?,?,?,?)').bind(userId, action, entity, entityId).run(); } catch { /* non-fatal */ }
}
const parseJson = (v: any) => { try { const p = JSON.parse(v || '[]'); return Array.isArray(p) ? p : []; } catch { return []; } };
const jsonList = (v: any, max = 30) => Array.isArray(v) ? JSON.stringify(v.filter((x) => typeof x === 'string' && x.trim()).slice(0, max).map((x) => x.trim().slice(0, 300))) : '[]';
const pageParams = (q: any, defLimit = 9, maxLimit = 50) => ({
  page: Math.max(1, parseInt(q.page || '1', 10) || 1),
  limit: Math.min(maxLimit, Math.max(1, parseInt(q.limit || String(defLimit), 10) || defLimit)),
});
async function paged(c: any, countSql: string, listSql: string, binds: any[], page: number, limit: number, map: (r: any) => any = (r) => r) {
  const totalRow: any = await c.env.DB.prepare(countSql).bind(...binds).first();
  const rows = await c.env.DB.prepare(`${listSql} LIMIT ? OFFSET ?`).bind(...binds, limit, (page - 1) * limit).all();
  const total = totalRow.n as number;
  return c.json({ data: (rows.results as any[]).map(map), page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) });
}
async function uniqueSlug(db: D1Database, table: string, title: string, excludeId = 0) {
  let slug = slugify(title); let n = 2;
  while (await db.prepare(`SELECT id FROM ${table} WHERE slug=? AND id<>?`).bind(slug, excludeId).first()) slug = `${slugify(title)}-${n++}`;
  return slug;
}
const mapService = (r: any) => ({ ...r, features: parseJson(r.features), deliverables: parseJson(r.deliverables), is_active: !!r.is_active, is_featured: !!r.is_featured });
const mapPlan = (r: any) => ({ ...r, features: parseJson(r.features), is_active: !!r.is_active, is_popular: !!r.is_popular });
const mapCase = (r: any) => ({ ...r, results: parseJson(r.results), is_active: !!r.is_active, is_featured: !!r.is_featured });
const mapTestimonial = (r: any) => ({ ...r, is_active: !!r.is_active });

/* health & meta */
app.get('/api/health', (c) => c.json({ ok: true, service: 'amplivo-api' }));
app.get('/api/meta', async (c) => {
  const stats: any = await c.env.DB.prepare(`SELECT
    (SELECT COUNT(*) FROM services WHERE is_active=1) AS services,
    (SELECT COUNT(*) FROM case_studies WHERE is_active=1) AS case_studies,
    (SELECT COUNT(*) FROM testimonials WHERE is_active=1) AS testimonials,
    (SELECT ROUND(AVG(rating),1) FROM testimonials WHERE is_active=1) AS avg_rating,
    (SELECT COUNT(*) FROM inquiries) AS inquiries`).first();
  const categories = await c.env.DB.prepare('SELECT DISTINCT category FROM services WHERE is_active=1 ORDER BY category').all();
  const industries = await c.env.DB.prepare('SELECT DISTINCT industry FROM case_studies WHERE is_active=1 ORDER BY industry').all();
  return c.json({ stats, categories: categories.results.map((r: any) => r.category), industries: industries.results.map((r: any) => r.industry) });
});

/* auth */
app.post('/api/auth/register', rateLimit, async (c) => {
  const b = await body(c);
  if (!str(b.name, 2, 80)) return c.json({ error: 'Name must be 2-80 characters.' }, 400);
  if (!emailOk(b.email)) return c.json({ error: 'Enter a valid email address.' }, 400);
  if (typeof b.password !== 'string' || b.password.length < 8) return c.json({ error: 'Password must be at least 8 characters.' }, 400);
  const email = b.email.trim().toLowerCase();
  if (await c.env.DB.prepare('SELECT id FROM users WHERE email=?').bind(email).first()) return c.json({ error: 'An account with this email already exists.' }, 409);
  const res = await c.env.DB.prepare('INSERT INTO users (name,email,password_hash,role,phone,company) VALUES (?,?,?,?,?,?)')
    .bind(b.name.trim(), email, await hashPassword(b.password), 'user', b.phone ? String(b.phone).slice(0, 30) : null, b.company ? String(b.company).slice(0, 100) : null).run();
  const user: AuthUser = { id: Number(res.meta.last_row_id), name: b.name.trim(), email, role: 'user' };
  await log(c.env.DB, user.id, 'register', 'user', user.id);
  return c.json({ token: await signToken(user, secret(c)), user }, 201);
});
app.post('/api/auth/login', rateLimit, async (c) => {
  const b = await body(c);
  if (!emailOk(b.email) || typeof b.password !== 'string') return c.json({ error: 'Enter your email and password.' }, 400);
  const row: any = await c.env.DB.prepare('SELECT * FROM users WHERE email=?').bind(b.email.trim().toLowerCase()).first();
  if (!row || !(await verifyPassword(b.password, row.password_hash))) return c.json({ error: 'Invalid email or password.' }, 401);
  if (row.is_active !== 1) return c.json({ error: 'This account has been deactivated. Contact the administrator.' }, 403);
  const user: AuthUser = { id: row.id, name: row.name, email: row.email, role: row.role };
  await log(c.env.DB, user.id, 'login', 'user', user.id);
  return c.json({ token: await signToken(user, secret(c)), user });
});
app.post('/api/auth/logout', requireAuth, async (c) => c.json({ ok: true }));
app.get('/api/auth/me', requireAuth, async (c) => {
  const row: any = await c.env.DB.prepare('SELECT id,name,email,role,phone,company,created_at FROM users WHERE id=?').bind((c.get('user') as AuthUser).id).first();
  return c.json({ user: row });
});
app.patch('/api/auth/me', requireAuth, async (c) => {
  const u = c.get('user') as AuthUser; const b = await body(c);
  if (b.name !== undefined && !str(b.name, 2, 80)) return c.json({ error: 'Name must be 2-80 characters.' }, 400);
  const row: any = await c.env.DB.prepare('SELECT * FROM users WHERE id=?').bind(u.id).first();
  await c.env.DB.prepare("UPDATE users SET name=?,phone=?,company=?,updated_at=datetime('now') WHERE id=?")
    .bind(b.name?.trim() ?? row.name, b.phone !== undefined ? String(b.phone).slice(0, 30) : row.phone, b.company !== undefined ? String(b.company).slice(0, 100) : row.company, u.id).run();
  const updated: any = await c.env.DB.prepare('SELECT id,name,email,role,phone,company,created_at FROM users WHERE id=?').bind(u.id).first();
  return c.json({ user: updated, message: 'Profile updated.' });
});

/* public catalog */
app.get('/api/services', async (c) => {
  const q = c.req.query(); const { page, limit } = pageParams(q, 12);
  const where = ['is_active=1']; const binds: any[] = [];
  if (q.search) { where.push('(title LIKE ? OR description LIKE ? OR category LIKE ? OR tagline LIKE ?)'); const s = `%${q.search}%`; binds.push(s, s, s, s); }
  if (q.category) { where.push('category=?'); binds.push(q.category); }
  if (q.featured === '1') where.push('is_featured=1');
  const sorts: Record<string, string> = { sort: 'sort_order ASC, id ASC', newest: 'created_at DESC', price_asc: 'starting_price ASC', price_desc: 'starting_price DESC', title: 'title ASC' };
  const w = where.join(' AND ');
  return paged(c, `SELECT COUNT(*) AS n FROM services WHERE ${w}`, `SELECT * FROM services WHERE ${w} ORDER BY ${sorts[q.sort || 'sort'] || sorts.sort}`, binds, page, limit, mapService);
});
app.get('/api/services/:slug', async (c) => {
  const row: any = await c.env.DB.prepare('SELECT * FROM services WHERE slug=? AND is_active=1').bind(c.req.param('slug')).first();
  if (!row) return c.json({ error: 'Service not found.' }, 404);
  const related = await c.env.DB.prepare('SELECT * FROM services WHERE is_active=1 AND id<>? ORDER BY is_featured DESC, sort_order LIMIT 3').bind(row.id).all();
  return c.json({ data: { ...mapService(row), related: (related.results as any[]).map(mapService) } });
});
app.get('/api/pricing', async (c) => {
  const q = c.req.query(); const { page, limit } = pageParams(q, 12);
  const where = ['is_active=1']; const binds: any[] = [];
  if (q.search) { where.push('(name LIKE ? OR tagline LIKE ?)'); const s = `%${q.search}%`; binds.push(s, s); }
  const sorts: Record<string, string> = { sort: 'sort_order ASC', price_asc: 'monthly_price ASC', price_desc: 'monthly_price DESC' };
  const w = where.join(' AND ');
  return paged(c, `SELECT COUNT(*) AS n FROM pricing_plans WHERE ${w}`, `SELECT * FROM pricing_plans WHERE ${w} ORDER BY ${sorts[q.sort || 'sort'] || sorts.sort}`, binds, page, limit, mapPlan);
});
app.get('/api/portfolio', async (c) => {
  const q = c.req.query(); const { page, limit } = pageParams(q, 9);
  const where = ['is_active=1']; const binds: any[] = [];
  if (q.search) { where.push('(title LIKE ? OR client_name LIKE ? OR industry LIKE ? OR service LIKE ? OR summary LIKE ?)'); const s = `%${q.search}%`; binds.push(s, s, s, s, s); }
  if (q.industry) { where.push('industry=?'); binds.push(q.industry); }
  if (q.featured === '1') where.push('is_featured=1');
  const sorts: Record<string, string> = { sort: 'is_featured DESC, sort_order ASC', newest: 'created_at DESC', title: 'title ASC' };
  const w = where.join(' AND ');
  return paged(c, `SELECT COUNT(*) AS n FROM case_studies WHERE ${w}`, `SELECT * FROM case_studies WHERE ${w} ORDER BY ${sorts[q.sort || 'sort'] || sorts.sort}`, binds, page, limit, mapCase);
});
app.get('/api/portfolio/:slug', async (c) => {
  const row: any = await c.env.DB.prepare('SELECT * FROM case_studies WHERE slug=? AND is_active=1').bind(c.req.param('slug')).first();
  if (!row) return c.json({ error: 'Case study not found.' }, 404);
  const related = await c.env.DB.prepare('SELECT * FROM case_studies WHERE is_active=1 AND id<>? ORDER BY is_featured DESC, sort_order LIMIT 3').bind(row.id).all();
  return c.json({ data: { ...mapCase(row), related: (related.results as any[]).map(mapCase) } });
});
app.get('/api/testimonials', async (c) => {
  const q = c.req.query(); const { page, limit } = pageParams(q, 12);
  const where = ['is_active=1']; const binds: any[] = [];
  if (q.search) { where.push('(client_name LIKE ? OR company LIKE ? OR quote LIKE ?)'); const s = `%${q.search}%`; binds.push(s, s, s); }
  if (q.min_rating) { where.push('rating>=?'); binds.push(Math.min(5, Math.max(1, +q.min_rating || 1))); }
  const w = where.join(' AND ');
  return paged(c, `SELECT COUNT(*) AS n FROM testimonials WHERE ${w}`, `SELECT * FROM testimonials WHERE ${w} ORDER BY sort_order ASC, id ASC`, binds, page, limit, mapTestimonial);
});

/* inquiries: contact + quotation */
const INQUIRY_STATUSES = ['new', 'in_review', 'quoted', 'accepted', 'closed'];
app.post('/api/inquiries', rateLimit, async (c) => {
  const b = await body(c);
  const type = b.type === 'quote' ? 'quote' : 'contact';
  if (!str(b.name, 2, 80)) return c.json({ error: 'Please enter your name.' }, 400);
  if (!emailOk(b.email)) return c.json({ error: 'Enter a valid email address.' }, 400);
  if (!str(b.message, 5, 3000)) return c.json({ error: 'Message must be 5-3000 characters.' }, 400);
  let serviceId: number | null = null; let planId: number | null = null;
  if (b.service_id) { if (!(await c.env.DB.prepare('SELECT id FROM services WHERE id=?').bind(+b.service_id).first())) return c.json({ error: 'Selected service not found.' }, 404); serviceId = +b.service_id; }
  if (b.plan_id) { if (!(await c.env.DB.prepare('SELECT id FROM pricing_plans WHERE id=?').bind(+b.plan_id).first())) return c.json({ error: 'Selected plan not found.' }, 404); planId = +b.plan_id; }
  const u = c.get('user');
  const res = await c.env.DB.prepare(`INSERT INTO inquiries (user_id,type,name,email,phone,company,website,service_id,plan_id,budget,subject,message)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).bind(u?.id ?? null, type, b.name.trim(), b.email.trim().toLowerCase(),
    b.phone ? String(b.phone).slice(0, 30) : null, b.company ? String(b.company).slice(0, 100) : null,
    b.website ? String(b.website).slice(0, 200) : null, serviceId, planId,
    b.budget ? String(b.budget).slice(0, 80) : null, b.subject ? String(b.subject).slice(0, 160) : '', b.message.trim()).run();
  const id = Number(res.meta.last_row_id);
  await log(c.env.DB, u?.id ?? null, `inquiry.${type}`, 'inquiry', id);
  return c.json({ id, message: type === 'quote' ? 'Quotation request received. We will reply with a detailed quote shortly.' : 'Message sent. Our team will contact you shortly.' }, 201);
});
const INQUIRY_SELECT = `SELECT i.*, s.title AS service_title, p.name AS plan_name FROM inquiries i
  LEFT JOIN services s ON s.id=i.service_id LEFT JOIN pricing_plans p ON p.id=i.plan_id`;
app.get('/api/me/inquiries', requireAuth, async (c) => {
  const u = c.get('user') as AuthUser; const q = c.req.query(); const { page, limit } = pageParams(q, 10);
  const where = ['i.user_id=?']; const binds: any[] = [u.id];
  if (q.type && ['contact', 'quote'].includes(q.type)) { where.push('i.type=?'); binds.push(q.type); }
  if (q.status && INQUIRY_STATUSES.includes(q.status)) { where.push('i.status=?'); binds.push(q.status); }
  if (q.search) { where.push('(i.subject LIKE ? OR i.message LIKE ?)'); binds.push(`%${q.search}%`, `%${q.search}%`); }
  const w = where.join(' AND ');
  return paged(c, `SELECT COUNT(*) AS n FROM inquiries i WHERE ${w}`, `${INQUIRY_SELECT} WHERE ${w} ORDER BY i.created_at DESC`, binds, page, limit);
});
app.get('/api/me/stats', requireAuth, async (c) => {
  const u = c.get('user') as AuthUser;
  const stats: any = await c.env.DB.prepare(`SELECT COUNT(*) AS total,
    SUM(CASE WHEN type='quote' THEN 1 ELSE 0 END) AS quotes,
    SUM(CASE WHEN type='contact' THEN 1 ELSE 0 END) AS contacts,
    SUM(CASE WHEN status IN ('new','in_review','quoted') THEN 1 ELSE 0 END) AS open,
    SUM(CASE WHEN status='accepted' THEN 1 ELSE 0 END) AS accepted
    FROM inquiries WHERE user_id=?`).bind(u.id).first();
  return c.json({ stats });
});

/* admin: stats */
app.get('/api/admin/stats', requireAdmin, async (c) => {
  const stats: any = await c.env.DB.prepare(`SELECT
    (SELECT COUNT(*) FROM users) AS users,
    (SELECT COUNT(*) FROM services) AS services,
    (SELECT COUNT(*) FROM pricing_plans) AS plans,
    (SELECT COUNT(*) FROM case_studies) AS case_studies,
    (SELECT COUNT(*) FROM testimonials) AS testimonials,
    (SELECT COUNT(*) FROM inquiries) AS inquiries,
    (SELECT COUNT(*) FROM inquiries WHERE status='new') AS new_inquiries,
    (SELECT COUNT(*) FROM inquiries WHERE type='quote') AS quote_requests,
    (SELECT ROUND(AVG(rating),1) FROM testimonials) AS avg_rating`).first();
  const byStatus = await c.env.DB.prepare('SELECT status, COUNT(*) AS n FROM inquiries GROUP BY status').all();
  const recentInquiries = await c.env.DB.prepare(`${INQUIRY_SELECT} ORDER BY i.created_at DESC LIMIT 6`).all();
  const recent = await c.env.DB.prepare('SELECT a.*, u.name AS user_name FROM activity_log a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.id DESC LIMIT 10').all();
  return c.json({ stats, by_status: byStatus.results, recent_inquiries: recentInquiries.results, recent: recent.results });
});

/* admin generic CRUD for catalog tables */
function validateService(b: any): string | null {
  if (!str(b.title, 3, 100)) return 'Title must be 3-100 characters.';
  if (b.starting_price !== undefined && (!Number.isFinite(+b.starting_price) || +b.starting_price < 0)) return 'Enter a valid starting price.';
  if (b.image_url && !/^https?:\/\//.test(b.image_url)) return 'Image must be an http(s) URL.';
  return null;
}
function validatePlan(b: any): string | null {
  if (!str(b.name, 2, 60)) return 'Plan name must be 2-60 characters.';
  if (!Number.isFinite(+b.monthly_price) || +b.monthly_price < 0) return 'Enter a valid monthly price.';
  return null;
}
function validateCase(b: any): string | null {
  if (!str(b.title, 5, 140)) return 'Title must be 5-140 characters.';
  if (b.image_url && !/^https?:\/\//.test(b.image_url)) return 'Image must be an http(s) URL.';
  return null;
}
function validateTestimonial(b: any): string | null {
  if (!str(b.client_name, 2, 80)) return 'Client name is required.';
  if (!str(b.quote, 10, 1000)) return 'Quote must be 10-1000 characters.';
  if (b.rating !== undefined && (!Number.isInteger(+b.rating) || +b.rating < 1 || +b.rating > 5)) return 'Rating must be 1-5.';
  return null;
}

app.get('/api/admin/services', requireAdmin, async (c) => {
  const q = c.req.query(); const { page, limit } = pageParams(q, 10);
  const where = ['1=1']; const binds: any[] = [];
  if (q.search) { where.push('(title LIKE ? OR category LIKE ?)'); binds.push(`%${q.search}%`, `%${q.search}%`); }
  if (q.category) { where.push('category=?'); binds.push(q.category); }
  const w = where.join(' AND ');
  return paged(c, `SELECT COUNT(*) AS n FROM services WHERE ${w}`, `SELECT * FROM services WHERE ${w} ORDER BY sort_order, id`, binds, page, limit, mapService);
});
app.post('/api/admin/services', requireAdmin, async (c) => {
  const b = await body(c); const err = validateService(b); if (err) return c.json({ error: err }, 400);
  const slug = await uniqueSlug(c.env.DB, 'services', b.title);
  const res = await c.env.DB.prepare(`INSERT INTO services (slug,title,category,tagline,description,icon,image_url,features,deliverables,starting_price,is_active,is_featured,sort_order)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(slug, b.title.trim(), (b.category || 'Growth').slice(0, 60), (b.tagline || '').slice(0, 200),
    (b.description || '').slice(0, 5000), (b.icon || 'Sparkles').slice(0, 40), (b.image_url || '').slice(0, 500),
    jsonList(b.features), jsonList(b.deliverables), Math.round(+b.starting_price || 0), b.is_active === false ? 0 : 1, b.is_featured ? 1 : 0, +b.sort_order || 0).run();
  const id = Number(res.meta.last_row_id);
  await log(c.env.DB, (c.get('user') as AuthUser).id, 'service.create', 'service', id);
  return c.json({ id, slug, message: 'Service created.' }, 201);
});
app.put('/api/admin/services/:id', requireAdmin, async (c) => {
  const id = +c.req.param('id'); const row: any = await c.env.DB.prepare('SELECT * FROM services WHERE id=?').bind(id).first();
  if (!row) return c.json({ error: 'Service not found.' }, 404);
  const b = { ...mapService(row), ...(await body(c)) }; const err = validateService(b); if (err) return c.json({ error: err }, 400);
  await c.env.DB.prepare(`UPDATE services SET title=?,category=?,tagline=?,description=?,icon=?,image_url=?,features=?,deliverables=?,starting_price=?,is_active=?,is_featured=?,sort_order=?,updated_at=datetime('now') WHERE id=?`)
    .bind(b.title.trim(), (b.category || 'Growth').slice(0, 60), (b.tagline || '').slice(0, 200), (b.description || '').slice(0, 5000),
      (b.icon || 'Sparkles').slice(0, 40), (b.image_url || '').slice(0, 500), jsonList(b.features), jsonList(b.deliverables),
      Math.round(+b.starting_price || 0), b.is_active ? 1 : 0, b.is_featured ? 1 : 0, +b.sort_order || 0, id).run();
  await log(c.env.DB, (c.get('user') as AuthUser).id, 'service.update', 'service', id);
  return c.json({ ok: true, message: 'Service updated.' });
});
app.delete('/api/admin/services/:id', requireAdmin, async (c) => {
  const res = await c.env.DB.prepare('DELETE FROM services WHERE id=?').bind(+c.req.param('id')).run();
  if (!res.meta.changes) return c.json({ error: 'Service not found.' }, 404);
  await log(c.env.DB, (c.get('user') as AuthUser).id, 'service.delete', 'service', +c.req.param('id'));
  return c.json({ ok: true, message: 'Service deleted.' });
});

app.get('/api/admin/pricing', requireAdmin, async (c) => {
  const q = c.req.query(); const { page, limit } = pageParams(q, 10);
  const where = ['1=1']; const binds: any[] = [];
  if (q.search) { where.push('(name LIKE ? OR tagline LIKE ?)'); binds.push(`%${q.search}%`, `%${q.search}%`); }
  const w = where.join(' AND ');
  return paged(c, `SELECT COUNT(*) AS n FROM pricing_plans WHERE ${w}`, `SELECT * FROM pricing_plans WHERE ${w} ORDER BY sort_order, id`, binds, page, limit, mapPlan);
});
app.post('/api/admin/pricing', requireAdmin, async (c) => {
  const b = await body(c); const err = validatePlan(b); if (err) return c.json({ error: err }, 400);
  const res = await c.env.DB.prepare(`INSERT INTO pricing_plans (name,tagline,monthly_price,currency,billing_note,features,is_popular,is_active,sort_order)
    VALUES (?,?,?,?,?,?,?,?,?)`).bind(b.name.trim(), (b.tagline || '').slice(0, 200), Math.round(+b.monthly_price),
    (b.currency || 'PKR').slice(0, 10), (b.billing_note || 'per month').slice(0, 60), jsonList(b.features), b.is_popular ? 1 : 0, b.is_active === false ? 0 : 1, +b.sort_order || 0).run();
  const id = Number(res.meta.last_row_id);
  await log(c.env.DB, (c.get('user') as AuthUser).id, 'plan.create', 'pricing_plan', id);
  return c.json({ id, message: 'Pricing plan created.' }, 201);
});
app.put('/api/admin/pricing/:id', requireAdmin, async (c) => {
  const id = +c.req.param('id'); const row: any = await c.env.DB.prepare('SELECT * FROM pricing_plans WHERE id=?').bind(id).first();
  if (!row) return c.json({ error: 'Plan not found.' }, 404);
  const b = { ...mapPlan(row), ...(await body(c)) }; const err = validatePlan(b); if (err) return c.json({ error: err }, 400);
  await c.env.DB.prepare(`UPDATE pricing_plans SET name=?,tagline=?,monthly_price=?,currency=?,billing_note=?,features=?,is_popular=?,is_active=?,sort_order=?,updated_at=datetime('now') WHERE id=?`)
    .bind(b.name.trim(), (b.tagline || '').slice(0, 200), Math.round(+b.monthly_price), (b.currency || 'PKR').slice(0, 10),
      (b.billing_note || 'per month').slice(0, 60), jsonList(b.features), b.is_popular ? 1 : 0, b.is_active ? 1 : 0, +b.sort_order || 0, id).run();
  await log(c.env.DB, (c.get('user') as AuthUser).id, 'plan.update', 'pricing_plan', id);
  return c.json({ ok: true, message: 'Pricing plan updated.' });
});
app.delete('/api/admin/pricing/:id', requireAdmin, async (c) => {
  const res = await c.env.DB.prepare('DELETE FROM pricing_plans WHERE id=?').bind(+c.req.param('id')).run();
  if (!res.meta.changes) return c.json({ error: 'Plan not found.' }, 404);
  return c.json({ ok: true, message: 'Pricing plan deleted.' });
});

app.get('/api/admin/portfolio', requireAdmin, async (c) => {
  const q = c.req.query(); const { page, limit } = pageParams(q, 10);
  const where = ['1=1']; const binds: any[] = [];
  if (q.search) { where.push('(title LIKE ? OR client_name LIKE ? OR industry LIKE ?)'); const s = `%${q.search}%`; binds.push(s, s, s); }
  if (q.industry) { where.push('industry=?'); binds.push(q.industry); }
  const w = where.join(' AND ');
  return paged(c, `SELECT COUNT(*) AS n FROM case_studies WHERE ${w}`, `SELECT * FROM case_studies WHERE ${w} ORDER BY sort_order, id`, binds, page, limit, mapCase);
});
app.post('/api/admin/portfolio', requireAdmin, async (c) => {
  const b = await body(c); const err = validateCase(b); if (err) return c.json({ error: err }, 400);
  const slug = await uniqueSlug(c.env.DB, 'case_studies', b.title);
  const res = await c.env.DB.prepare(`INSERT INTO case_studies (slug,title,client_name,industry,service,summary,challenge,solution,results,image_url,is_featured,is_active,sort_order)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(slug, b.title.trim(), (b.client_name || '').slice(0, 100), (b.industry || 'General').slice(0, 60),
    (b.service || '').slice(0, 100), (b.summary || '').slice(0, 1000), (b.challenge || '').slice(0, 3000), (b.solution || '').slice(0, 3000),
    jsonList(b.results), (b.image_url || '').slice(0, 500), b.is_featured ? 1 : 0, b.is_active === false ? 0 : 1, +b.sort_order || 0).run();
  const id = Number(res.meta.last_row_id);
  await log(c.env.DB, (c.get('user') as AuthUser).id, 'case.create', 'case_study', id);
  return c.json({ id, slug, message: 'Case study created.' }, 201);
});
app.put('/api/admin/portfolio/:id', requireAdmin, async (c) => {
  const id = +c.req.param('id'); const row: any = await c.env.DB.prepare('SELECT * FROM case_studies WHERE id=?').bind(id).first();
  if (!row) return c.json({ error: 'Case study not found.' }, 404);
  const b = { ...mapCase(row), ...(await body(c)) }; const err = validateCase(b); if (err) return c.json({ error: err }, 400);
  await c.env.DB.prepare(`UPDATE case_studies SET title=?,client_name=?,industry=?,service=?,summary=?,challenge=?,solution=?,results=?,image_url=?,is_featured=?,is_active=?,sort_order=?,updated_at=datetime('now') WHERE id=?`)
    .bind(b.title.trim(), (b.client_name || '').slice(0, 100), (b.industry || 'General').slice(0, 60), (b.service || '').slice(0, 100),
      (b.summary || '').slice(0, 1000), (b.challenge || '').slice(0, 3000), (b.solution || '').slice(0, 3000), jsonList(b.results),
      (b.image_url || '').slice(0, 500), b.is_featured ? 1 : 0, b.is_active ? 1 : 0, +b.sort_order || 0, id).run();
  await log(c.env.DB, (c.get('user') as AuthUser).id, 'case.update', 'case_study', id);
  return c.json({ ok: true, message: 'Case study updated.' });
});
app.delete('/api/admin/portfolio/:id', requireAdmin, async (c) => {
  const res = await c.env.DB.prepare('DELETE FROM case_studies WHERE id=?').bind(+c.req.param('id')).run();
  if (!res.meta.changes) return c.json({ error: 'Case study not found.' }, 404);
  return c.json({ ok: true, message: 'Case study deleted.' });
});

app.get('/api/admin/testimonials', requireAdmin, async (c) => {
  const q = c.req.query(); const { page, limit } = pageParams(q, 10);
  const where = ['1=1']; const binds: any[] = [];
  if (q.search) { where.push('(client_name LIKE ? OR company LIKE ? OR quote LIKE ?)'); const s = `%${q.search}%`; binds.push(s, s, s); }
  const w = where.join(' AND ');
  return paged(c, `SELECT COUNT(*) AS n FROM testimonials WHERE ${w}`, `SELECT * FROM testimonials WHERE ${w} ORDER BY sort_order, id`, binds, page, limit, mapTestimonial);
});
app.post('/api/admin/testimonials', requireAdmin, async (c) => {
  const b = await body(c); const err = validateTestimonial(b); if (err) return c.json({ error: err }, 400);
  const res = await c.env.DB.prepare(`INSERT INTO testimonials (client_name,role,company,quote,rating,avatar_url,is_active,sort_order) VALUES (?,?,?,?,?,?,?,?)`)
    .bind(b.client_name.trim(), (b.role || '').slice(0, 80), (b.company || '').slice(0, 100), b.quote.trim(), +b.rating || 5,
      (b.avatar_url || '').slice(0, 500), b.is_active === false ? 0 : 1, +b.sort_order || 0).run();
  const id = Number(res.meta.last_row_id);
  await log(c.env.DB, (c.get('user') as AuthUser).id, 'testimonial.create', 'testimonial', id);
  return c.json({ id, message: 'Testimonial created.' }, 201);
});
app.put('/api/admin/testimonials/:id', requireAdmin, async (c) => {
  const id = +c.req.param('id'); const row: any = await c.env.DB.prepare('SELECT * FROM testimonials WHERE id=?').bind(id).first();
  if (!row) return c.json({ error: 'Testimonial not found.' }, 404);
  const b = { ...mapTestimonial(row), ...(await body(c)) }; const err = validateTestimonial(b); if (err) return c.json({ error: err }, 400);
  await c.env.DB.prepare(`UPDATE testimonials SET client_name=?,role=?,company=?,quote=?,rating=?,avatar_url=?,is_active=?,sort_order=?,updated_at=datetime('now') WHERE id=?`)
    .bind(b.client_name.trim(), (b.role || '').slice(0, 80), (b.company || '').slice(0, 100), b.quote.trim(), +b.rating || 5,
      (b.avatar_url || '').slice(0, 500), b.is_active ? 1 : 0, +b.sort_order || 0, id).run();
  return c.json({ ok: true, message: 'Testimonial updated.' });
});
app.delete('/api/admin/testimonials/:id', requireAdmin, async (c) => {
  const res = await c.env.DB.prepare('DELETE FROM testimonials WHERE id=?').bind(+c.req.param('id')).run();
  if (!res.meta.changes) return c.json({ error: 'Testimonial not found.' }, 404);
  return c.json({ ok: true, message: 'Testimonial deleted.' });
});

/* admin inquiries */
app.get('/api/admin/inquiries', requireAdmin, async (c) => {
  const q = c.req.query(); const { page, limit } = pageParams(q, 10);
  const where = ['1=1']; const binds: any[] = [];
  if (q.search) { where.push('(i.name LIKE ? OR i.email LIKE ? OR i.message LIKE ? OR i.subject LIKE ? OR i.company LIKE ?)'); const s = `%${q.search}%`; binds.push(s, s, s, s, s); }
  if (q.status && INQUIRY_STATUSES.includes(q.status)) { where.push('i.status=?'); binds.push(q.status); }
  if (q.type && ['contact', 'quote'].includes(q.type)) { where.push('i.type=?'); binds.push(q.type); }
  const w = where.join(' AND ');
  return paged(c, `SELECT COUNT(*) AS n FROM inquiries i WHERE ${w}`, `${INQUIRY_SELECT} WHERE ${w} ORDER BY i.created_at DESC`, binds, page, limit);
});
app.patch('/api/admin/inquiries/:id', requireAdmin, async (c) => {
  const b = await body(c); const id = +c.req.param('id');
  const row: any = await c.env.DB.prepare('SELECT * FROM inquiries WHERE id=?').bind(id).first();
  if (!row) return c.json({ error: 'Inquiry not found.' }, 404);
  if (b.status !== undefined && !INQUIRY_STATUSES.includes(b.status)) return c.json({ error: 'Invalid status.' }, 400);
  await c.env.DB.prepare("UPDATE inquiries SET status=?,admin_note=?,updated_at=datetime('now') WHERE id=?")
    .bind(b.status ?? row.status, b.admin_note !== undefined ? String(b.admin_note).slice(0, 1000) : row.admin_note, id).run();
  await log(c.env.DB, (c.get('user') as AuthUser).id, `inquiry.${b.status ?? row.status}`, 'inquiry', id);
  return c.json({ ok: true, message: 'Inquiry updated.' });
});
app.delete('/api/admin/inquiries/:id', requireAdmin, async (c) => {
  const res = await c.env.DB.prepare('DELETE FROM inquiries WHERE id=?').bind(+c.req.param('id')).run();
  if (!res.meta.changes) return c.json({ error: 'Inquiry not found.' }, 404);
  return c.json({ ok: true, message: 'Inquiry deleted.' });
});

/* admin users */
app.get('/api/admin/users', requireAdmin, async (c) => {
  const q = c.req.query(); const { page, limit } = pageParams(q, 10);
  const where = ['1=1']; const binds: any[] = [];
  if (q.search) { where.push('(name LIKE ? OR email LIKE ? OR company LIKE ?)'); const s = `%${q.search}%`; binds.push(s, s, s); }
  if (q.role && ['admin', 'user'].includes(q.role)) { where.push('role=?'); binds.push(q.role); }
  const w = where.join(' AND ');
  return paged(c, `SELECT COUNT(*) AS n FROM users WHERE ${w}`,
    `SELECT id,name,email,role,phone,company,is_active,created_at,(SELECT COUNT(*) FROM inquiries WHERE user_id=users.id) AS inquiries FROM users WHERE ${w} ORDER BY created_at DESC`,
    binds, page, limit);
});
app.patch('/api/admin/users/:id', requireAdmin, async (c) => {
  const me = c.get('user') as AuthUser; const id = +c.req.param('id'); const b = await body(c);
  if (id === me.id && ((b.role && b.role !== 'admin') || b.is_active === 0 || b.is_active === false)) return c.json({ error: 'You cannot demote or deactivate your own admin account.' }, 400);
  if (b.role && !['admin', 'user'].includes(b.role)) return c.json({ error: 'Invalid role.' }, 400);
  const row: any = await c.env.DB.prepare('SELECT * FROM users WHERE id=?').bind(id).first();
  if (!row) return c.json({ error: 'User not found.' }, 404);
  await c.env.DB.prepare("UPDATE users SET role=?,is_active=?,updated_at=datetime('now') WHERE id=?")
    .bind(b.role ?? row.role, b.is_active === undefined ? row.is_active : (b.is_active ? 1 : 0), id).run();
  await log(c.env.DB, me.id, 'user.update', 'user', id);
  return c.json({ ok: true, message: 'User updated.' });
});
app.delete('/api/admin/users/:id', requireAdmin, async (c) => {
  const me = c.get('user') as AuthUser; const id = +c.req.param('id');
  if (id === me.id) return c.json({ error: 'You cannot delete your own account.' }, 400);
  const res = await c.env.DB.prepare('DELETE FROM users WHERE id=?').bind(id).run();
  if (!res.meta.changes) return c.json({ error: 'User not found.' }, 404);
  await log(c.env.DB, me.id, 'user.delete', 'user', id);
  return c.json({ ok: true, message: 'User deleted.' });
});

app.notFound((c) => c.json({ error: 'Not found.' }, 404));
app.onError((err, c) => { console.error(err); return c.json({ error: 'Internal server error.' }, 500); });
export default app;

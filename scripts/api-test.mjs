// Automated API tests for Amplivo. Usage: node scripts/api-test.mjs [baseUrl]
// Default base: http://127.0.0.1:8787 (local wrangler dev)
const BASE = process.argv[2] || 'http://127.0.0.1:8787';
let passed = 0, failed = 0;
const results = [];
function check(name, cond, extra = '') {
  if (cond) { passed++; results.push(`PASS  ${name}`); }
  else { failed++; results.push(`FAIL  ${name} ${extra}`); }
}
async function req(method, path, { token, body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}
const uniq = Date.now().toString(36);

const health = await req('GET', '/api/health');
check('health ok', health.status === 200 && health.data.ok === true, JSON.stringify(health));
const meta = await req('GET', '/api/meta');
check('meta stats + categories', meta.status === 200 && meta.data.stats.services >= 6 && meta.data.categories.length > 0);

// public catalog + search/filter/sort/pagination
const services = await req('GET', '/api/services?limit=3&page=1');
check('services list paginated', services.status === 200 && services.data.data.length === 3 && services.data.total >= 6 && services.data.pages >= 2);
const svcSearch = await req('GET', '/api/services?search=SEO');
check('services search SEO', svcSearch.status === 200 && svcSearch.data.data.some((s) => /SEO|Search Engine/.test(s.title)));
const svcCat = await req('GET', '/api/services?category=Social');
check('services category filter', svcCat.status === 200 && svcCat.data.data.every((s) => s.category === 'Social') && svcCat.data.total >= 1);
const svcSort = await req('GET', '/api/services?sort=price_asc&limit=50');
const prices = svcSort.data.data.map((s) => s.starting_price);
check('services sort price asc', prices.every((p, i) => i === 0 || prices[i - 1] <= p));
const svcDetail = await req('GET', '/api/services/search-engine-optimization');
check('service detail + related', svcDetail.status === 200 && svcDetail.data.data.features.length > 0 && Array.isArray(svcDetail.data.data.related));
check('service detail 404', (await req('GET', '/api/services/nope-not-real')).status === 404);
const pricing = await req('GET', '/api/pricing');
check('pricing 3 tiers', pricing.status === 200 && pricing.data.total >= 3 && pricing.data.data.some((p) => p.is_popular));
const work = await req('GET', '/api/portfolio?limit=50');
check('portfolio 6+ case studies', work.status === 200 && work.data.total >= 6);
const workSearch = await req('GET', '/api/portfolio?search=restaurant');
check('portfolio search', workSearch.status === 200 && workSearch.data.total >= 1);
const workInd = await req('GET', `/api/portfolio?industry=${encodeURIComponent('Education')}`);
check('portfolio industry filter', workInd.status === 200 && workInd.data.data.every((c) => c.industry === 'Education'));
const slug = work.data.data[0].slug;
const caseDetail = await req('GET', `/api/portfolio/${slug}`);
check('case detail challenge/solution/results', caseDetail.status === 200 && !!caseDetail.data.data.challenge && caseDetail.data.data.results.length > 0);
const tests = await req('GET', '/api/testimonials?limit=50');
check('testimonials 6+', tests.status === 200 && tests.data.total >= 6);

// auth: register/login/validation
const email = `tester-${uniq}@amplivo.demo`;
const reg = await req('POST', '/api/auth/register', { body: { name: 'Test Customer', email, password: 'Test@1234', company: 'Test Co' } });
check('register creates user + token', reg.status === 201 && !!reg.data.token && reg.data.user.role === 'user', JSON.stringify(reg.data));
check('register duplicate email 409', (await req('POST', '/api/auth/register', { body: { name: 'Dup', email, password: 'Test@1234' } })).status === 409);
check('register weak password 400', (await req('POST', '/api/auth/register', { body: { name: 'Weak', email: `w-${uniq}@x.demo`, password: '123' } })).status === 400);
const login = await req('POST', '/api/auth/login', { body: { email, password: 'Test@1234' } });
check('login works', login.status === 200 && !!login.data.token);
check('login wrong password 401', (await req('POST', '/api/auth/login', { body: { email, password: 'Wrong@123' } })).status === 401);
const userToken = login.data.token;
const me = await req('GET', '/api/auth/me', { token: userToken });
check('auth/me returns profile', me.status === 200 && me.data.user.email === email);
check('protected route without token 401', (await req('GET', '/api/me/inquiries')).status === 401);
check('admin route without token 401', (await req('GET', '/api/admin/stats')).status === 401);
check('non-admin on admin route 403', (await req('GET', '/api/admin/stats', { token: userToken })).status === 403);
check('non-admin CRUD 403', (await req('POST', '/api/admin/services', { token: userToken, body: { title: 'Hack Service' } })).status === 403);

// inquiries: quote + contact, ownership isolation
const quote = await req('POST', '/api/inquiries', { token: userToken, body: { type: 'quote', name: 'Test Customer', email, company: 'Test Co', service_id: svcDetail.data.data.id, plan_id: pricing.data.data[0].id, budget: 'PKR 50k-100k', subject: 'Quote please', message: 'We need SEO and ads for our store launch.' } });
check('quote inquiry created', quote.status === 201 && quote.data.id > 0, JSON.stringify(quote.data));
const contact = await req('POST', '/api/inquiries', { token: userToken, body: { type: 'contact', name: 'Test Customer', email, subject: 'Hello', message: 'Do you work with restaurants?' } });
check('contact inquiry created', contact.status === 201);
check('inquiry validation 400', (await req('POST', '/api/inquiries', { body: { type: 'contact', name: 'X', email: 'bad', message: 'hi' } })).status === 400);
const mine = await req('GET', '/api/me/inquiries?limit=50', { token: userToken });
check('customer sees own inquiries', mine.status === 200 && mine.data.total === 2 && mine.data.data.every((i) => i.email === email));
const guestInq = await req('POST', '/api/inquiries', { body: { type: 'contact', name: 'Guest Person', email: `guest-${uniq}@x.demo`, message: 'Guest message that must not leak to customers.' } });
check('guest inquiry created', guestInq.status === 201);
const mineAfter = await req('GET', '/api/me/inquiries?limit=50', { token: userToken });
check('customer does NOT see guest/other inquiries', mineAfter.data.total === 2);
const myStats = await req('GET', '/api/me/stats', { token: userToken });
check('customer stats', myStats.status === 200 && Number(myStats.data.stats.quotes) === 1 && Number(myStats.data.stats.contacts) === 1);

// admin login + stats
const admin = await req('POST', '/api/auth/login', { body: { email: 'admin@amplivo.demo', password: 'Admin@123' } });
check('demo admin login', admin.status === 200 && admin.data.user.role === 'admin', JSON.stringify(admin.data));
const demo = await req('POST', '/api/auth/login', { body: { email: 'demo@amplivo.demo', password: 'Demo@1234' } });
check('demo customer login', demo.status === 200 && demo.data.user.role === 'user');
const at = admin.data.token;
const aStats = await req('GET', '/api/admin/stats', { token: at });
check('admin stats real counts', aStats.status === 200 && aStats.data.stats.services >= 6 && aStats.data.stats.inquiries >= 4 && Array.isArray(aStats.data.by_status));

// admin CRUD: service
const newSvc = await req('POST', '/api/admin/services', { token: at, body: { title: `Test Service ${uniq}`, category: 'Growth', tagline: 'Testing', description: 'Created by API test', starting_price: 12345, features: ['A', 'B'], deliverables: ['Report'], is_active: true } });
check('admin create service', newSvc.status === 201 && !!newSvc.data.slug, JSON.stringify(newSvc.data));
const svcId = newSvc.data.id;
const updSvc = await req('PUT', `/api/admin/services/${svcId}`, { token: at, body: { title: `Test Service ${uniq} Updated`, starting_price: 22222 } });
check('admin update service', updSvc.status === 200);
const svcList = await req('GET', `/api/admin/services?search=${uniq}`, { token: at });
check('admin service search finds updated', svcList.data.data.some((s) => s.id === svcId && s.starting_price === 22222));
check('admin create invalid service 400', (await req('POST', '/api/admin/services', { token: at, body: { title: 'x' } })).status === 400);

// admin CRUD: pricing
const newPlan = await req('POST', '/api/admin/pricing', { token: at, body: { name: `Test Plan ${uniq}`, monthly_price: 7777, features: ['Feature one'] } });
check('admin create pricing plan', newPlan.status === 201);
check('admin update pricing plan', (await req('PUT', `/api/admin/pricing/${newPlan.data.id}`, { token: at, body: { monthly_price: 8888 } })).status === 200);

// admin CRUD: portfolio
const newCase = await req('POST', '/api/admin/portfolio', { token: at, body: { title: `Test Case Study ${uniq}`, client_name: 'TestCo', industry: 'Testing', service: 'SEO', summary: 's', challenge: 'c', solution: 'sol', results: ['+100% tests'] } });
check('admin create case study', newCase.status === 201 && !!newCase.data.slug);
check('admin update case study', (await req('PUT', `/api/admin/portfolio/${newCase.data.id}`, { token: at, body: { industry: 'QA' } })).status === 200);

// admin CRUD: testimonial
const newTest = await req('POST', '/api/admin/testimonials', { token: at, body: { client_name: 'Test Person', role: 'CEO', company: 'TestCo', quote: 'Excellent automated testing experience overall.', rating: 5 } });
check('admin create testimonial', newTest.status === 201);
check('admin update testimonial', (await req('PUT', `/api/admin/testimonials/${newTest.data.id}`, { token: at, body: { rating: 4 } })).status === 200);
check('testimonial rating validation 400', (await req('POST', '/api/admin/testimonials', { token: at, body: { client_name: 'Bad', quote: 'A long enough quote here.', rating: 9 } })).status === 400);

// inquiry management + status workflow visible to customer
const aInq = await req('GET', '/api/admin/inquiries?type=quote&limit=50', { token: at });
check('admin inquiries filter type=quote', aInq.status === 200 && aInq.data.data.every((i) => i.type === 'quote') && aInq.data.total >= 2);
const statusUpd = await req('PATCH', `/api/admin/inquiries/${quote.data.id}`, { token: at, body: { status: 'quoted', admin_note: 'Quote sent by email.' } });
check('admin inquiry status update', statusUpd.status === 200);
check('admin inquiry invalid status 400', (await req('PATCH', `/api/admin/inquiries/${quote.data.id}`, { token: at, body: { status: 'bogus' } })).status === 400);
const mineQuoted = await req('GET', '/api/me/inquiries?status=quoted', { token: userToken });
check('customer sees updated status + note', mineQuoted.data.total === 1 && mineQuoted.data.data[0].admin_note === 'Quote sent by email.');

// user management
const users = await req('GET', `/api/admin/users?search=${encodeURIComponent(email)}`, { token: at });
check('admin user search', users.status === 200 && users.data.total === 1);
const testUserId = users.data.data[0].id;
check('admin promote user to admin', (await req('PATCH', `/api/admin/users/${testUserId}`, { token: at, body: { role: 'admin' } })).status === 200);
check('admin demote back to user', (await req('PATCH', `/api/admin/users/${testUserId}`, { token: at, body: { role: 'user' } })).status === 200);
check('admin deactivate user', (await req('PATCH', `/api/admin/users/${testUserId}`, { token: at, body: { is_active: 0 } })).status === 200);
check('deactivated user cannot login 403', (await req('POST', '/api/auth/login', { body: { email, password: 'Test@1234' } })).status === 403);
check('admin reactivate user', (await req('PATCH', `/api/admin/users/${testUserId}`, { token: at, body: { is_active: 1 } })).status === 200);
const adminId = admin.data.user.id;
check('admin cannot delete self 400', (await req('DELETE', `/api/admin/users/${adminId}`, { token: at })).status === 400);
check('admin cannot demote self 400', (await req('PATCH', `/api/admin/users/${adminId}`, { token: at, body: { role: 'user' } })).status === 400);

// deletes (cleanup of test entities + guest inquiry + test user)
check('admin delete service', (await req('DELETE', `/api/admin/services/${svcId}`, { token: at })).status === 200);
check('admin delete pricing plan', (await req('DELETE', `/api/admin/pricing/${newPlan.data.id}`, { token: at })).status === 200);
check('admin delete case study', (await req('DELETE', `/api/admin/portfolio/${newCase.data.id}`, { token: at })).status === 200);
check('admin delete testimonial', (await req('DELETE', `/api/admin/testimonials/${newTest.data.id}`, { token: at })).status === 200);
check('admin delete inquiry', (await req('DELETE', `/api/admin/inquiries/${guestInq.data.id}`, { token: at })).status === 200);
check('delete missing entity 404', (await req('DELETE', '/api/admin/services/999999', { token: at })).status === 404);
check('admin delete test user', (await req('DELETE', `/api/admin/users/${testUserId}`, { token: at })).status === 200);
check('unknown route 404', (await req('GET', '/api/does-not-exist')).status === 404);

console.log(results.join('\n'));
console.log(`\n${passed} passed, ${failed} failed, ${passed + failed} total (base: ${BASE})`);
process.exit(failed ? 1 : 0);

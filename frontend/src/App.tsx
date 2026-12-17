import { Routes, Route, Link } from 'react-router-dom';
import Home from './pages/Home';
import About from './pages/About';
import { ServicesPage, ServiceDetailPage } from './pages/Services';
import PricingPage from './pages/Pricing';
import { WorkPage, WorkDetailPage } from './pages/Work';
import ContactPage from './pages/Contact';
import { LoginPage, RegisterPage } from './pages/Auth';
import DashboardPage from './pages/Dashboard';
import AdminPage from './pages/Admin';
import { Page } from './components/layout';

function NotFound() {
  return (
    <Page>
      <section className="mx-auto max-w-3xl px-4 py-24 text-center">
        <p className="font-display text-7xl font-extrabold grad-text">404</p>
        <h1 className="mt-4 font-display text-3xl font-extrabold">This page went off-brief</h1>
        <p className="mt-3 text-ink/60">The page you are looking for does not exist or has moved.</p>
        <Link to="/" className="btn-primary mt-8">Back to homepage</Link>
      </section>
    </Page>
  );
}
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/about" element={<About />} />
      <Route path="/services" element={<ServicesPage />} />
      <Route path="/services/:slug" element={<ServiceDetailPage />} />
      <Route path="/pricing" element={<PricingPage />} />
      <Route path="/work" element={<WorkPage />} />
      <Route path="/work/:slug" element={<WorkDetailPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="/admin" element={<AdminPage />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

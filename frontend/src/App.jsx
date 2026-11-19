import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { SettingsProvider, ToastProvider, AuthProvider, ConsentProvider } from './context';
import PublicLayout from './layouts/PublicLayout';
import { Spinner } from './components/ui';
import ErrorBoundary from './components/ErrorBoundary';
import Home from './pages/Home';

// public pages are split from the admin bundle so visitors never download the CMS
const Catalogue = lazy(() => import('./pages/Catalogue'));
const ProductDetail = lazy(() => import('./pages/ProductDetail'));
const NotFound = lazy(() => import('./pages/NotFound'));
const OurServices = lazy(() => import('./pages/OurServices'));
const Blog = lazy(() => import('./pages/Blog'));
const Interiors = lazy(() => import('./pages/Interiors').then((m) => ({ default: m.Interiors })));
const ServiceDetail = lazy(() => import('./pages/Interiors').then((m) => ({ default: m.ServiceDetail })));
const Projects = lazy(() => import('./pages/Interiors').then((m) => ({ default: m.Projects })));
const ProjectDetail = lazy(() => import('./pages/Interiors').then((m) => ({ default: m.ProjectDetail })));
const About = lazy(() => import('./pages/Misc').then((m) => ({ default: m.About })));
const OurStory = lazy(() => import('./pages/Misc').then((m) => ({ default: m.OurStory })));
const Collection = lazy(() => import('./pages/Catalogue').then((m) => ({ default: m.CollectionRoute })));
const Faq = lazy(() => import('./pages/Misc').then((m) => ({ default: m.Faq })));
const Gallery = lazy(() => import('./pages/Misc').then((m) => ({ default: m.Gallery })));
const Contact = lazy(() => import('./pages/Misc').then((m) => ({ default: m.Contact })));
const Privacy = lazy(() => import('./pages/Policies').then((m) => ({ default: m.Privacy })));
const CookiePolicy = lazy(() => import('./pages/Policies').then((m) => ({ default: m.CookiePolicy })));

const loaders = {
  Shell: () => import('./pages/admin/Shell.jsx'),
  Ops: () => import('./pages/admin/Ops.jsx'),
  Resources: () => import('./pages/admin/Resources.jsx'),
  Content: () => import('./pages/admin/Content.jsx'),
};
const lz = (file, exp) => lazy(() => loaders[file]().then((m) => ({ default: m[exp] })));
const AdminLayout = lz('Shell', 'AdminLayout');
const Login = lz('Shell', 'Login');
const ForgotPassword = lz('Shell', 'ForgotPassword');
const ResetPassword = lz('Shell', 'ResetPassword');
const Dashboard = lz('Ops', 'Dashboard');
const Enquiries = lz('Ops', 'Enquiries');
const Messages = lz('Ops', 'Messages');
const Media = lz('Ops', 'Media');
const Customers = lz('Ops', 'Customers');
const Products = lz('Resources', 'Products');
const Categories = lz('Resources', 'Categories');
const Services = lz('Resources', 'Services');
const AdminProjects = lz('Resources', 'Projects');
const GalleryAdmin = lz('Resources', 'GalleryAdmin');
const Faqs = lz('Resources', 'Faqs');
const Artisans = lz('Resources', 'Artisans');
const Testimonials = lz('Resources', 'Testimonials');
const HomepageAdmin = lz('Content', 'HomepageAdmin');
const AboutAdmin = lz('Content', 'AboutAdmin');
const ContactInfo = lz('Content', 'ContactInfo');
const HeaderFooter = lz('Content', 'HeaderFooter');
const SeoAdmin = lz('Content', 'SeoAdmin');
const PoliciesAdmin = lz('Content', 'PoliciesAdmin');
const HighlightsAdmin = lz('Content', 'HighlightsAdmin');
const Account = lz('Content', 'Account');

const Fallback = () => <div className="grid min-h-[50vh] place-items-center"><Spinner /></div>;

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <SettingsProvider>
          <ConsentProvider>
          <AuthProvider>
            <ErrorBoundary>
            <Suspense fallback={<Fallback />}>
              <Routes>
                <Route element={<PublicLayout />}>
                  <Route index element={<Home />} />
                  <Route path="our-story" element={<OurStory />} />
                  <Route path="about" element={<About />} />
                  <Route path="our-services" element={<OurServices />} />
                  <Route path="blog" element={<Blog />} />
                  <Route path="collections/:slug" element={<Collection />} />
                  <Route path="shattered-glass-art" element={<Catalogue slug="shattered-glass-art" pageKey="shattered-glass-art" path="/shattered-glass-art" title="Shattered Glass Art" intro="Original artworks created from shattered glass." />} />
                  <Route path="handlooms-handicrafts" element={<Catalogue slug="handlooms-handicrafts" pageKey="handlooms-handicrafts" path="/handlooms-handicrafts" title="Handicrafts" intro="Handcrafted objects with a story." />} />
                  <Route path="interiors-decor" element={<Interiors />} />
                  <Route path="products/:slug" element={<ProductDetail />} />
                  <Route path="services/:slug" element={<ServiceDetail />} />
                  <Route path="projects" element={<Projects />} />
                  <Route path="projects/:slug" element={<ProjectDetail />} />
                  <Route path="gallery" element={<Gallery />} />
                  <Route path="contact" element={<Contact />} />
                  <Route path="faq" element={<Faq />} />
                  <Route path="privacy-policy" element={<Privacy />} />
                  <Route path="cookie-policy" element={<CookiePolicy />} />
                  <Route path="home" element={<Navigate to="/" replace />} />
                  <Route path="*" element={<NotFound />} />
                </Route>

                <Route path="/admin/login" element={<Login />} />
                <Route path="/admin/forgot-password" element={<ForgotPassword />} />
                <Route path="/admin/reset-password" element={<ResetPassword />} />
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<Navigate to="dashboard" replace />} />
                  <Route path="dashboard" element={<Dashboard />} />
                  <Route path="homepage" element={<HomepageAdmin />} />
                  <Route path="about" element={<AboutAdmin />} />
                  <Route path="products" element={<Products />} />
                  <Route path="categories" element={<Categories />} />
                  <Route path="services" element={<Services />} />
                  <Route path="projects" element={<AdminProjects />} />
                  <Route path="gallery" element={<GalleryAdmin />} />
                  <Route path="media" element={<Media />} />
                  <Route path="enquiries" element={<Enquiries />} />
                  <Route path="customers" element={<Customers />} />
                  <Route path="messages" element={<Messages />} />
                  <Route path="faq" element={<Faqs />} />
                  <Route path="artisans" element={<Artisans />} />
                  <Route path="testimonials" element={<Testimonials />} />
                  <Route path="contact-info" element={<ContactInfo />} />
                  <Route path="header-footer" element={<HeaderFooter />} />
                  <Route path="seo" element={<SeoAdmin />} />
                  <Route path="policies" element={<PoliciesAdmin />} />
                  <Route path="highlights" element={<HighlightsAdmin />} />
                  <Route path="account" element={<Account />} />
                </Route>
              </Routes>
            </Suspense>
            </ErrorBoundary>
          </AuthProvider>
          </ConsentProvider>
        </SettingsProvider>
      </ToastProvider>
    </MotionConfig>
  );
}

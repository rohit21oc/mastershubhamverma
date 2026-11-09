import { Router } from 'express';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { requireAdmin, validate } from '../middleware/index.js';
import { turnstileGuard } from '../utils/external.js';
import * as auth from '../controllers/auth.js';
import * as pub from '../controllers/public.js';
import * as adm from '../controllers/admin.js';
import { Faq, Service, Category, GalleryItem, Artisan, Testimonial } from '../models/index.js';
import { env } from '../config/env.js';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024, files: 10 } });

const formLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: env.limits.forms, standardHeaders: true, legacyHeaders: false });
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: env.limits.login, standardHeaders: true, legacyHeaders: false });

export const publicRouter = Router();
publicRouter.get('/products', pub.listProducts);
publicRouter.get('/products/:slug', pub.getProduct);
publicRouter.get('/categories', pub.listCategories);
publicRouter.get('/services', pub.listServices);
publicRouter.get('/services/:slug', pub.getService);
publicRouter.get('/projects', pub.listProjects);
publicRouter.get('/projects/:slug', pub.getProject);
publicRouter.get('/gallery', pub.listGallery);
publicRouter.get('/faqs', pub.listFaqs);
publicRouter.get('/artisans', pub.listArtisans);
publicRouter.get('/testimonials', pub.listTestimonials);
publicRouter.get('/settings/public', pub.publicSettings);
publicRouter.get('/homepage', pub.publicHomepage);
publicRouter.post('/enquiries', formLimiter, validate(pub.enquirySchema), turnstileGuard, pub.createEnquiry);
publicRouter.post('/contact', formLimiter, validate(pub.contactSchema), turnstileGuard, pub.createContact);

export const adminRouter = Router();
const a = Router();
adminRouter.use('/auth', a);
a.post('/login', loginLimiter, validate(auth.loginSchema), auth.login);
a.post('/refresh', loginLimiter, auth.refresh);
a.post('/logout', auth.logout);
a.post('/forgot-password', loginLimiter, validate(auth.forgotSchema), auth.forgotPassword);
a.post('/reset-password', loginLimiter, validate(auth.resetSchema), auth.resetPassword);
a.get('/me', requireAdmin, auth.me);
a.post('/change-password', requireAdmin, validate(auth.changePwSchema), auth.changePassword);

// everything below needs a logged-in admin (checked on the server)
adminRouter.use(requireAdmin);
adminRouter.get('/dashboard', adm.dashboard);
adminRouter.get('/notifications', adm.notifications);

const mount = (path, c, schema, Model) => {
  const r = Router();
  r.get('/', c.list);
  r.post('/', validate(schema), c.create);
  if (Model) r.put('/reorder', adm.reorder(Model));
  r.get('/:id', c.get);
  r.put('/:id', validate(schema.partial()), c.update);
  r.delete('/:id', c.remove);
  adminRouter.use(path, r);
};
mount('/products', adm.products, adm.productSchema);
mount('/categories', adm.categories, adm.categorySchema, Category);
mount('/services', adm.services, adm.serviceSchema, Service);
mount('/projects', adm.projects, adm.projectSchema);
mount('/gallery', adm.gallery, adm.galleryItemSchema, GalleryItem);
mount('/faqs', adm.faqs, adm.faqSchema, Faq);
mount('/artisans', adm.artisans, adm.artisanSchema, Artisan);
mount('/testimonials', adm.testimonials, adm.testimonialSchema, Testimonial);

adminRouter.get('/enquiries', adm.listEnquiries);
adminRouter.get('/enquiries/export.csv', adm.exportEnquiries);
adminRouter.get('/enquiries/:id', adm.getEnquiry);
adminRouter.patch('/enquiries/:id', validate(adm.enquiryPatchSchema), adm.patchEnquiry);
adminRouter.delete('/enquiries/:id', adm.deleteEnquiry);

adminRouter.post('/enquiries/:id/reply', validate(adm.replySchema), adm.replyTo('enquiries'));
adminRouter.post('/enquiries/:id/resend-confirmation', adm.resendTo('enquiries'));
adminRouter.post('/messages/:id/reply', validate(adm.replySchema), adm.replyTo('messages'));
adminRouter.post('/messages/:id/resend-confirmation', adm.resendTo('messages'));
adminRouter.get('/customers', adm.listCustomers);
adminRouter.get('/messages', adm.listMessages);
adminRouter.patch('/messages/:id', validate(adm.messagePatchSchema), adm.patchMessage);
adminRouter.delete('/messages/:id', adm.deleteMessage);

adminRouter.get('/settings', adm.getSettings);
adminRouter.put('/settings', validate(adm.settingsSchema), adm.putSettings);
adminRouter.get('/homepage', adm.getHomepage);
adminRouter.put('/homepage', validate(adm.homepageSchema), adm.putHomepage);

adminRouter.get('/media', adm.listMedia);
adminRouter.post('/media/upload', upload.array('files', 10), adm.uploadMedia);
adminRouter.delete('/media/:id', adm.deleteMedia);

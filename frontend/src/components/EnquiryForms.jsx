import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MessageCircle, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import { useSettings } from '../context';
import { waLink } from '../utils';
import Turnstile from './Turnstile';

const phone = z.string().trim().regex(/^[0-9+\-\s()]{7,18}$/, 'Enter a valid phone number');
const email = z.union([z.literal(''), z.string().trim().email('Enter a valid email')]);

function Field({ label, error, children }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {error && <p className="err" role="alert">{error.message}</p>}
    </div>
  );
}

function Success({ reference, text, waText }) {
  const { settings } = useSettings();
  const wa = waLink(settings.contact?.whatsapp, waText);
  return (
    <div className="py-6 text-center">
      <CheckCircle2 className="mx-auto text-gold" size={44} />
      <h3 className="mt-4 text-2xl">Thank you</h3>
      <p className="mt-2 text-sm text-charcoal/75">{text}</p>
      {reference && <p className="mt-4 text-sm">Reference number <span className="font-semibold tracking-wide">{reference}</span></p>}
      {wa && (
        <a href={wa} target="_blank" rel="noreferrer" className="btn-outline mt-6"><MessageCircle size={18} /> Continue on WhatsApp</a>
      )}
    </div>
  );
}

function useSubmit(path, extra) {
  const [state, setState] = useState({ busy: false, error: '', done: null });
  const [token, setToken] = useState('');
  const send = async (data) => {
    setState({ busy: true, error: '', done: null });
    try {
      const res = await api.post(path, { ...extra, ...data, turnstileToken: token || undefined });
      setState({ busy: false, error: '', done: res });
    } catch (e) {
      setState({ busy: false, error: e.message, done: null });
    }
  };
  return { ...state, send, setToken };
}

const submitBtn = (busy, text) => <button className="btn-gold w-full" disabled={busy}>{busy ? 'Sending…' : text}</button>;
const Err = ({ msg }) => (msg ? <p className="err" role="alert">{msg}</p> : null);

/* ---------- Request to purchase ---------- */
const purchaseSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name'),
  phone,
  email,
  quantity: z.coerce.number().int().min(1, 'At least 1').max(10000),
  message: z.string().max(2000).optional(),
});

export function PurchaseForm({ product }) {
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(purchaseSchema), defaultValues: { quantity: 1 } });
  const s = useSubmit('/enquiries', { type: 'PRODUCT', productId: product._id });
  if (s.done) return <Success reference={s.done.reference} text="We have received your purchase request. We will contact you to confirm availability and details; this is not a confirmed order." waText={`Hello, I sent a purchase request for ${product.name} (ref ${s.done.reference}).`} />;
  return (
    <form onSubmit={handleSubmit(s.send)} className="space-y-5" noValidate>
      <p className="text-sm text-charcoal/70">Requesting: <span className="font-medium text-charcoal">{product.name}</span></p>
      <Field label="Your name" error={errors.name}><input className="field" autoComplete="name" {...register('name')} /></Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Phone" error={errors.phone}><input className="field" type="tel" inputMode="tel" autoComplete="tel" {...register('phone')} /></Field>
        <Field label="Email (optional)" error={errors.email}><input className="field" type="email" autoComplete="email" {...register('email')} /></Field>
      </div>
      <Field label="Quantity" error={errors.quantity}><input className="field" type="number" min="1" {...register('quantity')} /></Field>
      <Field label="Message (optional)" error={errors.message}><textarea className="field" rows={3} {...register('message')} /></Field>
      <Turnstile onToken={s.setToken} />
      <Err msg={s.error} />
      {submitBtn(s.busy, 'Send purchase request')}
    </form>
  );
}

/* ---------- Service enquiry ---------- */
const serviceSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name'),
  phone,
  email,
  serviceType: z.string().min(2, 'Choose a service'),
  propertyLocation: z.string().max(200).optional(),
  propertyType: z.string().max(100).optional(),
  area: z.string().max(60).optional(),
  budget: z.string().max(60).optional(),
  message: z.string().max(3000).optional(),
});

export function ServiceEnquiryForm({ services = [], defaultService = '' }) {
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(serviceSchema), defaultValues: { serviceType: defaultService } });
  const s = useSubmit('/enquiries', { type: 'SERVICE' });
  if (s.done) return <Success reference={s.done.reference} text="We have received your enquiry and will get back to you soon." waText={`Hello, I sent an interiors enquiry (ref ${s.done.reference}).`} />;
  return (
    <form onSubmit={handleSubmit(s.send)} className="space-y-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Your name" error={errors.name}><input className="field" autoComplete="name" {...register('name')} /></Field>
        <Field label="Phone" error={errors.phone}><input className="field" type="tel" inputMode="tel" autoComplete="tel" {...register('phone')} /></Field>
      </div>
      <Field label="Email (optional)" error={errors.email}><input className="field" type="email" {...register('email')} /></Field>
      <Field label="Service" error={errors.serviceType}>
        {services.length ? (
          <select className="field" {...register('serviceType')}>
            <option value="">Select a service</option>
            {services.map((x) => <option key={x._id} value={x.title}>{x.title}</option>)}
          </select>
        ) : <input className="field" {...register('serviceType')} />}
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Property location" error={errors.propertyLocation}><input className="field" {...register('propertyLocation')} /></Field>
        <Field label="Property type" error={errors.propertyType}><input className="field" placeholder="Apartment, villa, office…" {...register('propertyType')} /></Field>
        <Field label="Approximate area" error={errors.area}><input className="field" placeholder="e.g. 1200 sq ft" {...register('area')} /></Field>
        <Field label="Budget range" error={errors.budget}><input className="field" {...register('budget')} /></Field>
      </div>
      <Field label="Project description" error={errors.message}><textarea className="field" rows={4} {...register('message')} /></Field>
      <Turnstile onToken={s.setToken} />
      <Err msg={s.error} />
      {submitBtn(s.busy, 'Send enquiry')}
    </form>
  );
}

/* ---------- General contact ---------- */
const contactSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name'),
  email,
  phone: z.union([z.literal(''), phone]),
  subject: z.string().max(150).optional(),
  message: z.string().trim().min(5, 'Write a short message').max(3000),
});

export function ContactForm() {
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(contactSchema) });
  const s = useSubmit('/contact');
  if (s.done) return <Success text={s.done.message} />;
  return (
    <form onSubmit={handleSubmit(s.send)} className="space-y-5" noValidate>
      <Field label="Your name" error={errors.name}><input className="field" autoComplete="name" {...register('name')} /></Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Email" error={errors.email}><input className="field" type="email" {...register('email')} /></Field>
        <Field label="Phone" error={errors.phone}><input className="field" type="tel" {...register('phone')} /></Field>
      </div>
      <Field label="Subject" error={errors.subject}><input className="field" {...register('subject')} /></Field>
      <Field label="Message" error={errors.message}><textarea className="field" rows={5} {...register('message')} /></Field>
      <Turnstile onToken={s.setToken} />
      <Err msg={s.error} />
      {submitBtn(s.busy, 'Send message')}
    </form>
  );
}

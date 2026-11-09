import { useSettings, useConsent } from '../context';
import { Seo, PageHero } from '../components/ui';

/* Policy text is plain text. A blank line starts a new paragraph; a line starting with "## " is a heading.
   If the owner has not written their own in Admin > Policies, the starter text below is shown. {BRAND} and {EMAIL} are filled in. */

const PRIVACY = `## What we collect
When you send an enquiry, a purchase request or a message through this website, we collect the details you type in: your name, phone number, email address, and your message (for example the product or service you are asking about, your property location and budget). We also keep the time you submitted the form and that you agreed to this policy.

## Why we collect it
We use these details only to answer your request, to contact you about it, and to keep a record of our conversation. We send you an automatic confirmation email so you know your request reached us. This website does not take payments; a purchase request is an enquiry, not a confirmed order.

## Who can see it
Your details are visible to {BRAND} staff who handle enquiries. We do not sell your information. To run the website we use trusted service providers: an email delivery service (Brevo) to send our emails, hosting and database providers to store the data, and, if switched on, Cloudflare Turnstile to block spam. These providers process data only to provide their service.

## How long we keep it
We keep enquiry and message records for as long as needed to respond and to keep our business records. You can ask us to delete them earlier.

## Your choices
You can ask us to show, correct or delete the information you gave us, or to stop contacting you, by writing to {EMAIL}. We reply as soon as we can.

## Security
We take reasonable steps to protect your information, including encrypted connections and restricted access to the admin area. No website can promise perfect security.

## Changes
We may update this policy from time to time. The latest version is always on this page.`;

const COOKIES = `## What cookies are
Cookies are small files that a website stores in your browser. This page explains which ones {BRAND} uses.

## Cookies we use
We do not use advertising or tracking cookies, and we do not run analytics that follow you around the web. The only cookie set by this website is a sign-in cookie used by the website administrators in the admin area. Visitors never receive it.

Your choice about this notice is stored in your own browser (local storage) so we do not ask you again on every visit.

## Third-party content
Some content comes from other companies and may set its own cookies or receive technical data such as your IP address:
- Google Maps (the map on the contact section) loads only if you allow it, or if you press "Load map".
- Google Fonts delivers the typefaces used on this site.
- Cloudflare Turnstile, when switched on, protects our forms from spam.

## Your choices
You can change your choice at any time with "Cookie settings" in the footer. You can also block or delete cookies in your browser settings. Blocking third-party content does not stop you from using this website.

## Contact
Questions about cookies: {EMAIL}`;

function Body({ text, brand, email }) {
  const filled = text.replaceAll('{BRAND}', brand).replaceAll('{EMAIL}', email || 'the contact form');
  const blocks = filled.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return blocks.map((b, i) => {
    if (b.startsWith('## ')) return <h2 key={i} className="!mt-10 text-2xl first:!mt-0">{b.slice(3)}</h2>;
    const lines = b.split('\n');
    if (lines.some((l) => l.startsWith('- '))) {
      const intro = lines.filter((l) => !l.startsWith('- ')).join(' ');
      return (
        <div key={i}>{intro && <p>{intro}</p>}<ul className="mt-3 list-disc space-y-2 pl-5">{lines.filter((l) => l.startsWith('- ')).map((l, k) => <li key={k}>{l.slice(2)}</li>)}</ul></div>
      );
    }
    return <p key={i} className="whitespace-pre-line">{b}</p>;
  });
}

function Policy({ title, path, field, fallback, description }) {
  const { settings } = useSettings();
  const brand = settings.brandName || 'MasterShubhamVerma';
  const text = (settings.policies?.[field] || '').trim() || fallback;
  const when = settings.policies?.updatedAt;
  return (
    <>
      <Seo title={title} description={description} path={path} />
      <PageHero title={title} />
      <section className="section"><div className="container-x max-w-3xl space-y-5 text-choc/80">
        <Body text={text} brand={brand} email={settings.contact?.email} />
        {when && <p className="!mt-10 text-sm text-choc/55">Last updated {new Date(when).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>}
      </div></section>
    </>
  );
}

export const Privacy = () => <Policy title="Privacy Policy" path="/privacy-policy" field="privacy" fallback={PRIVACY} description="How we collect, use and protect the information you send us." />;
export function CookiePolicy() {
  const { reopen } = useConsent();
  return (
    <>
      <Policy title="Cookie Policy" path="/cookie-policy" field="cookies" fallback={COOKIES} description="The cookies and third-party content used on this website." />
      <div className="container-x -mt-10 mb-16 max-w-3xl"><button type="button" onClick={reopen} className="btn-outline !min-h-[44px]">Change cookie settings</button></div>
    </>
  );
}
export const DEFAULT_POLICY = { privacy: PRIVACY, cookies: COOKIES };

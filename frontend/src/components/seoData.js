/* Facts used for search-engine data (schema.org). Only what is documented on the site (certificates in /brand, About page). */
export const SEO_TITLE = 'Master Shubham Verma | Shattered Glass Artist & Interior Designer, Patna';
export const SEO_DESCRIPTION = 'Master Shubham Verma (Shubham Verma) is a shattered glass artist, architectural designer and NIFT graduate from Patna, Bihar. Grand Master of the Asia Book of Records. Shattered glass art, interiors and decor, handlooms and handicrafts.';
export const SEO_KEYWORDS = 'Shubham Verma, Master Shubham Verma, Shubham Verma Patna, shattered glass art, broken glass art, glass art Bihar, Shubham Verma NIFT, Grand Master Asia Book of Records, India Book of Records, interior designer Patna, handloom handicrafts Bihar';

/** schema.org Person + WebSite graph. `base` is the site address (no trailing slash) or '' when unknown. */
export function personGraph(base, { image, sameAs = [] } = {}) {
  const abs = (p) => (p && /^https?:/.test(p) ? p : base ? base + p : undefined);
  const person = {
    '@type': 'Person', '@id': base ? `${base}/#shubham-verma` : undefined,
    name: 'Shubham Verma', alternateName: ['Master Shubham Verma', 'Shubham Verma Patna'],
    jobTitle: 'Shattered glass artist and architectural designer',
    description: SEO_DESCRIPTION,
    ...(base ? { url: base + '/' } : {}),
    ...(abs(image) ? { image: abs(image) } : {}),
    alumniOf: { '@type': 'CollegeOrUniversity', name: 'National Institute of Fashion Technology (NIFT)' },
    homeLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: 'Patna', addressRegion: 'Bihar', addressCountry: 'IN' } },
    award: ['Grand Master, Asia Book of Records', 'India Book of Records'],
    knowsAbout: ['Shattered glass art', 'Interior design', 'Architectural design', 'Handlooms and handicrafts'],
    ...(sameAs.length ? { sameAs } : {}),
  };
  const site = { '@type': 'WebSite', name: 'Master Shubham Verma', alternateName: 'MasterShubhamVerma', ...(base ? { url: base + '/', '@id': `${base}/#website` } : {}), inLanguage: 'en' };
  return { '@context': 'https://schema.org', '@graph': [person, site] };
}

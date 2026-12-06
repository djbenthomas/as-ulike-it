#!/usr/bin/env node
/**
 * add-seo-head.mjs — inject the full SEO head block into every page.
 * Idempotent: re-running replaces the generated block and de-dupes any
 * hand-written og/twitter/geo meta tags that predate this script.
 *
 * Blocks generated per page:
 *   canonical, robots, author, keywords, geo.*, ICBM, theme-color, favicon,
 *   Open Graph (site_name/locale/url/type/title/description/image),
 *   Twitter card, JSON-LD @graph (LocalBusiness + page-specific node)
 *
 * Usage: node tools/add-seo-head.mjs [--host https://as-ulikeit.com/]
 */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_CITIES } from './cities.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const argHost = process.argv.indexOf('--host');
const HOST = (argHost > -1 ? process.argv[argHost + 1]
  : 'https://as-ulikeit.com/').replace(/\/?$/, '/');

const BRAND = 'As You Like It Disc Jockey and Photo Booth';
const PHONE = '+1-661-533-0100';
const EMAIL = 'djbenthomas@gmail.com';
const CITY = 'Hendersonville';

const BIZ = {
  '@type': ['LocalBusiness', 'EntertainmentBusiness'],
  name: BRAND,
  alternateName: ['As You Like It Entertainment', 'DJ Ben Thomas', 'AS U LIKE IT'],
  description: 'Wedding and event DJ in Hendersonville, TN. 15+ years and 900+ events. Professional MC, custom playlists, sound and lighting, plus photo booth rentals. Serving Sumner County, Wilson County, Robertson County, Davidson County, and all of Middle Tennessee.',
  telephone: PHONE,
  email: EMAIL,
  address: { '@type': 'PostalAddress', addressLocality: CITY, addressRegion: 'TN', addressCountry: 'US' },
  geo: { '@type': 'GeoCoordinates', latitude: 36.3048, longitude: -86.62 },
  url: HOST,
  /* Entity glue: "DJ Ben Thomas" is the name people search and the name
   * directories list, while the site/GBP entity is "As You Like It ...".
   * Same @id on founder + employee merges them into one person node, and
   * alternateName maps the nickname onto it so AI Overviews / Knowledge
   * Graph can attribute the name to this site. */
  founder: {
    '@type': 'Person',
    '@id': HOST + '#ben-thomas',
    name: 'Ben Thomas',
    alternateName: 'DJ Ben Thomas',
    jobTitle: 'Owner, DJ & MC',
  },
  employee: {
    '@type': 'Person',
    '@id': HOST + '#ben-thomas',
    name: 'Ben Thomas',
    alternateName: 'DJ Ben Thomas',
    jobTitle: 'Owner, DJ & MC',
  },
  image: HOST + 'assets/canva-hero.jpg',
  logo: HOST + 'assets/canva-logo.png',
  priceRange: '$600-$950 DJ packages; photo booth from $300',
  currenciesAccepted: 'USD',
  paymentAccepted: 'Cash, Check, Credit Card',
  areaServed: [...ALL_CITIES.map((c) => c.name), 'Middle Tennessee'].map((n) => ({ '@type': 'City', name: n })),
  sameAs: [
    'https://www.facebook.com/asyoulikeitentertainment',
    'https://www.thebash.com/dj/as-you-like-it-dj',
    'https://www.theknot.com/marketplace/as-you-like-it-entertainment-hendersonville-tn-578924',
  ],
  makesOffer: [
    { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Wedding DJ & MC Services' } },
    { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Event DJ Services' } },
    { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Photo Booth Rental' } },
  ],
};

/* Priced offers shown on the homepage. These mirror the transparent-pricing
 * section in index.html that Benny added by hand (commit 55afd63). Kept out of
 * BIZ on purpose so city pages are not rewritten; edit prices HERE and in the
 * homepage copy together. */
const HOME_OFFERS = [
  {
    '@type': 'Offer',
    name: 'Wedding DJ & MC',
    description: 'Wedding DJ and MC for events within one hour of Hendersonville, TN. Custom playlist, wireless mics, professional sound, and dance floor lighting.',
    price: '950',
    priceCurrency: 'USD',
    itemOffered: {
      '@type': 'Service',
      name: 'Wedding DJ & MC Services',
      serviceType: 'Wedding DJ and MC',
      areaServed: 'Within one hour of Hendersonville, TN',
    },
  },
  {
    '@type': 'Offer',
    name: 'Photo Booth Add-On',
    description: 'Photo booth rental added to a DJ booking. Unlimited printed strips, props, and inflatable backdrop.',
    price: '100',
    priceCurrency: 'USD',
    itemOffered: { '@type': 'Service', name: 'Photo Booth Rental Add-On' },
  },
  {
    '@type': 'Offer',
    name: 'Photo Booth Rental',
    description: 'Standalone photo booth rental. Unlimited printed strips, props, and inflatable backdrop.',
    price: '300',
    priceCurrency: 'USD',
    itemOffered: { '@type': 'Service', name: 'Photo Booth Rental' },
  },
];

const FAQ = [
  ['What areas do you serve?', "We're based in Hendersonville, TN and serve the whole Nashville-area ring: Gallatin, Goodlettsville, White House, Millersville, Greenbrier, Cross Plains, Portland, Westmoreland, Mt. Juliet, Lebanon, Old Hickory, Madison, Hermitage, Springfield, Sumner County, and all of Middle Tennessee. Most of those are a 10–25 minute drive for us, so there's no travel markup. We're happy to travel further for the right event."],
  ['How long have you been doing this?', "15+ years and 900+ events — weddings, corporate events, private parties, and more. We've seen it all and know how to keep any crowd dancing."],
  ['Do you provide ceremony music too?', 'Absolutely. Ceremony sound, processional and candle lighting cues, and reception — one DJ for your whole day, so nothing falls through the cracks.'],
  ['Do you act as MC?', 'Yes. Ben is an experienced MC who handles announcements, toasts, introductions, and keeping the timeline moving — so you and your guests just enjoy the night.'],
  ['Can you work with our venue and planner?', 'We work with venues all over Sumner County and Middle Tennessee. We coordinate directly with venue staff and planners so setup, timeline, and flow are seamless.'],
  ['Do you take song requests?', 'Always. We build custom playlists around your taste — and we read the room, mixing in requests that keep the dance floor packed.'],
  ['Do you offer photo booth rentals?', 'Yes! DJ + photo booth combo packages available. Printed photo strips, fun props, and a full inflatable backdrop. The booth is self-serve — nobody standing there watching — which people tell us makes it more fun and more personal. Ask about our current special.'],
  ['What equipment do you bring?', "Professional sound system, wireless mics, DJ lighting and uplighting — sized to your venue, set up and torn down by us. You don't lift a finger."],
  ['How much do you charge?', 'Wedding DJ and MC is $950 for up to six hours with Benny personally, or $600 with one of our team DJs. Adding the photo booth to a DJ booking is $200 more. A standalone photo booth rental starts at $300. Ceremony sound, uplighting, additional hours, video, and travel beyond one hour are quoted per event — but you\'ll get a real number up front.'],
  ['How far in advance should we book?', "Popular wedding dates go fast — 6 to 12 months out is ideal. But always ask about last-minute availability; we've saved plenty of events!"],
  ['Do you require a deposit?', 'A deposit reserves your date. Details are shared in your quote — no surprises.'],
  ['Are you insured?', "Yes, we carry liability insurance — many venues require it, and we've got you covered."],
  ['What if our event is outdoors?', 'We do outdoor ceremonies and receptions regularly — weather backup plans are included in our coordination with the venue.'],
  ['Can we meet before booking?', "Absolutely. We'll chat about your event, music style, and timeline before you book — so you know exactly who's running your night."],
];

/* ---------- per-page config ---------- */

const BOOTH_KEYWORDS = [
  'photo booth rental hendersonville tn', 'photo booth rental nashville', 'photo booth rental gallatin tn',
  'photo booth rental near me', 'photo booth rental sumner county', 'photo booth rental goodlettsville tn',
  'photo booth rental mt juliet tn', 'wedding photo booth nashville', 'affordable photo booth rental nashville',
  'photo booth rental price nashville', 'photo booth with props', 'self serve photo booth', 'inflatable photo booth', 'inflatable backdrop photo booth',
  'dj and photo booth combo', 'photo booth for grad party', 'photo booth for corporate event nashville',
  'photo booth rental springfield tn', 'photo booth rental lebanon tn', 'photo booth rental portland tn',
];

const HOME_KEYWORDS = [
  'wedding dj hendersonville tn', 'wedding dj nashville', 'wedding dj near me', 'hendersonville tn dj',
  'wedding mc nashville', 'wedding reception dj', 'sumner county wedding dj', 'dj and photo booth combo',
  'affordable wedding dj nashville', 'wedding dj gallatin tn', 'wedding dj goodlettsville tn',
  'corporate event dj nashville', 'party dj hendersonville tn', 'school dance dj nashville',
  'wedding dj mt juliet tn', 'wedding dj lebanon tn', 'nashville wedding entertainment',
  'ceremony music dj nashville', 'uplighting rental nashville wedding', '15 years 900 events dj',
];

const CHRISTMAS_KEYWORDS = [
  'christmas murder mystery party nashville', 'corporate christmas party entertainment nashville',
  'office christmas party ideas nashville', 'holiday party host nashville',
  'murder mystery dinner party nashville', 'company christmas party hendersonville tn',
  'corporate holiday party gallatin tn', 'christmas party goodlettsville tn',
  'employee appreciation event nashville', 'interactive christmas party games',
  'holiday team party entertainment', 'christmas mystery party middle tennessee',
];

const STORY_KEYWORDS = [
  'christmas story builder', 'personalized christmas story', 'left right christmas game',
  'left right gift passing game', 'office christmas party game', 'corporate holiday party game',
  'fill in the blanks christmas story', 'company christmas party activities',
  'christmas party game nashville', 'office party icebreaker game',
  'personalized office christmas story', 'christmas gift exchange game',
];

function keywordsFor(file) {
  if (file === 'index.html') return HOME_KEYWORDS;
  if (file === 'photo-booth.html') return BOOTH_KEYWORDS;
  if (file === 'christmas-office-parties.html') return CHRISTMAS_KEYWORDS;
  if (file === 'christmas-story-builder.html') return STORY_KEYWORDS;
  const c = ALL_CITIES.find((x) => x.file === file);
  if (!c) return HOME_KEYWORDS;
  const n = c.name;
  const county = (c.county || 'Sumner County').replace(' & ', ' ');
  const nearby = ALL_CITIES.filter((x) => x.file !== file).slice(0, 5).map((x) => x.name);
  return [
    `wedding dj ${n} tn`, `${n} wedding dj`, `wedding dj near ${n} tn`, `dj for wedding ${n} tn`,
    `wedding mc ${n} tn`, `wedding reception dj ${n} tn`, `photo booth rental ${n} tn`,
    `affordable wedding dj ${n} tn`, `wedding dj ${county}`, `${n} tn dj`,
    `ceremony music ${n} tn`, `uplighting ${n} wedding`,
    ...nearby.map((x) => `wedding dj ${x} tn`),
  ];
}

const SITE_IMAGE = {
  'index.html': 'assets/canva-hero.jpg',
  'photo-booth.html': 'assets/booth/booth-01.jpg',
  'christmas-office-parties.html': 'assets/canva-hero.jpg',
};

const MARK_START = '<!-- seo:head:start (generated by tools/add-seo-head.mjs) -->';
const MARK_END = '<!-- seo:head:end -->';

/* ---------- helpers ---------- */

function stripBlock(html, file) {
  let out = html;
  for (;;) {
    const s = out.indexOf(MARK_START);
    if (s === -1) break;
    const e = out.indexOf(MARK_END, s);
    if (e === -1) throw new Error(`${file}: malformed existing SEO block`);
    let end = e + MARK_END.length;
    if (out[end] === '\n') end += 1;
    out = out.slice(0, s) + out.slice(end);
  }
  return out;
}

// Remove hand-written meta tags this script now owns, so nothing is duplicated.
function stripLegacyMeta(html) {
  return html
    .replace(/^[ \t]*<meta (?:property="og:[^"]*"|name="twitter:[^"]*"|name="keywords"|name="robots"|name="author"|name="geo\.[^"]*"|name="ICBM"|name="theme-color")[^>]*>\s*$\n?/gim, '');
}

function pageMeta(html, file) {
  const title = (html.match(/<title>([\s\S]*?)<\/title>/) || [])[1];
  const desc = (html.match(/<meta name="description" content="([\s\S]*?)">/) || [])[1];
  if (!title || !desc) throw new Error(`${file}: missing title or description`);
  return { title, desc };
}

/* Pages published at an extensionless address (GitHub Pages serves foo.html at /foo). */
const CLEAN_URL_PAGES = new Set(['christmas-office-parties.html', 'christmas-story-builder.html']);

/* Pages whose social title is deliberately shorter than <title> (long titles get
 * clipped in shares). Hand-set on 2026-11-24 with the brand rename; listed here so
 * a regeneration keeps them instead of re-expanding to the full <title>. */
const OG_TITLE = {
  'christmas-office-parties.html': 'Christmas Murder Mystery Office Parties in Nashville | As You Like It',
  'christmas-story-builder.html': 'Christmas Story Builder | Personalized Left-Right Game | As You Like It',
  'pricing.html': 'Wedding DJ Pricing Hendersonville TN | $950 & $600 Packages | AS·U·LIKE·IT',
  'wedding-dj-timeline.html': 'Wedding DJ Timeline: When to Book &amp; What to Decide | AS·U·LIKE·IT',
};

function pageUrl(file) {
  if (file === 'index.html') return HOST;
  if (CLEAN_URL_PAGES.has(file)) return HOST + file.replace(/\.html$/, '');
  return HOST + file;
}

function headBlock({ title, desc, file, image, graph, keywords }) {
  const url = pageUrl(file);
  const ogTitle = OG_TITLE[file] || title;
  const img = HOST + (image || 'assets/canva-hero.jpg');
  const L = [];
  L.push(MARK_START);
  L.push(`<link rel="canonical" href="${url}">`);
  L.push(`<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">`);
  L.push(`<meta name="author" content="Ben Thomas — ${BRAND}">`);
  L.push(`<meta name="keywords" content="${keywords.join(', ')}">`);
  L.push(`<meta name="geo.region" content="US-TN">`);
  L.push(`<meta name="geo.placename" content="${CITY}, Tennessee">`);
  L.push(`<meta name="geo.position" content="36.3048;-86.6200">`);
  L.push(`<meta name="ICBM" content="36.3048, -86.6200">`);
  L.push(`<meta name="theme-color" content="#B98A3E">`);
  L.push(`<link rel="icon" type="image/png" href="assets/canva-logo.png">`);
  L.push(`<link rel="apple-touch-icon" href="assets/canva-logo.png">`);
  L.push(`<meta property="og:site_name" content="${BRAND}">`);
  L.push(`<meta property="og:locale" content="en_US">`);
  L.push(`<meta property="og:type" content="website">`);
  L.push(`<meta property="og:url" content="${url}">`);
  L.push(`<meta property="og:title" content="${ogTitle}">`);
  L.push(`<meta property="og:description" content="${desc}">`);
  L.push(`<meta property="og:image" content="${img}">`);
  L.push(`<meta property="og:image:alt" content="${BRAND} — wedding DJ and photo booth in ${CITY}, TN">`);
  L.push(`<meta name="twitter:card" content="summary_large_image">`);
  L.push(`<meta name="twitter:title" content="${ogTitle}">`);
  L.push(`<meta name="twitter:description" content="${desc}">`);
  L.push(`<meta name="twitter:image" content="${img}">`);
  L.push(`<script type="application/ld+json">`);
  L.push(JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2));
  L.push(`</script>`);
  L.push(MARK_END);
  return L.join('\n');
}

function serviceNode(name, serviceType, url, cityName) {
  return {
    '@type': 'Service',
    name,
    serviceType,
    provider: { '@type': 'LocalBusiness', name: BRAND },
    areaServed: { '@type': 'City', name: cityName },
    url,
  };
}

function pageGraph(file, title) {
  const url = pageUrl(file);
  const biz = Object.assign({ '@id': HOST + '#business' }, BIZ);

  if (file === 'index.html') {
    return [
      Object.assign({}, biz, { makesOffer: HOME_OFFERS }),
      { '@type': 'WebSite', name: BRAND, url: HOST },
      {
        '@type': 'FAQPage',
        mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
      },
    ];
  }

  if (file === 'photo-booth.html') {
    const images = existsSync(join(ROOT, 'assets/booth'))
      ? readdirSync(join(ROOT, 'assets/booth')).filter((f) => f.endsWith('.jpg')).sort().map((f) => HOST + 'assets/booth/' + f)
      : [];
    return [
      biz,
      {
        '@type': 'Service',
        name: 'Photo Booth Rental',
        serviceType: 'Photo Booth Rental',
        description: 'Photo booth rental with printed strips, props, and an inflatable backdrop booth. Self-serve, so guests run it themselves — no attendant hovering. $100/hour, 3-hour minimum, so $300 to start in the Hendersonville and Nashville area. Travel included within 30 minutes of Hendersonville.',
        provider: { '@type': 'LocalBusiness', name: BRAND },
        areaServed: ALL_CITIES.map((c) => ({ '@type': 'City', name: c.name })),
        offers: { '@type': 'Offer', price: '300', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
        url,
        image: images.slice(0, 12),
      },
      { '@type': 'ImageGallery', name: `${BRAND} photo booth gallery`, image: images.slice(0, 12), url },
    ];
  }

  if (file === 'christmas-office-parties.html') {
    return [
      biz,
      {
        '@type': 'Service',
        name: 'Christmas Murder Mystery Party',
        serviceType: 'Corporate holiday party entertainment',
        description: "A hosted two-hour Christmas murder mystery experience for company holiday parties of 30\u201350 total guests, brought to the client's office or chosen venue. Dinner, drinks, and venue arranged by the client; we provide the entertainment.",
        provider: { '@type': 'LocalBusiness', name: BRAND },
        areaServed: [
          { '@type': 'City', name: 'Nashville' },
          { '@type': 'City', name: 'Hendersonville' },
          { '@type': 'City', name: 'Gallatin' },
          { '@type': 'City', name: 'Goodlettsville' },
          { '@type': 'AdministrativeArea', name: 'Middle Tennessee' },
        ],
        audience: { '@type': 'BusinessAudience', name: 'Companies planning employee holiday parties' },
        url,
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          ['What exactly is a Christmas Murder Mystery party?', 'A hosted two-hour whodunit dinner party run in your space. Guests eat, question costumed characters, gather clues through short team games, and vote at the end. It is comedy-forward and holiday-themed, and nobody has to act.'],
          ['Do we need dinner and a venue?', 'Yes. Dinner, drinks, and the venue are arranged by the client. We provide the entertainment.'],
          ['How many guests can you handle?', 'Ideal attendance is 30 to 50 total guests, counting employees and their significant others together.'],
          ['Is the story scary or gory?', 'No. It is a playful holiday mystery with laughs and a puzzle to solve, with no blood or horror imagery.'],
          ['How much does it cost?', 'Weeknight packages start at $1,295 for DJ entertainment and games, $1,795 for our Christmas murder mystery and games, or $2,795 for the Ultimate Christmas Party. These starting prices apply Monday through Thursday. Weekend pricing varies by date and availability. Dinner, drinks, and venue are arranged separately.'],
          ['Are you licensed and insured?', 'Yes. We are fully licensed and insured, and can provide a certificate of insurance for your venue or building management on request.'],
          ['Do you travel outside Nashville?', 'We are based in Hendersonville and cover Nashville, Hendersonville, Gallatin, Goodlettsville, and the rest of Middle Tennessee.'],
        ].map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
      },
    ];
  }

  if (file === 'christmas-story-builder.html') {
    return [
      biz,
      {
        '@type': 'WebPage',
        name: 'Christmas Story Builder',
        description: 'A personalized Left-Right Christmas gift-passing story builder for company holiday parties. Cast your coworkers, add workplace details, and preview the story before booking.',
        url,
        isPartOf: { '@type': 'WebSite', name: BRAND, url: HOST },
        about: { '@type': 'Service', name: 'Christmas Murder Mystery Party', provider: { '@id': HOST + '#business' } },
      },
    ];
  }

  if (file === 'pricing.html') {
    return [
      biz,
      {
        '@type': 'Service',
        name: 'Wedding DJ & MC Packages',
        serviceType: 'Wedding DJ',
        url,
        provider: { '@id': HOST + '#business' },
        areaServed: ['Hendersonville TN', 'Gallatin TN', 'Goodlettsville TN', 'Nashville TN', 'Sumner County TN', 'Mt. Juliet TN', 'Lebanon TN', 'Springfield TN'],
        offers: [
          { '@type': 'Offer', name: 'Signature Wedding DJ — Benny Thomas', price: '950', priceCurrency: 'USD', description: 'Up to 6 hours, DJ\'d personally by Benny Thomas. Ceremony sound, MC, planning, full system.' },
          { '@type': 'Offer', name: 'Team DJ Wedding Package', price: '600', priceCurrency: 'USD', description: 'Up to 6 hours with an AS·U·LIKE·IT team DJ. Same gear and show standard.' },
          { '@type': 'Offer', name: 'Photo Booth Add-On', price: '200', priceCurrency: 'USD', description: 'Photo booth added to any DJ package. Printed strips, props, digital gallery.' },
        ],
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: HOST },
          { '@type': 'ListItem', position: 2, name: 'Wedding DJ Pricing', item: url },
        ],
      },
    ];
  }

  const c = ALL_CITIES.find((x) => x.file === file);
  if (!c) {
    return [
      biz,
      {
        '@type': 'WebPage',
        name: title,
        url,
        isPartOf: { '@type': 'WebSite', name: BRAND, url: HOST },
        about: { '@id': HOST + '#business' },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: HOST },
          { '@type': 'ListItem', position: 2, name: title, item: url },
        ],
      },
    ];
  }
  const graph = [
    biz,
    serviceNode(`Wedding DJ Services in ${c.name}, TN`, 'Wedding DJ', url, c.name),
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: HOST },
        { '@type': 'ListItem', position: 2, name: `Wedding DJ in ${c.name}, TN`, item: url },
      ],
    },
  ];
  if (c.localFaq && c.localFaq.length) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: c.localFaq.map(([q, ans]) => ({
        '@type': 'Question', name: q,
        acceptedAnswer: { '@type': 'Answer', text: ans },
      })),
    });
  }
  return graph;
}

/* ---------- run ---------- */

/* Site-verification files (Google/Yandex/Bing/IndexNow) are plain text, not pages.
   Same exclusion list as tools/validate.mjs. */
const NOT_A_PAGE = /^(google[0-9a-z]*|yandex[0-9a-z]*|BingSiteAuth|[0-9a-f]{32})\.html$/i;

const pages = readdirSync(ROOT).filter((f) =>
  (f === 'index.html' || f.endsWith('.html')) && f !== 'index-offline.html' && !NOT_A_PAGE.test(f));
const results = [];

/* Pages marked noindex are utility/print pages (the DJ planning forms). They are
   deliberately kept out of the index, so they get no SEO head: generating one would
   strip their robots tag and rewrite it to "index, follow". Skip them. */
const NOINDEX = /<meta\s+name="robots"\s+content="noindex"/i;

/* NOT_A_PAGE-style exclusion: the Velvet Claw page is a different act (Bailey Cody),
 * so it must not inherit this business's canonical/og/JSON-LD graph. Needs its own
 * head written by hand if we ever want one. */
const EXCLUDE_FROM_GENERATION = new Set(['velvet-claw.html']);

for (const file of pages) {
  const raw = readFileSync(join(ROOT, file), 'utf8');
  if (NOINDEX.test(raw) || EXCLUDE_FROM_GENERATION.has(file)) {
    results.push({ file, changed: false, skipped: true }); continue;
  }
  const stripped = stripLegacyMeta(stripBlock(raw, file));
  const { title, desc } = pageMeta(stripped, file);
  /* graph + head both use the (possibly shortened) social title, matching what 14b4086 shipped */
  const nodeTitle = OG_TITLE[file] || title;
  const block = headBlock({
    title,
    desc,
    file,
    image: SITE_IMAGE[file],
    graph: pageGraph(file, nodeTitle),
    keywords: keywordsFor(file),
  });
  const headAt = stripped.indexOf('</head>');
  if (headAt === -1) throw new Error(`${file}: no </head>`);
  const out = stripped.slice(0, headAt) + block + '\n' + stripped.slice(headAt);
  if (out !== raw) writeFileSync(join(ROOT, file), out);
  results.push({ file, changed: out !== raw, keywords: keywordsFor(file).length, nodes: pageGraph(file, nodeTitle).length });
}

for (const r of results) {
  if (r.skipped) { console.log(`skip ${r.file.padEnd(36)} excluded (noindex / other act)`); continue; }
  console.log(`${r.changed ? 'ok  ' : 'same'} ${r.file.padEnd(36)} ${String(r.keywords).padStart(2)} keywords  ${r.nodes} schema nodes`);
}
console.log(`${results.length} pages | host: ${HOST}`);

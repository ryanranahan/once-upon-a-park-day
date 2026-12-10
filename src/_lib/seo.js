import { existsSync } from "node:fs";

// Search engine and AI-assistant helpers: page titles, meta descriptions and
// schema.org structured data (JSON-LD). Used by src/_includes/layouts/base.njk.

const SECTION_NAMES = {
  resorts: "Resorts",
  disneyland: "Disneyland Resort",
  "universal-orlando": "Universal Orlando",
  cruises: "Disney Cruise Line",
  blog: "News & Blog",
  planning: "Planning",
  news: "Deals and news",
  about: "About",
};

const DESTINATIONS = {
  resorts: "Walt Disney World Resort",
  disneyland: "Disneyland Resort",
  "universal-orlando": "Universal Orlando Resort",
};

// Computed titles arrive already HTML-escaped (sometimes twice, e.g. "&amp;amp;").
// Turn them back into plain text; templates escape them once on output.
export function plainText(s) {
  if (s == null) return s;
  let out = String(s);
  for (let i = 0; i < 3 && /&(amp|lt|gt|quot|#39|#x27|apos);/.test(out); i++) {
    out = out
      .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
      .replace(/&#39;|&#x27;|&apos;/g, "'").replace(/&amp;/g, "&");
  }
  return out;
}

const stripTags = (s) => (s == null ? s : String(s).replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim());

// Placeholder text like "[VERIFY]" or "[DATE]" never goes into metadata.
const hasPlaceholder = (s) => typeof s === "string" && /\[[A-Z][A-Z ,]*\]/.test(s);
const clean = (s) => (s && !hasPlaceholder(s) ? String(s) : undefined);

// "Title | Site" when it fits in a search result (60 characters or fewer).
// If the title already includes the site name, don't append it again.
export function pageTitle(title, siteName, fallback) {
  if (!title) return fallback;
  title = plainText(title);
  const name = plainText(siteName);
  if (name && title.toLowerCase().includes(name.toLowerCase())) return title;
  const full = `${title} | ${name}`;
  return full.length <= 60 ? full : title;
}

// Keep descriptions to about 160 characters: drop trailing sentences first,
// then cut at a word boundary.
export function metaDescription(text, max = 160) {
  if (!text) return text;
  let s = plainText(text).replace(/\s+/g, " ").trim();
  if (s.length <= max) return s;
  const sentences = s.match(/[^.!?]+(?:\.[^\s.!?]+)*[.!?]+(?:\s|$)/g) || [s];
  let out = "";
  for (const sentence of sentences) {
    if ((out + sentence).trim().length > max) break;
    out += sentence;
  }
  out = out.trim();
  if (out && out.length < max - 12 && s.length > out.length) {
    const leftover = s.slice(s.indexOf(out) + out.length).trim();
    if (leftover) {
      let extra = leftover.slice(0, max - out.length - 1);
      extra = extra.replace(/\s+\S*$/, "").replace(/[.,;:]$/, "");
      if (extra.length > 8) return (out + " " + extra + "…").replace(/\s+/g, " ").trim();
    }
  }
  if (out) return out;
  return s.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
}

// The image link previews use (og:image, twitter:image). LinkedIn and many
// chat apps don't show WebP/AVIF previews and nothing shows SVG ones, so use
// the "<name>-share.jpg" copy when it exists (scripts/make-share-jpegs.py
// makes them), and the site's default PNG instead of an SVG.
export function shareImage(path, fallback) {
  if (!path) return fallback;
  if (/\.svg$/i.test(path)) return fallback;
  if (/\.(webp|avif)$/i.test(path)) {
    const jpg = path.replace(/\.(webp|avif)$/i, "-share.jpg");
    if (existsSync("src" + jpg)) return jpg;
  }
  return path;
}

// "November 2026" -> "2026-11" and "November 29, 2026" -> "2026-11-29"
// (ISO 8601), anything unparseable -> undefined. A full date must not get the
// "1 " prefix: "1 November 29, 2026" parses as November 2029.
function monthDate(text) {
  if (!text) return undefined;
  const s = String(text).trim();
  if (/^\d{4}-\d{2}(-\d{2})?$/.test(s)) return s;
  if (/\b\d{1,2},?\s+\d{4}$/.test(s)) {
    const d = new Date(s + " UTC");
    return isNaN(d) ? undefined : d.toISOString().slice(0, 10);
  }
  const t = new Date("1 " + s + " UTC");
  if (isNaN(t)) return undefined;
  return t.toISOString().slice(0, 7);
}

// The guides listed on each index page, for an ItemList.
function indexItems(d) {
  const hotels = (dest, base) => (dest && dest.hotels ? dest.hotels.map((h) => ({ name: h.name, url: `${base}${h.slug}/` })) : []);
  const wdw = (d.resorts || []).map((r) => ({ name: r.name, url: r.fullGuide || `/resorts/${r.slug}/` }));
  switch (d.url) {
    case "/resorts/":
      return [...wdw, ...hotels(d.disneyland, "/disneyland/hotels/"), ...hotels(d.universal, "/universal-orlando/hotels/")];
    case "/disneyland/":
      return hotels(d.disneyland, "/disneyland/hotels/");
    case "/universal-orlando/":
      return hotels(d.universal, "/universal-orlando/hotels/");
    case "/cruises/":
      return (d.ships || []).map((s) => ({ name: s.name, url: `/cruises/${s.slug}/` }));
    case "/blog/":
      return (d.posts || []).map((p) => ({ name: p.data.title, url: p.url }));
    default:
      return [];
  }
}

function breadcrumbs(url, pageName, siteUrl) {
  const parts = url.split("/").filter(Boolean);
  if (!parts.length) return null;
  const items = [{ name: "Home", item: siteUrl + "/" }];
  let path = "/";
  parts.forEach((seg, i) => {
    path += seg + "/";
    const last = i === parts.length - 1;
    if (seg === "hotels" && !last) return; // no /hotels/ index page
    const name = last ? pageName : SECTION_NAMES[seg];
    if (name) items.push({ name, item: siteUrl + path });
  });
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.item })),
  };
}

export function jsonLd(d) {
  const site = d.site;
  d = { ...d, title: plainText(d.title), description: plainText(d.description) };
  const pageUrl = site.url + d.url;
  const orgId = site.url + "/#organization";
  const siteId = site.url + "/#website";
  const org = { "@id": orgId };
  const graph = [];

  graph.push({
    "@type": "Organization",
    "@id": orgId,
    name: site.name,
    url: site.url + "/",
    logo: { "@type": "ImageObject", url: site.url + site.logo },
    description: site.description,
    ...(site.social && site.social.length ? { sameAs: site.social.map((s) => s.url) } : {}),
  });
  graph.push({
    "@type": "WebSite",
    "@id": siteId,
    name: site.name,
    url: site.url + "/",
    description: site.description,
    publisher: org,
    inLanguage: "en-US",
  });

  const g = d.guide || {};
  const author = clean(g.author || d.author);
  const person = (author || d.isAbout || d.isArticle || d.isPost)
    ? {
        "@type": "Person",
        "@id": site.url + "/about/#person",
        name: "Ryan Ranahan",
        url: site.url + "/about/",
        jobTitle: "Travel writer and photographer",
        affiliation: { "@type": "Organization", name: "Ryan Ranahan Creative Studio", url: "https://ryanranahan.com" },
        sameAs: ["https://www.linkedin.com/in/ryanranahan", "https://ryanranahan.com"],
        ...(clean(g.experience) ? { description: g.experience } : {}),
      }
    : null;
  const top = d.url.split("/").filter(Boolean)[0];
  const items = indexItems(d);

  let pageName = d.title || site.name;
  let main = null;

  if (d.resort) {
    const r = d.resort;
    pageName = r.name;
    const hotel = {
      "@type": "Hotel",
      name: r.name,
      description: clean(r.theme),
      ...(DESTINATIONS[top] ? { containedInPlace: { "@type": "TouristDestination", name: DESTINATIONS[top] } } : {}),
    };
    const checked = monthDate(clean(g.checked) || site.factsChecked);
    main = {
      "@type": "Article",
      "@id": pageUrl + "#guide",
      headline: d.title,
      description: d.description,
      about: hotel,
      author: person || org,
      publisher: org,
      isPartOf: { "@id": siteId },
      mainEntityOfPage: pageUrl,
      ...(checked ? { dateModified: checked } : {}),
    };
    if (r.fullGuide) {
      const quickUrl = site.url + "/resorts/" + r.slug + "/";
      const fullPath = r.fullGuide.startsWith("/") ? r.fullGuide : "/" + r.fullGuide;
      const fullUrl = site.url + fullPath;
      const isFull = /\/resorts\/[^/]+-resort\/?$/.test(d.url);
      main.relatedLink = isFull ? quickUrl : fullUrl;
    }
  } else if (d.ship) {
    const s = d.ship;
    pageName = s.name;
    main = {
      "@type": "Article",
      "@id": pageUrl + "#guide",
      headline: d.title,
      description: d.description,
      about: {
        "@type": "Thing",
        name: s.name,
        description: clean(s.summary),
        ...(clean(s.cls) ? { additionalType: "Cruise ship, " + s.cls } : { additionalType: "Cruise ship" }),
      },
      author: person || org,
      publisher: org,
      isPartOf: { "@id": siteId },
      mainEntityOfPage: pageUrl,
      ...(d.ship.photo ? { image: site.url + d.ship.photo.src } : {}),
      ...(monthDate(clean(s.checked) || site.factsChecked) ? { dateModified: monthDate(clean(s.checked) || site.factsChecked) } : {}),
    };
  } else if (d.isArticle) {
    const checked = monthDate(clean(d.checked) || site.factsChecked);
    main = {
      "@type": "Article",
      "@id": pageUrl + "#article",
      headline: d.title,
      description: d.description,
      author: person || { "@type": "Person", "@id": site.url + "/about/#person", name: "Ryan Ranahan", url: site.url + "/about/" },
      publisher: org,
      isPartOf: { "@id": siteId },
      mainEntityOfPage: pageUrl,
      inLanguage: "en-US",
      ...(checked ? { dateModified: checked } : {}),
    };
    if (Array.isArray(d.faq) && d.faq.length) {
      graph.push({
        "@type": "FAQPage",
        "@id": pageUrl + "#faq",
        mainEntity: d.faq.map((f) => ({
          "@type": "Question",
          name: plainText(f.q),
          acceptedAnswer: { "@type": "Answer", text: plainText(f.a) },
        })),
      });
    }
  } else if (d.isPost) {
    // Google News and Discover prefer several images, the widest first
    // (1200px or more). Use every distinct size the post has.
    const photoSrc = d.photo && d.photos && d.photos[d.photo] ? d.photos[d.photo].src : undefined;
    const images = [...new Set([d.ogImage, d.heroSrc, d.image, photoSrc].filter((src) => src && !/\.svg$/i.test(src)))];
    const parksBlog = (d.sources || []).filter((s) => s.url && /parks blog/i.test(s.site || ""));
    main = {
      "@type": d.isNews ? "NewsArticle" : "BlogPosting",
      "@id": pageUrl + "#post",
      headline: d.title,
      description: d.description,
      datePublished: d.date,
      dateModified: d.updated || d.date,
      author: person || org,
      publisher: org,
      isPartOf: { "@id": siteId },
      mainEntityOfPage: pageUrl,
      url: pageUrl,
      image: images.length ? images.map((src) => site.url + src) : [site.url + site.ogImage],
      ...(parksBlog.length ? { isBasedOn: parksBlog.map((s) => ({ "@type": "CreativeWork", name: s.title, url: s.url, publisher: { "@type": "Organization", name: "Disney Parks Blog" } })) } : {}),
      inLanguage: "en-US",
      ...(clean(d.category) ? { articleSection: d.category } : {}),
      ...(d.keywords && d.keywords.length ? { keywords: d.keywords.join(", ") } : {}),
      ...(d.about && d.about.length ? { about: d.about.map((name) => ({ "@type": "Thing", name })) } : {}),
      ...(d.sources && d.sources.some((s) => s.url) ? { citation: d.sources.filter((s) => s.url).map((s) => ({ "@type": "CreativeWork", name: s.title, url: s.url })) } : {}),
      ...(d.tldr ? { abstract: d.tldr } : {}),
    };
  } else if (d.isAbout) {
    pageName = d.title || "About";
    main = {
      "@type": "AboutPage",
      "@id": pageUrl,
      url: pageUrl,
      name: d.title || "About",
      description: d.description,
      isPartOf: { "@id": siteId },
      inLanguage: "en-US",
      mainEntity: { "@id": person["@id"] },
      about: { "@id": person["@id"] },
    };
    graph.push(person);
  } else if (items.length) {
    main = {
      "@type": "CollectionPage",
      "@id": pageUrl,
      url: pageUrl,
      name: d.title,
      description: d.description,
      isPartOf: { "@id": siteId },
      mainEntity: {
        "@type": "ItemList",
        itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, url: site.url + it.url })),
      },
    };
  }

  if (!main || (main["@type"] !== "CollectionPage" && main["@type"] !== "AboutPage")) {
    graph.push({
      "@type": "WebPage",
      "@id": pageUrl,
      url: pageUrl,
      name: d.title || site.name,
      description: d.description,
      isPartOf: { "@id": siteId },
      inLanguage: "en-US",
    });
  }
  if (main) graph.push(main);
  // Question-and-answer pairs shown on the page, for search and AI answers.
  if ((d.isPost || d.resort || d.ship) && d.faq && d.faq.length) {
    graph.push({
      "@type": "FAQPage",
      "@id": pageUrl + "#faq",
      isPartOf: { "@id": pageUrl },
      mainEntity: d.faq.map((f) => ({
        "@type": "Question",
        name: plainText(f.q),
        acceptedAnswer: { "@type": "Answer", text: stripTags(plainText(f.a)) },
      })),
    });
  }
  const crumbs = breadcrumbs(d.url, pageName, site.url);
  if (crumbs) graph.push(crumbs);

  // Escape "<" so the JSON can never close the script tag early.
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
}

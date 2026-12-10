import { jsonLd, metaDescription, pageTitle, plainText, shareImage } from "./src/_lib/seo.js";

import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { addResponsivePhotos } from "./src/_lib/responsive-photos.js";
import { addPagePhotos } from "./src/_lib/page-photos.js";

const PAGEFIND_EXCLUDE = "header, footer, .tabbar, .crumbs, .guide-side, .pair-nav, .fg-hero-actions";

function isSearchIndexed(url) {
  if (!url) return false;
  if (url === "/about/" || url === "/about/how-we-research/" || url === "/about/editorial-standards/") return true;
  if (url.startsWith("/blog/") && url !== "/blog/") return true;
  if (url.startsWith("/planning/")) return true;
  if (url.startsWith("/resorts/") && url !== "/resorts/") return true;
  if (url.startsWith("/disneyland/hotels/")) return true;
  if (url.startsWith("/universal-orlando/hotels/")) return true;
  if (url.startsWith("/cruises/") && url !== "/cruises/") return true;
  return false;
}

export default function (eleventyConfig) {
  // Markdown tables scroll sideways inside a .table-wrap box, so wide tables
  // don't push the whole page wider than a phone screen.
  eleventyConfig.amendLibrary("md", (md) => {
    md.renderer.rules.table_open = () => '<div class="table-wrap">\n<table>\n';
    md.renderer.rules.table_close = () => "</table>\n</div>\n";
  });

  // List every photo on a page (hero and section photos) in its structured data.
  eleventyConfig.addTransform("page-photos", function (content) {
    return (this.page.outputPath || "").endsWith(".html") ? addPagePhotos(content, this.page.url) : content;
  });

  // Let browsers pick a smaller copy of large page photos (see src/_lib/responsive-photos.js).
  eleventyConfig.addTransform("responsive-photos", function (content) {
    return (this.page.outputPath || "").endsWith(".html") ? addResponsivePhotos(content) : content;
  });

  // Version the stylesheet URL by its contents, so a deploy never pairs new pages with a cached old stylesheet.
  eleventyConfig.addGlobalData("cssVersion", () =>
    createHash("md5").update(readFileSync("src/css/site.css")).digest("hex").slice(0, 10)
  );

  eleventyConfig.addGlobalData("signupJsVersion", () =>
    createHash("md5").update(readFileSync("src/js/signup.js")).digest("hex").slice(0, 10)
  );

  eleventyConfig.addPassthroughCopy({
    "src/downloads": "downloads",
    "src/_headers": "_headers",
    "src/images": "images",
    "src/css": "css",
    "src/js": "js",
    "src/favicon.svg": "favicon.svg",
    "src/favicon.ico": "favicon.ico",
    "src/favicon-192.png": "favicon-192.png",
    "src/favicon-512.png": "favicon-512.png",
    "src/apple-touch-icon.png": "apple-touch-icon.png",
    "src/site.webmanifest": "site.webmanifest",
  });

  eleventyConfig.addCollection("post", (api) =>
    api.getFilteredByGlob("src/blog/posts/*.md").filter((p) => !p.data.draft).sort((a, b) => b.date - a.date)
  );

  // "More news" on each post: up to n posts from the same destination, the ones
  // published closest before and after it, so older posts keep getting links.
  eleventyConfig.addFilter("morePosts", (posts, url, category, related, n = 4) => {
    const group = (c) => (String(c || "").match(/^(Walt Disney World|Disneyland|Disney Cruise Line|Universal Orlando)/) || [])[1] || "";
    const skip = new Set([url, ...(related || []).map((r) => r.url)]);
    const all = (posts || []).filter((p) => !skip.has(p.url));
    const mine = group(category);
    const same = mine ? all.filter((p) => group(p.data.category) === mine) : [];
    const pool = same.length >= 2 ? same : all;
    const i = (posts || []).findIndex((p) => p.url === url);
    const at = (p) => Math.abs((posts || []).indexOf(p) - i);
    return pool.slice().sort((a, b) => at(a) - at(b)).slice(0, n).sort((a, b) => b.date - a.date);
  });
  eleventyConfig.addFilter("byTier", (resorts, tier) => resorts.filter((r) => r.tier === tier));
  eleventyConfig.addFilter("byArea", (resorts, area, exceptSlug) => resorts.filter((r) => r.area === area && r.slug !== exceptSlug));
  eleventyConfig.addFilter("findTierByName", (tiers, name) => tiers.find((t) => t.name === name));
  eleventyConfig.addFilter("findResort", (resorts, slug) => resorts.find((r) => r.slug === slug));
  eleventyConfig.addFilter("readableDate", (d) =>
    new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })
  );
  eleventyConfig.addFilter("pageTitle", pageTitle);
  eleventyConfig.addFilter("metaDescription", metaDescription);
  eleventyConfig.addFilter("jsonLd", jsonLd);
  eleventyConfig.addFilter("plainText", plainText);
  eleventyConfig.addFilter("shareImage", shareImage);
  // The main page for a Walt Disney World resort: its Full Guide when it has one, else its Quick facts page.
  eleventyConfig.addFilter("resortLink", (r) => (r && r.fullGuide) || `/resorts/${r.slug}/`);
  eleventyConfig.addFilter("resortUrl", (slug) => `/resorts/${slug}/`);
  eleventyConfig.addFilter("isoDate", (d) => new Date(d).toISOString().slice(0, 10));
  eleventyConfig.addFilter("isSearchIndexed", isSearchIndexed);
  // News posts published in the last two calendar days (UTC) of this build,
  // for /sitemap-news.xml. Google News only reads articles from the last
  // 48 hours, so the list refreshes each time the site is rebuilt.
  eleventyConfig.addFilter("recentNews", (posts, days = 2) => {
    const today = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z");
    const cutoff = today.getTime() - days * 86400000;
    return (posts || []).filter((p) => p.data.isNews && !p.data.draft && new Date(p.date).getTime() >= cutoff);
  });

  eleventyConfig.on("eleventy.after", () => {
    execSync(`npx pagefind --site public --exclude-selectors "${PAGEFIND_EXCLUDE}"`, {
      stdio: "inherit",
    });
  });

  return {
    dir: { input: "src", output: "public", includes: "_includes", data: "_data" },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}

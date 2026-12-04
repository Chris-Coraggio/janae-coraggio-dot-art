/**
 * scripts/fetch-sanity.mjs
 *
 * Run before `jekyll build` to pull content from Sanity and write it to
 * _data/sanity/ as static JSON files that Jekyll can read at build time.
 *
 * Required env vars (set in Netlify → Site settings → Environment variables):
 *   SANITY_PROJECT_ID  — from sanity.io/manage
 *   SANITY_TOKEN       — a read-only API token from sanity.io/manage → API → Tokens
 *   SANITY_DATASET     — defaults to "production"
 */

import { createClient } from "@sanity/client";
import { toHTML } from "@portabletext/to-html";
import { writeFileSync, mkdirSync, existsSync, readFileSync } from "fs";

// Load local .env if present
if (existsSync(".env")) {
  const envContent = readFileSync(".env", "utf8");
  for (const line of envContent.split("\n")) {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (match) {
      const key = match[1];
      let value = match[2] || "";
      if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
      if (!process.env[key]) process.env[key] = value;
    }
  }
}

// Graceful no-op when credentials aren't present
if (!process.env.SANITY_PROJECT_ID) {
  console.log("⚠️  SANITY_PROJECT_ID not set — skipping Sanity fetch.");
  console.log("   Using existing _data/sanity/ files (or defaults if none exist).");
  process.exit(0);
}

const client = createClient({
  projectId: process.env.SANITY_PROJECT_ID,
  dataset: process.env.SANITY_DATASET || "production",
  token: process.env.SANITY_TOKEN,
  apiVersion: "2024-01-01",
  useCdn: false, // always fresh content at build time
});

/** Convert Portable Text blocks to an HTML string */
function portableToHtml(blocks) {
  if (!blocks || !blocks.length) return null;
  return toHTML(blocks, {
    components: {
      marks: {
        link: ({ children, value }) => {
          const target = value?.blank ? ' target="_blank" rel="noopener noreferrer"' : "";
          return `<a href="${value?.href}"${target}>${children}</a>`;
        },
      },
    },
  });
}

/** Convert YouTube watch / short link to standard embed URL */
function toYoutubeEmbedUrl(url) {
  if (!url) return null;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : url;
}

mkdirSync("_data/sanity", { recursive: true });

// ── Homepage Gallery ─────────────────────────────────────────────────────────
const gallery = await client.fetch(
  `*[_type == "homeGallery"][0]{
    images[]{
      caption,
      alt,
      "url": asset->url,
      "width": asset->metadata.dimensions.width,
      "height": asset->metadata.dimensions.height,
      "aspectRatio": asset->metadata.dimensions.aspectRatio
    }
  }`
);

const galleryOut = (gallery?.images || []).map((img) => ({
  caption: img.caption || "Artwork",
  alt: img.alt || img.caption || "Artwork",
  url: img.url,
  width: img.width,
  height: img.height,
  aspectRatio: img.aspectRatio,
}));

writeFileSync("_data/sanity/gallery.json", JSON.stringify(galleryOut, null, 2));
console.log(`✓ gallery: ${galleryOut.length} image(s)`);

// ── Books ────────────────────────────────────────────────────────────────────
const books = await client.fetch(
  `*[_type == "book"] | order(title asc) {
    "slug": slug.current,
    title,
    description,
    "coverImage": coverImage {
      caption,
      alt,
      "url": asset->url,
      "width": asset->metadata.dimensions.width,
      "height": asset->metadata.dimensions.height
    },
    images[]{
      alt,
      "url": asset->url,
      "width": asset->metadata.dimensions.width,
      "height": asset->metadata.dimensions.height
    }
  }`
);

const booksOut = books.map((book) => {
  const cover = book.coverImage?.url ? book.coverImage : book.images && book.images.length > 0 ? book.images[0] : null;

  const rawInterior = book.coverImage?.url ? book.images || [] : (book.images || []).slice(1);

  return {
    slug: book.slug,
    title: book.title,
    description_html: portableToHtml(book.description),
    coverImage: cover
      ? {
          caption: cover.caption || book.title,
          alt: cover.alt || cover.caption || book.title,
          url: cover.url,
          width: cover.width,
          height: cover.height,
        }
      : null,
    images: rawInterior.map((img) => ({
      alt: img.alt || book.title,
      url: img.url,
      width: img.width,
      height: img.height,
    })),
  };
});

writeFileSync("_data/sanity/books.json", JSON.stringify(booksOut, null, 2));
console.log(`✓ books: ${booksOut.length} document(s)`);

// ── Books Page (Catalog Heading & Title) ────────────────────────────────────
const booksPageDoc = await client.fetch(`*[_type == "booksPage"][0]{ title, navbar_enabled }`);
const booksPageOut = {
  title: booksPageDoc?.title || "Books",
  navbar_enabled: booksPageDoc?.navbar_enabled !== false,
};
writeFileSync("_data/sanity/booksPage.json", JSON.stringify(booksPageOut, null, 2));
console.log(`✓ booksPage: ${booksPageDoc ? "found" : "using fallback"}`);

// ── About page ───────────────────────────────────────────────────────────────
const about = await client.fetch(`*[_type == "aboutPage"][0]{ title, navbar_enabled, bio, features }`);

const aboutOut = about
  ? {
      title: about.title || "About",
      navbar_enabled: about.navbar_enabled !== false,
      bio_html: portableToHtml(about.bio),
      features_html: portableToHtml(about.features),
    }
  : { title: "About", navbar_enabled: true };

writeFileSync("_data/sanity/about.json", JSON.stringify(aboutOut, null, 2));
console.log(`✓ about: ${about ? "found" : "not yet in Sanity — using fallback"}`);

// ── Workshops page ───────────────────────────────────────────────────────────
const workshops = await client.fetch(
  `*[_type == "workshopsPage"][0]{
    title,
    navbar_enabled,
    headline,
    body,
    images[]{
      caption,
      alt,
      "url": asset->url,
      "width": asset->metadata.dimensions.width,
      "height": asset->metadata.dimensions.height
    }
  }`
);

const workshopsOut = workshops
  ? {
      title: workshops.title || "Workshops",
      navbar_enabled: workshops.navbar_enabled !== false,
      headline: workshops.headline ?? null,
      body_html: portableToHtml(workshops.body),
      images: (workshops.images || []).map((img) => ({
        caption: img.caption || "Workshop",
        alt: img.alt || img.caption || "Workshop",
        url: img.url,
        width: img.width,
        height: img.height,
      })),
    }
  : { title: "Workshops", navbar_enabled: true };

writeFileSync("_data/sanity/workshops.json", JSON.stringify(workshopsOut, null, 2));
console.log(`✓ workshops: ${workshops ? `${workshopsOut.images?.length || 0} image(s)` : "not yet in Sanity — using fallback"}`);

// ── Murals page ──────────────────────────────────────────────────────────────
const murals = await client.fetch(
  `*[_type == "muralsPage"][0]{
    title,
    navbar_enabled,
    headline,
    body,
    videos[]{
      title,
      url
    }
  }`
);

const muralsOut = murals
  ? {
      title: murals.title || "Murals",
      navbar_enabled: murals.navbar_enabled !== false,
      headline: murals.headline ?? null,
      body_html: portableToHtml(murals.body),
      videos: (murals.videos || []).map((v) => ({
        title: v.title || "Mural Video",
        url: v.url,
        embed_url: toYoutubeEmbedUrl(v.url),
      })),
    }
  : { title: "Murals", navbar_enabled: true };

writeFileSync("_data/sanity/murals.json", JSON.stringify(muralsOut, null, 2));
console.log(`✓ murals: ${murals ? `${muralsOut.videos?.length || 0} video(s)` : "not yet in Sanity — using fallback"}`);

// ── Contact page ────────────────────────────────────────────────────────────
const contact = await client.fetch(`*[_type == "contactPage"][0]{ title, navbar_enabled, body }`);

const contactOut = contact
  ? {
      title: contact.title || "Contact",
      navbar_enabled: contact.navbar_enabled !== false,
      body_html: portableToHtml(contact.body),
    }
  : { title: "Contact", navbar_enabled: true };

writeFileSync("_data/sanity/contact.json", JSON.stringify(contactOut, null, 2));
console.log(`✓ contact: ${contact ? "found" : "not yet in Sanity — using fallback"}`);

/** Normalize CSS font-size strings; bare numbers become px */
function normalizeCssSize(val) {
  if (val == null) return null;
  const trimmed = String(val).trim();
  if (!trimmed) return null;
  return /^\d+(\.\d+)?$/.test(trimmed) ? `${trimmed}px` : trimmed;
}

/** Trim optional string values, returning null if blank */
function normalizeText(val) {
  if (val == null) return null;
  const trimmed = String(val).trim();
  return trimmed || null;
}

// ── Site Settings (Header, Footer Logos & Navbar) ──────────────────────────
const settings = await client.fetch(
  `*[_type == "siteSettings"][0]{
    navbarFontColor,
    navbarActiveColor,
    navbarFontSize,
    navbarItems[]{
      pageKey,
      label,
      enabled
    },
    "headerLogoAnimated": headerLogoAnimated{
      alt,
      "url": asset->url,
      "width": asset->metadata.dimensions.width,
      "height": asset->metadata.dimensions.height,
      "aspectRatio": asset->metadata.dimensions.aspectRatio
    },
    "headerLogo": headerLogo{
      alt,
      "url": asset->url,
      "width": asset->metadata.dimensions.width,
      "height": asset->metadata.dimensions.height,
      "aspectRatio": asset->metadata.dimensions.aspectRatio
    },
    "footerLogo": footerLogo{
      alt,
      "url": asset->url,
      "width": asset->metadata.dimensions.width,
      "height": asset->metadata.dimensions.height,
      "aspectRatio": asset->metadata.dimensions.aspectRatio
    }
  }`
);

const settingsOut = {
  navbarFontColor: normalizeText(settings?.navbarFontColor),
  navbarActiveColor: normalizeText(settings?.navbarActiveColor),
  navbarFontSize: normalizeCssSize(settings?.navbarFontSize),
  navbarItems: Array.isArray(settings?.navbarItems)
    ? settings.navbarItems
        .filter((item) => item && item.pageKey)
        .map((item) => ({
          pageKey: item.pageKey,
          label: normalizeText(item.label),
          enabled: item.enabled !== false,
        }))
    : null,
  headerLogoAnimated: settings?.headerLogoAnimated?.url
    ? {
        url: settings.headerLogoAnimated.url,
        alt: settings.headerLogoAnimated.alt || "Janae Dueck Coraggio",
        width: settings.headerLogoAnimated.width,
        height: settings.headerLogoAnimated.height,
      }
    : null,
  headerLogo: settings?.headerLogo?.url
    ? {
        url: settings.headerLogo.url,
        alt: settings.headerLogo.alt || "Janae Dueck Coraggio",
        width: settings.headerLogo.width,
        height: settings.headerLogo.height,
      }
    : null,
  footerLogo: settings?.footerLogo?.url
    ? {
        url: settings.footerLogo.url,
        alt: settings.footerLogo.alt || "Janae Dueck Coraggio",
        width: settings.footerLogo.width,
        height: settings.footerLogo.height,
      }
    : null,
};

writeFileSync("_data/sanity/settings.json", JSON.stringify(settingsOut, null, 2));
console.log(`✓ siteSettings: ${settings ? "found" : "not yet in Sanity — using fallback"}`);

console.log("\n✅ Sanity fetch complete. Files written to _data/sanity/");

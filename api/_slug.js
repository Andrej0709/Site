// Link names: /<slug> (old links: /r/<slug>/). Lowercase letters, digits and dashes,
// 1–60 chars, no dash at either end. Old random ids (10 letters/digits) still match.
export const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,58}[a-z0-9])?$/;

// Top-level names the site itself uses; a new link can't take them.
// Keep in sync with the negative lookahead in vercel.json.
export const RESERVED = new Set(['admin', 'api', 'videos', 'sites', 'r', 'index', 'robots', 'sitemap', 'favicon']);
export const isFreeName = (s) => SLUG.test(s) && !RESERVED.has(s);

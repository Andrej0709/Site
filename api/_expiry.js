// Review links stop working LINK_DAYS after they're made (the admin can add more days).
// Their files are deleted GRACE_DAYS after that by the daily cleanup (api/cleanup.js),
// so there's a week to extend a link before anything is gone.
// Links made before expiry existed have no `expires` and never expire.
const DAY = 24 * 60 * 60 * 1000;
export const LINK_DAYS = 7;
export const GRACE_DAYS = 7;

export const expiresFrom = (from = Date.now()) => new Date(from + LINK_DAYS * DAY).toISOString();
export const isExpired = (meta, now = Date.now()) => !!meta.expires && Date.parse(meta.expires) <= now;
export const isDue = (meta, now = Date.now()) => !!meta.expires && Date.parse(meta.expires) + GRACE_DAYS * DAY <= now;
export const extend = (meta, now = Date.now()) => expiresFrom(Math.max(now, Date.parse(meta.expires || '') || now));

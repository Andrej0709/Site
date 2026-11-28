// Daily cron (vercel.json → crons): deletes the files of review links that expired
// more than GRACE_DAYS ago. If CRON_SECRET is set in Vercel, only Vercel's cron may call it;
// either way it can only remove links that are already past their deletion date.
import { list, del } from '@vercel/blob';
import { isDue } from './_expiry.js';
import { json } from './_auth.js';

export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get('authorization') !== `Bearer ${secret}`) return json({ error: 'Forbidden.' }, 403);

  const blobs = [];
  let cursor;
  do {
    const page = await list({ prefix: 'reviews/', cursor, limit: 1000 });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);

  const removed = [];
  for (const b of blobs.filter((x) => x.pathname.endsWith('/meta.json'))) {
    let meta;
    try { meta = await (await fetch(b.url, { cache: 'no-store' })).json(); } catch { continue; }
    if (!isDue(meta)) continue;
    const id = b.pathname.split('/')[1];
    const files = blobs.filter((x) => x.pathname.startsWith(`reviews/${id}/`));
    const views = await list({ prefix: `views/${id}/`, limit: 1000 }).then((r) => r.blobs).catch(() => []);
    files.push(...views);
    await del(files.map((x) => x.url));
    removed.push(id);
  }
  return json({ removed });
}

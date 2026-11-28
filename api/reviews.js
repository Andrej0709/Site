// Admin API for review links stored in Vercel Blob under reviews/<id>/.
//   GET            list all links (+ storage used, + who opened them: see api/view.js)
//   GET ?exists=   is this link name free?
//   POST {meta}    save the page data after the browser finished uploading
//   PATCH ?id=     add LINK_DAYS (7) to the link's expiry
//   DELETE ?id=    remove the link and its files
import { list, put, del, head } from '@vercel/blob';
import { isAdmin, json, unauthorized } from './_auth.js';
import { SLUG as ID, isFreeName } from './_slug.js';
import { expiresFrom, extend } from './_expiry.js';

async function taken(id) {
  try { await head(`reviews/${id}/meta.json`); return true; } catch { return false; }
}
const clean = (s, max) => String(s || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);

// views/<id>/<ms>_<session>_<stage>_<m|d>_<country>.txt → per link, one entry per visit (newest first).
async function viewsById() {
  const out = {};
  for (const b of await listAll('views/')) {
    const [, id, name = ''] = b.pathname.split('/');
    const [ms, sid, stage, dev, cc] = name.replace(/.txt$/, '').split('_');
    if (!sid || !stage) continue;
    const byId = (out[id] ||= {});
    const v = (byId[sid] ||= { at: Number(ms), dev, cc, stages: [] });
    v.at = Math.min(v.at, Number(ms));
    if (!v.stages.includes(stage)) v.stages.push(stage);
  }
  for (const id in out) out[id] = Object.values(out[id]).sort((a, b) => b.at - a.at);
  return out;
}

async function listAll(prefix) {
  const blobs = [];
  let cursor;
  do {
    const page = await list({ prefix, cursor, limit: 1000 });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return blobs;
}

export async function GET(request) {
  if (!isAdmin(request)) return unauthorized();
  const want = new URL(request.url).searchParams.get('exists');
  if (want !== null) {
    const valid = isFreeName(want);
    return json({ valid, exists: valid && (await taken(want)) });
  }
  let blobs;
  try { blobs = await listAll('reviews/'); } catch (e) {
    const missing = !process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID;
    return json({ error: missing ? 'Blob storage is not connected to this project yet.' : e.message }, 500);
  }
  const used = blobs.reduce((n, b) => n + b.size, 0);
  const metas = await Promise.all(
    blobs.filter((b) => b.pathname.endsWith('/meta.json')).map(async (b) => {
      try { return await (await fetch(b.url, { cache: 'no-store' })).json(); } catch { return null; }
    })
  );
  const items = metas.filter(Boolean).sort((a, b) => String(b.created).localeCompare(String(a.created)));
  const views = await viewsById().catch(() => ({}));
  for (const m of items) m.views = views[m.id] || [];
  return json({ items, used });
}

export async function POST(request) {
  if (!isAdmin(request)) return unauthorized();
  let m;
  try { m = await request.json(); } catch { return json({ error: 'Bad request.' }, 400); }
  if (!isFreeName(m.id || '')) return json({ error: 'Bad id.' }, 400);
  if (await taken(m.id)) return json({ error: 'That link name is already taken.' }, 409);

  // Only accept files that were uploaded into this link's own folder.
  let video, poster = null;
  try {
    video = await head(m.video);
    if (!video.pathname.startsWith(`reviews/${m.id}/`)) throw new Error();
    if (m.poster) {
      poster = await head(m.poster);
      if (!poster.pathname.startsWith(`reviews/${m.id}/`)) throw new Error();
    }
  } catch {
    return json({ error: 'Uploaded file not found.' }, 400);
  }

  const meta = {
    id: m.id,
    title: clean(m.title, 140) || 'Video',
    client: clean(m.client, 80),
    lang: m.lang === 'sr' ? 'sr' : 'en',
    // demo: watch only. final: the client gets a full-quality download button.
    kind: m.kind === 'final' ? 'final' : 'demo',
    created: new Date().toISOString(),
    expires: expiresFrom(),
    w: Math.round(Number(m.w)) || 1920,
    h: Math.round(Number(m.h)) || 1080,
    duration: Number(m.duration) || 0,
    bytes: video.size,
    video: video.url,
    download: video.downloadUrl,
    poster: poster ? poster.url : '',
    fileName: clean(m.fileName, 120) || 'video.mp4',
  };
  await put(`reviews/${m.id}/meta.json`, JSON.stringify(meta), {
    access: 'public', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: false, cacheControlMaxAge: 60,
  });
  return json(meta);
}

export async function DELETE(request) {
  if (!isAdmin(request)) return unauthorized();
  const id = new URL(request.url).searchParams.get('id') || '';
  if (!ID.test(id)) return json({ error: 'Bad id.' }, 400);
  const blobs = [...(await listAll(`reviews/${id}/`)), ...(await listAll(`views/${id}/`))];
  if (blobs.length) await del(blobs.map((b) => b.url));
  return json({ removed: blobs.length });
}

export async function PATCH(request) {
  if (!isAdmin(request)) return unauthorized();
  const id = new URL(request.url).searchParams.get('id') || '';
  if (!ID.test(id)) return json({ error: 'Bad id.' }, 400);
  let meta;
  try {
    const blob = await head(`reviews/${id}/meta.json`);
    meta = await (await fetch(blob.url, { cache: 'no-store' })).json();
  } catch {
    return json({ error: 'Link not found.' }, 404);
  }
  meta.expires = extend(meta);
  await put(`reviews/${id}/meta.json`, JSON.stringify(meta), {
    access: 'public', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 60,
  });
  return json(meta);
}

// Silent view tracking for review links. The review page sends a beacon when it's
// opened and when the video is started / half watched / finished / downloaded.
// Each event is an empty blob whose name holds everything the admin needs:
//   views/<id>/<ms>_<session>_<stage>_<m|d>_<country>.txt
// so the admin reads them with a single list() and no downloads.
// Visits by a signed-in admin are not recorded. The client never sees any of this.
import { head, put } from '@vercel/blob';
import { SLUG } from './_slug.js';
import { isAdmin } from './_auth.js';

const STAGES = new Set(['open', 'play', 'half', 'end', 'download']);
const done = () => new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });

export async function POST(request) {
  let body;
  try { body = JSON.parse(await request.text()); } catch { return done(); }
  const { id, sid, stage } = body || {};
  if (!SLUG.test(id || '') || !/^[a-z0-9]{6,16}$/.test(sid || '') || !STAGES.has(stage)) return done();
  try { if (isAdmin(request)) return done(); } catch {}

  const ua = request.headers.get('user-agent') || '';
  if (/bot|crawl|spider|preview|facebookexternalhit|headless/i.test(ua)) return done();
  const dev = /Mobi|Android|iPhone|iPad/i.test(ua) ? 'm' : 'd';
  const cc = (request.headers.get('x-vercel-ip-country') || '').toUpperCase();

  try {
    await head(`reviews/${id}/meta.json`); // only for links that exist
    await put(`views/${id}/${Date.now()}_${sid}_${stage}_${dev}_${/^[A-Z]{2}$/.test(cc) ? cc : 'XX'}.txt`, '1', {
      access: 'public', contentType: 'text/plain', addRandomSuffix: false,
    });
  } catch {}
  return done();
}

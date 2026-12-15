// Apple Pay on the deposit form: Square's domain verification file, served byte for byte at the well-known path.
const APPLE_PAY_PATH = '/.well-known/apple-developer-merchantid-domain-association';

const RESERVA = '/f/yoly-brow-studio/reserva';
const OWN_HOST = /(^|\.)yolybrowstudio\.com$/i;

// iPhone Safari only plays <video> when byte ranges get a 206 answer; Workers assets return the whole file.
async function withRange(res, range) {
  const headers = new Headers(res.headers);
  headers.set('accept-ranges', 'bytes');
  const m = /^bytes=(\d*)-(\d*)$/.exec((range || '').trim());
  if (!m || (m[1] === '' && m[2] === '')) return new Response(res.body, { status: 200, headers });
  const buf = await res.arrayBuffer();
  const size = buf.byteLength;
  let start, end;
  if (m[1] === '') { start = Math.max(0, size - Number(m[2])); end = size - 1; }
  else { start = Number(m[1]); end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1); }
  if (start >= size || start > end) {
    headers.set('content-range', `bytes */${size}`);
    headers.delete('content-length');
    return new Response(null, { status: 416, headers });
  }
  headers.set('content-range', `bytes ${start}-${end}/${size}`);
  headers.set('content-length', String(end - start + 1));
  return new Response(buf.slice(start, end + 1), { status: 206, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === APPLE_PAY_PATH) {
      const file = await env.ASSETS.fetch(new Request(new URL('/apple-pay/apple-developer-merchantid-domain-association', url.origin)));
      if (file.status !== 200) return new Response('Not found', { status: 404 });
      return new Response(file.body, { status: 200, headers: { 'content-type': 'application/octet-stream', 'cache-control': 'public, max-age=300' } });
    }

    if (path === RESERVA || path.startsWith(RESERVA + '/')) {
      // A cancelled checkout that returns to this domain goes back to the promo page.
      if ((path === RESERVA || path === RESERVA + '/') && url.searchParams.get('cancelado') === '1') {
        const lang = (url.searchParams.get('lang') || '').toLowerCase();
        const dest = new URL(lang === 'en' ? '/promo/en/' : '/promo/', url.origin);
        dest.searchParams.set('cancelado', '1');
        return Response.redirect(dest.toString(), 302);
      }
      // Anything else under it is the Agenda Llena app (booking page, thank-you screen): leave it as it was.
      if (OWN_HOST.test(url.hostname)) return fetch(request);
    }

    // Preserve UTMs / fbclid when normalizing /promo -> /promo/
    if (path === '/promo') {
      const dest = new URL('/promo/', url);
      dest.search = url.search;
      return Response.redirect(dest.toString(), 301);
    }
    if (path === '/promo/en') {
      const dest = new URL('/promo/en/', url);
      dest.search = url.search;
      return Response.redirect(dest.toString(), 301);
    }

    if (path.startsWith('/promo/')) {
      const assetPath = path.slice('/promo'.length) || '/';
      // Serve exact asset paths; do not SPA-fallback to index (breaks /en/).
      const assetUrl = new URL(assetPath, 'https://assets.local');
      assetUrl.search = url.search;
      const res = await env.ASSETS.fetch(new Request(assetUrl.toString(), request));
      if (res.status === 200 && assetPath.endsWith('.mp4')) return withRange(res, request.headers.get('range'));
      // The assets layer adds the trailing slash itself (/graba -> /graba/): keep /promo in front.
      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get('location');
        if (loc) {
          const to = new URL(loc, 'https://assets.local');
          if (to.origin === 'https://assets.local') {
            const dest = new URL('/promo' + to.pathname, url.origin);
            dest.search = url.search;
            return Response.redirect(dest.toString(), 301);
          }
        }
      }
      if (res.status !== 404) return res;
      if (!assetPath.endsWith('/')) {
        const withSlash = new URL(path + '/' + url.search, url.origin);
        return Response.redirect(withSlash.toString(), 301);
      }
      return new Response('Not found', { status: 404 });
    }

    // workers.dev / pages.dev root
    return env.ASSETS.fetch(request);
  },
};

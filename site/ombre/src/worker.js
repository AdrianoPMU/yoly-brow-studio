const RESERVA = '/f/yoly-brow-studio/reserva';
const OWN_HOST = /(^|\.)yolybrowstudio\.com$/i;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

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

import { defineMiddleware } from 'astro:middleware';
import { hasSession } from './lib/auth';

const OPEN = new Set(['/painel/login', '/painel/api/login']);

// Protege tudo sob /painel: exige sessão e, em escritas, a mesma origem.
export const onRequest = defineMiddleware(async (ctx, next) => {
  const { pathname } = ctx.url;
  ctx.locals.admin = false;
  if (!pathname.startsWith('/painel')) return next();

  const isApi = pathname.startsWith('/painel/api/');
  if (ctx.request.method !== 'GET' && ctx.request.method !== 'HEAD') {
    if (ctx.request.headers.get('origin') !== ctx.url.origin) {
      return new Response('Origem inválida.', { status: 403 });
    }
  }

  ctx.locals.admin = await hasSession(ctx.cookies);
  if (!ctx.locals.admin && !OPEN.has(pathname)) {
    return isApi ? Response.json({ error: 'Sessão expirada.' }, { status: 401 }) : ctx.redirect('/painel/login');
  }

  const response = await next();
  response.headers.set('Cache-Control', 'no-store');
  response.headers.set('X-Robots-Tag', 'noindex');
  return response;
});

import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

// Entrega as fotos guardadas no R2. As chaves são aleatórias e nunca mudam, então o cache é permanente.
export const GET: APIRoute = async ({ params, request }) => {
  const key = params.key ?? '';
  if (!/^[a-z]+\/[a-f0-9]{32}(-t)?\.(webp|jpg)$/.test(key)) return new Response('Não encontrado.', { status: 404 });

  const object = await env.MEDIA.get(key);
  if (!object) return new Response('Não encontrado.', { status: 404 });
  if (request.headers.get('if-none-match') === object.httpEtag) {
    await object.body.cancel();
    return new Response(null, { status: 304 });
  }

  return new Response(object.body, {
    headers: {
      'Content-Type': object.httpMetadata?.contentType ?? 'application/octet-stream',
      'Cache-Control': 'public, max-age=31536000, immutable',
      ETag: object.httpEtag,
      'X-Content-Type-Options': 'nosniff',
    },
  });
};

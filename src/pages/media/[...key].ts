import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

const TYPES = { webp: 'image/webp', jpg: 'image/jpeg' } as const;

// Entrega as fotos guardadas no KV. As chaves são aleatórias e nunca mudam, então o cache é permanente.
export const GET: APIRoute = async ({ params, request }) => {
  const key = params.key ?? '';
  const match = /^[a-z]+\/[a-f0-9]{32}(-t)?\.(webp|jpg)$/.exec(key);
  if (!match) return new Response('Não encontrado.', { status: 404 });

  const etag = `"${key}"`;
  if (request.headers.get('if-none-match') === etag) return new Response(null, { status: 304 });

  const body = await env.MEDIA.get(key, 'stream');
  if (!body) return new Response('Não encontrado.', { status: 404 });

  return new Response(body, {
    headers: {
      'Content-Type': TYPES[match[2] as keyof typeof TYPES],
      'Cache-Control': 'public, max-age=31536000, immutable',
      ETag: etag,
      'X-Content-Type-Options': 'nosniff',
    },
  });
};

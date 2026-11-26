import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { insertPhoto } from '../../../lib/photos';
import { getService } from '../../../lib/site';

const MAX_FULL = 5 * 1024 * 1024;
const MAX_THUMB = 1024 * 1024;

/** Identifica o tipo real pelo conteúdo do arquivo (não pelo nome nem pelo tipo informado). */
function sniff(bytes: Uint8Array) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: 'jpg', type: 'image/jpeg' } as const;
  const tag = (o: number) => String.fromCharCode(...bytes.subarray(o, o + 4));
  if (bytes.length > 12 && tag(0) === 'RIFF' && tag(8) === 'WEBP') return { ext: 'webp', type: 'image/webp' } as const;
  return null;
}

const error = (message: string, status = 400) => Response.json({ error: message }, { status });

export const POST: APIRoute = async ({ request, locals }) => {
  if (!locals.admin) return error('Sessão expirada.', 401);

  const form = await request.formData();
  const service = getService(String(form.get('service') ?? ''));
  const full = form.get('full');
  const thumb = form.get('thumb');
  const width = Number(form.get('width'));
  const height = Number(form.get('height'));

  if (!service) return error('Serviço inválido.');
  if (!(full instanceof File) || !(thumb instanceof File)) return error('Arquivo ausente.');
  if (full.size === 0 || full.size > MAX_FULL || thumb.size === 0 || thumb.size > MAX_THUMB) return error('Arquivo grande demais.', 413);
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || width > 6000 || height > 6000) {
    return error('Dimensões inválidas.');
  }

  const fullBytes = new Uint8Array(await full.arrayBuffer());
  const thumbBytes = new Uint8Array(await thumb.arrayBuffer());
  const fullKind = sniff(fullBytes);
  const thumbKind = sniff(thumbBytes);
  if (!fullKind || !thumbKind) return error('Formato de imagem não suportado.', 415);

  const id = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const fullKey = `${service.slug}/${id}.${fullKind.ext}`;
  const thumbKey = `${service.slug}/${id}-t.${thumbKind.ext}`;

  await Promise.all([
    env.MEDIA.put(fullKey, fullBytes, { httpMetadata: { contentType: fullKind.type } }),
    env.MEDIA.put(thumbKey, thumbBytes, { httpMetadata: { contentType: thumbKind.type } }),
  ]);
  try {
    await insertPhoto({ service: service.slug, full_key: fullKey, thumb_key: thumbKey, width, height });
  } catch (e) {
    await env.MEDIA.delete([fullKey, thumbKey]);
    throw e;
  }
  return Response.json({ ok: true });
};

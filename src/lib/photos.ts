import { env } from 'cloudflare:workers';
import type { ServiceSlug } from './site';

export interface Photo {
  id: number;
  service: ServiceSlug;
  full_key: string;
  thumb_key: string;
  width: number;
  height: number;
  alt: string;
  position: number;
  published: number;
  featured: number;
  created_at: number;
}

export const mediaUrl = (key: string) => `/media/${key}`;

/** Fotos de um serviço, mais novas/altas primeiro. O site público só recebe as publicadas. */
export async function listPhotos(service: ServiceSlug, opts: { includeHidden?: boolean } = {}) {
  const where = opts.includeHidden ? '' : 'AND published = 1';
  const { results } = await env.DB.prepare(
    `SELECT * FROM photos WHERE service = ? ${where} ORDER BY position DESC`,
  )
    .bind(service)
    .all<Photo>();
  return results;
}

export async function listFeatured(limit = 12) {
  const { results } = await env.DB.prepare(
    'SELECT * FROM photos WHERE published = 1 AND featured = 1 ORDER BY created_at DESC LIMIT ?',
  )
    .bind(limit)
    .all<Photo>();
  return results;
}

/** Capa de cada serviço: a primeira foto publicada na ordem do painel. */
export async function listCovers() {
  const { results } = await env.DB.prepare(
    `SELECT p.* FROM photos p
     WHERE p.published = 1 AND p.position = (
       SELECT MAX(position) FROM photos WHERE service = p.service AND published = 1
     )`,
  ).all<Photo>();
  return new Map(results.map((p) => [p.service, p]));
}

export async function getPhoto(id: number) {
  return env.DB.prepare('SELECT * FROM photos WHERE id = ?').bind(id).first<Photo>();
}

export async function insertPhoto(p: Pick<Photo, 'service' | 'full_key' | 'thumb_key' | 'width' | 'height'>) {
  await env.DB.prepare(
    `INSERT INTO photos (service, full_key, thumb_key, width, height, position, created_at)
     VALUES (?1, ?2, ?3, ?4, ?5, (SELECT COALESCE(MAX(position), 0) + 1 FROM photos WHERE service = ?1), ?6)`,
  )
    .bind(p.service, p.full_key, p.thumb_key, p.width, p.height, Date.now())
    .run();
}

/** Troca a foto de lugar com a vizinha. "up" = aparece antes no site. */
export async function movePhoto(photo: Photo, direction: 'up' | 'down') {
  const neighbor = await env.DB.prepare(
    direction === 'up'
      ? 'SELECT id, position FROM photos WHERE service = ? AND position > ? ORDER BY position ASC LIMIT 1'
      : 'SELECT id, position FROM photos WHERE service = ? AND position < ? ORDER BY position DESC LIMIT 1',
  )
    .bind(photo.service, photo.position)
    .first<{ id: number; position: number }>();
  if (!neighbor) return;
  const update = env.DB.prepare('UPDATE photos SET position = ? WHERE id = ?');
  await env.DB.batch([update.bind(neighbor.position, photo.id), update.bind(photo.position, neighbor.id)]);
}

export async function updatePhoto(id: number, field: 'published' | 'featured', value: boolean) {
  await env.DB.prepare(`UPDATE photos SET ${field} = ? WHERE id = ?`).bind(value ? 1 : 0, id).run();
}

export async function updateAlt(id: number, alt: string) {
  await env.DB.prepare('UPDATE photos SET alt = ? WHERE id = ?').bind(alt.trim().slice(0, 200), id).run();
}

export async function deletePhoto(photo: Photo) {
  await env.DB.prepare('DELETE FROM photos WHERE id = ?').bind(photo.id).run();
  await Promise.all([env.MEDIA.delete(photo.full_key), env.MEDIA.delete(photo.thumb_key)]);
}

import type { APIRoute } from 'astro';
import { deletePhoto, getPhoto, movePhoto, updateAlt, updatePhoto } from '../../../lib/photos';

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  if (!locals.admin) return redirect('/painel/login', 303);

  const form = await request.formData();
  const id = Number(form.get('id'));
  const photo = Number.isInteger(id) ? await getPhoto(id) : null;
  if (!photo) return redirect('/painel', 303);

  switch (String(form.get('action'))) {
    case 'up':
    case 'down':
      await movePhoto(photo, form.get('action') as 'up' | 'down');
      break;
    case 'toggle':
      await updatePhoto(photo.id, 'published', !photo.published);
      break;
    case 'feature':
      await updatePhoto(photo.id, 'featured', !photo.featured);
      break;
    case 'alt':
      await updateAlt(photo.id, String(form.get('alt') ?? ''));
      break;
    case 'delete':
      await deletePhoto(photo);
      break;
  }
  return redirect(`/painel?servico=${photo.service}#foto-${photo.id}`, 303);
};

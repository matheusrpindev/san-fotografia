import type { APIRoute } from 'astro';
import { createSession, isRateLimited, recordFailedAttempt, verifyPassword } from '../../../lib/auth';

export const POST: APIRoute = async ({ request, cookies, redirect, clientAddress, url }) => {
  const form = await request.formData();
  const password = String(form.get('senha') ?? '');

  if (await isRateLimited(clientAddress)) return redirect('/painel/login?erro=limite', 303);
  if (!password || password.length > 200 || !(await verifyPassword(password))) {
    await recordFailedAttempt(clientAddress);
    return redirect('/painel/login?erro=senha', 303);
  }

  await createSession(cookies, url.protocol === 'https:');
  return redirect('/painel', 303);
};

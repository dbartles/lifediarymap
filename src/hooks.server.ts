import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';

const PUBLIC_PATHS = ['/login', '/api/health'];

export const handle: Handle = async ({ event, resolve }) => {
  const { pathname } = event.url;

  // Allow public paths without auth
  if (PUBLIC_PATHS.some(p => pathname.startsWith(p))) {
    return resolve(event);
  }

  const session = event.cookies.get('ldm_session');
  const secret = env.SESSION_SECRET ?? 'dev-secret-change-me';
  const password = env.DIARY_PASSWORD;

  // If no password is set (dev mode), allow all
  if (!password) {
    return resolve(event);
  }

  if (!session || session !== secret) {
    throw redirect(303, '/login');
  }

  return resolve(event);
};

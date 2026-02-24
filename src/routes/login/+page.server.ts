import { fail, redirect } from '@sveltejs/kit';
import type { Actions } from './$types';
import { env } from '$env/dynamic/private';

export const actions: Actions = {
  default: async ({ request, cookies }) => {
    const data = await request.formData();
    const password = data.get('password') as string;

    const expected = env.DIARY_PASSWORD;
    if (!expected) {
      return fail(500, { error: 'DIARY_PASSWORD not configured' });
    }

    if (password !== expected) {
      return fail(401, { error: 'Invalid password' });
    }

    const secret = env.SESSION_SECRET ?? 'dev-secret-change-me';
    cookies.set('ldm_session', secret, {
      httpOnly: true,
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 * 30, // 30 days
      path: '/',
    });

    throw redirect(303, '/');
  },
};

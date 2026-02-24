import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getRouteStats } from '$lib/server/queries';

export const GET: RequestHandler = async () => {
  const stats = getRouteStats.get()!;
  return json(stats);
};

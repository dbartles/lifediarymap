import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import db from '$lib/server/db';
import { getStats } from '$lib/server/queries';
import { statSync } from 'fs';
import { env } from '$env/dynamic/private';

export const GET: RequestHandler = async () => {
  const stats = getStats.get()!;

  let dbSizeMb = 0;
  try {
    const dbPath = env.DB_PATH ?? './data/diary.db';
    const stat = statSync(dbPath);
    dbSizeMb = Math.round((stat.size / 1024 / 1024) * 100) / 100;
  } catch {
    // ignore
  }

  return json({
    total: stats.total,
    pending: stats.pending,
    generated: stats.generated,
    manual: stats.manual,
    dbSizeMb,
    version: '0.1.0',
  });
};

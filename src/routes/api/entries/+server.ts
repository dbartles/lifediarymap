import { json } from '@sveltejs/kit';
import { v4 as uuidv4 } from 'uuid';
import type { RequestHandler } from './$types';
import { getAllEntries, insertEntry } from '$lib/server/queries';
import { generateRoute } from '$lib/server/routing';
import type { Entry, TravelMode, CategoryKey, DatePrecision } from '$lib/types';

export const GET: RequestHandler = async ({ locals }) => {
  const entries = getAllEntries.all();
  return json(entries);
};

export const POST: RequestHandler = async ({ request, locals }) => {
  const body = await request.json();

  const id = uuidv4();
  const isTrip = body.type === 'trip' && body.dest_lat && body.dest_lon;

  const entry: Partial<Entry> = {
    id,
    type: body.type ?? 'point',
    title: body.title ?? 'Untitled',
    description: body.description ?? null,
    category: (body.category ?? 'other') as CategoryKey,
    date_start: body.date_start,
    date_end: body.date_end ?? null,
    date_precision: (body.date_precision ?? 'day') as DatePrecision,
    location_name: body.location_name ?? null,
    lat: body.lat ?? null,
    lon: body.lon ?? null,
    dest_name: body.dest_name ?? null,
    dest_lat: body.dest_lat ?? null,
    dest_lon: body.dest_lon ?? null,
    travel_mode: (body.travel_mode ?? 'none') as TravelMode,
    route_geometry: null,
    route_status: isTrip ? 'pending' : 'generated',
    companions: body.companions ?? '',
    image_paths: '[]',
    display_order: body.display_order ?? 0,
  };

  // Generate route immediately for trips with coords
  if (isTrip && entry.lat && entry.lon) {
    try {
      const route = await generateRoute(entry as Entry);
      if (route) {
        entry.route_geometry = JSON.stringify(route);
        entry.route_status = 'generated';
      }
    } catch {
      // leave as pending — batch generate will handle it
    }
  }

  insertEntry.run(entry);

  return json(entry, { status: 201 });
};

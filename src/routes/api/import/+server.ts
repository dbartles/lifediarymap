import { json } from '@sveltejs/kit';
import { v4 as uuidv4 } from 'uuid';
import type { RequestHandler } from './$types';
import db from '$lib/server/db';
import { geocode } from '$lib/server/geocoder';
import { generateRoute } from '$lib/server/routing';
import { CATEGORIES } from '$lib/categories';
import type { Entry, ImportRow, CategoryKey, TravelMode } from '$lib/types';

const VALID_CATEGORIES = Object.keys(CATEGORIES) as CategoryKey[];
const VALID_TRAVEL_MODES: TravelMode[] = ['none','flight','drive','walk','hike','camping','boat','work_trip','road_trip'];

function normalizeCategory(cat: string | undefined): CategoryKey {
  if (cat && VALID_CATEGORIES.includes(cat as CategoryKey)) {
    return cat as CategoryKey;
  }
  return 'other';
}

function normalizeTravelMode(mode: string | undefined): TravelMode {
  if (mode && VALID_TRAVEL_MODES.includes(mode as TravelMode)) {
    return mode as TravelMode;
  }
  return 'none';
}

export const POST: RequestHandler = async ({ request }) => {
  const body = await request.json();
  const rows: ImportRow[] = body.rows ?? [];

  if (!Array.isArray(rows) || rows.length === 0) {
    return json({ error: 'No rows provided' }, { status: 400 });
  }

  const results: Array<{ title: string; status: string; error?: string }> = [];
  const insertStmt = db.prepare(`
    INSERT INTO entries (
      id, type, title, description, category,
      date_start, date_end, date_precision,
      location_name, lat, lon,
      dest_name, dest_lat, dest_lon,
      travel_mode, route_geometry, route_status,
      companions, image_paths, display_order
    ) VALUES (
      @id, @type, @title, @description, @category,
      @date_start, @date_end, @date_precision,
      @location_name, @lat, @lon,
      @dest_name, @dest_lat, @dest_lon,
      @travel_mode, @route_geometry, @route_status,
      @companions, @image_paths, @display_order
    )
  `);

  for (const row of rows) {
    try {
      if (!row.title || !row.date_start) {
        results.push({ title: row.title ?? '?', status: 'error', error: 'Missing title or date_start' });
        continue;
      }

      const category = normalizeCategory(row.category);
      const travelMode = normalizeTravelMode(row.travel_mode);
      const isTrip = row.type === 'trip';

      // Geocode origin
      let lat: number | null = null;
      let lon: number | null = null;
      if (row.location_name) {
        const geo = await geocode(row.location_name);
        if (geo) { lat = geo.lat; lon = geo.lon; }
      }

      // Geocode destination for trips
      let destLat: number | null = null;
      let destLon: number | null = null;
      if (isTrip && row.dest_name) {
        const geo = await geocode(row.dest_name);
        if (geo) { destLat = geo.lat; destLon = geo.lon; }
      }

      const entry: Entry = {
        id: uuidv4(),
        type: isTrip ? 'trip' : 'point',
        title: row.title,
        description: row.description ?? null,
        category,
        date_start: row.date_start,
        date_end: row.date_end ?? null,
        date_precision: 'day',
        location_name: row.location_name ?? null,
        lat,
        lon,
        dest_name: row.dest_name ?? null,
        dest_lat: destLat,
        dest_lon: destLon,
        travel_mode: travelMode,
        route_geometry: null,
        route_status: 'pending',
        companions: row.companions ?? '',
        image_paths: '[]',
        display_order: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      // Generate route if trip with coords
      if (isTrip && lat && lon && destLat && destLon) {
        try {
          const route = await generateRoute(entry);
          if (route) {
            entry.route_geometry = JSON.stringify(route);
            entry.route_status = 'generated';
          }
        } catch {
          // leave as pending
        }
      } else if (!isTrip) {
        entry.route_status = 'generated'; // point events need no route
      }

      insertStmt.run(entry);
      results.push({ title: row.title, status: 'imported' });
    } catch (e: unknown) {
      results.push({
        title: row.title ?? '?',
        status: 'error',
        error: e instanceof Error ? e.message : String(e),
      });
    }
  }

  const imported = results.filter(r => r.status === 'imported').length;
  const errors = results.filter(r => r.status === 'error').length;
  return json({ imported, errors, results });
};

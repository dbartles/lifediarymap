import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getEntryById, updateEntry, deleteEntry, updateRouteGeometry } from '$lib/server/queries';
import { generateRoute } from '$lib/server/routing';
import type { Entry } from '$lib/types';

export const GET: RequestHandler = async ({ params }) => {
  const entry = getEntryById.get(params.id);
  if (!entry) throw error(404, 'Entry not found');
  return json(entry);
};

export const PATCH: RequestHandler = async ({ params, request }) => {
  const existing = getEntryById.get(params.id);
  if (!existing) throw error(404, 'Entry not found');

  const body = await request.json();

  // Detect if coords or travel_mode changed — reset route if so
  const coordsChanged =
    body.lat !== undefined && body.lat !== existing.lat ||
    body.lon !== undefined && body.lon !== existing.lon ||
    body.dest_lat !== undefined && body.dest_lat !== existing.dest_lat ||
    body.dest_lon !== undefined && body.dest_lon !== existing.dest_lon;
  const modeChanged = body.travel_mode !== undefined && body.travel_mode !== existing.travel_mode;

  const updated: Entry = {
    ...existing,
    ...body,
    id: params.id,
  };

  // Only reset route if not manually edited (manual routes are protected)
  if ((coordsChanged || modeChanged) && existing.route_status !== 'manual') {
    updated.route_geometry = null;
    updated.route_status = 'pending';

    // Try immediate regen
    const isTrip = updated.type === 'trip' && updated.dest_lat && updated.dest_lon;
    if (isTrip && updated.lat && updated.lon) {
      try {
        const route = await generateRoute(updated);
        if (route) {
          updated.route_geometry = JSON.stringify(route);
          updated.route_status = 'generated';
        }
      } catch {
        // leave as pending
      }
    }
  }

  updateEntry.run(updated);
  return json(updated);
};

export const DELETE: RequestHandler = async ({ params }) => {
  const existing = getEntryById.get(params.id);
  if (!existing) throw error(404, 'Entry not found');
  deleteEntry.run(params.id);
  return json({ ok: true });
};

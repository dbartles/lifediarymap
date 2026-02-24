import type { RequestHandler } from './$types';
import { getAllEntries } from '$lib/server/queries';
import type { Entry } from '$lib/types';

export const GET: RequestHandler = async () => {
  const entries: Entry[] = getAllEntries.all();

  const features = entries.map((entry) => {
    let geometry: unknown;

    if (entry.route_geometry) {
      geometry = JSON.parse(entry.route_geometry);
    } else if (entry.lat !== null && entry.lon !== null) {
      geometry = { type: 'Point', coordinates: [entry.lon, entry.lat] };
    } else {
      geometry = null;
    }

    return {
      type: 'Feature',
      id: entry.id,
      geometry,
      properties: {
        id: entry.id,
        title: entry.title,
        date_start: entry.date_start,
        date_end: entry.date_end,
        category: entry.category,
        travel_mode: entry.travel_mode,
        route_status: entry.route_status,
        location_name: entry.location_name,
        dest_name: entry.dest_name,
        description: entry.description,
      },
    };
  });

  const geojson = { type: 'FeatureCollection', features };

  return new Response(JSON.stringify(geojson, null, 2), {
    headers: {
      'Content-Type': 'application/geo+json',
      'Content-Disposition': 'attachment; filename="lifediary-routes.geojson"',
    },
  });
};

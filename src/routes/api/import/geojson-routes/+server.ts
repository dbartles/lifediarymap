import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import db from '$lib/server/db';

export const POST: RequestHandler = async ({ request }) => {
  const body = await request.json();
  const geojson = typeof body.geojson === 'string' ? JSON.parse(body.geojson) : body.geojson;

  if (!geojson || geojson.type !== 'FeatureCollection' || !Array.isArray(geojson.features)) {
    return json({ error: 'Invalid GeoJSON FeatureCollection' }, { status: 400 });
  }

  const stmt = db.prepare(`
    UPDATE entries
    SET route_geometry = ?, route_status = 'manual'
    WHERE id = ?
  `);

  let updated = 0;
  let skipped = 0;

  for (const feature of geojson.features) {
    const id = feature.properties?.id ?? feature.id;
    if (!id) { skipped++; continue; }

    const geomType = feature.geometry?.type;
    if (geomType === 'LineString' || geomType === 'MultiLineString') {
      stmt.run(JSON.stringify(feature.geometry), id);
      updated++;
    } else {
      skipped++;
    }
  }

  return json({ updated, skipped });
};

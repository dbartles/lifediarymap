import { env } from '$env/dynamic/private';
import type { Entry, GeoJSONLineString } from '$lib/types';

// Geodesic arc using quadratic bezier approximation
function geodesicArc(
  from: [number, number],
  to: [number, number]
): GeoJSONLineString {
  const steps = 64;
  const coords: [number, number][] = [];

  const lat1 = (from[0] * Math.PI) / 180;
  const lon1 = (from[1] * Math.PI) / 180;
  const lat2 = (to[0] * Math.PI) / 180;
  const lon2 = (to[1] * Math.PI) / 180;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;

    // Spherical linear interpolation (slerp)
    const d = Math.acos(
      Math.sin(lat1) * Math.sin(lat2) +
      Math.cos(lat1) * Math.cos(lat2) * Math.cos(lon2 - lon1)
    );

    if (d === 0) {
      coords.push([from[1], from[0]]);
      continue;
    }

    const a = Math.sin((1 - t) * d) / Math.sin(d);
    const b = Math.sin(t * d) / Math.sin(d);

    const x = a * Math.cos(lat1) * Math.cos(lon1) + b * Math.cos(lat2) * Math.cos(lon2);
    const y = a * Math.cos(lat1) * Math.sin(lon1) + b * Math.cos(lat2) * Math.sin(lon2);
    const z = a * Math.sin(lat1) + b * Math.sin(lat2);

    const lat = (Math.atan2(z, Math.sqrt(x * x + y * y)) * 180) / Math.PI;
    const lon = (Math.atan2(y, x) * 180) / Math.PI;

    coords.push([lon, lat]);
  }

  return { type: 'LineString', coordinates: coords };
}

async function osrmRoute(
  entry: Entry,
  profile: 'driving' | 'foot'
): Promise<GeoJSONLineString | null> {
  const base = env.OSRM_BASE_URL ?? 'https://router.project-osrm.org';
  const from: [number, number] = [entry.lat!, entry.lon!];
  const to: [number, number] = [entry.dest_lat!, entry.dest_lon!];

  const url =
    `${base}/route/v1/${profile}/${entry.lon},${entry.lat};${entry.dest_lon},${entry.dest_lat}` +
    `?overview=full&geometries=geojson`;

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return geodesicArc(from, to);

    const data = await res.json();
    const geometry = data?.routes?.[0]?.geometry;
    if (!geometry) return geodesicArc(from, to);

    return geometry as GeoJSONLineString;
  } catch {
    return geodesicArc(from, to);
  }
}

export async function generateRoute(entry: Entry): Promise<GeoJSONLineString | null> {
  if (!entry.dest_lat || !entry.dest_lon || !entry.lat || !entry.lon) {
    return null; // point event — no line needed
  }

  const from: [number, number] = [entry.lat, entry.lon];
  const to: [number, number] = [entry.dest_lat, entry.dest_lon];

  switch (entry.travel_mode) {
    case 'flight':
    case 'boat':
      return geodesicArc(from, to);

    case 'drive':
    case 'road_trip':
    case 'work_trip':
      return await osrmRoute(entry, 'driving');

    case 'walk':
    case 'hike':
    case 'camping':
      return await osrmRoute(entry, 'foot');

    default:
      return geodesicArc(from, to);
  }
}

// Nominatim geocoder with 1.1s throttle and in-memory cache

interface GeoResult {
  lat: number;
  lon: number;
  display_name: string;
}

const cache = new Map<string, GeoResult | null>();
let lastRequestTime = 0;

async function throttle(): Promise<void> {
  const now = Date.now();
  const elapsed = now - lastRequestTime;
  const wait = 1100 - elapsed;
  if (wait > 0) {
    await new Promise(r => setTimeout(r, wait));
  }
  lastRequestTime = Date.now();
}

export async function geocode(locationName: string): Promise<GeoResult | null> {
  const key = locationName.toLowerCase().trim();

  if (cache.has(key)) {
    return cache.get(key) ?? null;
  }

  await throttle();

  try {
    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('q', locationName);
    url.searchParams.set('format', 'json');
    url.searchParams.set('limit', '1');

    const res = await fetch(url.toString(), {
      headers: {
        'User-Agent': 'LifeDiaryMap/1.0 (self-hosted personal app)',
        'Accept-Language': 'en',
      },
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      cache.set(key, null);
      return null;
    }

    const data = await res.json();

    if (!data || data.length === 0) {
      cache.set(key, null);
      return null;
    }

    const result: GeoResult = {
      lat: parseFloat(data[0].lat),
      lon: parseFloat(data[0].lon),
      display_name: data[0].display_name,
    };

    cache.set(key, result);
    return result;
  } catch {
    cache.set(key, null);
    return null;
  }
}

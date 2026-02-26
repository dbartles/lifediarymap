<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import type { Entry } from '$lib/types';
  import { mapSync, setActiveFromMap } from '$lib/stores/mapSync.svelte';
  import { themeStore } from '$lib/stores/theme.svelte';
  import { CATEGORIES } from '$lib/categories';
  import { createMarkerIcon, routeStyle } from '$lib/mapIcons';

  interface Props {
    entries: Entry[];
  }

  let { entries }: Props = $props();

  let mapEl: HTMLDivElement;
  let map: import('leaflet').Map | null = null;
  // Sparse arrays indexed by entry index so markers[i] always matches entries[i]
  let markers: (import('leaflet').Marker | null)[] = [];
  let routeLayers: (import('leaflet').GeoJSON | null)[] = [];
  let tileLayer: import('leaflet').TileLayer | null = null;
  let L: typeof import('leaflet') | null = null;
  let prevActiveIndex = -1;

  const TILES = {
    // CartoDB Positron (light gray) — CSS-inverted + hue-rotated green by the tile-pane filter
    terminal: {
      url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
    },
    // OSM standard — darkened + sepia'd by the tile-pane filter
    'oregon-trail': {
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      subdomains: 'abc',
    },
  } as const;

  function getTileConfig() {
    return TILES[themeStore.current] ?? TILES.terminal;
  }

  // Update styling for a single entry without rebuilding anything else
  function updateEntryStyle(idx: number, isActive: boolean) {
    if (!L || idx < 0 || idx >= entries.length) return;
    const entry = entries[idx];
    const marker = markers[idx];
    const route = routeLayers[idx];
    if (!entry) return;

    if (marker) {
      marker.setIcon(createMarkerIcon(L, entry.category, isActive));
    }

    if (route) {
      const cat = CATEGORIES[entry.category] ?? CATEGORIES.other;
      const style = routeStyle(entry.travel_mode, cat.color);
      route.setStyle({
        ...style,
        opacity: isActive ? 1.0 : 0.45,
        weight:  isActive ? (style.weight ?? 3) + 1 : style.weight,
      });
    }
  }

  // Build all markers and route layers once. Called only in onMount.
  function buildMap() {
    if (!map || !L) return;

    // Clear existing layers
    for (const m of markers) { if (m) m.remove(); }
    for (const r of routeLayers) { if (r) r.remove(); }
    markers = new Array(entries.length).fill(null);
    routeLayers = new Array(entries.length).fill(null);

    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      if (entry.lat === null || entry.lon === null) continue;

      const isActive = mapSync.activeIndex === i;
      const icon = createMarkerIcon(L!, entry.category, isActive);
      const marker = L.marker([entry.lat, entry.lon], { icon });
      marker.on('click', () => setActiveFromMap(i));
      marker.bindTooltip(entry.title, { direction: 'top', offset: [0, -12], className: 'ldm-tooltip' });
      marker.addTo(map!);
      markers[i] = marker;

      // Route line for trips
      if (entry.route_geometry && entry.type === 'trip') {
        try {
          const geom = JSON.parse(entry.route_geometry);
          const cat = CATEGORIES[entry.category] ?? CATEGORIES.other;
          const style = routeStyle(entry.travel_mode, cat.color);
          const layer = L.geoJSON(geom, {
            style: () => ({
              ...style,
              opacity: isActive ? 1.0 : 0.45,
              weight:  isActive ? (style.weight ?? 3) + 1 : style.weight,
            }),
          });
          layer.on('click', () => setActiveFromMap(i));
          layer.addTo(map!);
          routeLayers[i] = layer;
        } catch {
          // invalid geometry, skip
        }
      }
    }

    prevActiveIndex = mapSync.activeIndex;
  }

  // React to active-index changes: fly the map and update ONLY the two affected entries' styles
  $effect(() => {
    const idx = mapSync.activeIndex;
    if (!map || !L || idx < 0) return;

    const entry = entries[idx];
    if (!entry || entry.lat === null || entry.lon === null) return;

    // Deactivate previous entry
    if (prevActiveIndex !== idx) {
      updateEntryStyle(prevActiveIndex, false);
      updateEntryStyle(idx, true);
      prevActiveIndex = idx;
    }

    // Fly to the midpoint of a trip, or origin for a point
    let targetLat = entry.lat;
    let targetLon = entry.lon;
    if (entry.type === 'trip' && entry.dest_lat && entry.dest_lon) {
      targetLat = (entry.lat + entry.dest_lat) / 2;
      targetLon = (entry.lon + entry.dest_lon) / 2;
    }

    map.flyTo([targetLat, targetLon], Math.max(map.getZoom(), 5), {
      duration: 1.4,
      easeLinearity: 0.2,
    });
  });

  // Swap tile layer when theme changes
  $effect(() => {
    const theme = themeStore.current; // subscribe to theme changes
    if (!map || !tileLayer || !L) return;
    const cfg = getTileConfig();
    tileLayer.setUrl(cfg.url);
  });

  onMount(async () => {
    // Import Leaflet and its CSS (Vite handles CSS side-effect imports)
    await import('leaflet/dist/leaflet.css');
    L = await import('leaflet');

    map = L.map(mapEl, {
      center: [30, 10],
      zoom: 2,
      zoomControl: true,
      attributionControl: true,
      preferCanvas: true,   // faster rendering for many markers/routes
    });

    const cfg = getTileConfig();
    tileLayer = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      subdomains:  cfg.subdomains,
      maxZoom: 19,
    });
    tileLayer.addTo(map);

    buildMap();

    // Force Leaflet to re-measure the container after CSS layout settles
    map.invalidateSize();

    // Fit view to entries with coordinates if any
    const withCoords = entries.filter(e => e.lat !== null && e.lon !== null);
    if (withCoords.length > 0 && mapSync.activeIndex < 0) {
      const bounds = L.latLngBounds(withCoords.map(e => [e.lat!, e.lon!] as [number, number]));
      map.fitBounds(bounds, { padding: [60, 60], maxZoom: 8 });
    }
  });

  onDestroy(() => {
    if (map) { map.remove(); map = null; }
  });
</script>

<div class="map-panel">
  <div id="map" bind:this={mapEl}></div>
</div>

<style>
  /* Leaflet control overrides for terminal theme */
  :global(.leaflet-control-attribution) {
    background: rgba(0, 0, 0, 0.65) !important;
    color: #555 !important;
    font-size: 9px !important;
  }
  :global(.leaflet-control-attribution a) { color: #777 !important; }

  :global(.leaflet-control-zoom a) {
    background: #0f170f !important;
    color: #39ff14 !important;
    border-color: #1a3a1a !important;
    font-family: monospace !important;
  }
  :global(.leaflet-control-zoom a:hover) { background: #1a2a1a !important; }

  /* Tooltip */
  :global(.ldm-tooltip) {
    background: rgba(10, 15, 10, 0.92);
    border: 1px solid #1a3a1a;
    color: #39ff14;
    font-family: 'JetBrains Mono', monospace;
    font-size: 11px;
    padding: 3px 8px;
    border-radius: 0;
    box-shadow: 0 0 8px rgba(57, 255, 20, 0.2);
  }
  :global(.ldm-tooltip::before) { border-top-color: #1a3a1a !important; }

  /* Remove Leaflet's default white box on our custom markers */
  :global(.ldm-marker) {
    background: transparent !important;
    border: none !important;
  }

  /* marker-pulse keyframes live in app.css */
</style>

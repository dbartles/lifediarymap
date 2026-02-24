<script lang="ts">
  let reimportFile = $state<File | null>(null);
  let reimporting = $state(false);
  let reimportResult = $state<{ updated: number; skipped: number } | null>(null);
  let reimportError = $state('');

  function handleFileSelect(e: Event) {
    const input = e.target as HTMLInputElement;
    reimportFile = input.files?.[0] ?? null;
  }

  async function reimportGeojson() {
    if (!reimportFile) return;
    reimporting = true;
    reimportError = '';
    reimportResult = null;

    try {
      const text = await reimportFile.text();
      const geojson = JSON.parse(text);

      const res = await fetch('/api/import/geojson-routes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ geojson }),
      });

      if (res.ok) {
        reimportResult = await res.json();
      } else {
        reimportError = 'Import failed: ' + res.statusText;
      }
    } catch (e) {
      reimportError = e instanceof Error ? e.message : 'Unknown error';
    }

    reimporting = false;
  }
</script>

<h1>[ EXPORT & QGIS ]</h1>

<div class="card mb-16">
  <div style="font-size: 11px; color: var(--color-accent); margin-bottom: 12px; text-transform: uppercase;">
    Step 1 — Export GeoJSON
  </div>
  <p style="font-size: 12px; color: var(--color-text-secondary); margin-bottom: 16px; line-height: 1.7;">
    Download all entries as a GeoJSON FeatureCollection. LineString features for trips,
    Point features for point events. Each feature includes an <code>id</code> property
    used to match on re-import.
  </p>
  <a href="/api/export/geojson" class="btn btn-primary" download="lifediary-routes.geojson">
    [ Download GeoJSON ]
  </a>
</div>

<div class="card mb-16">
  <div style="font-size: 11px; color: var(--color-accent); margin-bottom: 12px; text-transform: uppercase;">
    Step 2 — Edit in QGIS
  </div>
  <div style="font-size: 12px; color: var(--color-text-secondary); line-height: 2;">
    <div>1. Open <strong style="color: var(--color-text-primary);">lifediary-routes.geojson</strong> in QGIS via Layer → Add Layer → Add Vector Layer</div>
    <div>2. Enable editing on the layer (pencil icon)</div>
    <div>3. Use the Vertex Tool to drag and reshape route geometries</div>
    <div>4. Save the layer as GeoJSON (right-click layer → Export → Save Features As...)</div>
    <div>5. Re-import the edited file using Step 3 below</div>
  </div>
  <div style="margin-top: 12px; padding: 10px; background: var(--color-surface-2); border: 1px solid var(--color-border); font-size: 11px; color: var(--color-warning);">
    ⚠ Routes imported via QGIS are marked as "manual" and will never be overwritten by the auto-generator.
  </div>
</div>

<div class="card">
  <div style="font-size: 11px; color: var(--color-accent); margin-bottom: 12px; text-transform: uppercase;">
    Step 3 — Re-import Edited Routes
  </div>
  <p style="font-size: 12px; color: var(--color-text-secondary); margin-bottom: 16px; line-height: 1.7;">
    Upload your edited GeoJSON file. Only LineString/MultiLineString geometries will be updated.
    Features are matched by their <code>id</code> property.
  </p>

  <div style="display: flex; gap: 12px; align-items: flex-end; flex-wrap: wrap;">
    <div>
      <label for="geojson-file">GeoJSON File</label>
      <input id="geojson-file" type="file" accept=".geojson,.json" onchange={handleFileSelect} style="margin-top: 6px; width: auto;" />
    </div>
    <button class="btn btn-primary" onclick={reimportGeojson} disabled={!reimportFile || reimporting}>
      {reimporting ? '[ Importing... ]' : '[ Import Routes ]'}
    </button>
  </div>

  {#if reimportResult}
    <div style="color: var(--color-accent); font-size: 12px; margin-top: 12px;">
      ✓ {reimportResult.updated} routes updated, {reimportResult.skipped} skipped
    </div>
  {/if}
  {#if reimportError}
    <div style="color: var(--color-danger); font-size: 12px; margin-top: 12px;">✗ {reimportError}</div>
  {/if}
</div>

<script lang="ts">
  import { onMount } from 'svelte';

  let stats = $state({
    total: 0,
    pending: 0,
    generated: 0,
    manual: 0,
    dbSizeMb: 0,
    version: '0.1.0',
  });

  onMount(async () => {
    const res = await fetch('/api/admin/stats');
    if (res.ok) stats = await res.json();
  });
</script>

<h1>[ DASHBOARD ]</h1>

<div class="stat-grid">
  <div class="stat-card">
    <div class="stat-label">Total Entries</div>
    <div class="stat-value">{stats.total}</div>
  </div>
  <div class="stat-card warning">
    <div class="stat-label">Routes Pending</div>
    <div class="stat-value">{stats.pending}</div>
  </div>
  <div class="stat-card">
    <div class="stat-label">Routes Generated</div>
    <div class="stat-value">{stats.generated}</div>
  </div>
  <div class="stat-card info">
    <div class="stat-label">Manual (QGIS)</div>
    <div class="stat-value">{stats.manual}</div>
  </div>
  <div class="stat-card">
    <div class="stat-label">DB Size</div>
    <div class="stat-value" style="font-size: 20px;">{stats.dbSizeMb} MB</div>
  </div>
  <div class="stat-card">
    <div class="stat-label">Version</div>
    <div class="stat-value" style="font-size: 20px;">v{stats.version}</div>
  </div>
</div>

<div class="card mt-16">
  <div style="font-size: 11px; color: var(--color-accent); margin-bottom: 12px; text-transform: uppercase;">
    [ Quick Actions ]
  </div>
  <div style="display: flex; gap: 12px; flex-wrap: wrap;">
    <a href="/admin/import" class="btn btn-primary">[ Import Data ]</a>
    <a href="/admin/routes" class="btn">[ Generate Routes ]</a>
    <a href="/admin/export" class="btn">[ Export GeoJSON ]</a>
    <a href="/admin/entries" class="btn">[ Manage Entries ]</a>
  </div>
</div>

<div class="card mt-16">
  <div style="font-size: 11px; color: var(--color-accent); margin-bottom: 12px; text-transform: uppercase;">
    [ How to Update ]
  </div>
  <div style="font-size: 12px; color: var(--color-text-secondary); line-height: 2;">
    <div>1. SSH into your server</div>
    <div>2. Run: <code style="color: var(--color-accent);">docker compose pull && docker compose up -d --build</code></div>
    <div>3. The database is preserved in the ./data volume</div>
  </div>
</div>

<script lang="ts">
  import { page } from '$app/stores';
  import { onMount } from 'svelte';
  import { CATEGORIES, TRAVEL_MODE_LABELS } from '$lib/categories';
  import type { Entry } from '$lib/types';

  let entry = $state<Entry | null>(null);
  let saving = $state(false);
  let saved = $state(false);
  let error = $state('');

  onMount(async () => {
    const res = await fetch(`/api/entries/${$page.params.id}`);
    if (res.ok) entry = await res.json();
  });

  async function save() {
    if (!entry) return;
    saving = true;
    error = '';
    try {
      const res = await fetch(`/api/entries/${entry.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
      });
      if (res.ok) {
        entry = await res.json();
        saved = true;
        setTimeout(() => saved = false, 2000);
      } else {
        error = 'Failed to save';
      }
    } catch {
      error = 'Network error';
    }
    saving = false;
  }

  function resetRoute() {
    if (!entry) return;
    entry = { ...entry, route_status: 'pending', route_geometry: null };
  }
</script>

<div style="display: flex; align-items: center; gap: 12px; margin-bottom: 20px;">
  <a href="/admin/entries" class="btn" style="font-size: 11px; padding: 4px 10px;">← Back</a>
  <h1 style="margin: 0;">{entry ? '[ ' + entry.title + ' ]' : '[ Loading... ]'}</h1>
</div>

{#if entry}
  <div style="display: grid; gap: 16px; max-width: 680px;">

    <div class="card">
      <div style="font-size: 11px; color: var(--color-text-dim); margin-bottom: 16px; text-transform: uppercase;">Basic Info</div>
      <div style="display: grid; gap: 12px;">
        <div>
          <label for="e-title">Title</label>
          <input id="e-title" bind:value={entry.title} style="margin-top: 4px;" />
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
          <div>
            <label for="e-type">Type</label>
            <select id="e-type" bind:value={entry.type} style="margin-top: 4px;">
              <option value="point">Point</option>
              <option value="trip">Trip</option>
            </select>
          </div>
          <div>
            <label for="e-category">Category</label>
            <select id="e-category" bind:value={entry.category} style="margin-top: 4px;">
              {#each Object.entries(CATEGORIES) as [key, cat]}
                <option value={key}>{cat.label}</option>
              {/each}
            </select>
          </div>
        </div>
        <div>
          <label for="e-desc">Description</label>
          <textarea id="e-desc" bind:value={entry.description} rows="3" style="margin-top: 4px;"></textarea>
        </div>
      </div>
    </div>

    <div class="card">
      <div style="font-size: 11px; color: var(--color-text-dim); margin-bottom: 16px; text-transform: uppercase;">Dates</div>
      <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px;">
        <div>
          <label for="e-date-start">Date Start</label>
          <input id="e-date-start" type="date" bind:value={entry.date_start} style="margin-top: 4px;" />
        </div>
        <div>
          <label for="e-date-end">Date End</label>
          <input id="e-date-end" type="date" bind:value={entry.date_end} style="margin-top: 4px;" />
        </div>
        <div>
          <label for="e-precision">Precision</label>
          <select id="e-precision" bind:value={entry.date_precision} style="margin-top: 4px;">
            <option value="day">Day</option>
            <option value="month">Month</option>
            <option value="year">Year</option>
          </select>
        </div>
      </div>
    </div>

    <div class="card">
      <div style="font-size: 11px; color: var(--color-text-dim); margin-bottom: 16px; text-transform: uppercase;">Location</div>
      <div style="display: grid; gap: 12px;">
        <div>
          <label for="e-loc-name">Origin Name</label>
          <input id="e-loc-name" bind:value={entry.location_name} style="margin-top: 4px;" placeholder="City, Country" />
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
          <div>
            <label for="e-lat">Latitude</label>
            <input id="e-lat" type="number" step="any" bind:value={entry.lat} style="margin-top: 4px;" />
          </div>
          <div>
            <label for="e-lon">Longitude</label>
            <input id="e-lon" type="number" step="any" bind:value={entry.lon} style="margin-top: 4px;" />
          </div>
        </div>

        {#if entry.type === 'trip'}
          <div>
            <label for="e-dest-name">Destination Name</label>
            <input id="e-dest-name" bind:value={entry.dest_name} style="margin-top: 4px;" placeholder="City, Country" />
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
            <div>
              <label for="e-dest-lat">Dest Latitude</label>
              <input id="e-dest-lat" type="number" step="any" bind:value={entry.dest_lat} style="margin-top: 4px;" />
            </div>
            <div>
              <label for="e-dest-lon">Dest Longitude</label>
              <input id="e-dest-lon" type="number" step="any" bind:value={entry.dest_lon} style="margin-top: 4px;" />
            </div>
          </div>
        {/if}
      </div>
    </div>

    <div class="card">
      <div style="font-size: 11px; color: var(--color-text-dim); margin-bottom: 16px; text-transform: uppercase;">Travel</div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; align-items: start;">
        <div>
          <label for="e-travel-mode">Travel Mode</label>
          <select id="e-travel-mode" bind:value={entry.travel_mode} style="margin-top: 4px;">
            {#each Object.entries(TRAVEL_MODE_LABELS) as [key, lbl]}
              <option value={key}>{lbl}</option>
            {/each}
          </select>
        </div>
        <div>
          <div style="font-size: 11px; color: var(--color-text-dim); text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 8px;">Route Status</div>
          <div style="display: flex; gap: 8px; align-items: center;">
            <span class="badge route-status-{entry.route_status}" style="border-color: currentColor;">
              {entry.route_status}
            </span>
            {#if entry.route_status !== 'pending'}
              <button class="btn" style="font-size: 10px; padding: 3px 8px;" onclick={resetRoute}>
                Reset to Pending
              </button>
            {/if}
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <div style="font-size: 11px; color: var(--color-text-dim); margin-bottom: 12px; text-transform: uppercase;">Companions</div>
      <label for="e-companions" class="text-xs">Names (comma-separated)</label>
      <input id="e-companions" bind:value={entry.companions} style="margin-top: 4px;" placeholder="Alice, Bob" />
    </div>

    <div style="display: flex; gap: 12px; align-items: center;">
      <button class="btn btn-primary" onclick={save} disabled={saving}>
        {saving ? '[ Saving... ]' : '[ Save Changes ]'}
      </button>
      {#if saved}
        <span style="color: var(--color-accent); font-size: 12px;">✓ Saved</span>
      {/if}
      {#if error}
        <span style="color: var(--color-danger); font-size: 12px;">✗ {error}</span>
      {/if}
    </div>
  </div>
{/if}

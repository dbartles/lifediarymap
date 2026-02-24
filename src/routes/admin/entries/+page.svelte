<script lang="ts">
  import { onMount } from 'svelte';
  import { CATEGORIES } from '$lib/categories';
  import type { Entry } from '$lib/types';

  let entries = $state<Entry[]>([]);
  let loading = $state(true);
  let deletingId = $state<string | null>(null);
  let confirmDeleteId = $state<string | null>(null);

  let filterCategory = $state('');
  let filterRoute = $state('');
  let page = $state(0);
  const PAGE_SIZE = 50;

  const filtered = $derived(entries.filter(e => {
    if (filterCategory && e.category !== filterCategory) return false;
    if (filterRoute && e.route_status !== filterRoute) return false;
    return true;
  }));

  const paged = $derived(filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE));
  const totalPages = $derived(Math.ceil(filtered.length / PAGE_SIZE));

  onMount(async () => {
    const res = await fetch('/api/entries');
    if (res.ok) entries = await res.json();
    loading = false;
  });

  async function deleteEntry(id: string) {
    if (confirmDeleteId !== id) {
      confirmDeleteId = id;
      return;
    }
    deletingId = id;
    const res = await fetch(`/api/entries/${id}`, { method: 'DELETE' });
    if (res.ok) {
      entries = entries.filter(e => e.id !== id);
    }
    deletingId = null;
    confirmDeleteId = null;
  }

  function formatDate(d: string) {
    return d?.slice(0, 10) ?? '—';
  }
</script>

<h1>[ ENTRIES ]</h1>

<div style="display: flex; gap: 12px; margin-bottom: 16px; align-items: flex-end;">
  <div>
    <label for="filter-cat">Category</label>
    <select id="filter-cat" bind:value={filterCategory} style="margin-top: 4px; width: auto;">
      <option value="">All</option>
      {#each Object.entries(CATEGORIES) as [key, cat]}
        <option value={key}>{cat.label}</option>
      {/each}
    </select>
  </div>
  <div>
    <label for="filter-route">Route Status</label>
    <select id="filter-route" bind:value={filterRoute} style="margin-top: 4px; width: auto;">
      <option value="">All</option>
      <option value="pending">Pending</option>
      <option value="generated">Generated</option>
      <option value="manual">Manual</option>
    </select>
  </div>
  <div style="margin-left: auto; font-size: 11px; color: var(--color-text-dim);">
    {filtered.length} entries
  </div>
</div>

{#if loading}
  <div style="color: var(--color-text-dim); padding: 40px; text-align: center;">Loading...</div>
{:else if entries.length === 0}
  <div style="color: var(--color-text-dim); padding: 40px; text-align: center;">
    No entries yet. <a href="/admin/import">Import some data</a>.
  </div>
{:else}
  <table class="data-table">
    <thead>
      <tr>
        <th>Date</th>
        <th>Title</th>
        <th>Location</th>
        <th>Category</th>
        <th>Route</th>
        <th>Actions</th>
      </tr>
    </thead>
    <tbody>
      {#each paged as entry}
        <tr onclick={() => window.location.href = `/admin/entries/${entry.id}`} style="cursor: pointer;">
          <td class="text-dim">{formatDate(entry.date_start)}</td>
          <td>{entry.title}</td>
          <td class="text-dim truncate" style="max-width: 150px;">{entry.location_name ?? '—'}</td>
          <td>
            <span class="badge" style="color: {CATEGORIES[entry.category]?.color ?? '#39ff14'}; border-color: currentColor; font-size: 9px;">
              {CATEGORIES[entry.category]?.label ?? entry.category}
            </span>
          </td>
          <td class="route-status-{entry.route_status}">{entry.route_status}</td>
          <td onclick={(e) => e.stopPropagation()}>
            {#if confirmDeleteId === entry.id}
              <button class="btn btn-danger" style="font-size: 10px; padding: 3px 8px;" onclick={() => deleteEntry(entry.id)}>
                Confirm?
              </button>
              <button class="btn" style="font-size: 10px; padding: 3px 8px;" onclick={() => confirmDeleteId = null}>
                Cancel
              </button>
            {:else}
              <button class="btn btn-danger" style="font-size: 10px; padding: 3px 8px;" disabled={deletingId === entry.id} onclick={() => deleteEntry(entry.id)}>
                Delete
              </button>
            {/if}
          </td>
        </tr>
      {/each}
    </tbody>
  </table>

  {#if totalPages > 1}
    <div style="display: flex; gap: 8px; margin-top: 16px; align-items: center;">
      <button class="btn" disabled={page === 0} onclick={() => page--}>← Prev</button>
      <span style="font-size: 11px; color: var(--color-text-dim);">Page {page + 1} of {totalPages}</span>
      <button class="btn" disabled={page >= totalPages - 1} onclick={() => page++}>Next →</button>
    </div>
  {/if}
{/if}

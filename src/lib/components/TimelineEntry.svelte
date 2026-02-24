<script lang="ts">
  import type { Entry } from '$lib/types';
  import { CATEGORIES } from '$lib/categories';

  interface Props {
    entry: Entry;
    index: number;
    active: boolean;
    onclick: (index: number) => void;
  }

  let { entry, index, active, onclick }: Props = $props();

  const cat = $derived(CATEGORIES[entry.category] ?? CATEGORIES.other);

  function formatDate(dateStr: string, precision: string) {
    if (precision === 'year') return dateStr.slice(0, 4);
    if (precision === 'month') {
      const [y, m] = dateStr.split('-');
      const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      return `${months[parseInt(m) - 1]} ${y}`;
    }
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function dateRange(entry: Entry) {
    const start = formatDate(entry.date_start, entry.date_precision);
    if (!entry.date_end) return start;
    const end = formatDate(entry.date_end, entry.date_precision);
    return `${start} → ${end}`;
  }
</script>

<div
  class="timeline-entry"
  class:active
  data-index={index}
  role="button"
  tabindex="0"
  onclick={() => onclick(index)}
  onkeydown={(e) => e.key === 'Enter' && onclick(index)}
>
  <div class="date">{dateRange(entry)}</div>
  <div class="title">{entry.title}</div>

  {#if entry.location_name}
    <div class="location">
      ▸ {entry.location_name}
      {#if entry.dest_name} → {entry.dest_name}{/if}
    </div>
  {/if}

  <div class="meta">
    <span class="badge" style="color: {cat.color}; border-color: {cat.color}22">
      {cat.label}
    </span>
    {#if entry.travel_mode !== 'none'}
      <span class="badge" style="color: var(--color-text-dim); border-color: var(--color-border)">
        {entry.travel_mode}
      </span>
    {/if}
    {#if entry.companions}
      <span class="badge" style="color: var(--color-text-dim); border-color: var(--color-border)">
        + {entry.companions.split(',').length} people
      </span>
    {/if}
    <span class="badge route-status-{entry.route_status}" style="border-color: currentColor">
      {entry.route_status}
    </span>
  </div>

  {#if entry.description}
    <div class="description">{entry.description}</div>
  {/if}
</div>

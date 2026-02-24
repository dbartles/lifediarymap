<script lang="ts">
  import { onMount } from 'svelte';
  import type { Entry } from '$lib/types';
  import { mapSync, setActiveFromTimeline, setActiveFromMap } from '$lib/stores/mapSync.svelte';
  import TimelineEntry from './TimelineEntry.svelte';

  interface Props {
    entries: Entry[];
  }

  let { entries }: Props = $props();

  let scrollEl: HTMLElement;
  let cardRefs: HTMLElement[] = [];
  let observer: IntersectionObserver;

  // When map clicks a marker, scroll timeline to the right card
  $effect(() => {
    const idx = mapSync.activeIndex;
    if (mapSync.source === 'map' && idx >= 0 && cardRefs[idx]) {
      cardRefs[idx].scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });

  onMount(() => {
    observer = new IntersectionObserver(
      (ioEntries) => {
        for (const ioEntry of ioEntries) {
          if (ioEntry.isIntersecting && !mapSync.suppressIntersection) {
            const idx = parseInt((ioEntry.target as HTMLElement).dataset.index ?? '-1');
            if (idx >= 0) setActiveFromTimeline(idx);
          }
        }
      },
      {
        root: scrollEl,
        rootMargin: '-20% 0px -60% 0px',
        threshold: 0,
      }
    );

    // Observe all card elements
    for (const el of cardRefs) {
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  });

  function handleCardClick(index: number) {
    setActiveFromMap(index); // triggers map to fly to this entry
  }
</script>

<div class="timeline-panel">
  <div class="timeline-header" style="padding: 10px 16px; border-bottom: 1px solid var(--color-border); font-size: 11px; color: var(--color-text-dim); text-transform: uppercase; letter-spacing: 0.1em;">
    [ {entries.length} ENTRIES ]
  </div>

  <div class="timeline-scroll" bind:this={scrollEl}>
    {#if entries.length === 0}
      <div style="padding: 40px 16px; text-align: center; color: var(--color-text-dim);">
        <div style="font-size: 14px; margin-bottom: 8px;">NO ENTRIES</div>
        <div style="font-size: 11px;">Import data via Admin → Import</div>
      </div>
    {/if}

    {#each entries as entry, i}
      <div bind:this={cardRefs[i]}>
        <TimelineEntry
          {entry}
          index={i}
          active={mapSync.activeIndex === i}
          onclick={handleCardClick}
        />
      </div>
    {/each}
  </div>
</div>

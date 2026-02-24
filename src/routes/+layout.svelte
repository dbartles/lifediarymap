<script lang="ts">
  import '../app.css';
  import CrtOverlay from '$lib/components/CrtOverlay.svelte';

  interface Props {
    children: import('svelte').Snippet;
    data: { entries: import('$lib/types').Entry[] };
  }

  let { children, data }: Props = $props();
</script>

<svelte:head>
  <title>LifeDiaryMap</title>
</svelte:head>

<div class="app-shell">
  <header class="app-header">
    <div class="logo">
      LIFEDIARYMAP<span class="blink">█</span>
    </div>
    <nav style="display:flex; gap:16px; margin-left: auto; font-size:11px;">
      <a href="/" style="color: var(--color-text-dim); text-transform: uppercase; letter-spacing: 0.08em;">Map</a>
      <a href="/admin" style="color: var(--color-text-dim); text-transform: uppercase; letter-spacing: 0.08em;">Admin</a>
    </nav>
  </header>

  <main>
    {@render children()}
  </main>
</div>

<CrtOverlay />

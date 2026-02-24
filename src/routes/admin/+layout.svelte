<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';
  import { themeStore } from '$lib/stores/theme.svelte';

  interface Props {
    children: import('svelte').Snippet;
  }

  let { children }: Props = $props();

  onMount(() => {
    themeStore.init();
  });

  const navLinks = [
    { href: '/admin', label: '[ Dashboard ]' },
    { href: '/admin/entries', label: '[ Entries ]' },
    { href: '/admin/routes', label: '[ Routes ]' },
    { href: '/admin/import', label: '[ Import ]' },
    { href: '/admin/export', label: '[ Export ]' },
    { href: '/admin/settings', label: '[ Settings ]' },
  ];
</script>

<div class="admin-shell">
  <nav class="admin-sidebar">
    <div style="padding: 12px 16px; border-bottom: 1px solid var(--color-border); font-size: 10px; color: var(--color-text-dim); text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 8px;">
      Admin Panel
    </div>
    {#each navLinks as link}
      <a
        href={link.href}
        class:active={$page.url.pathname === link.href || ($page.url.pathname.startsWith(link.href + '/') && link.href !== '/admin')}
      >
        {link.label}
      </a>
    {/each}

    <div style="padding: 12px 16px; margin-top: 16px; border-top: 1px solid var(--color-border);">
      <a href="/" style="font-size: 11px; color: var(--color-text-dim);">← Back to Map</a>
    </div>
  </nav>

  <div class="admin-content">
    {@render children()}
  </div>
</div>

<script lang="ts">
  import { themeStore, type Theme } from '$lib/stores/theme.svelte';
</script>

<h1>[ SETTINGS ]</h1>

<div class="card">
  <div style="font-size: 11px; color: var(--color-text-dim); margin-bottom: 16px; text-transform: uppercase;">
    Display Mode
  </div>

  <div style="display: flex; gap: 12px; flex-wrap: wrap;">
    <button
      class="btn"
      class:btn-primary={themeStore.current === 'terminal'}
      onclick={() => themeStore.set('terminal')}
      style="min-width: 160px; justify-content: center; padding: 16px;"
    >
      <div style="text-align: center;">
        <div style="font-size: 18px; color: #39ff14; text-shadow: 0 0 8px #39ff14; margin-bottom: 8px;">▓▒░</div>
        <div style="font-size: 11px;">TERMINAL</div>
        <div style="font-size: 10px; color: var(--color-text-dim); margin-top: 4px;">Green on black, CRT effects</div>
      </div>
    </button>

    <button
      class="btn"
      class:btn-primary={themeStore.current === 'oregon-trail'}
      onclick={() => themeStore.set('oregon-trail')}
      style="min-width: 160px; justify-content: center; padding: 16px;"
    >
      <div style="text-align: center;">
        <div style="font-size: 18px; color: #f5deb3; margin-bottom: 8px;">🌾</div>
        <div style="font-size: 11px;">OREGON TRAIL</div>
        <div style="font-size: 10px; color: var(--color-text-dim); margin-top: 4px;">Sepia tones, pixel aesthetic</div>
      </div>
    </button>
  </div>

  <div style="margin-top: 16px; font-size: 12px; color: var(--color-text-secondary);">
    Current theme: <span style="color: var(--color-accent);">{themeStore.current}</span>
    — saved to localStorage
  </div>
</div>

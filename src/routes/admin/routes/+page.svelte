<script lang="ts">
  import { onMount } from 'svelte';

  interface LogEntry {
    ts: string;
    icon: string;
    label: string;
    detail: string;
    color: string;
  }

  let stats = $state({ pending: 0, generated: 0, manual: 0 });
  let generating = $state(false);
  let summary = $state<{ generated: number; cleared: number; errors: number } | null>(null);
  let log = $state<LogEntry[]>([]);
  let errorMsg = $state('');
  let logEl: HTMLDivElement;

  onMount(loadStats);

  async function loadStats() {
    const res = await fetch('/api/admin/route-stats');
    if (res.ok) stats = await res.json();
  }

  function now() {
    return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  function pushLog(entry: LogEntry) {
    log = [...log, entry];
    // Auto-scroll to bottom after DOM update
    setTimeout(() => {
      if (logEl) logEl.scrollTop = logEl.scrollHeight;
    }, 0);
  }

  async function generatePending() {
    if (generating) return;
    generating = true;
    errorMsg = '';
    summary = null;
    log = [];

    pushLog({ ts: now(), icon: '▶', label: 'STARTED', detail: `${stats.pending} entries pending`, color: 'var(--color-text-dim)' });

    try {
      const res = await fetch('/api/admin/generate-pending', { method: 'POST' });
      if (!res.ok || !res.body) {
        errorMsg = `Server returned ${res.status}: ${res.statusText}`;
        generating = false;
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let done = false;

      while (!done) {
        const chunk = await reader.read();
        if (chunk.done) break;

        const text = decoder.decode(chunk.value, { stream: true });
        // Split on double-newline SSE boundaries; handle partial chunks
        const events = text.split('\n\n').filter(e => e.trim().startsWith('data:'));

        for (const event of events) {
          const jsonStr = event.replace(/^data:\s*/, '').trim();
          if (!jsonStr) continue;

          let data: Record<string, unknown>;
          try {
            data = JSON.parse(jsonStr);
          } catch {
            continue;
          }

          if (data.done) {
            done = true;
            summary = {
              generated: (data.generated as number) ?? 0,
              cleared:   (data.cleared as number) ?? 0,
              errors:    (data.errors as number) ?? 0,
            };
            pushLog({
              ts: now(),
              icon: '■',
              label: 'COMPLETE',
              detail: `${summary.generated} routed  ${summary.cleared} cleared  ${summary.errors} errors`,
              color: summary.errors > 0 ? 'var(--color-warning)' : 'var(--color-accent)',
            });
            await loadStats();
            break;
          }

          // Per-entry status events
          const title = (data.title as string) ?? (data.id as string) ?? '?';
          const status = data.status as string;

          if (status === 'generated') {
            pushLog({
              ts: now(),
              icon: '✓',
              label: 'ROUTED',
              detail: `${title}  [${data.travel_mode ?? ''}]`,
              color: 'var(--color-accent)',
            });
          } else if (status === 'cleared') {
            pushLog({
              ts: now(),
              icon: '○',
              label: 'CLEARED',
              detail: `${title}  (${data.reason ?? 'no route needed'})`,
              color: 'var(--color-text-dim)',
            });
          } else if (status === 'error') {
            pushLog({
              ts: now(),
              icon: '✗',
              label: 'ERROR',
              detail: `${title}  — ${data.error ?? 'unknown'}`,
              color: 'var(--color-danger)',
            });
          }
        }
      }
    } catch (e) {
      errorMsg = e instanceof Error ? e.message : 'Unknown error';
      pushLog({ ts: now(), icon: '✗', label: 'FATAL', detail: errorMsg, color: 'var(--color-danger)' });
    }

    generating = false;
  }

  const canGenerate = $derived(stats.pending > 0 && !generating);
</script>

<h1>[ ROUTE GENERATION ]</h1>

<!-- Stat cards -->
<div class="stat-grid" style="margin-bottom: 20px;">
  <div class="stat-card warning">
    <div class="stat-label">Pending</div>
    <div class="stat-value">{stats.pending}</div>
  </div>
  <div class="stat-card">
    <div class="stat-label">Generated</div>
    <div class="stat-value">{stats.generated}</div>
  </div>
  <div class="stat-card info">
    <div class="stat-label">Manual (QGIS)</div>
    <div class="stat-value">{stats.manual}</div>
  </div>
</div>

<!-- Controls card -->
<div class="card" style="margin-bottom: 16px;">
  <p style="font-size: 12px; color: var(--color-text-secondary); margin-bottom: 16px; line-height: 1.8;">
    Generates routes for all pending entries.
    Flights and boats get geodesic great-circle arcs; driving and walking routes use the public OSRM API.
    Point events with no destination are cleared automatically.
    Routes marked <span class="route-status-manual">manual</span> (QGIS-edited) are never touched.
  </p>

  <div style="display: flex; gap: 12px; align-items: center; flex-wrap: wrap;">
    <button class="btn btn-primary" onclick={generatePending} disabled={!canGenerate}>
      {#if generating}
        [ GENERATING… ]
      {:else}
        [ GENERATE {stats.pending} PENDING {stats.pending === 1 ? 'ROUTE' : 'ROUTES'} ]
      {/if}
    </button>

    {#if generating}
      <span style="font-size: 11px; color: var(--color-text-dim); animation: blink 1s step-start infinite;">
        processing…
      </span>
    {/if}

    {#if summary && !generating}
      <span style="font-size: 12px; color: {summary.errors > 0 ? 'var(--color-warning)' : 'var(--color-accent)'};">
        Done — {summary.generated} routed · {summary.cleared} cleared · {summary.errors} errors
      </span>
    {/if}
  </div>
</div>

<!-- Terminal log — persists until next run -->
{#if log.length > 0}
  <div class="card">
    <div style="
      display: flex; justify-content: space-between; align-items: center;
      margin-bottom: 10px; padding-bottom: 8px;
      border-bottom: 1px solid var(--color-border);
    ">
      <span style="font-size: 10px; color: var(--color-text-dim); text-transform: uppercase; letter-spacing: 0.1em;">
        Route Generation Log
      </span>
      <button class="btn" style="font-size: 9px; padding: 2px 8px;" onclick={() => log = []}>
        [ Clear ]
      </button>
    </div>

    <div
      bind:this={logEl}
      style="
        font-family: var(--font-mono);
        font-size: 11px;
        line-height: 1.9;
        max-height: 320px;
        overflow-y: auto;
      "
    >
      {#each log as entry}
        <div style="display: grid; grid-template-columns: 60px 14px 72px 1fr; gap: 6px; color: {entry.color};">
          <span style="color: var(--color-text-dim); font-size: 10px;">{entry.ts}</span>
          <span>{entry.icon}</span>
          <span style="text-transform: uppercase; letter-spacing: 0.06em;">{entry.label}</span>
          <span style="color: var(--color-text-secondary);">{entry.detail}</span>
        </div>
      {/each}

      {#if generating}
        <div style="color: var(--color-text-dim); margin-top: 4px;">
          <span style="animation: blink 1s step-start infinite;">█</span>
        </div>
      {/if}
    </div>
  </div>
{/if}

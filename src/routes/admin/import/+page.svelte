<script lang="ts">
  import { CATEGORIES } from '$lib/categories';
  import type { AIParseEntry } from '$lib/types';

  let activeTab = $state<'csv' | 'json' | 'ai'>('csv');

  // CSV state
  let csvText = $state('');
  let csvImporting = $state(false);
  let csvResult = $state<{ imported: number; errors: number } | null>(null);
  let csvError = $state('');

  // JSON state
  let jsonText = $state('');
  let jsonImporting = $state(false);
  let jsonResult = $state<{ imported: number; errors: number } | null>(null);
  let jsonError = $state('');

  // AI state
  let aiText = $state('');
  let aiParsing = $state(false);
  let aiError = $state('');
  let aiEntries = $state<AIParseEntry[]>([]);
  let aiImporting = $state(false);
  let aiImportResult = $state<{ imported: number; errors: number } | null>(null);

  const CSV_EXAMPLE = `type,title,description,category,travel_mode,date_start,date_end,location_name,dest_name,companions
point,Born in London,,life_event,none,1985-03-14,,London UK,,
dwelling,Childhood Home,,dwelling,none,1985-03-14,2003-06-30,Oxford UK,,
trip,University Move,,life_event,drive,2003-09-01,,Oxford UK,Edinburgh UK,
trip,First Holiday,,vacation,flight,1998-07-15,1998-07-22,London UK,Florence Italy,"Mum, Dad"`;

  async function importCsv() {
    csvImporting = true;
    csvError = '';
    csvResult = null;

    try {
      const { default: Papa } = await import('papaparse');
      const parsed = Papa.parse(csvText.trim(), { header: true, skipEmptyLines: true });

      const res = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows: parsed.data }),
      });

      if (res.ok) {
        csvResult = await res.json();
      } else {
        csvError = 'Import failed: ' + res.statusText;
      }
    } catch (e) {
      csvError = e instanceof Error ? e.message : 'Unknown error';
    }

    csvImporting = false;
  }

  async function importJson() {
    jsonImporting = true;
    jsonError = '';
    jsonResult = null;

    try {
      let rows;
      const parsed = JSON.parse(jsonText);
      rows = Array.isArray(parsed) ? parsed : parsed.entries ?? parsed.rows ?? [];

      const res = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows }),
      });

      if (res.ok) {
        jsonResult = await res.json();
      } else {
        jsonError = 'Import failed: ' + res.statusText;
      }
    } catch (e) {
      jsonError = e instanceof Error ? e.message : 'Unknown error';
    }

    jsonImporting = false;
  }

  async function parseWithAI() {
    aiParsing = true;
    aiError = '';
    aiEntries = [];

    try {
      const res = await fetch('/api/import/ai-parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: aiText }),
      });

      const data = await res.json();
      if (!res.ok) {
        aiError = data.error ?? 'Parse failed';
      } else {
        aiEntries = data.entries ?? [];
      }
    } catch (e) {
      aiError = e instanceof Error ? e.message : 'Unknown error';
    }

    aiParsing = false;
  }

  function removeAiEntry(i: number) {
    aiEntries = aiEntries.filter((_, idx) => idx !== i);
  }

  async function confirmAiImport() {
    aiImporting = true;
    aiImportResult = null;

    try {
      const rows = aiEntries.map(e => ({
        type: (e.dest_name ? 'trip' : 'point'),
        title: e.title,
        description: e.description,
        category: e.category,
        travel_mode: e.travel_mode,
        date_start: e.date,
        date_precision: e.date_precision,
        location_name: e.location_name,
        dest_name: e.dest_name ?? '',
        companions: e.companions,
      }));

      const res = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows }),
      });

      if (res.ok) {
        aiImportResult = await res.json();
        aiEntries = [];
      }
    } catch (e) {
      aiError = e instanceof Error ? e.message : 'Unknown error';
    }

    aiImporting = false;
  }
</script>

<h1>[ IMPORT DATA ]</h1>

<div class="tabs">
  <button class="tab-btn" class:active={activeTab === 'csv'} onclick={() => activeTab = 'csv'}>CSV</button>
  <button class="tab-btn" class:active={activeTab === 'json'} onclick={() => activeTab = 'json'}>JSON</button>
  <button class="tab-btn" class:active={activeTab === 'ai'} onclick={() => activeTab = 'ai'}>AI Parse</button>
</div>

<!-- CSV Tab -->
{#if activeTab === 'csv'}
  <div class="card">
    <div style="font-size: 11px; color: var(--color-text-dim); margin-bottom: 12px; text-transform: uppercase;">
      CSV Format
    </div>
    <pre style="font-size: 10px; color: var(--color-text-secondary); background: var(--color-surface-2); padding: 12px; overflow-x: auto; margin-bottom: 16px; line-height: 1.6;">{CSV_EXAMPLE}</pre>

    <label for="csv-input">Paste CSV</label>
    <textarea id="csv-input" bind:value={csvText} rows="10" style="margin-top: 6px; font-size: 11px;" placeholder="type,title,description,category,..."></textarea>

    <div style="margin-top: 12px; display: flex; gap: 12px; align-items: center;">
      <button class="btn btn-primary" onclick={importCsv} disabled={csvImporting || !csvText.trim()}>
        {csvImporting ? '[ Importing... ]' : '[ Import CSV ]'}
      </button>
      {#if csvResult}
        <span class="text-accent">✓ {csvResult.imported} imported, {csvResult.errors} errors</span>
      {/if}
      {#if csvError}
        <span class="text-danger">✗ {csvError}</span>
      {/if}
    </div>
  </div>
{/if}

<!-- JSON Tab -->
{#if activeTab === 'json'}
  <div class="card">
    <div style="font-size: 11px; color: var(--color-text-dim); margin-bottom: 12px; text-transform: uppercase;">
      JSON Format — Array of entry objects with same fields as CSV headers
    </div>

    <label for="json-input">Paste JSON</label>
    <textarea id="json-input" bind:value={jsonText} rows="12" style="margin-top: 6px; font-size: 11px;" placeholder="[type, title, date_start, location_name, ...]"></textarea>

    <div style="margin-top: 12px; display: flex; gap: 12px; align-items: center;">
      <button class="btn btn-primary" onclick={importJson} disabled={jsonImporting || !jsonText.trim()}>
        {jsonImporting ? '[ Importing... ]' : '[ Import JSON ]'}
      </button>
      {#if jsonResult}
        <span class="text-accent">✓ {jsonResult.imported} imported, {jsonResult.errors} errors</span>
      {/if}
      {#if jsonError}
        <span class="text-danger">✗ {jsonError}</span>
      {/if}
    </div>
  </div>
{/if}

<!-- AI Parse Tab -->
{#if activeTab === 'ai'}
  <div class="card">
    <div style="font-size: 11px; color: var(--color-text-dim); margin-bottom: 12px; text-transform: uppercase;">
      AI Biography Parser — Paste narrative text, AI extracts life events
    </div>
    <p style="font-size: 12px; color: var(--color-text-secondary); margin-bottom: 16px; line-height: 1.7;">
      Paste a biography, journal, or narrative text (up to 100,000 chars).
      Claude will extract dates, locations, and events. Review entries before importing.
    </p>

    <label for="ai-input">Biography / Narrative Text</label>
    <textarea id="ai-input" bind:value={aiText} rows="10" style="margin-top: 6px; font-size: 12px;" placeholder="I was born in London in 1985. We moved to Oxford when I was three..."></textarea>

    <div style="margin-top: 12px; display: flex; gap: 12px; align-items: center;">
      <button class="btn btn-primary" onclick={parseWithAI} disabled={aiParsing || !aiText.trim()}>
        {aiParsing ? '[ Parsing... ]' : '[ Parse with AI ]'}
      </button>
      <span style="font-size: 11px; color: var(--color-text-dim);">{aiText.length.toLocaleString()} / 100,000 chars</span>
    </div>

    {#if aiError}
      <div style="color: var(--color-danger); font-size: 12px; margin-top: 12px;">✗ {aiError}</div>
    {/if}
  </div>

  {#if aiEntries.length > 0}
    <div class="card mt-16">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
        <div style="font-size: 11px; color: var(--color-accent); text-transform: uppercase;">
          [ {aiEntries.length} Parsed Entries — Review Before Import ]
        </div>
        <button class="btn btn-primary" onclick={confirmAiImport} disabled={aiImporting}>
          {aiImporting ? '[ Importing... ]' : `[ Import ${aiEntries.length} Entries ]`}
        </button>
      </div>

      {#if aiImportResult}
        <div style="color: var(--color-accent); font-size: 12px; margin-bottom: 12px;">
          ✓ {aiImportResult.imported} imported, {aiImportResult.errors} errors
        </div>
      {/if}

      <div style="display: grid; gap: 12px;">
        {#each aiEntries as entry, i}
          <div style="
            background: var(--color-surface-2);
            border: 1px solid {entry.confidence === 'low' ? 'var(--color-danger)' : 'var(--color-border)'};
            padding: 14px;
          ">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px;">
              <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
                <span style="font-size: 11px; color: var(--color-text-dim);">{entry.date}</span>
                <span class="badge" style="color: {CATEGORIES[entry.category]?.color ?? '#39ff14'}; border-color: currentColor; font-size: 9px;">
                  {CATEGORIES[entry.category]?.label ?? entry.category}
                </span>
                <span class="badge confidence-{entry.confidence}" style="border-color: currentColor; font-size: 9px;">
                  {entry.confidence}
                </span>
              </div>
              <button class="btn btn-danger" style="font-size: 10px; padding: 2px 8px;" onclick={() => removeAiEntry(i)}>
                [ X ]
              </button>
            </div>

            <input bind:value={entry.title} style="margin-bottom: 8px; font-weight: 700;" />
            <input bind:value={entry.location_name} style="margin-bottom: 8px; font-size: 12px;" placeholder="Location" />
            <textarea bind:value={entry.description} rows="2" style="font-size: 12px;"></textarea>

            {#if entry.parse_note}
              <div style="font-size: 10px; color: var(--color-warning); margin-top: 8px;">
                NOTE: {entry.parse_note}
              </div>
            {/if}
          </div>
        {/each}
      </div>
    </div>
  {/if}
{/if}

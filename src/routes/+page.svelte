<script lang="ts">
  import TimelinePanel from '$lib/components/TimelinePanel.svelte';
  import MapPanel from '$lib/components/MapPanel.svelte';

  interface Props {
    data: { entries: import('$lib/types').Entry[] };
  }

  let { data }: Props = $props();
</script>

<div class="app-body">
  <TimelinePanel entries={data.entries} />
  <MapPanel entries={data.entries} />
</div>

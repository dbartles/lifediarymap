<script lang="ts">
  import { enhance } from '$app/forms';

  interface Props {
    form: { error?: string } | null;
  }

  let { form }: Props = $props();
</script>

<svelte:head>
  <title>Login — LifeDiaryMap</title>
</svelte:head>

<div style="
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100vh;
  background: var(--color-bg);
">
  <div style="width: 360px;">
    <div style="
      font-family: var(--font-display);
      font-size: 20px;
      color: var(--color-accent);
      text-align: center;
      margin-bottom: 32px;
      text-shadow: 0 0 10px var(--color-accent);
      letter-spacing: 0.15em;
    ">
      LIFEDIARYMAP
    </div>

    <div class="card">
      <div style="font-size: 11px; color: var(--color-text-dim); margin-bottom: 20px; text-transform: uppercase; letter-spacing: 0.1em;">
        [ AUTHENTICATION REQUIRED ]
      </div>

      <form method="POST" use:enhance>
        <div style="margin-bottom: 16px;">
          <label for="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            autocomplete="current-password"
            autofocus
            style="margin-top: 6px;"
            placeholder="enter password..."
          />
        </div>

        {#if form?.error}
          <div style="color: var(--color-danger); font-size: 12px; margin-bottom: 12px;">
            ▸ {form.error}
          </div>
        {/if}

        <button type="submit" class="btn btn-primary" style="width: 100%; justify-content: center;">
          [ AUTHENTICATE ]
        </button>
      </form>
    </div>

    <div style="text-align: center; margin-top: 16px; font-size: 10px; color: var(--color-text-dim);">
      LIFEDIARYMAP v0.1.0 · SELF-HOSTED
    </div>
  </div>
</div>

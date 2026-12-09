<script lang="ts">
  import type { Theme } from "$lib/theme/theme";

  interface Props {
    onPick: (theme: Theme) => void;
  }

  let { onPick }: Props = $props();

  // ponytail: light-mode colours copied from smoke/amber/verdure.css; the theme CSS is scoped to :root,
  // so three previews side by side cannot borrow it. Update here if a palette changes.
  const choices: { id: Theme; name: string; line: string; paper: string; ink: string; accent: string }[] = [
    { id: "smoke", name: "Smoke", line: "Linen paper, graphite ink, a sage-teal accent.", paper: "#eee9de", ink: "#2a2c2c", accent: "#3d6a5e" },
    { id: "amber", name: "Amber", line: "Warm cream with an ember accent.", paper: "#f4ecdb", ink: "#28323e", accent: "#b85c2a" },
    { id: "verdure", name: "Verdure", line: "A pressed-herbarium page: chamomile, nettle, absinthe.", paper: "#efecdb", ink: "#35402c", accent: "#6e7f2f" },
  ];
</script>

<div class="backdrop">
  <div class="sheet" role="dialog" aria-label="Choose a theme">
    <h2>Choose a theme</h2>
    <p class="hint">You can change it later under View → Theme.</p>
    <div class="row">
      {#each choices as c (c.id)}
        <button class="card" style:background={c.paper} style:color={c.ink} onclick={() => onPick(c.id)}>
          <span class="h" style:color={c.accent}>{c.name}</span>
          <span class="p">{c.line}</span>
          <span class="rule" style:background={c.accent}></span>
        </button>
      {/each}
    </div>
  </div>
</div>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(0, 0, 0, 0.25);
    z-index: 60;
  }
  .sheet {
    padding: 22px 24px 24px;
    background: var(--md-paper);
    color: var(--md-ink);
    border: 1px solid var(--md-rule);
    border-radius: 10px;
    box-shadow: 0 18px 48px rgba(0, 0, 0, 0.22);
    font-family: -apple-system, BlinkMacSystemFont, sans-serif;
  }
  h2 {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
  }
  .hint {
    margin: 4px 0 16px;
    font-size: 12px;
    color: var(--md-muted);
  }
  .row {
    display: flex;
    gap: 14px;
  }
  .card {
    width: 180px;
    min-height: 150px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    text-align: left;
    padding: 16px;
    border: 1px solid rgba(0, 0, 0, 0.12);
    border-radius: 8px;
    cursor: pointer;
    font-family: ui-serif, Charter, "Iowan Old Style", Georgia, serif;
  }
  .card:hover,
  .card:focus-visible {
    outline: 2px solid var(--md-accent);
    outline-offset: 2px;
  }
  .h {
    font-size: 20px;
    font-weight: 700;
  }
  .p {
    font-size: 14px;
    line-height: 1.45;
  }
  .rule {
    margin-top: auto;
    height: 2px;
    width: 40px;
  }
</style>

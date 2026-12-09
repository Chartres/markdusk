<script lang="ts">
  interface Props {
    rows: { day: string; words: number }[];
    onClose: () => void;
  }

  let { rows, onClose }: Props = $props();

  const label = (day: string) => {
    const [y, m, d] = day.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(undefined, {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  };
</script>

<svelte:window onkeydown={(e) => e.key === "Escape" && onClose()} />

<div class="backdrop" onclick={onClose} role="presentation">
  <div
    class="panel"
    role="dialog"
    aria-label="Words per day"
    tabindex="-1"
    onclick={(e) => e.stopPropagation()}
    onkeydown={() => {}}
  >
    <h2>Words per day</h2>
    {#if rows.length === 0}
      <p class="empty">Nothing yet.</p>
    {:else}
      <table>
        <tbody>
          {#each rows as r (r.day)}
            <tr><td>{label(r.day)}</td><td class="n">{r.words.toLocaleString()}</td></tr>
          {/each}
        </tbody>
      </table>
    {/if}
    <p class="note">Last 30 days, kept on this Mac only.</p>
  </div>
</div>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding-top: 12vh;
    background: rgba(0, 0, 0, 0.12);
    z-index: 50;
  }
  .panel {
    width: 260px;
    max-height: 60vh;
    overflow-y: auto;
    padding: 14px 18px;
    background: var(--md-paper);
    color: var(--md-ink);
    border: 1px solid var(--md-rule);
    border-radius: 8px;
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.18);
    font: 13px -apple-system, BlinkMacSystemFont, sans-serif;
  }
  h2 {
    margin: 0 0 8px;
    font-size: 13px;
    font-weight: 600;
  }
  table {
    width: 100%;
    border-collapse: collapse;
  }
  td {
    padding: 2px 0;
  }
  .n {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  .empty,
  .note {
    color: var(--md-muted);
    margin: 8px 0 0;
    font-size: 11px;
  }
</style>

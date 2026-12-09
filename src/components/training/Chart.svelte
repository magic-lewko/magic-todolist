<script lang="ts">
  interface Point {
    date: number;
    value: number;
  }

  let {
    points,
    label,
    format,
    day,
  }: {
    points: Point[];
    label: string;
    format: (value: number) => string;
    day: (date: number) => string;
  } = $props();

  let width = $state(0);
  const HEIGHT = 176;
  const PAD = { top: 14, right: 76, bottom: 30, left: 8 };

  const low = $derived(Math.min(...points.map((p) => p.value)));
  const high = $derived(Math.max(...points.map((p) => p.value)));
  const first = $derived(points[0]?.date ?? 0);
  const last = $derived(points.at(-1)?.date ?? 0);
  const right = $derived(width - PAD.right);

  const x = (date: number) =>
    last === first
      ? (PAD.left + right) / 2
      : PAD.left + ((date - first) / (last - first)) * (right - PAD.left);
  const y = (value: number) =>
    high === low
      ? (PAD.top + HEIGHT - PAD.bottom) / 2
      : PAD.top + ((high - value) / (high - low)) * (HEIGHT - PAD.top - PAD.bottom);

  const dots = $derived(width ? points.map((p) => ({ x: x(p.date), y: y(p.value) })) : []);
  const line = $derived(dots.map((d) => `${d.x},${d.y}`).join(" "));
</script>

<div class="chart" bind:clientWidth={width}>
  {#if width && points.length}
    <svg viewBox="0 0 {width} {HEIGHT}" {width} height={HEIGHT} role="img" aria-label={label}>
      <line class="rule" x1={PAD.left} x2={right} y1={y(high)} y2={y(high)} />
      <text class="value" x={right + 10} y={y(high)} dy="0.35em">{format(high)}</text>
      {#if high !== low}
        <line class="rule" x1={PAD.left} x2={right} y1={y(low)} y2={y(low)} />
        <text class="value" x={right + 10} y={y(low)} dy="0.35em">{format(low)}</text>
      {/if}
      {#if dots.length > 1}
        <polyline class="line" points={line} />
      {/if}
      {#each dots as dot, i (i)}
        <circle
          class:end={i === dots.length - 1}
          cx={dot.x}
          cy={dot.y}
          r={i === dots.length - 1 ? 5 : 3.5}
        />
      {/each}
      <text class="date" x={PAD.left} y={HEIGHT - 8}>{day(first)}</text>
      {#if last !== first}
        <text class="date" x={right} y={HEIGHT - 8} text-anchor="end">{day(last)}</text>
      {/if}
    </svg>
  {/if}
</div>

<style>
  .chart {
    min-height: 176px;
  }

  svg {
    display: block;
    overflow: visible;
  }

  .rule {
    stroke: var(--line);
    stroke-dasharray: 3 4;
  }

  .line {
    fill: none;
    stroke: var(--mine);
    stroke-width: 2.5;
    stroke-linejoin: round;
    stroke-linecap: round;
  }

  circle {
    fill: var(--surface);
    stroke: var(--mine);
    stroke-width: 2;
  }

  circle.end {
    fill: var(--mine);
  }

  text {
    fill: var(--ink-3);
    font: 13px var(--num);
    font-variant-numeric: tabular-nums;
  }

  .value {
    fill: var(--ink);
    font-weight: 600;
  }
</style>

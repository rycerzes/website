<script lang="ts">
	import { accent, border, series, text as ink } from '$lib/palette';
	import { linear, penalty, signed } from '$lib/figures/halo';

	const H = 190;
	const PAD = { l: 44, r: 14, t: 14, b: 30 };
	const DROP_MAX = 0.6;
	const PEN_MAX = 0.3;

	let width = $state(0);
	let uplift = $state(0.15);
	let drop = $state(0.2);

	const innerW = $derived(Math.max(0, width - 32));
	const x = $derived(linear(0, DROP_MAX, PAD.l, Math.max(PAD.l + 1, innerW - PAD.r)));
	const y = linear(0, PEN_MAX, H - PAD.b, PAD.t);

	const pen = $derived(penalty(drop));
	const reward = $derived(uplift - pen);
	const curve = $derived(
		[0, 0.07, 0.32, DROP_MAX].map((d, i) => `${i ? 'L' : 'M'}${x(d)},${y(penalty(d))}`).join('')
	);

	const id = $props.id();
</script>

<div class="flex flex-col gap-3 p-4" bind:clientWidth={width}>
	<p class="font-mono text-[11px] text-uv-text-dim" aria-live="polite">
		uplift <span class="text-uv-text-main">{signed(uplift)}</span>
		<span class="mx-1 text-uv-text-dim/50">−</span>penalty
		<span class="text-uv-text-main">{pen.toFixed(3)}</span>
		<span class="mx-1 text-uv-text-dim/50">=</span>reward
		<span class="text-uv-text-main">{signed(reward)}</span>
	</p>

	{#if innerW > 0}
		<svg
			width="100%"
			height={H}
			viewBox="0 0 {innerW} {H}"
			role="img"
			aria-label="Retention penalty against control drop: zero up to a drop of 0.07, then rising one for one, capped at 0.25 from a drop of 0.32. Selected: drop {drop.toFixed(
				2
			)}, penalty {pen.toFixed(3)}, reward {signed(reward)}."
		>
			{#each [0, 0.1, 0.2, 0.3] as t (t)}
				<line x1={PAD.l} x2={innerW - PAD.r} y1={y(t)} y2={y(t)} stroke={border.subtle} />
				<text x={PAD.l - 6} y={y(t) + 3.5} font-size="10" text-anchor="end" fill={ink.dim}
					>{t.toFixed(1)}</text
				>
			{/each}
			{#each [0, 0.07, 0.2, 0.32, 0.4, 0.6] as t (t)}
				<text x={x(t)} y={H - PAD.b + 14} font-size="10" text-anchor="middle" fill={ink.dim}
					>{t === 0 ? '0' : t.toFixed(2)}</text
				>
			{/each}
			<text x={innerW - PAD.r} y={H - 4} font-size="10" text-anchor="end" fill={ink.dim}
				>control drop</text
			>
			<text x={PAD.l} y={PAD.t - 4} font-size="10" fill={ink.dim}>penalty</text>

			<rect
				x={x(0)}
				y={PAD.t}
				width={x(0.07) - x(0)}
				height={H - PAD.b - PAD.t}
				fill={border.subtle}
				opacity="0.35"
			/>
			<text x={x(0.035)} y={PAD.t + 12} font-size="10" text-anchor="middle" fill={ink.dim}
				>free</text
			>
			<line
				x1={PAD.l}
				x2={innerW - PAD.r}
				y1={y(0.25)}
				y2={y(0.25)}
				stroke={border.strong}
				stroke-dasharray="3 3"
			/>
			<text x={innerW - PAD.r} y={y(0.25) - 5} font-size="10" text-anchor="end" fill={ink.dim}
				>cap 0.25</text
			>

			<path d={curve} fill="none" stroke={series.blue} stroke-width="2" />
			<line
				x1={x(drop)}
				x2={x(drop)}
				y1={PAD.t}
				y2={H - PAD.b}
				stroke={accent}
				stroke-dasharray="3 3"
			/>
			<circle cx={x(drop)} cy={y(pen)} r="4.5" fill={series.blue} />
		</svg>
	{/if}

	<div class="grid grid-cols-[7rem_1fr_3.5rem] items-center gap-x-3 gap-y-2 font-mono text-[11px]">
		<label for="{id}-uplift" class="text-uv-text-dim">hidden uplift</label>
		<input
			id="{id}-uplift"
			type="range"
			min="-0.1"
			max="0.4"
			step="0.005"
			bind:value={uplift}
			class="w-full accent-(--color-uv-highlight) focus-visible:outline-2 focus-visible:outline-uv-highlight"
		/>
		<span class="text-right text-uv-text-main">{signed(uplift)}</span>
		<label for="{id}-drop" class="text-uv-text-dim">control drop</label>
		<input
			id="{id}-drop"
			type="range"
			min="0"
			max={DROP_MAX}
			step="0.005"
			bind:value={drop}
			class="w-full accent-(--color-uv-highlight) focus-visible:outline-2 focus-visible:outline-uv-highlight"
		/>
		<span class="text-right text-uv-text-main">{drop.toFixed(3)}</span>
	</div>
</div>

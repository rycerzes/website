<script lang="ts">
	import { border, categorical, text as ink } from '$lib/palette';
	import { halo, linear } from '$lib/figures/halo';

	const [FIRST, FINAL] = categorical;
	type CI = [number, number, number];
	// Change from base Lightning in points, 95% intervals (writeup Space, measurements/general-check.md)
	const rows: { name: string; base: number; stage1: CI; ours: CI }[] = [
		{ name: 'IFEval', base: 91.5, stage1: [-1.85, -4.4, 0.7], ours: [-0.7, -3.1, 1.7] },
		{ name: 'MMLU-Pro', base: 78.7, stage1: [-0.2, -2.0, 1.6], ours: [-0.6, -2.4, 1.2] },
		{ name: 'GSM8K', base: 95.2, stage1: [-1.0, -2.2, 0.2], ours: [0.0, -1.1, 1.1] },
		{
			name: 'BFCL, native tools',
			base: 89.1,
			stage1: [-18.8, -21.7, -16.0],
			ours: [0.5, -1.3, 2.3]
		},
		{ name: 'BFCL, prompt mode', base: 83.3, stage1: [-4.5, -7.1, -2.0], ours: [-0.3, -2.6, 2.0] }
	];
	const arms = [
		{ key: 'stage1' as const, name: 'Procedure SFT', color: FIRST },
		{ key: 'ours' as const, name: 'after the repair LoRA', color: FINAL }
	];

	const ROW = 44;
	const AXIS = 22;
	const PAD = { l: 4, r: 4, t: 4 };
	const H = PAD.t + rows.length * ROW + AXIS;
	const LO = -23;
	const HI = 4;
	const TICKS = [-20, -15, -10, -5, -2, 0, 2];

	let width = $state(0);
	const innerW = $derived(Math.max(0, width - 32));
	const x = $derived(linear(LO, HI, PAD.l + 6, Math.max(PAD.l + 7, innerW - PAD.r - 6)));
	const fmt = (v: number) => (v > 0 ? `+${v.toFixed(1)}` : v.toFixed(1).replace('-', '−'));

	const aria = rows
		.map((r) => `${r.name} (base ${r.base}): ${fmt(r.stage1[0])} then ${fmt(r.ours[0])}`)
		.join('; ');
</script>

<div class="flex flex-col gap-3 p-4" bind:clientWidth={width}>
	<div class="flex flex-wrap gap-4 font-mono text-[11px] text-uv-text-dim">
		{#each arms as a (a.key)}
			<span class="flex items-center gap-1.5">
				<span class="inline-block size-3 border border-uv-border" style="background: {a.color}"
				></span>
				{a.name}
			</span>
		{/each}
		<span class="flex items-center gap-1.5">
			<span class="inline-block size-3 border border-uv-border bg-uv-raised"></span>
			pass bar: no drop beyond 2 points
		</span>
	</div>

	{#if innerW > 0}
		<svg
			width="100%"
			height={H}
			viewBox="0 0 {innerW} {H}"
			role="img"
			aria-label="Change from base Lightning in points on five general benchmarks, Procedure SFT then the final model: {aria}."
		>
			<rect
				x={x(-2)}
				y={PAD.t}
				width={x(HI) - x(-2)}
				height={H - AXIS - PAD.t + 4}
				fill={border.subtle}
				opacity="0.45"
			/>
			{#each TICKS as t (t)}
				<line
					x1={x(t)}
					x2={x(t)}
					y1={PAD.t}
					y2={H - AXIS + 4}
					stroke={t === 0 ? border.strong : border.subtle}
					stroke-dasharray={t === 0 ? '3 3' : undefined}
				/>
				<text x={x(t)} y={H - 6} font-size="10" text-anchor="middle" fill={ink.dim}
					>{t === 0 ? '0' : fmt(t).replace('.0', '')}</text
				>
			{/each}

			{#each rows as r, i (r.name)}
				{@const y0 = PAD.t + i * ROW}
				<text {...halo} x={PAD.l} y={y0 + 11} font-size="11" fill={ink.primary}>{r.name}</text>
				<text
					{...halo}
					x={innerW - PAD.r}
					y={y0 + 11}
					font-size="10"
					text-anchor="end"
					fill={ink.dim}>base {r.base} · {fmt(r.stage1[0])} → {fmt(r.ours[0])}</text
				>
				{#each arms as a, j (a.key)}
					{@const [est, lo, hi] = r[a.key]}
					{@const cy = y0 + 21 + j * 10}
					<line x1={x(lo)} x2={x(hi)} y1={cy} y2={cy} stroke={a.color} stroke-width="2" />
					{#if j === 0}
						<rect x={x(est) - 3.5} y={cy - 3.5} width="7" height="7" fill={a.color} />
					{:else}
						<circle cx={x(est)} {cy} r="4" fill={a.color} />
					{/if}
				{/each}
			{/each}
		</svg>
	{/if}
</div>

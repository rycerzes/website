<script lang="ts">
	import { border, categorical, text as ink } from '$lib/palette';
	import { HELD_OUT, SETTINGS, halo, linear, pairs, signed, type Pair } from '$lib/figures/halo';

	const [BASE, OTHER] = categorical;
	type Arm = 'ours' | 'stage1' | 'kimi';
	const ARMS: { id: Arm; name: string }[] = [
		{ id: 'ours', name: 'final model' },
		{ id: 'stage1', name: 'Procedure SFT' },
		{ id: 'kimi', name: 'Kimi-K3.1-Pro' }
	];

	const ROW = 46;
	const HEAD = 14;
	const AXIS = 22;
	const PAD = { l: 4, r: 4, t: 4 };
	const H = PAD.t + SETTINGS.length * (HEAD + ROW) + AXIS;
	const LO = -0.35;
	const HI = 0.6;
	const TICKS = [-0.2, 0, 0.2, 0.4, 0.6];

	let width = $state(0);
	let arm = $state<Arm>('ours');

	const innerW = $derived(Math.max(0, width - 32));
	const x = $derived(linear(LO, HI, PAD.l + 6, Math.max(PAD.l + 7, innerW - PAD.r - 14)));
	const clamp = (v: number) => Math.min(HI, Math.max(LO, v));
	const bySetting = SETTINGS.map((s) => ({ s, rows: pairs.filter((p) => p.setting === s) }));
	const mean = (rows: Pair[], f: (p: Pair) => number) =>
		rows.reduce((a, p) => a + f(p), 0) / rows.length;

	const total = $derived(mean(pairs, (p) => p[arm] - p.base));
	const better = $derived(pairs.filter((p) => p[arm] > p.base).length);
	const worse = $derived(pairs.filter((p) => p[arm] < p.base).length);
	const armName = $derived(ARMS.find((a) => a.id === arm)?.name ?? arm);

	const btn =
		'border px-2 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-uv-highlight';
</script>

<div class="flex flex-col gap-3 p-4" bind:clientWidth={width}>
	<div class="flex flex-wrap items-center gap-2 font-mono text-[11px]">
		<span class="text-uv-text-dim">base Lightning against</span>
		{#each ARMS as a (a.id)}
			<button
				type="button"
				aria-pressed={arm === a.id}
				onclick={() => (arm = a.id)}
				class="{btn} {arm === a.id
					? 'border-uv-highlight bg-uv-raised text-uv-text-main'
					: 'border-uv-border text-uv-text-dim/70 hover:text-uv-text-main'}">{a.name}</button
			>
		{/each}
	</div>

	<div class="flex flex-wrap gap-4 font-mono text-[11px] text-uv-text-dim">
		<span class="flex items-center gap-1.5">
			<span class="inline-block size-3 border border-uv-border" style="background: {BASE}"></span>
			base Lightning
		</span>
		<span class="flex items-center gap-1.5">
			<span class="inline-block size-3 border border-uv-border" style="background: {OTHER}"></span>
			{armName}
		</span>
		<span aria-live="polite"
			>mean <span class="text-uv-text-main">{signed(total)}</span> · better in {better}, worse in
			{worse} of 42</span
		>
	</div>

	{#if innerW > 0}
		<svg
			width="100%"
			height={H}
			viewBox="0 0 {innerW} {H}"
			role="img"
			aria-label="Reward of base Lightning and {armName} in each of 42 paired episodes, by setting. Mean paired difference {signed(
				total
			)}; {armName} is better in {better} pairs and worse in {worse}. {bySetting
				.map((g) => `${g.s} ${signed(mean(g.rows, (p) => p[arm] - p.base))}`)
				.join(', ')}."
		>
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
					>{t === 0 ? '0' : signed(t, 1)}</text
				>
			{/each}

			{#each bySetting as g, gi (g.s)}
				{@const y0 = PAD.t + gi * (HEAD + ROW)}
				<text {...halo} x={PAD.l} y={y0 + 10} font-size="11" fill={ink.primary}
					>{g.s}{HELD_OUT.has(g.s) ? ' · held out' : ''}</text
				>
				<text
					{...halo}
					x={innerW - PAD.r}
					y={y0 + 10}
					font-size="10"
					text-anchor="end"
					fill={ink.dim}>mean {signed(mean(g.rows, (p) => p[arm] - p.base))}</text
				>
				{#each g.rows as p, i (p.pair)}
					{@const cy = y0 + HEAD + 6 + i * ((ROW - 12) / (g.rows.length - 1))}
					<line
						x1={x(clamp(p.base))}
						x2={x(clamp(p[arm]))}
						y1={cy}
						y2={cy}
						stroke={border.strong}
						stroke-width="1.5"
					/>
					<rect x={x(clamp(p.base)) - 3} y={cy - 3} width="6" height="6" fill={BASE} />
					<circle cx={x(clamp(p[arm]))} {cy} r="3.5" fill={OTHER} />
				{/each}
			{/each}
		</svg>
	{/if}
</div>

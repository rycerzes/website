<script lang="ts">
	import { border, series, text as ink } from '$lib/palette';
	import { halo, linear, signed } from '$lib/figures/halo';

	type Row = { label: string; est: number; lo: number; hi: number; n: string };
	// Reward over base Lightning with 95% bootstrap intervals (writeup Space, numbers.json)
	const groups: { name: string; color: string; rows: Row[] }[] = [
		{
			name: 'imitate or reinforce',
			color: border.strong,
			rows: [
				{ label: 'SFT on Kimi-K3.1-Pro', est: -0.007, lo: -0.035, hi: 0.021, n: '21' },
				{ label: 'DAgger, Ultra corrections', est: 0.014, lo: -0.029, hi: 0.058, n: '14' },
				{ label: 'DAgger, in its own words', est: -0.002, lo: -0.052, hi: 0.045, n: '14' },
				{ label: 'SFT on its best episodes', est: -0.015, lo: -0.077, hi: 0.034, n: '14' },
				{ label: '… plus Kimi’s best turns', est: -0.042, lo: -0.105, hi: 0.013, n: '14' }
			]
		},
		{
			name: 'run one fixed procedure',
			color: series.blue,
			rows: [
				{ label: 'the procedure as a script', est: 0.076, lo: 0.058, hi: 0.093, n: '34*' },
				{ label: 'Procedure SFT, round 1', est: 0.034, lo: -0.003, hi: 0.072, n: '42' },
				{ label: 'Procedure SFT, round 2', est: 0.055, lo: 0.036, hi: 0.073, n: '42' },
				{ label: 'final model, final seeds', est: 0.102, lo: 0.067, hi: 0.142, n: '42' }
			]
		}
	];

	// Each row is its label over its interval, so the figure reads the same at 360px and 672px
	const ROW = 36;
	const HEAD = 24;
	const GROUP_GAP = 12;
	const AXIS = 22;
	const PAD = { l: 4, r: 4, t: 2 };
	const H =
		PAD.t +
		groups.reduce((s, g) => s + HEAD + g.rows.length * ROW, 0) +
		GROUP_GAP * (groups.length - 1) +
		AXIS;
	const TICKS = [-0.1, -0.05, 0, 0.05, 0.1, 0.15];

	let width = $state(0);
	const innerW = $derived(Math.max(0, width - 32));
	// Below this width the interval text would run into the label, so only the estimate stays
	const narrow = $derived(innerW < 520);
	const x = $derived(linear(-0.11, 0.15, PAD.l + 8, Math.max(PAD.l + 9, innerW - PAD.r - 18)));
	const groupTop = (g: number) =>
		PAD.t + groups.slice(0, g).reduce((s, b) => s + HEAD + b.rows.length * ROW + GROUP_GAP, 0);

	const aria = groups
		.flatMap((g) => g.rows)
		.map((r) => `${r.label} ${signed(r.est)} [${signed(r.lo)}, ${signed(r.hi)}]`)
		.join('; ');
</script>

<div class="flex flex-col gap-2 p-4" bind:clientWidth={width}>
	{#if innerW > 0}
		<svg
			width="100%"
			height={H}
			viewBox="0 0 {innerW} {H}"
			role="img"
			aria-label="Reward over base Lightning, every gated round, with 95% intervals: {aria}."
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
					>{t === 0 ? '0' : signed(t, 2)}</text
				>
			{/each}

			{#each groups as g, gi (g.name)}
				{@const y0 = groupTop(gi)}
				<text {...halo} x={PAD.l} y={y0 + 15} font-size="12" fill={ink.primary}>{g.name}</text>
				{#each g.rows as r, i (r.label)}
					{@const ry = y0 + HEAD + i * ROW}
					{@const cy = ry + 24}
					<text {...halo} x={PAD.l} y={ry + 11} font-size="11" fill={ink.dim}>{r.label}</text>
					<text
						{...halo}
						x={innerW - PAD.r}
						y={ry + 11}
						font-size="10"
						text-anchor="end"
						fill={ink.dim}
						>{signed(r.est)}{narrow ? '' : ` [${signed(r.lo)}, ${signed(r.hi)}]`} · {r.n}</text
					>
					<line x1={x(r.lo)} x2={x(r.hi)} y1={cy} y2={cy} stroke={g.color} stroke-width="2" />
					<circle cx={x(r.est)} {cy} r="4.5" fill={g.color} />
				{/each}
			{/each}
		</svg>
	{/if}
</div>

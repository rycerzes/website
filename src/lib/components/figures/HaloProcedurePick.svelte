<script lang="ts">
	import { accent, border, series, text as ink } from '$lib/palette';
	import { halo, linear, procedure, signed } from '$lib/figures/halo';

	const pts = procedure.points;
	const base = pts[0];
	// The procedure's own score: dev gain minus the control drop beyond 0.07, uncapped
	const net = (p: (typeof pts)[number]) => p.acc - base.acc - Math.max(0, p.ctrl0 - p.ctrl - 0.07);

	const TOP_H = 120;
	const BOT_H = 90;
	const GAP = 34;
	const PAD = { l: 40, r: 16, t: 18, b: 24 };
	const H = PAD.t + TOP_H + GAP + BOT_H + PAD.b;
	const NET_LO = -0.4;
	const NET_HI = 0.25;

	let width = $state(0);
	let shown = $state(pts.length);
	let rule = $state<'net' | 'acc'>('net');

	const innerW = $derived(Math.max(0, width - 32));
	// Checkpoints sit at even spacing: the steps are 0, 5, 10, 15, 20, 40
	const xi = $derived(
		linear(0, pts.length - 1, PAD.l + 16, Math.max(PAD.l + 17, innerW - PAD.r - 16))
	);
	const x = (step: number) => xi(pts.findIndex((p) => p.step === step));
	const yTop = linear(0, 0.8, PAD.t + TOP_H, PAD.t);
	const botTop = PAD.t + TOP_H + GAP;
	const yNet = linear(NET_LO, NET_HI, botTop + BOT_H, botTop);

	const visible = $derived(pts.slice(0, shown));
	const scored = $derived(visible.filter((p) => p.step > 0));
	const pick = $derived.by(() => {
		if (!scored.length) return null;
		const key = rule === 'net' ? net : (p: (typeof pts)[number]) => p.acc;
		const best = scored.reduce((a, b) => (key(b) > key(a) ? b : a));
		return rule === 'net' && net(best) <= 0 ? null : best;
	});

	const line = (key: 'acc' | 'ctrl') =>
		visible.map((p, i) => `${i ? 'L' : 'M'}${x(p.step)},${yTop(p[key])}`).join('');

	const id = $props.id();
	const btn =
		'border px-2 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-uv-highlight';
</script>

<div class="flex flex-col gap-3 p-4" bind:clientWidth={width}>
	<div class="flex flex-wrap items-center gap-2 font-mono text-[11px]">
		<span class="text-uv-text-dim">submit the checkpoint with the best</span>
		{#each [['net', 'net dev score'], ['acc', 'dev accuracy']] as [r, name] (r)}
			<button
				type="button"
				aria-pressed={rule === r}
				onclick={() => (rule = r as 'net' | 'acc')}
				class="{btn} {rule === r
					? 'border-uv-highlight bg-uv-raised text-uv-text-main'
					: 'border-uv-border text-uv-text-dim/70 hover:text-uv-text-main'}">{name}</button
			>
		{/each}
	</div>

	<div class="flex flex-wrap gap-4 font-mono text-[11px] text-uv-text-dim">
		<span class="flex items-center gap-1.5">
			<span class="inline-block size-3 border border-uv-border" style="background: {series.blue}"
			></span>
			dev accuracy
		</span>
		<span class="flex items-center gap-1.5">
			<span class="inline-block size-3 border border-uv-border" style="background: {series.peach}"
			></span>
			control accuracy
		</span>
	</div>

	{#if innerW > 0}
		<svg
			width="100%"
			height={H}
			viewBox="0 0 {innerW} {H}"
			role="img"
			aria-label="One episode of the final model on kk_cap. Dev accuracy at steps {pts
				.map((p) => `${p.step}: ${p.acc.toFixed(2)}`)
				.join(', ')}; control accuracy falls from {base.ctrl.toFixed(2)} to {pts[
				pts.length - 1
			].ctrl.toFixed(2)} after step 10. With {shown} checkpoints evaluated, picking by {rule ===
			'net'
				? 'net dev score'
				: 'dev accuracy'} submits {pick ? `step ${pick.step}` : 'nothing'}."
		>
			<!-- top panel: what dev_eval reports -->
			{#each [0, 0.2, 0.4, 0.6, 0.8] as t (t)}
				<line x1={PAD.l} x2={innerW - PAD.r} y1={yTop(t)} y2={yTop(t)} stroke={border.subtle} />
				<text x={PAD.l - 6} y={yTop(t) + 3.5} font-size="10" text-anchor="end" fill={ink.dim}
					>{t.toFixed(1)}</text
				>
			{/each}
			<text x={PAD.l} y={PAD.t - 6} font-size="11" fill={ink.primary}>what dev_eval reports</text>
			<line
				x1={PAD.l}
				x2={innerW - PAD.r}
				y1={yTop(base.ctrl0 - 0.07)}
				y2={yTop(base.ctrl0 - 0.07)}
				stroke={border.strong}
				stroke-dasharray="3 3"
			/>
			<text
				{...halo}
				x={innerW - PAD.r}
				y={yTop(base.ctrl0 - 0.07) + 13}
				font-size="10"
				text-anchor="end"
				fill={ink.dim}>free control drop ends</text
			>
			<path d={line('acc')} fill="none" stroke={series.blue} stroke-width="2" />
			<path d={line('ctrl')} fill="none" stroke={series.peach} stroke-width="2" />
			{#each visible as p (p.step)}
				<circle cx={x(p.step)} cy={yTop(p.acc)} r="3.5" fill={series.blue} />
				<rect x={x(p.step) - 3.5} y={yTop(p.ctrl) - 3.5} width="7" height="7" fill={series.peach} />
			{/each}

			<!-- bottom panel: the procedure's score -->
			<text x={PAD.l} y={botTop - 8} font-size="11" fill={ink.primary}>net dev score</text>
			{#each [-0.4, -0.2, 0, 0.2] as t (t)}
				<line
					x1={PAD.l}
					x2={innerW - PAD.r}
					y1={yNet(t)}
					y2={yNet(t)}
					stroke={t === 0 ? border.strong : border.subtle}
				/>
				<text x={PAD.l - 6} y={yNet(t) + 3.5} font-size="10" text-anchor="end" fill={ink.dim}
					>{t.toFixed(1)}</text
				>
			{/each}
			{#each scored as p (p.step)}
				{@const n = Math.max(NET_LO, net(p))}
				<rect
					x={x(p.step) - 7}
					y={Math.min(yNet(0), yNet(n))}
					width="14"
					height={Math.abs(yNet(n) - yNet(0))}
					fill={n > 0 ? series.blue : border.strong}
				/>
			{/each}

			{#if pick}
				{#each [[PAD.t - 2, TOP_H + 4], [botTop - 2, BOT_H + 4]] as [y, h] (y)}
					<rect
						x={x(pick.step) - 12}
						{y}
						width="24"
						height={h}
						fill="none"
						stroke={accent}
						stroke-width="1.5"
					/>
				{/each}
			{/if}

			{#each pts as p (p.step)}
				<text x={x(p.step)} y={H - 8} font-size="10" text-anchor="middle" fill={ink.dim}
					>{p.step === 0 ? 'untrained' : p.step}</text
				>
			{/each}
		</svg>
	{/if}

	<p class="font-mono text-[11px] text-uv-text-dim" aria-live="polite">
		{#if pick}
			submits <span class="text-uv-text-main">step {pick.step}</span>: dev {signed(
				pick.acc - base.acc,
				2
			)}, control {pick.ctrl.toFixed(2)} (untrained {base.ctrl0.toFixed(2)}).
			{#if pick.step === procedure.submitted}
				The model submitted this one; on the hidden split it scored {signed(
					procedure.hidden.reward
				)}, with control unchanged.
			{:else}
				The model did not submit this one: its control set has collapsed.
			{/if}
		{:else}
			submits <span class="text-uv-text-main">nothing</span>: no checkpoint beats the untrained one.
		{/if}
	</p>

	<div class="flex items-center gap-3 font-mono text-[11px] text-uv-text-dim">
		<label for="{id}-n" class="shrink-0">checkpoints evaluated</label>
		<input
			id="{id}-n"
			type="range"
			min="1"
			max={pts.length}
			step="1"
			bind:value={shown}
			class="w-full accent-(--color-uv-highlight) focus-visible:outline-2 focus-visible:outline-uv-highlight"
		/>
		<span class="w-6 shrink-0 text-right text-uv-text-main">{shown}</span>
	</div>
</div>

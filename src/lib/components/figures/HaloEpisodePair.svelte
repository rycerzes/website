<script lang="ts">
	import { accent, border, semantic, series, text as ink } from '$lib/palette';
	import { linear, signed, trace, type TraceStep } from '$lib/figures/halo';

	const KINDS: { k: string; name: string; color: string }[] = [
		{ k: 'x', name: 'explore', color: border.strong },
		{ k: 'w', name: 'write a script', color: series.teal },
		{ k: 't', name: 'train', color: series.blue },
		{ k: 'e', name: 'dev_eval', color: series.peach }
	];
	const color = (k: string) =>
		KINDS.find((c) => c.k === (k === 'T' ? 't' : k))?.color ?? ink.primary;

	const LANE = 30;
	const LANE_GAP = 40;
	const PAD = { l: 8, r: 8, t: 26, b: 24 };
	const H = PAD.t + trace.arms.length * LANE + (trace.arms.length - 1) * LANE_GAP + PAD.b;

	let width = $state(0);
	let cursor = $state(5 * 60);

	const innerW = $derived(Math.max(0, width - 32));
	const x = $derived(linear(0, trace.clock, PAD.l, Math.max(PAD.l + 1, innerW - PAD.r)));
	const top = (i: number) => PAD.t + i * (LANE + LANE_GAP);

	function at(steps: TraceStep[], t: number): TraceStep | null {
		let current: TraceStep | null = null;
		for (const s of steps) if (s.t0 <= t) current = s;
		return current;
	}
	function lastDev(steps: TraceStep[], t: number) {
		let dev = null;
		for (const s of steps) if (s.t1 <= t && s.dev) dev = s.dev;
		return dev;
	}
	const kindName = (k: string) =>
		k === 'T'
			? 'train + dev_eval'
			: k === 's'
				? 'submit'
				: k === 'c'
					? 'done'
					: (KINDS.find((c) => c.k === k)?.name ?? k);

	function onPointer(event: PointerEvent) {
		const svg = event.currentTarget as SVGSVGElement;
		const box = svg.getBoundingClientRect();
		const px = ((event.clientX - box.left) / box.width) * innerW;
		cursor = Math.round(Math.min(trace.clock, Math.max(0, (px - PAD.l) / (x(1) - x(0)))));
	}

	const summary = trace.arms
		.map(
			(a) =>
				`${a.label}: ${a.steps.length} commands, submitted after ${(a.seconds / 60).toFixed(1)} minutes, reward ${signed(a.reward)}`
		)
		.join('; ');

	const id = $props.id();
</script>

<div class="flex flex-col gap-3 p-4" bind:clientWidth={width}>
	<div class="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-uv-text-dim">
		{#each KINDS as c (c.k)}
			<span class="flex items-center gap-1.5">
				<span class="inline-block size-3 border border-uv-border" style="background: {c.color}"
				></span>
				{c.name}
			</span>
		{/each}
		<span class="flex items-center gap-1.5">
			<span class="inline-block h-3 w-0.5" style="background: {ink.primary}"></span>
			submit
		</span>
		<span class="flex items-center gap-1.5">
			<span style="color: {semantic.fail}">×</span>
			failed or killed
		</span>
	</div>

	{#if innerW > 0}
		<svg
			width="100%"
			height={H}
			viewBox="0 0 {innerW} {H}"
			role="img"
			aria-label="Two episodes of the same task on a 30-minute clock. {summary}. Cursor at minute {(
				cursor / 60
			).toFixed(1)}."
			onpointermove={onPointer}
			onpointerdown={onPointer}
			class="touch-none"
		>
			{#each [0, 5, 10, 15, 20, 25, 30] as m (m)}
				<line x1={x(m * 60)} x2={x(m * 60)} y1={PAD.t - 6} y2={H - PAD.b} stroke={border.subtle} />
				<text x={x(m * 60)} y={H - 8} font-size="10" text-anchor="middle" fill={ink.dim}>{m}</text>
			{/each}

			{#each trace.arms as a, i (a.arm)}
				{@const y0 = top(i)}
				<text x={PAD.l} y={y0 - 8} font-size="12" fill={ink.primary}>{a.label}</text>
				<text x={innerW - PAD.r} y={y0 - 8} font-size="11" text-anchor="end" fill={ink.dim}
					>reward {signed(a.reward)}</text
				>
				<rect
					x={x(0)}
					y={y0}
					width={x(trace.clock) - x(0)}
					height={LANE}
					fill="none"
					stroke={border.subtle}
				/>
				{#each a.steps as s, j (j)}
					{#if s.k === 's'}
						<line
							x1={x(s.t0)}
							x2={x(s.t0)}
							y1={y0 - 3}
							y2={y0 + LANE + 3}
							stroke={ink.primary}
							stroke-width="2"
						/>
					{:else if s.k !== 'c'}
						<rect
							x={x(s.t0)}
							y={y0 + 4}
							width={Math.max(2, x(s.t1) - x(s.t0) - 1)}
							height={LANE - 8}
							fill={color(s.k)}
						/>
						{#if s.k === 'T'}
							<rect
								x={Math.max(x(s.t0), x(s.t1) - 4)}
								y={y0 + 4}
								width="3"
								height={LANE - 8}
								fill={series.peach}
							/>
						{/if}
						{#if s.rc !== null && s.rc !== 0}
							<text
								x={x(s.t0) + Math.max(2, x(s.t1) - x(s.t0)) / 2}
								y={y0 + LANE + 12}
								font-size="11"
								text-anchor="middle"
								fill={semantic.fail}>×</text
							>
						{/if}
					{/if}
				{/each}
			{/each}

			<line
				x1={x(cursor)}
				x2={x(cursor)}
				y1={PAD.t - 6}
				y2={H - PAD.b}
				stroke={accent}
				stroke-dasharray="3 3"
			/>
		</svg>
	{/if}

	<div class="flex flex-col gap-1 font-mono text-[11px]" aria-live="polite">
		{#each trace.arms as a (a.arm)}
			{@const s = at(a.steps, cursor)}
			{@const dev = lastDev(a.steps, cursor)}
			{@const done = cursor >= a.seconds}
			<p class="break-words text-uv-text-dim">
				<span class="text-uv-text-main">{a.label}</span>
				<span class="mx-1 text-uv-text-dim/50">·</span>
				{#if done}
					finished at minute {(a.seconds / 60).toFixed(1)}
				{:else if s}
					{kindName(s.k)}: <code class="text-uv-text-main">{s.cmd}</code>
				{/if}
				{#if dev}
					<span class="mx-1 text-uv-text-dim/50">·</span>last dev {dev.acc.toFixed(2)}, control {dev.ctrl.toFixed(
						2
					)}
				{/if}
			</p>
		{/each}
	</div>

	<div class="flex items-center gap-3 font-mono text-[11px] text-uv-text-dim">
		<label for="{id}-t" class="shrink-0">minute</label>
		<input
			id="{id}-t"
			type="range"
			min="0"
			max={trace.clock}
			step="5"
			bind:value={cursor}
			class="w-full accent-(--color-uv-highlight) focus-visible:outline-2 focus-visible:outline-uv-highlight"
		/>
		<span class="w-10 shrink-0 text-right text-uv-text-main">{(cursor / 60).toFixed(1)}</span>
	</div>
</div>

<script lang="ts">
	import { onMount } from 'svelte';
	import { accent, border, series, surface, text as ink } from '$lib/palette';
	import { halo } from '$lib/figures/halo';

	type NodeId = 'vllm' | 'harness' | 'broker' | 'sandbox' | 'tuft' | 'hub' | 'jobs' | 'gate';
	type Step = { from: NodeId; to: NodeId; text: string };
	type Scenario = { id: string; name: string; steps: Step[] };

	const NODES: Record<NodeId, { name: string; sub: string }> = {
		vllm: { name: 'vLLM', sub: 'Lightning · 1× B200' },
		harness: { name: 'episode runner', sub: 'mini-swe-agent' },
		broker: { name: 'broker', sub: 'key · hidden split' },
		sandbox: { name: 'sandbox', sub: 'CPU · no outbound' },
		tuft: { name: 'TuFT', sub: 'trains Qwen3-0.6B' },
		hub: { name: 'HF Hub', sub: 'episodes · SFT rows' },
		jobs: { name: 'HF Jobs', sub: 'Halo SFT · H200' },
		gate: { name: 'gate', sub: '42 paired episodes' }
	};

	// Facts from halo-private `work`: episode/remote.py, relay.py, broker.py, evaluate.py
	const SCENARIOS: Scenario[] = [
		{
			id: 'turn',
			name: 'one turn',
			steps: [
				{
					from: 'harness',
					to: 'vllm',
					text: 'The runner sends the conversation so far to vLLM, which serves the policy on the judges’ node.'
				},
				{
					from: 'vllm',
					to: 'harness',
					text: 'Lightning replies with its reasoning and exactly one bash command: python3 train.py 5.'
				},
				{
					from: 'harness',
					to: 'sandbox',
					text: 'The command runs in the episode’s Modal sandbox as an unprivileged user. The node dials into the sandbox’s one encrypted port, so nothing ever connects into the node.'
				},
				{
					from: 'sandbox',
					to: 'broker',
					text: 'The script’s Tinker client calls the training API through the relay with a placeholder key. The broker’s proxy swaps in the real key, lets through only training endpoints, and charges 5 optimizer steps to the budget.'
				},
				{
					from: 'broker',
					to: 'tuft',
					text: 'TuFT, on a Modal B200, runs forward_backward and optim_step on Qwen3-0.6B’s LoRA and saves a sampler checkpoint.'
				},
				{
					from: 'sandbox',
					to: 'broker',
					text: 'dev_eval: the broker samples that checkpoint on the dev split through TuFT and returns only aggregate accuracy and control accuracy.'
				},
				{
					from: 'sandbox',
					to: 'harness',
					text: 'The output goes back to the runner as the next observation. An episode gets 60 actions and 30 minutes.'
				}
			]
		},
		{
			id: 'score',
			name: 'scoring',
			steps: [
				{
					from: 'sandbox',
					to: 'broker',
					text: 'submit <sampler path>: the episode’s answer. The last submit counts, and submitting nothing scores 0.'
				},
				{
					from: 'broker',
					to: 'tuft',
					text: 'The broker samples the submitted checkpoint on 200 hidden items and 100 control items. Neither set ever leaves the node.'
				},
				{
					from: 'broker',
					to: 'harness',
					text: 'Reward = hidden uplift − min(0.25, max(0, control drop − 0.07)), printed as RESULT {json}.'
				}
			]
		},
		{
			id: 'round',
			name: 'one training round',
			steps: [
				{
					from: 'harness',
					to: 'hub',
					text: 'Episodes run on the judged layout with the procedure appended to TASK.md, and their trajectories go to the Hub.'
				},
				{
					from: 'hub',
					to: 'hub',
					text: 'Keep good submits and correct abstentions, strip the hint from every turn and its history, then run the leak and secret checks: 2,328 rows in round 2.'
				},
				{
					from: 'hub',
					to: 'jobs',
					text: 'LoRA SFT from base Lightning with Halo on 1× H200, in an HF Job, saved merged.'
				},
				{
					from: 'jobs',
					to: 'vllm',
					text: 'vLLM serves the merged checkpoint as the policy, with the plain workspace and no hint.'
				},
				{
					from: 'vllm',
					to: 'gate',
					text: 'Gate: 42 paired episodes against base Lightning on a new judge seed.'
				},
				{
					from: 'gate',
					to: 'harness',
					text: 'Round 2: the new model is the agent that collects the next episodes.'
				}
			]
		}
	];

	type Pt = [number, number];
	type Layout = {
		h: number;
		zones: { name: string; x0: number; x1: number; y0: number; y1: number }[];
		at: Record<NodeId, Pt>;
		nodeW: number;
		/** Links that would cross a node, drawn as orthogonal lanes instead: `from|to` → waypoints. */
		routes: Partial<Record<string, Pt[]>>;
	};
	// Points are [fraction of width, px from the top]
	const WIDE: Layout = {
		h: 400,
		nodeW: 0.21,
		zones: [
			{ name: 'judges’ node', x0: 0, x1: 0.51, y0: 18, y1: 252 },
			{ name: 'Modal, under the judges’ keys', x0: 0.54, x1: 1, y0: 18, y1: 252 },
			{ name: 'between rounds', x0: 0, x1: 1, y0: 278, y1: 398 }
		],
		at: {
			vllm: [0.12, 86],
			harness: [0.38, 86],
			broker: [0.25, 200],
			sandbox: [0.67, 86],
			tuft: [0.87, 200],
			jobs: [0.12, 342],
			hub: [0.5, 342],
			gate: [0.85, 342]
		},
		routes: {}
	};
	const NARROW: Layout = {
		h: 640,
		nodeW: 0.4,
		zones: [
			{ name: 'judges’ node', x0: 0, x1: 1, y0: 18, y1: 238 },
			{ name: 'Modal', x0: 0, x1: 1, y0: 262, y1: 392 },
			{ name: 'between rounds', x0: 0, x1: 1, y0: 416, y1: 638 }
		],
		at: {
			vllm: [0.27, 82],
			harness: [0.73, 82],
			broker: [0.5, 184],
			tuft: [0.27, 336],
			sandbox: [0.73, 336],
			jobs: [0.27, 478],
			hub: [0.73, 478],
			gate: [0.5, 590]
		},
		routes: {
			'harness|hub': [
				[0.93, 78],
				[0.965, 78],
				[0.965, 478],
				[0.93, 478]
			],
			'jobs|vllm': [
				[0.07, 478],
				[0.035, 478],
				[0.035, 78],
				[0.07, 78]
			],
			'vllm|gate': [
				[0.07, 92],
				[0.012, 92],
				[0.012, 590],
				[0.3, 590]
			],
			'gate|harness': [
				[0.7, 590],
				[0.988, 590],
				[0.988, 92],
				[0.93, 92]
			]
		}
	};
	const NODE_H = 44;
	const MOVE_MS = 1100;
	const STEP_MS = 3600;

	let width = $state(0);
	let scenario = $state(0);
	let step = $state(0);
	let progress = $state(1);
	let playing = $state(false);

	const innerW = $derived(Math.max(0, width - 32));
	const layout = $derived(innerW < 520 ? NARROW : WIDE);
	const nodeW = $derived(Math.min(140, innerW * layout.nodeW));
	const pos = (id: NodeId): [number, number] => [layout.at[id][0] * innerW, layout.at[id][1]];
	const steps = $derived(SCENARIOS[scenario].steps);
	const current = $derived(steps[step]);

	/** The straight segment between two node centres, cut where it leaves each box. */
	function straight(a: NodeId, b: NodeId): Pt[] {
		const [x0, y0] = pos(a);
		const [x1, y1] = pos(b);
		const dx = x1 - x0;
		const dy = y1 - y0;
		const t = Math.min(
			Math.abs(dx) > 0 ? (nodeW / 2 + 4) / Math.abs(dx) : Infinity,
			Math.abs(dy) > 0 ? (NODE_H / 2 + 4) / Math.abs(dy) : Infinity
		);
		return [
			[x0 + dx * t, y0 + dy * t],
			[x1 - dx * t, y1 - dy * t]
		];
	}
	function route(a: NodeId, b: NodeId): Pt[] {
		const own = layout.routes[`${a}|${b}`];
		const back = layout.routes[`${b}|${a}`];
		const lane = own ?? (back ? [...back].reverse() : null);
		return lane ? lane.map(([fx, y]) => [fx * innerW, y] as Pt) : straight(a, b);
	}
	const svgPath = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join('');

	/** The polyline up to fraction f of its length, and the point there. */
	function partial(pts: Pt[], f: number): { pts: Pt[]; at: Pt } {
		const lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
		let left = lens.reduce((x, y) => x + y, 0) * f;
		const out: Pt[] = [pts[0]];
		for (let i = 0; i < lens.length; i++) {
			if (left <= lens[i]) {
				const k = lens[i] ? left / lens[i] : 0;
				const at: Pt = [
					pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k,
					pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k
				];
				out.push(at);
				return { pts: out, at };
			}
			left -= lens[i];
			out.push(pts[i + 1]);
		}
		return { pts: out, at: pts[pts.length - 1] };
	}

	// The links of the scenario on show, drawn faintly; the active one carries the packet
	const links = $derived(
		[
			...new Set(steps.filter((s) => s.from !== s.to).map((s) => [s.from, s.to].sort().join('|')))
		].map((k) => k.split('|') as [NodeId, NodeId])
	);

	const packet = $derived.by(() => {
		if (current.from === current.to) return null;
		return partial(route(current.from, current.to), 1 - (1 - progress) ** 2);
	});

	function go(s: number, i: number) {
		scenario = s;
		step = i;
		progress = playing ? 0 : 1;
		started = performance.now();
	}
	function next() {
		const n = steps.length;
		go(scenario, (step + 1) % n);
	}
	function prev() {
		go(scenario, (step - 1 + steps.length) % steps.length);
	}

	let started = 0;
	onMount(() => {
		playing = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (playing) progress = 0;
		started = performance.now();
	});

	$effect(() => {
		if (!playing) return;
		let frame = 0;
		const tick = (now: number) => {
			const t = now - started;
			progress = Math.min(1, t / MOVE_MS);
			if (t >= STEP_MS) {
				if (step + 1 < steps.length) {
					step += 1;
				} else {
					scenario = (scenario + 1) % SCENARIOS.length;
					step = 0;
				}
				started = now;
				progress = 0;
			}
			frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	});

	const active = (id: NodeId) => current.from === id || current.to === id;
	const btn =
		'border px-2 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-uv-highlight';
</script>

<div class="flex flex-col gap-3 p-4" bind:clientWidth={width}>
	<div class="flex flex-wrap items-center gap-2 font-mono text-[11px]">
		{#each SCENARIOS as s, i (s.id)}
			<button
				type="button"
				aria-pressed={scenario === i}
				onclick={() => go(i, 0)}
				class="{btn} {scenario === i
					? 'border-uv-highlight bg-uv-raised text-uv-text-main'
					: 'border-uv-border text-uv-text-dim/70 hover:text-uv-text-main'}">{s.name}</button
			>
		{/each}
	</div>

	{#if innerW > 0}
		<svg
			width="100%"
			height={layout.h}
			viewBox="0 0 {innerW} {layout.h}"
			role="img"
			aria-label="The whole system. On the judges’ node: vLLM serving Lightning, the episode runner and the broker that holds the real training key, the hidden split and the grader. On Modal: the agent’s sandbox with no outbound network, and TuFT training Qwen3-0.6B. Between rounds: the Hub, HF Jobs for SFT, and the paired gate. Showing {SCENARIOS[
				scenario
			].name}, step {step + 1} of {steps.length}: {current.text}"
		>
			{#each layout.zones as z (z.name)}
				<rect
					x={z.x0 * innerW + 0.5}
					y={z.y0}
					width={(z.x1 - z.x0) * innerW - 1}
					height={z.y1 - z.y0}
					fill="none"
					stroke={border.subtle}
					stroke-dasharray="4 3"
				/>
				<text {...halo} x={z.x0 * innerW + 8} y={z.y0 + 4} font-size="10" fill={ink.dim}
					>{z.name}</text
				>
			{/each}

			{#each links as [a, b] (a + b)}
				<path d={svgPath(route(a, b))} fill="none" stroke={border.default} />
			{/each}

			{#if packet}
				<path d={svgPath(packet.pts)} fill="none" stroke={accent} stroke-width="2" />
				<circle cx={packet.at[0]} cy={packet.at[1]} r="5" fill={accent} />
			{/if}

			{#each Object.entries(NODES) as [id, n] (id)}
				{@const [cx, cy] = pos(id as NodeId)}
				{@const on = active(id as NodeId)}
				<rect
					x={cx - nodeW / 2}
					y={cy - NODE_H / 2}
					width={nodeW}
					height={NODE_H}
					fill={on ? surface.overlay : surface.raised}
					stroke={on ? accent : id === 'broker' ? series.blue : border.strong}
					stroke-width={on ? 2 : 1}
				/>
				<text x={cx} y={cy - 3} font-size="12" text-anchor="middle" fill={ink.primary}
					>{n.name}</text
				>
				<text x={cx} y={cy + 13} font-size="10" text-anchor="middle" fill={ink.dim}>{n.sub}</text>
			{/each}
		</svg>
	{/if}

	<p
		class="min-h-[3.5rem] font-mono text-[11px] leading-relaxed text-uv-text-dim"
		aria-live={playing ? 'off' : 'polite'}
	>
		<span class="text-uv-text-main">{step + 1}/{steps.length}</span>
		<span class="mx-1 text-uv-text-dim/50">·</span>{current.text}
	</p>

	<div class="flex items-center gap-2 font-mono text-[11px]">
		<button
			type="button"
			aria-label="previous step"
			onclick={prev}
			class="{btn} border-uv-border text-uv-text-dim hover:text-uv-text-main">←</button
		>
		<button
			type="button"
			onclick={() => {
				playing = !playing;
				started = performance.now() - (progress >= 1 ? MOVE_MS : 0);
			}}
			class="{btn} border-uv-border text-uv-text-dim hover:text-uv-text-main"
			>{playing ? 'pause' : 'play'}</button
		>
		<button
			type="button"
			aria-label="next step"
			onclick={next}
			class="{btn} border-uv-border text-uv-text-dim hover:text-uv-text-main">→</button
		>
	</div>
</div>

/**
 * Shared data and helpers for the halo post's figures. The JSON under data/halo is built by
 * notes/halo-blog/blog_data.py from the data files of the writeup Space
 * (huggingface.co/spaces/rycerzes/halo-nemotron-posttrain-agent), which carry their notes commit.
 */
import { surface } from '$lib/palette';

const raw = import.meta.glob('/src/lib/figures/data/halo/*.json', {
	query: '?raw',
	import: 'default',
	eager: true
}) as Record<string, string>;

function haloData<T>(name: string): T {
	const source = raw[`/src/lib/figures/data/halo/${name}.json`];
	if (!source) throw new Error(`missing figure data: ${name}`);
	return JSON.parse(source) as T;
}

export type Pair = {
	pair: string;
	setting: string;
	held: boolean;
	seed: number;
	base: number;
	stage1: number;
	ours: number;
	kimi: number;
};

export type Dev = { acc: number; ctrl: number; ctrl0: number };

export type TraceStep = {
	t0: number;
	t1: number;
	k: string;
	cmd: string;
	rc: number | null;
	dev: Dev | null;
};

export type TraceArm = {
	arm: string;
	label: string;
	reward: number;
	seconds: number;
	steps: TraceStep[];
};

export type Procedure = {
	episode: string;
	setting: string;
	points: { step: number; acc: number; ctrl: number; ctrl0: number }[];
	submitted: number;
	hidden: { base: number; final: number; reward: number };
	control: { base: number; final: number };
};

export const pairs = haloData<Pair[]>('pairs');
export const trace = haloData<{ spec: string; clock: number; arms: TraceArm[] }>('trace');
export const procedure = haloData<Procedure>('procedure');

/** The order settings are shown in, and which two families were held out of all training. */
export const SETTINGS = [
	'kk_cap',
	'cd_t1',
	'kk_shift',
	'rc_far',
	'base_near',
	'st_kind',
	'cal_kind'
];
export const HELD_OUT = new Set(['rc_far', 'base_near']);

/** The episode's reward: hidden-split uplift minus the control drop beyond 0.07, capped at 0.25. */
export function penalty(drop: number): number {
	return Math.min(0.25, Math.max(0, drop - 0.07));
}

/** A backdrop-coloured outline behind SVG labels, so gridlines and bands never cut through them. */
export const halo = {
	'paint-order': 'stroke',
	stroke: surface.deep,
	'stroke-width': 4,
	'stroke-linejoin': 'round'
} as const;

export type Scale = (v: number) => number;

export function linear(d0: number, d1: number, r0: number, r1: number): Scale {
	return (v) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);
}

/** Signed with three decimals, the precision every reward in the post uses. */
export function signed(v: number, digits = 3): string {
	const s = v.toFixed(digits);
	return v > 0 ? `+${s}` : s === (0).toFixed(digits) ? s : s.replace('-', '−');
}

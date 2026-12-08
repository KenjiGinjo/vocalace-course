import type { Place, VocalTractParams } from "../params";
/** One articulation state: everything the sound can change. */
export interface State {
    f: number;
    h: number;
    tip: number;
    round: number;
    open: number;
    vel: number;
    clos: number;
    fric: number;
    burst: number;
    nasal: number;
    fv: number;
    th: number;
    tv: number;
}
export interface Key {
    t: number;
    s: State;
}
export declare const REST: Readonly<State>;
/** The steady mouth of a sound: the target (and, for a glide, the second target). Used to string sounds into a word. */
export declare function targetsOf(sym: string): {
    a: State;
    b?: State;
};
/** How long the sound part of a timeline lasts: the recording's speech, at least 120 ms. */
export declare const speechSpan: (speechMs: number) => number;
export declare function timeline(sym: string, speechMs?: number): Key[];
/** Index of the key where the sound itself begins: when the mouth arrives, or the release for stops/affricates, the tap for a flap. */
export declare function soundKey(sym: string): number;
/** The state at time `t` (ms), eased between keys; loops past the end. */
export declare function sampleTimeline<S extends State = State>(K: readonly {
    t: number;
    s: S;
}[], t: number): S;
/** What stays fixed while one sound plays. */
export interface Context {
    /** Whether a sound is playing at all (the resting view has no airflow). */
    sounding: boolean;
    voiced: boolean;
    contact: readonly [number, number];
    seal: number;
    bilabial: boolean;
}
export declare const RESTING: Context;
export declare function contextFor(sym: string, contactOf: (p: Place) => readonly [number, number]): Context;
/** Articulation state → model parameters. */
export declare function toParams(s: State, ctx: Context): VocalTractParams;

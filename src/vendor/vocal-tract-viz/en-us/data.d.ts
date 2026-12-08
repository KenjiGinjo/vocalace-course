import type { Place } from "../params";
export type Manner = "plosive" | "affricate" | "fricative" | "nasal" | "lateral" | "approximant" | "flap";
/** Vowel target: f = frontness, h = tongue height, r = lip rounding (all 0..1). */
export interface VowelPos {
    f: number;
    h: number;
    r: number;
}
export type Articulation = {
    t: "v";
    v: VowelPos;
    g?: VowelPos;
    rhotic?: boolean;
}
/** `back`: the back of the tongue is also raised toward the soft palate (velarized), as in dark /ɫ/. */
 | {
    t: "c";
    p: Place;
    m: Manner;
    vd: 0 | 1;
    back?: true;
};
export type Cell = readonly [symbol: string, example: string] | null;
export declare const VOICELESS: string[];
/** The US chart, grouped like VocalAce's phonetics page (Cambridge-style notation). */
export declare const CHART: {
    vowels: Cell[];
    weak: Cell[];
    diph: Cell[];
    rvowels: Cell[];
    cons: Cell[];
    flap: Cell[];
};
/** Articulation of each US chart sound. Captions live in the host app. */
export declare const SOUND: Record<string, Articulation>;
export declare function hasSound(sym: string): boolean;

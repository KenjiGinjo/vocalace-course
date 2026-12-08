import { type VocalTractParams } from "../params";
export interface SpeechSpan {
    on: number;
    off: number;
}
export interface ClipSegment {
    /** Chart symbol. */
    sym: string;
    /** Timeline start (ms). */
    a: number;
    /** Timeline end (ms). */
    b: number;
}
export interface Clip {
    /** Length of the timeline (ms). */
    end: number;
    /** Timeline position (ms) where the audio starts. */
    snd: number;
    /** Asset id the host uses to load mouth.svg / mouth.json / mouth.mp3. */
    src: string;
    /** Where speech really starts inside the mp3 (ms). */
    onsetMs: number;
    /** Each sound's span on the timeline. */
    segments: readonly ClipSegment[];
    /** Model parameters at timeline position `t` (ms). */
    params(t: number): VocalTractParams;
}
/** One chart sound. */
export declare function soundClip(sym: string, opts: {
    src: string;
    speech: SpeechSpan;
}): Clip;

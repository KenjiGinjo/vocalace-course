import type { Clip, SpeechSpan } from "./clip";
export interface Phone {
    sym: string;
    /** Share of the word's speech this sound takes. */
    w: number;
}
/** A word as a clip. `speech` is where speech starts and ends inside its mp3 (ms). */
export declare function wordClip(src: string, phones: readonly Phone[], speech: SpeechSpan): Clip;

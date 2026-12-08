import { type Labels } from "./markup";
import { type VocalTractParams } from "./params";
export interface VocalTractOptions {
    /** Captions on the diagram. Omitted ones keep their default; `false` (or an empty string) hides them. */
    labels?: Partial<Labels> | false;
}
/**
 * A mid-sagittal head (facing left). Give it a number for each moving part and it draws.
 *
 * ```ts
 * const vt = new VocalTract(document.querySelector("#diagram")!);
 * vt.set({ tongueFront: 0.9, tongueHeight: 0.6, tipLift: 1, jawOpen: 0.26 });
 * vt.reset();
 * ```
 */
export declare class VocalTract {
    readonly element: SVGSVGElement;
    private readonly parts;
    /** What was last written to each attribute: a repeated value never touches the DOM. */
    private readonly written;
    private params;
    private clock;
    private destroyed;
    private readonly chin;
    private readonly bridge;
    private readonly tongue;
    private readonly upper;
    private readonly lower;
    constructor(host: HTMLElement, options?: VocalTractOptions);
    /**
     * Apply parameters; anything you leave out keeps its last value.
     * `ms` is a running clock (milliseconds) that drives the small jitters:
     * airflow dashes, the vocal-fold buzz, the hiss marks.
     */
    set(patch: Partial<VocalTractParams>, ms?: number): this;
    /** Every parameter back to {@link DEFAULTS}: the relaxed mouth. */
    reset(): this;
    /** A copy of the current parameters. */
    get(): VocalTractParams;
    /** Remove the diagram from its host. The instance is unusable afterwards. */
    destroy(): void;
    /** Merge `patch` into the current parameters; true if anything that affects the pose changed. */
    private apply;
    private attr;
    /** Everything that follows from the parameters alone. */
    private drawPose;
    /** The small jitters: they change with the clock even while the pose holds still. */
    private drawMotion;
    /** Opening swings the front of the jaw down about the hinge; the chin skin follows. */
    private drawJaw;
    private drawTongue;
    /** Lips pressed together for p b m; drawn forward and together when rounded; the lower one tucked for f v. */
    private drawLips;
    /** Closure (touching), friction (hissing), burst (released) at the contact point. */
    private drawMarks;
}

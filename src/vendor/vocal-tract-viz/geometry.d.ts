import type { Point } from "./params";
export declare const JAW_HINGE: Point;
/** Degrees of jaw swing per unit of `jawOpen`. */
export declare const JAW_DEG = 10;
export declare const VEL_PIVOT: Point;
/** Soft-palate swing, in degrees, when fully lowered. */
export declare const VEL_DEG = 36;
export declare const CHIN_J: Point;
export declare const CHIN_C1: Point;
export declare const CHIN_T: Point;
export declare const CHIN_T2: Point;
export declare const CHIN_A = "M245,492 C230,486 192,484 174,500 C160,516 166,548 176,575 C190,612 196,660 200,700 C204,760 212,792 224,812 C236,826 270,830 330,834";
export declare const TONGUE_BOTTOM = "C650,731 590,716 540,712 C480,712 430,726 380,745 C377,725 376,700 372,680 C368,650 366,625 360,595 C357,575 356,560 355,548";
export declare const WALL_FRONT = "C636,1020 622,985 628,955 C638,915 672,872 706,832 C728,806 745,788 752,772";
export declare const VELUM_SHAPE = "M585,298 L665,262 L675,262 C740,262 782,285 797,340 L797,400 C790,412 778,416 772,412 C758,385 750,347 730,332 C700,316 640,310 590,303 Z";
export declare const AIR_ORAL: string;
export declare const AIR_NASAL: string;
export declare const clamp: (v: number, a: number, b: number) => number;
export declare const lerp: (a: number, b: number, k: number) => number;
export declare const pt: (p: Point) => string;
/** Rotate a point about the jaw hinge. */
export declare function rotJaw(p: Point, deg: number): Point;
/** Catmull-Rom through every point, written as cubic Béziers: smooth, never overshooting. */
export declare function smooth(P: readonly Point[]): string;
export declare function tonguePath(front: number, height: number, tipLift: number, tipForward: number, squeeze: number): string;
export interface LipShape {
    /** Open outline, for the stroke. */
    line: string;
    /** Closed shape, for the fill. */
    fill: string;
}
export declare function upperLip(round: number): LipShape;
/** `tuck` draws the whole top edge of the lip up (and a little back) so it rests against the upper teeth. */
export declare function lowerLip(round: number, tuck?: number): LipShape;
/** Lips pressed together (p b m): fills the gap between the two lips. */
export declare function lipBridge(jawDeg: number): {
    fill: string;
    line: string;
};
/** The line and the skin under the chin, redrawn each frame so they stay joined to the neck. */
export declare function chinPaths(jawDeg: number): {
    line: string;
    skin: string;
};

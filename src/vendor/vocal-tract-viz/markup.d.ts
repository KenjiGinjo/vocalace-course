/** Every slot the model draws into. */
export declare const PART_NAMES: readonly ["jaw", "tongue", "velum", "velumTop", "chinLine", "chinSkin", "airOral", "airNasal", "closure", "friction", "burst", "folds", "larynx", "buzz", "bridge", "bridgeFill", "bridgeLine", "upLip", "upLipFill", "upLipLine", "lowLip", "lowLipFill", "lowLipLine"];
export type PartName = (typeof PART_NAMES)[number];
/** The four captions drawn on the diagram. An empty string leaves that caption out. */
export interface Labels {
    tongue: string;
    velum: string;
    nasalCavity: string;
    vocalFolds: string;
}
export declare const DEFAULT_LABELS: Readonly<Labels>;
/** The SVG for one instance. The artwork is built once; only the ids and the captions differ per call. */
export declare function buildMarkup(uid: string, labels?: Labels): string;

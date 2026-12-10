/** Couleurs sRGB mesurées sur les photos catalogue (papier = dessus éclairé, encre = aplat plein). */

export const CHOCO = {
  dark: '#2a160e',
  milk: '#6a3d25',
  caramel: '#6b3a1c',
};

/** Décor du dessus : zébrures, feuille d'or, grué, transfert. */
export type Decor = 'drizzle' | 'leaf' | 'nibs' | 'transfer';

/**
 * doree = bouchée sous aluminium froissé en caissette ; bonbon = papillote torsadée ;
 * vague = praline ondulée (géométries GLB `public/3d/pieces`).
 */
export type RowKind = 'drop' | 'disc' | 'rocher' | 'wrap' | 'flor' | 'doree' | 'bonbon' | 'vague';
export type Row = {
  kind: RowKind;
  color?: string;
  gold?: boolean;
  decor?: Decor;
  /** Papillote : papier + encre optionnelle (motif cachemire). */
  wrap?: { paper: string; ink?: string; metal?: boolean };
};

export type GridPiece = {
  kind: 'disc' | 'rocher' | 'bar' | 'cube' | 'ball' | 'wrap' | 'doree' | 'bonbon' | 'vague';
  color: string;
  metal?: boolean;
  decor?: Decor;
};

export type Tray = { type: 'grid3'; cells: GridPiece[] } | { type: 'rows'; rows: Row[] };

export type BookDesign = {
  id: string;
  label: string;
  cm: [number, number, number];
  paper: string;
  ink: string;
  interior: string;
  /** photo = textures CC3 validées ; mask = masques encre recolorés ; art = illustration dessus + dos. */
  print: 'photo' | 'mask' | 'art';
  art?: { top: string; spine: string; lidInner: string };
  tray: Tray;
};

const CC3_CELLS: GridPiece[] = [
  { kind: 'rocher', color: CHOCO.milk },
  { kind: 'bar', color: CHOCO.milk },
  { kind: 'disc', color: CHOCO.dark, decor: 'nibs' },
  { kind: 'vague', color: CHOCO.milk },
  { kind: 'cube', color: '#3d8b78' },
  { kind: 'rocher', color: CHOCO.milk },
  { kind: 'disc', color: '#e8dcc5', decor: 'drizzle' },
  { kind: 'disc', color: CHOCO.milk },
  { kind: 'bar', color: CHOCO.dark, decor: 'transfer' },
];

const COPPER = '#c27a4e';
const DOREE_GOLD = '#d6ad55';
const PAON_CELLS: GridPiece[] = [
  { kind: 'bar', color: CHOCO.milk },
  { kind: 'rocher', color: CHOCO.milk },
  { kind: 'ball', color: '#9a6a44' },
  { kind: 'bar', color: '#7a4a2e' },
  { kind: 'bonbon', color: '#a9d3e0' },
  { kind: 'disc', color: CHOCO.dark },
  { kind: 'doree', color: COPPER, metal: true },
  { kind: 'rocher', color: CHOCO.dark },
  { kind: 'wrap', color: '#d9a27a', metal: true },
];

const PLUME_CELLS: GridPiece[] = [
  { kind: 'wrap', color: '#e6cf8a', metal: true },
  { kind: 'bar', color: CHOCO.dark },
  { kind: 'doree', color: DOREE_GOLD, metal: true },
  { kind: 'bar', color: CHOCO.milk, decor: 'drizzle' },
  { kind: 'wrap', color: '#c9b27a', metal: true },
  { kind: 'rocher', color: CHOCO.milk },
  { kind: 'wrap', color: '#8a5a3a', metal: true },
  { kind: 'ball', color: '#c8954e' },
  { kind: 'cube', color: '#b98762' },
];

const CC1_ROWS: Row[] = [
  { kind: 'drop', color: CHOCO.milk },
  { kind: 'disc', color: CHOCO.dark, gold: true },
  { kind: 'rocher', color: CHOCO.milk },
  { kind: 'wrap', wrap: { paper: '#c5435e', ink: '#fde6e0' } },
  { kind: 'rocher', color: CHOCO.dark },
  { kind: 'flor' },
];

const CC2_ROWS: Row[] = [
  { kind: 'wrap', wrap: { paper: '#d03c63' } },
  { kind: 'flor' },
  { kind: 'rocher', color: CHOCO.dark },
  { kind: 'wrap', wrap: { paper: '#f3ece6', ink: '#c26b6f' } },
  { kind: 'drop', color: CHOCO.dark },
  { kind: 'drop', color: CHOCO.milk },
  { kind: 'rocher', color: CHOCO.dark },
];

const CC4_ROWS: Row[] = [
  { kind: 'rocher', color: CHOCO.milk },
  { kind: 'disc', color: CHOCO.dark, gold: true },
  { kind: 'wrap', wrap: { paper: '#a9d3ea' } },
  { kind: 'doree', color: DOREE_GOLD },
  { kind: 'wrap', wrap: { paper: '#a9d3ea', ink: '#5d8fb0' } },
  { kind: 'rocher', color: CHOCO.dark },
  { kind: 'flor' },
  { kind: 'drop', color: CHOCO.dark },
];

/* ------------------------------------------------------------------ */
/* Coffrets à couvercle télescopique (fond + couvercle séparé)         */
/* ------------------------------------------------------------------ */

export type TeaBox = { name: string; sub: string; body: string; bowl: string };
export type HoneyJar = { name: string; tint: string; lid: 'black' | 'cream' };

/** Secteur de billes autour du médaillon (sens horaire depuis le lobe gauche). */
export type HeartSector = { color: string; finish: 'pearl' | 'dust' };

export type TelescopeContent =
  | { type: 'columns'; rows: Row[] }
  | { type: 'heart'; sectors: HeartSector[] }
  /** Bocal verre, couvercle noir (logo client sur le dessus). */
  | { type: 'jar'; ball: HeartSector; band: string; mark: string; flavor: string }
  /** Sachet flow-pack noir 2 billes (logo client en face avant). */
  | { type: 'flowpack'; ball: HeartSector; flavor: string }
  | { type: 'honeyTea'; teas: TeaBox[]; jars: HoneyJar[] }
  | { type: 'discovery'; jars: { name: string; band: string }[]; rows: Row[]; ends: [Row, Row] };

export type TelescopeDesign = {
  kind: 'telescope';
  id: string;
  label: string;
  /** Fond : largeur × profondeur × hauteur (cm). */
  cm: [number, number, number];
  /** Hauteur du couvercle (cm). */
  lidH: number;
  paper: string;
  ink: string;
  interior: string;
  /** Dessus imprimé (fichiers /3d/textures/art) ; sinon logo dorure Hédonia sur papier. */
  art?: { top: string; side: string };
  ribbon?: boolean;
  content: TelescopeContent;
};

const SIG_RED = '#e9474f';
const SIG_RED_WRAP = '#d8263a';
const GOLD_FOIL = '#d9b265';

const SIG_SEQ: Row[] = [
  { kind: 'wrap', wrap: { paper: SIG_RED_WRAP } },
  { kind: 'drop', color: CHOCO.milk },
  { kind: 'rocher', color: CHOCO.dark },
  { kind: 'wrap', wrap: { paper: SIG_RED_WRAP } },
  { kind: 'disc', color: CHOCO.milk, gold: true },
  { kind: 'disc', color: CHOCO.dark, decor: 'transfer' },
  { kind: 'wrap', wrap: { paper: '#efe3c8' } },
  { kind: 'doree', color: GOLD_FOIL },
  { kind: 'rocher', color: CHOCO.dark },
  { kind: 'wrap', wrap: { paper: GOLD_FOIL, metal: true } },
  { kind: 'vague', color: CHOCO.dark },
  { kind: 'rocher', color: CHOCO.dark },
  { kind: 'bonbon', wrap: { paper: '#e24a5e' } },
  { kind: 'disc', color: '#efe0c4', decor: 'drizzle' },
  { kind: 'flor' },
  { kind: 'disc', color: CHOCO.dark, gold: true },
  { kind: 'wrap', wrap: { paper: '#e24a5e' } },
  { kind: 'rocher', color: CHOCO.dark },
];

export type StudioDesign = BookDesign | TelescopeDesign;
export const isTelescope = (d: StudioDesign): d is TelescopeDesign => (d as TelescopeDesign).kind === 'telescope';

const sig = (n: number) => Array.from({ length: n }, (_, k) => SIG_SEQ[k % SIG_SEQ.length]);

export const TELESCOPE_DESIGNS: TelescopeDesign[] = [
  {
    kind: 'telescope',
    id: 'LOVE',
    label: 'Love Box',
    cm: [26, 24, 3.6],
    lidH: 3.2,
    paper: '#1c1c1d',
    ink: '#e9e4dc',
    interior: '#151516',
    content: {
      type: 'heart',
      sectors: [
        { color: '#a99cba', finish: 'pearl' },
        { color: '#b5122c', finish: 'pearl' },
        { color: '#d9804c', finish: 'dust' },
        { color: '#c99d5e', finish: 'dust' },
        { color: '#7c3f24', finish: 'dust' },
        { color: '#b8c3cc', finish: 'pearl' },
      ],
    },
  },
  {
    kind: 'telescope',
    id: 'JAR',
    label: 'Bocal noir',
    cm: [9.6, 9.6, 9.8],
    lidH: 3,
    paper: '#0f0f10',
    ink: '#efeae2',
    interior: '#18181a',
    content: { type: 'jar', ball: { color: '#a4723f', finish: 'dust' }, band: '#c58a4f', mark: 'A', flavor: 'THE ORIGINAL' },
  },
  {
    kind: 'telescope',
    id: 'SACHET',
    label: 'Étui flow-pack',
    cm: [5.6, 8, 2.5],
    lidH: 0,
    paper: '#141415',
    ink: '#efeae2',
    interior: '#141415',
    content: { type: 'flowpack', ball: { color: '#8a5634', finish: 'dust' }, flavor: 'SALT & CARAMEL' },
  },
  { kind: 'telescope', id: 'SIG-S', label: 'Signature S', cm: [16, 12, 4], lidH: 3.4, paper: SIG_RED, ink: GOLD_FOIL, interior: SIG_RED, ribbon: true, content: { type: 'columns', rows: sig(6) } },
  { kind: 'telescope', id: 'SIG-M', label: 'Signature M', cm: [34, 12, 4], lidH: 3.4, paper: SIG_RED, ink: GOLD_FOIL, interior: SIG_RED, ribbon: true, content: { type: 'columns', rows: sig(14) } },
  { kind: 'telescope', id: 'SIG-L', label: 'Signature L', cm: [46, 12, 4], lidH: 3.4, paper: SIG_RED, ink: GOLD_FOIL, interior: SIG_RED, ribbon: true, content: { type: 'columns', rows: sig(18) } },
  {
    kind: 'telescope',
    id: 'HONEY',
    label: 'Honey & Tea',
    cm: [40, 15, 2.8],
    lidH: 3.4,
    paper: '#151413',
    ink: GOLD_FOIL,
    interior: '#121111',
    art: { top: 'floral-top.jpg', side: 'floral-side.jpg' },
    content: {
      type: 'honeyTea',
      teas: [
        { name: 'AGRUMES', sub: 'ROOIBOS', body: '#f2a33a', bowl: '#f2c23a' },
        { name: 'CUEILLETTE GOURMANDE', sub: 'THÉ VERT', body: '#8fc46c', bowl: '#e05540' },
        { name: 'EARL GREY', sub: 'THÉ NOIR', body: '#8a3a52', bowl: '#f2c23a' },
        { name: 'GINGEMBRE CURCUMA', sub: 'THÉ BIEN-ÊTRE', body: '#6cbcb4', bowl: '#3a3f55' },
        { name: 'GOÛT RUSSE', sub: 'THÉ VERT', body: '#8cc66a', bowl: '#f2c23a' },
      ],
      jars: [
        { name: 'MIEL À LA CANNELLE', tint: '#f3ece4', lid: 'black' },
        { name: 'MIEL À LA FLEUR D’ORANGER', tint: '#eef0e2', lid: 'cream' },
        { name: 'MIEL À LA ROSE', tint: '#f6e8ea', lid: 'cream' },
        { name: 'MIEL À LA GELÉE ROYALE', tint: '#f1ece6', lid: 'cream' },
        { name: 'MIEL DE NOËL', tint: '#f3efe6', lid: 'black' },
        { name: 'MIEL À LA PROPOLIS', tint: '#f6efe2', lid: 'cream' },
        { name: 'MIEL AU GINGEMBRE', tint: '#efe8f0', lid: 'cream' },
      ],
    },
  },
  {
    kind: 'telescope',
    id: 'DISCO',
    label: 'Discovery',
    cm: [38, 16, 4.5],
    lidH: 4,
    paper: '#151413',
    ink: GOLD_FOIL,
    interior: '#141414',
    art: { top: 'floral-top.jpg', side: 'floral-side.jpg' },
    content: {
      type: 'discovery',
      jars: [
        { name: 'CHRISTMAS', band: '#b27d62' },
        { name: 'CLASSIC', band: '#b8743e' },
        { name: 'FROZEN', band: '#b9bdc1' },
        { name: 'GOLDEN', band: '#c99c4c' },
      ],
      rows: [
        { kind: 'drop', color: CHOCO.dark },
        { kind: 'drop', color: '#9a5a2e' },
        { kind: 'rocher', color: CHOCO.milk },
      ],
      ends: [
        { kind: 'wrap', wrap: { paper: '#d39a78', metal: true } },
        { kind: 'wrap', wrap: { paper: '#e2c27c', metal: true } },
      ],
    },
  },
];

export const BOOK_DESIGNS: BookDesign[] = [
  { id: 'CC1', label: 'CC1', cm: [21, 21, 4.5], paper: '#c5435e', ink: '#fde6e0', interior: '#b0283a', print: 'mask', tray: { type: 'rows', rows: CC1_ROWS } },
  { id: 'CC2', label: 'CC2', cm: [24, 24, 4.5], paper: '#fff5f0', ink: '#a64d54', interior: '#3a1426', print: 'mask', tray: { type: 'rows', rows: CC2_ROWS } },
  { id: 'CC2T', label: 'CC2 terracotta', cm: [24, 24, 4.5], paper: '#c67a65', ink: '#332d2f', interior: '#2e1c1a', print: 'mask', tray: { type: 'rows', rows: CC2_ROWS } },
  { id: 'CC3', label: 'CC3', cm: [28, 28, 4.5], paper: '#7da390', ink: '#526762', interior: '#161817', print: 'photo', tray: { type: 'grid3', cells: CC3_CELLS } },
  { id: 'CC4', label: 'CC4', cm: [30, 30, 4.5], paper: '#56a2d2', ink: '#19405d', interior: '#12345a', print: 'mask', tray: { type: 'rows', rows: CC4_ROWS } },
  { id: 'CC4P', label: 'CC4 rose', cm: [30, 30, 4.5], paper: '#e9cebd', ink: '#645c5e', interior: '#3a2c2c', print: 'mask', tray: { type: 'rows', rows: CC4_ROWS } },
  {
    id: 'PAON',
    label: 'Art Box Paon',
    cm: [31, 31, 4.5],
    paper: '#61aee8',
    ink: '#61aee8',
    interior: '#61aee8',
    print: 'art',
    art: { top: 'paon-top.jpg', spine: 'paon-spine.jpg', lidInner: '#6a9eb0' },
    tray: { type: 'grid3', cells: PAON_CELLS },
  },
  {
    id: 'PLUME',
    label: 'Art Box Plume',
    cm: [35, 35, 4.5],
    paper: '#eea46e',
    ink: '#eea46e',
    interior: '#eea46e',
    print: 'art',
    art: { top: 'plume-top.jpg', spine: 'plume-spine.jpg', lidInner: '#eea46e' },
    tray: { type: 'grid3', cells: PLUME_CELLS },
  },
];

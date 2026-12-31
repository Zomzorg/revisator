/**
 * Tout le pixel art, dessiné dans des canvas : utilisé par Phaser et par les menus.
 * Dans les grilles, chaque lettre est une couleur de la palette et '.' est transparent.
 */
export type HeroId = 'girl' | 'boy';
export type Pose = 'idle' | 'run0' | 'run1' | 'run2' | 'run3' | 'jump' | 'crouch' | 'hurt';
export const POSES: Pose[] = ['idle', 'run0', 'run1', 'run2', 'run3', 'jump', 'crouch', 'hurt'];
export const HERO_W = 28;
export const HERO_H = 38;

type Palette = Record<string, string>;

function canvas(w: number, h: number) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  return { el, ctx: el.getContext('2d')! };
}

function paint(ctx: CanvasRenderingContext2D, grid: string[], palette: Palette, dx = 0, dy = 0) {
  grid.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c === '.') return;
      ctx.fillStyle = palette[c];
      ctx.fillRect(x + dx, y + dy, 1, 1);
    }),
  );
}

const SKIN = { S: '#f8c8a0', s: '#e09a72', E: '#2a1a1a', W: '#ffffff', r: '#f08a80' };

interface Hero {
  palette: Palette;
  /** Tête + buste, regard vers la droite. */
  upper: string[];
  /** Mèches derrière le dos, dessinées à part pour flotter pendant la course. */
  hair: string[];
  hairAt: [number, number];
  legLength: number;
}

const HEROES: Record<HeroId, Hero> = {
  girl: {
    palette: { ...SKIN, H: '#80502c', h: '#b07a48', m: '#2462e6', C: '#ff6fb0', c: '#d8408a', L: '#a83a78', B: '#ffffff' },
    upper: [
      '.....HHHHHH....',
      '...HHHhhhHHHH..',
      '..HHHhhHHHHHHH.',
      '..HHhHHHHHHHHH.',
      '..HHmHHHHSSSHH.',
      '..HHmHHSSSSSSH.',
      '..HHmHSSSESSES.',
      '..HHmHSSSESSES.',
      '..HHmSSSSSSSSS.',
      '..HHmHSrSSSSr..',
      '..HHmH.SSSrS...',
      '..HHmH..sSS....',
      '..HHmHCCCSCC...',
      '..HHmHCCCCCC...',
      '..HHmHCCCCCC...',
      '..HHmHcCCCC....',
      '..HHmH.CCCC....',
      '..HHmH.cCCC....',
      '......CCCCCC...',
      '.....CCCCCCCC..',
      '.....cccccccc..',
    ],
    hair: ['HHmH', 'HHmH', 'HHmH', 'HHmH', 'HHmH', 'HHmH', '.HmH', '..mH'],
    hairAt: [6, 14],
    legLength: 12,
  },
  boy: {
    palette: { ...SKIN, H: '#5a3218', h: '#8a5228', C: '#3fb04a', c: '#23803a', L: '#3a5a9a', B: '#d8432e' },
    upper: [
      '....HHHHHHH....',
      '..HHHhhhHHHHH..',
      '..HHhhHHHHHHHH.',
      '.HHHhHHHHHHHHH.',
      '.HHHHHHHHSHSHH.',
      '.HHHHHSSSSSSSH.',
      '.HHHHSSSSESSES.',
      '.HHHHSSSSESSES.',
      '.HHHSSSSSSSSSS.',
      '.HHHHSSrSSSSr..',
      '.HHHHH.SSrrS...',
      '.HHHH.CSSC.....',
      '..HH.CCCCCC....',
      '.....CCCCCC....',
      '.....CCCCCC....',
      '.....cCCCCC....',
      '.....cccccc....',
    ],
    hair: [],
    hairAt: [0, 0],
    legLength: 10,
  },
};

type Limb = [dx: number, dy: number];
interface PoseSpec {
  /** Décalage vertical du buste. */
  bob: number;
  back: { knee: Limb; foot: Limb };
  front: { knee: Limb; foot: Limb };
  armFront: { elbow: Limb; hand: Limb };
  armBack?: { elbow: Limb; hand: Limb };
  hairSway: number;
}

/** L = longueur de jambe. */
function poseSpec(pose: Pose, L: number): PoseSpec {
  const half = Math.floor(L / 2);
  const straight = (dx: number) => ({ knee: [dx, half] as Limb, foot: [dx, L] as Limb });
  switch (pose) {
    case 'run0':
      return {
        bob: 0,
        front: { knee: [4, half - 1], foot: [6, L] },
        back: { knee: [-1, half], foot: [-6, L - 2] },
        armFront: { elbow: [-3, 3], hand: [-5, 5] },
        armBack: { elbow: [3, 3], hand: [6, 2] },
        hairSway: 2,
      };
    case 'run1':
      return {
        bob: -1,
        front: { knee: [1, half], foot: [0, L + 1] },
        back: { knee: [1, half], foot: [-4, half + 2] },
        armFront: { elbow: [0, 3], hand: [2, 5] },
        hairSway: 1,
      };
    case 'run2':
      return {
        bob: 0,
        front: { knee: [-1, half], foot: [-6, L - 2] },
        back: { knee: [4, half - 1], foot: [6, L] },
        armFront: { elbow: [2, 3], hand: [5, 2] },
        armBack: { elbow: [-3, 3], hand: [-5, 5] },
        hairSway: 2,
      };
    case 'run3':
      return {
        bob: -1,
        front: { knee: [1, half], foot: [-4, half + 2] },
        back: { knee: [1, half], foot: [0, L + 1] },
        armFront: { elbow: [0, 3], hand: [2, 5] },
        hairSway: 1,
      };
    case 'jump':
      return {
        bob: -2,
        front: { knee: [5, half - 2], foot: [4, half + 2] },
        back: { knee: [-2, half], foot: [-6, half + 3] },
        armFront: { elbow: [3, -1], hand: [5, -5] },
        armBack: { elbow: [-3, 1], hand: [-6, -1] },
        hairSway: 3,
      };
    case 'hurt':
      return {
        bob: 0,
        front: { knee: [4, 2], foot: [7, 5] },
        back: { knee: [2, half], foot: [4, L - 1] },
        armFront: { elbow: [4, -1], hand: [7, -3] },
        armBack: { elbow: [4, 1], hand: [7, 1] },
        hairSway: 1,
      };
    case 'crouch': {
      const low = 4;
      return {
        bob: L - low,
        front: { knee: [5, 0], foot: [3, low] },
        back: { knee: [2, 1], foot: [-1, low] },
        armFront: { elbow: [3, 2], hand: [5, -1] },
        armBack: { elbow: [4, 1], hand: [6, 0] },
        hairSway: 0,
      };
    }
    default:
      return {
        bob: 0,
        front: straight(2),
        back: straight(-1),
        armFront: { elbow: [0, 3], hand: [0, 6] },
        hairSway: 0,
      };
  }
}

/** Trait de 2 pixels d'épaisseur. */
function limb(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, color: string) {
  ctx.fillStyle = color;
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= steps; i++) {
    ctx.fillRect(Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), 2, 2);
  }
}

export function drawHero(id: HeroId, pose: Pose): HTMLCanvasElement {
  const { el, ctx } = canvas(HERO_W, HERO_H);
  const hero = HEROES[id];
  const p = hero.palette;
  const spec = poseSpec(pose, hero.legLength);
  const OX = 5;
  const footY = HERO_H - 3;
  const top = footY - hero.legLength - hero.upper.length + 1 + spec.bob;
  const hipY = footY - hero.legLength + spec.bob - 1;
  const hipX = OX + 6;
  const shoulderX = OX + 7;
  const shoulderY = top + 13;

  const leg = ({ knee, foot }: PoseSpec['front'], color: string) => {
    const bottom = spec.bob > 0 ? hipY : footY - hero.legLength - 1;
    limb(ctx, hipX, hipY, hipX + knee[0], bottom + knee[1], color);
    limb(ctx, hipX + knee[0], bottom + knee[1], hipX + foot[0], bottom + foot[1] - 1, color);
    ctx.fillStyle = p.B;
    ctx.fillRect(hipX + foot[0], bottom + foot[1], 4, 2);
    ctx.fillStyle = '#00000055';
    ctx.fillRect(hipX + foot[0], bottom + foot[1] + 1, 4, 1);
  };
  const arm = ({ elbow, hand }: { elbow: Limb; hand: Limb }, sleeve: string, skin: string) => {
    limb(ctx, shoulderX, shoulderY, shoulderX + elbow[0], shoulderY + elbow[1], sleeve);
    limb(ctx, shoulderX + elbow[0], shoulderY + elbow[1], shoulderX + hand[0], shoulderY + hand[1], skin);
  };

  if (spec.armBack) arm(spec.armBack, p.c, p.s);
  leg(spec.back, p.L);
  leg(spec.front, id === 'girl' ? '#c85a98' : '#5078c0');
  paint(ctx, hero.upper, p, OX, top);
  // Les longs cheveux passent devant le dos et flottent vers l'arrière.
  hero.hair.forEach((row, i) => paint(ctx, [row], p, OX + 2 - Math.round((spec.hairSway * i) / 7), top + 13 + i));
  arm(spec.armFront, p.c, p.S);
  if (pose === 'hurt') {
    // Yeux fermés de douleur.
    ctx.fillStyle = p.S;
    ctx.fillRect(OX + 9, top + 6, 1, 1);
    ctx.fillRect(OX + 12, top + 6, 1, 1);
  }
  return el;
}

const SHOE = [
  '....WWW...WWW.....',
  '...WWWWW.WWWWW....',
  '...WEEWW.WEEWW....',
  '...WEEWW.WEEWW....',
  '....WWW...WWW.....',
  '.....CCCCCCCCCCC..',
  '....CCwCCwCCCCCCC.',
  '...CCwCCwCCCCCCcC.',
  '..CCCCCCCCCCCCccC.',
  '.wwwCCCCCCWCCccCC.',
  'wwwwwCCCWWCCCcCCC.',
  'KKKKKKKKKKKKKCCCC.',
  '.TKTKTKTKKKKCCCCC.',
  '.KKKKKKKKKKCCCCCC.',
  'wwwwwwwwwwwwwwwwww',
  '.dddddddddddddddd.',
];
export const SHOE_COLORS = [
  { C: '#e23b3b', c: '#a01f2a' },
  { C: '#3b7be2', c: '#1f479e' },
  { C: '#8a45c8', c: '#5a2490' },
];

/** Une chaussure à yeux, qui regarde vers la gauche. */
export function drawShoe(variant: number): HTMLCanvasElement {
  const { el, ctx } = canvas(18, 16);
  paint(ctx, SHOE, { ...SHOE_COLORS[variant], W: '#ffffff', E: '#1a1020', w: '#f4f0e6', K: '#3a1020', T: '#ffffff', d: '#8a8478' });
  // Sourcils fâchés.
  ctx.fillStyle = SHOE_COLORS[variant].c;
  ctx.fillRect(3, 0, 2, 1);
  ctx.fillRect(5, 1, 2, 1);
  ctx.fillRect(12, 0, 2, 1);
  ctx.fillRect(10, 1, 2, 1);
  return el;
}

function blob(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, color: string) {
  ctx.fillStyle = color;
  for (let y = -ry; y <= ry; y++) {
    const half = Math.round(rx * Math.sqrt(1 - (y * y) / (ry * ry + 0.5)));
    ctx.fillRect(cx - half, cy + y, half * 2, 1);
  }
}

export const GROUND_H = 28;

export function drawGround(): HTMLCanvasElement {
  const { el, ctx } = canvas(32, GROUND_H);
  ctx.fillStyle = '#b86f3c';
  ctx.fillRect(0, 0, 32, GROUND_H);
  ctx.fillStyle = '#8f4f28';
  for (const [x, y, w] of [[3, 11, 4], [18, 14, 5], [9, 19, 3], [26, 22, 4], [13, 25, 4], [0, 21, 2]]) ctx.fillRect(x, y, w, 2);
  ctx.fillStyle = '#d99058';
  for (const [x, y] of [[12, 12], [24, 11], [5, 16], [20, 21], [29, 16]]) ctx.fillRect(x, y, 2, 1);
  ctx.fillStyle = '#2f8f3a';
  ctx.fillRect(0, 0, 32, 7);
  for (let x = 0; x < 32; x += 4) ctx.fillRect(x, 7, 2, 2);
  ctx.fillStyle = '#6fd24e';
  ctx.fillRect(0, 0, 32, 3);
  for (let x = 1; x < 32; x += 4) ctx.fillRect(x, 3, 2, 1);
  return el;
}

export function drawHills(): HTMLCanvasElement {
  const { el, ctx } = canvas(192, 52);
  blob(ctx, 50, 52, 46, 40, '#8fd6a0');
  blob(ctx, 134, 52, 34, 26, '#a6e2b0');
  ctx.fillStyle = '#74bf8a';
  for (const [x, y] of [[36, 28], [52, 20], [60, 36], [124, 38], [140, 34]]) ctx.fillRect(x, y, 3, 5);
  return el;
}

export function drawClouds(): HTMLCanvasElement {
  const { el, ctx } = canvas(224, 46);
  for (const [x, y] of [[36, 14], [142, 30]]) {
    blob(ctx, x, y + 2, 20, 5, '#d4eefc');
    blob(ctx, x - 8, y - 1, 9, 6, '#ffffff');
    blob(ctx, x + 6, y - 3, 11, 8, '#ffffff');
    blob(ctx, x, y + 1, 19, 4, '#ffffff');
  }
  return el;
}

export function drawBushes(): HTMLCanvasElement {
  const { el, ctx } = canvas(160, 16);
  for (const [x, r] of [[30, 11], [44, 8], [118, 9]]) {
    blob(ctx, x, 16, r, r, '#2f8f3a');
    blob(ctx, x - 1, 16, r - 3, r - 2, '#4db84a');
  }
  return el;
}

export function drawFlag(): HTMLCanvasElement {
  const { el, ctx } = canvas(34, 76);
  ctx.fillStyle = '#8a8478';
  ctx.fillRect(4, 4, 3, 72);
  ctx.fillStyle = '#f4f0e6';
  ctx.fillRect(4, 4, 1, 72);
  blob(ctx, 5, 3, 3, 3, '#ffd23f');
  for (let y = 0; y < 18; y++)
    for (let x = 0; x < 26; x++) {
      ctx.fillStyle = (Math.floor(x / 4) + Math.floor(y / 4)) % 2 ? '#ffffff' : '#ff6fb0';
      ctx.fillRect(7 + x, 8 + y + (x > 12 ? 1 : 0), 1, 1);
    }
  return el;
}

export function drawShield(): HTMLCanvasElement {
  const size = 48;
  const { el, ctx } = canvas(size, size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - 23.5, y - 23.5);
      if (d > 23.5) continue;
      ctx.fillStyle = d > 21.5 ? '#ffffff' : d > 19.5 ? '#4fd0ff' : '#4fd0ff44';
      ctx.fillRect(x, y, 1, 1);
    }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(12, 9, 5, 2);
  ctx.fillRect(9, 12, 2, 5);
  return el;
}

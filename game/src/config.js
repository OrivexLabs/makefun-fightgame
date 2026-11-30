// Ember & Rime — configuration: arena, fighters, moves.
// All numbers are in game units; the canvas is 1280 x 720 and the
// simulation runs on a fixed 60 Hz step.

export const VIEW = { width: 1280, height: 720 };
export const ARENA = {
  left: 70,
  right: 1210,
  groundY: 600,
  gravity: 1.5,
  walkSpeed: 4.2,
  jumpVelocity: -19,
  roundTimeSeconds: 60,
  roundsToWin: 2,
  maxHealth: 100,
  maxMeter: 100,
};

// One move entry: how far it reaches, how hard it hits, and how long
// each phase of the swing lasts (frames at 60 Hz).
export const MOVES = {
  jab: {
    label: 'Jab',
    range: 78,
    damage: 5,
    chip: 1,
    startup: 5,
    active: 4,
    recovery: 9,
    hitstun: 13,
    blockstun: 8,
    knockback: 3,
    meterGain: 7,
  },
  kick: {
    label: 'Sweep Kick',
    range: 104,
    damage: 9,
    chip: 2,
    startup: 10,
    active: 5,
    recovery: 16,
    hitstun: 18,
    blockstun: 11,
    knockback: 6,
    meterGain: 11,
  },
  special: {
    label: 'Ember Rush',
    range: 138,
    damage: 14,
    chip: 3,
    startup: 13,
    active: 8,
    recovery: 22,
    hitstun: 24,
    blockstun: 14,
    knockback: 11,
    meterGain: 0,
    meterCost: 50,
    lunge: 9,
  },
};

export const FIGHTERS = {
  ash: {
    id: 'ash',
    name: 'ASH',
    title: 'the Ember Brawler',
    body: '#e8492f',
    dark: '#8f1f10',
    light: '#ffb347',
    accent: '#ffd23e',
    trim: '#fff3d6',
    speed: 1.0,
    specialName: 'Ember Rush',
    specialColor: '#ff7a1a',
  },
  rime: {
    id: 'rime',
    name: 'RIME',
    title: 'the Frost Warden',
    body: '#2f7fe8',
    dark: '#123a7d',
    light: '#9fd8ff',
    accent: '#bfe9ff',
    trim: '#eaf7ff',
    speed: 0.94,
    specialName: 'Frost Lance',
    specialColor: '#7fd4ff',
  },
};

export const CONTROLS = {
  p1: {
    left: 'KeyA',
    right: 'KeyD',
    jump: 'KeyW',
    block: 'KeyS',
    jab: 'KeyF',
    kick: 'KeyG',
    special: 'KeyH',
  },
  p2: {
    left: 'ArrowLeft',
    right: 'ArrowRight',
    jump: 'ArrowUp',
    block: 'ArrowDown',
    jab: 'Comma',
    kick: 'Period',
    special: 'Slash',
  },
};

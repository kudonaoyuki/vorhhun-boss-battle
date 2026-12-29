// Pure data definition for the Knight playable class

export const KNIGHT_CLASS = {
  id: 'knight',
  name: 'KNIGHT',
  level: 24,
  maxHp: 100,
  maxMp: 100,
  mpRegenPerSec: 5.2,
  normalHitMpGain: 6,
  moveSpeed: 8.6,
  dodgeCd: 1.2,
  skills: [
    { id: 0, key: '1', name: '通常攻撃', mp: 0, cd: 0.28, type: 'melee_arc' },
    { id: 1, key: '2', name: 'ダッシュ斬り', mp: 18, cd: 4.0, type: 'dash_slash' },
    { id: 2, key: '3', name: '回転斬り', mp: 25, cd: 6.0, type: 'whirlwind' },
    { id: 3, key: '4', name: '雷撃', mp: 35, cd: 9.0, type: 'ranged_aoe' },
  ],
};

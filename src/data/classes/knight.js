// Pure data definition for the Knight playable class

export const KNIGHT_CLASS = {
  id: 'knight',
  name: 'KNIGHT',
  nameJa: '騎士',
  titleJa: '蒼銀の騎士',
  tagline: '攻守万能の王道剣士',
  accentHex: '#6be4ff',
  portrait: './assets/ui/knight_portrait.jpg',
  level: 24,
  maxHp: 100,
  maxMp: 100,
  mpRegenPerSec: 5.2,
  normalHitMpGain: 6,
  moveSpeed: 8.6,
  dodgeCd: 1.2,
  dodgeName: '回避',
  dodgeIcon: './assets/ui/icons/dodge_step.jpg',
  skills: [
    { id: 0, key: '1', name: '通常攻撃', mp: 0, cd: 0.28, type: 'melee_arc', icon: './assets/ui/icons/knight_slash.jpg', desc: '安定した3連斬撃（MP回復）' },
    { id: 1, key: '2', name: 'ダッシュ斬り', mp: 18, cd: 4.0, type: 'dash_slash', icon: './assets/ui/icons/knight_dash.jpg', desc: '無敵突進斬り' },
    { id: 2, key: '3', name: '回転斬り', mp: 25, cd: 6.0, type: 'whirlwind', icon: './assets/ui/icons/knight_whirlwind.jpg', desc: '周囲3連撃' },
    { id: 3, key: '4', name: '雷撃', mp: 35, cd: 9.0, type: 'ranged_aoe', icon: './assets/ui/icons/knight_thunder.jpg', desc: '遠隔範囲雷撃' },
  ],
};

// Pure data definition for the Samurai playable class

export const SAMURAI_CLASS = {
  id: 'samurai',
  name: 'SAMURAI',
  nameJa: '侍',
  titleJa: '紅蓮の侍',
  tagline: '高火力＆部位破壊の抜刀剣豪',
  accentHex: '#ff7066',
  portrait: './assets/ui/samurai_portrait.jpg',
  level: 24,
  maxHp: 100,
  maxMp: 100,
  mpRegenPerSec: 5.0,
  normalHitMpGain: 7,
  moveSpeed: 9.0,
  dodgeCd: 1.15,
  dodgeName: '縮地',
  dodgeIcon: './assets/ui/icons/dodge_step.jpg',
  skills: [
    { id: 0, key: '1', name: '抜刀連斬', mp: 0, cd: 0.30, type: 'katana_combo', icon: './assets/ui/icons/samurai_slash.jpg', desc: '広範囲3連抜刀（MP回復）' },
    { id: 1, key: '2', name: '居合閃光', mp: 20, cd: 4.2, type: 'iaijutsu', icon: './assets/ui/icons/samurai_iaijutsu.jpg', desc: '超速無敵居合・高部位破壊' },
    { id: 2, key: '3', name: '桜花乱舞', mp: 26, cd: 6.2, type: 'sakura_flurry', icon: './assets/ui/icons/samurai_sakura.jpg', desc: '桜吹雪の周囲4連斬' },
    { id: 3, key: '4', name: '月光一閃', mp: 38, cd: 9.5, type: 'moon_cleave', icon: './assets/ui/icons/samurai_moon.jpg', desc: '三日月斬波で大破壊' },
  ],
};

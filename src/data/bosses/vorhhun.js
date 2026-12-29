// Pure data definition for colossal rock titan boss Vorhhun

export const VORHHUN_BOSS = {
  id: 'vorhhun',
  subtitle: '古代岩の巨人',
  name: 'VORHHUN',
  biomeId: 'mossy_ruins',
  basePos: [0, 0, -15.6],
  maxHp: 12000,
  phase2Threshold: 0.5,
  partBreakBonusDmg: 800,
  parts: [
    { key: 'right', label: '右手（左腕部）', maxHp: 3200 },
    { key: 'left', label: '左手（右腕部）', maxHp: 3200 },
  ],
};

// Pure data definition for the Ninja playable class

export const NINJA_CLASS = {
  id: 'ninja',
  name: 'NINJA',
  nameJa: '忍者',
  titleJa: '蒼影の忍',
  tagline: '超機動力＆手裏剣の高速忍び',
  accentHex: '#b388ff',
  portrait: './assets/ui/ninja_portrait.jpg',
  level: 24,
  maxHp: 85,
  maxMp: 115,
  mpRegenPerSec: 6.4,
  normalHitMpGain: 5,
  moveSpeed: 10.2,
  dodgeCd: 0.85,
  dodgeName: '霞歩',
  dodgeIcon: './assets/ui/icons/dodge_step.jpg',
  skills: [
    { id: 0, key: '1', name: '疾風双刃', mp: 0, cd: 0.20, type: 'kunai_combo', icon: './assets/ui/icons/ninja_kunai.jpg', desc: '高速双刃＋苦無投擲（MP回復）' },
    { id: 1, key: '2', name: '影縫い瞬歩', mp: 16, cd: 3.0, type: 'shadow_blink', icon: './assets/ui/icons/ninja_blink.jpg', desc: '煙幕付き超高速無敵移動斬' },
    { id: 2, key: '3', name: '手裏剣乱打', mp: 24, cd: 4.8, type: 'shuriken_nova', icon: './assets/ui/icons/ninja_shuriken.jpg', desc: '扇状7連手裏剣を連射' },
    { id: 3, key: '4', name: '雷遁影陣', mp: 36, cd: 8.5, type: 'phantom_storm', icon: './assets/ui/icons/ninja_phantom.jpg', desc: '紫電3連撃の忍法陣' },
  ],
};

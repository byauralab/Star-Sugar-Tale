export type ChapterId = 'meadow' | 'forest' | 'clocktower';

export type GameScreen = 'title' | 'playing' | 'paused' | 'victory';

export type WeaponId = 'none' | 'spoon' | 'lollipop' | 'starwand';

export type HatId = 'none' | 'leaf' | 'catears' | 'crown';

export type EmoteType = '?' | '!' | 'sweat' | 'happy' | 'zzz' | null;

export type EnemyType =
  | 'slime'
  | 'mushroom'
  | 'shellbug'
  | 'bat'
  | 'boss_jelly'
  | 'boss_bear'
  | 'boss_whale';

export type NpcId = 'bobo' | 'tuantuan' | 'blacksmith' | 'tailor';

/**
 * Chapter 1 follows Q1_01 -> Q1_07 explicitly from the design spec,
 * then flows seamlessly into Chapter 2 (Q2_*) and Chapter 3 (Q3_* / EPILOGUE).
 */
export type QuestNodeId =
  | 'Q1_01' // Wake up in plaza, WASD hint, talk to Mayor Bobo
  | 'Q1_02' // Got Wooden Spoon, break 3 Dream Bubble barriers on Frosting Bridge
  | 'Q1_03' // Enter Trigger_Meadow_01, defeat 3 Sleepy Slimes with 3-hit combo
  | 'Q1_04' // Enter Trigger_Slope_02, dodge Puff Mushroom bubbles with K dash (0.4x slow-mo)
  | 'Q1_05' // Reach Lv.2 (100 EXP), try [L] Whirlwind Slash
  | 'Q1_06' // Enter Trigger_Clearing_03, defeat Giant Hiccuping Jelly & get Gear Shard 1
  | 'Q1_07' // Return via bounce mushroom & deliver Shard 1 to Bobo, unlock Leaf Clip + Ch2
  | 'Q2_01' // Enter Mint Mist Forest, rescue Blacksmith Bear from Shell Bugs & Bats
  | 'Q2_02' // Blacksmith unlocked (forging + enhanced dash); head to Tree Hollow Arena
  | 'Q2_03' // Defeat Giant Snoring Pinecone Bear & collect Gear Shard 2
  | 'Q2_04' // Deliver Shard 2 to Bobo & unlock Frosting Clocktower
  | 'Q3_01' // Enter Frosting Clocktower, talk to Tailor Rabbit / approach Cloud Whale
  | 'Q3_02' // Soothe Insomniac Cloud Whale (3 phases, Resonance Crystals) & get Gear Shard 3
  | 'Q3_03' // Deliver Shard 3 to Bobo, restart Wishing Music Box!
  | 'ENDLESS'; // Story complete; Endless Dream Wave Mode & full collection unlocked

export interface DialogueLine {
  speaker: string;
  speakerId: NpcId | 'player' | 'boss_jelly' | 'boss_bear' | 'boss_whale' | 'system';
  emotion?: string;
  emote?: EmoteType;
  text: string;
}

export interface WeaponDef {
  id: WeaponId;
  name: string;
  subtitle: string;
  atkBonus: number;
  rangeBonus: number;
  cost: number;
  accentColor: string;
}

export interface HatDef {
  id: HatId;
  name: string;
  subtitle: string;
  hpBonus: number;
  speedBonus: number;
  cost: number;
  accentColor: string;
}

export interface BestiaryEntry {
  type: EnemyType;
  name: string;
  chapter: string;
  role: string;
  flavor: string;
  color: string;
}

export interface SaveData {
  version: number;
  chapter: ChapterId;
  questNode: QuestNodeId;
  level: number;
  exp: number;
  hp: number;
  starSugar: number;
  gearShardsHeld: number[]; // shards picked up but not yet delivered (1, 2, 3)
  gearShardsInstalled: number; // 0..3 inserted into Music Box
  equippedWeapon: WeaponId;
  unlockedWeapons: WeaponId[];
  equippedHat: HatId;
  unlockedHats: HatId[];
  dashUpgraded: boolean;
  discoveredEnemies: EnemyType[];
  defeatedCounts: Partial<Record<EnemyType, number>>;
  endlessBestWave: number;
  muted: boolean;
}

export interface ProjectedLabel {
  id: string;
  kind: 'hint' | 'damage' | 'emote' | 'pickup' | 'npc_mark';
  text: string;
  subtext?: string;
  x: number; // viewport px
  y: number; // viewport px
  opacity: number;
  scale?: number;
  color?: string;
  highlight?: boolean;
}

export interface BossHudInfo {
  name: string;
  subtitle: string;
  hp: number;
  maxHp: number;
  phase: number;
  maxPhase: number;
  isSoothingMode?: boolean;
}

export interface DialogueSession {
  lines: DialogueLine[];
  index: number;
}

export interface HudSnapshot {
  screen: GameScreen;
  chapter: ChapterId;
  chapterName: string;
  questNode: QuestNodeId;
  questTitle: string;
  questObjective: string;
  level: number;
  exp: number;
  expToNext: number;
  hp: number;
  maxHp: number;
  atk: number;
  starSugar: number;
  gearShardsInstalled: number;
  gearShardsHeld: number[];
  equippedWeapon: WeaponId;
  unlockedWeapons: WeaponId[];
  equippedHat: HatId;
  unlockedHats: HatId[];
  dashUpgraded: boolean;
  skill1Unlocked: boolean; // Lv.2 Whirlwind Slash [L]
  skill2Unlocked: boolean; // Lv.4 Starlight Call [U]
  skill1Highlight: boolean; // Q1_05 highlight pulse
  comboStep: number; // 0, 1, 2, 3
  dashCooldownRatio: number; // 0 ready .. 1 cooling
  skill1CooldownRatio: number;
  skill2CooldownRatio: number;
  boss: BossHudInfo | null;
  dialogue: DialogueSession | null;
  activePrompt: { key: string; label: string } | null;
  bannerToast: { text: string; subtext?: string; accent?: string } | null;
  slowMoBanner: string | null;
  discoveredEnemies: EnemyType[];
  defeatedCounts: Partial<Record<EnemyType, number>>;
  endlessActive: boolean;
  endlessWave: number;
  endlessBestWave: number;
  muted: boolean;
  canSwitchChapters: boolean;
  unlockedChapters: ChapterId[];
  projectedLabels: ProjectedLabel[];
  hasSaveData: boolean;
}

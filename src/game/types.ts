export type ChapterId = 'meadow' | 'forest' | 'clocktower' | 'workshop';

export type StageThemeId =
  | 'meadow'
  | 'forest'
  | 'clocktower'
  | 'caramel_bay'
  | 'snow_peak'
  | 'cocoa_crypt'
  | 'rainbow_sanctuary';

export type StageMechanicId =
  | 'tide'
  | 'ice'
  | 'cold'
  | 'gear'
  | 'laser'
  | 'wind'
  | 'aurora_shift';

export type StageType = 'intro' | 'explore' | 'boss';

export type UnlockableSkillId = 'charged_heavy' | 'double_dash';

export type GameScreen = 'title' | 'playing' | 'paused' | 'victory';

export type WeaponId = 'none' | 'spoon' | 'lollipop' | 'starwand';

export type WeaponSkinId = 'default' | 'sakura' | 'mint_crystal' | 'aurora_gold';

export type HatId = 'none' | 'leaf' | 'catears' | 'crown' | 'bow' | 'starclip' | 'goldcrown';

export type TrailId = 'none' | 'gold_stardust' | 'sakura_petals' | 'aurora_bubbles';

export type FigurineId =
  | 'fig_bobo'
  | 'fig_tuantuan'
  | 'fig_slime'
  | 'fig_bear'
  | 'fig_whale'
  | 'fig_musicbox';

export type BadgeId = 'glutton' | 'glass_cannon' | 'lazy';

export type PlazaSlotId = 'lamp' | 'flowerbed' | 'bench' | 'balloons' | 'stall' | 'fountain';

export type PlazaDecorStyle = 'none' | 'classic' | 'pastel' | 'starlight';

export type JukeboxTrackId = 'sunny' | 'rainy' | 'aurora';

export type BlessingCategory = 'whirlwind' | 'summon' | 'dodge';

export type BlessingId =
  | 'ww_range'
  | 'ww_vortex'
  | 'ww_blast'
  | 'ww_cdr'
  | 'sm_count'
  | 'sm_homing'
  | 'sm_mine'
  | 'sm_dmg'
  | 'dg_bullet_time'
  | 'dg_crit'
  | 'dg_heal'
  | 'dg_haste';

export type ChromaticBossVariant = 'caramel_jelly' | 'midnight_bear' | 'aurora_whale';

export type EmoteType = '?' | '!' | 'sweat' | 'happy' | 'zzz' | null;

export type EnemyType =
  | 'slime'
  | 'mushroom'
  | 'shellbug'
  | 'bat'
  | 'marshmallow_priest'
  | 'caramel_slime'
  | 'biscuit_shield'
  | 'boss_jelly'
  | 'boss_bear'
  | 'boss_whale'
  | 'boss_crab'
  | 'boss_penguin'
  | 'boss_knight'
  | 'boss_owl';

export type NpcId = 'bobo' | 'tuantuan' | 'blacksmith' | 'tailor' | 'clockwork_sprite';

export type QuestNodeId =
  | 'Q1_01'
  | 'Q1_02'
  | 'Q1_03'
  | 'Q1_04'
  | 'Q1_05'
  | 'Q1_06'
  | 'Q1_07'
  | 'Q2_01'
  | 'Q2_02'
  | 'Q2_03'
  | 'Q2_04'
  | 'Q3_01'
  | 'Q3_02'
  | 'Q3_03'
  | 'ENDLESS';

export interface DialogueLine {
  speaker: string;
  speakerId:
    | NpcId
    | 'player'
    | 'boss_jelly'
    | 'boss_bear'
    | 'boss_whale'
    | 'boss_crab'
    | 'boss_penguin'
    | 'boss_knight'
    | 'boss_owl'
    | 'system';
  emotion?: string;
  emote?: EmoteType;
  text: string;
}

export interface StageWaveEnemySpawn {
  type: EnemyType;
  count: number;
  elite?: boolean;
}

export interface StageWaveDef {
  label?: string;
  enemies: StageWaveEnemySpawn[];
}

export interface StageStarConditions {
  clear: boolean;
  minHpRatio: number; // e.g. 0.5 (>50% HP)
  maxSeconds: number;
}

export interface StageConfig {
  id: string; // "1-1" .. "7-3"
  chapter: number; // 1..7
  title: string;
  theme: StageThemeId;
  stageType: StageType;
  mechanics: StageMechanicId[];
  waves: StageWaveDef[];
  bossId?: EnemyType;
  statScale: number;
  storyDialog: {
    intro: DialogueLine[];
    outro: DialogueLine[];
  };
  starConditions: StageStarConditions;
  rewards: {
    starSugar: number;
    stardustCrystals: number;
    unlockSkill?: UnlockableSkillId;
  };
}

export interface ActiveStageHudState {
  stageId: string;
  chapter: number;
  title: string;
  theme: StageThemeId;
  waveIndex: number;
  totalWaves: number;
  elapsedSeconds: number;
  maxSeconds: number;
  mechanics: StageMechanicId[];
  tideHigh: boolean;
  tideCountdown: number;
  auroraMode?: 'normal' | 'ice' | 'wind';
}

export interface StageClearSummary {
  stageId: string;
  title: string;
  stars: number;
  condClear: boolean;
  condHp: boolean;
  condTime: boolean;
  elapsedSeconds: number;
  maxSeconds: number;
  hpRatio: number;
  rewardSugar: number;
  rewardCrystals: number;
  unlockedSkill?: UnlockableSkillId;
  nextStageId: string | null;
  isFinalEnding?: boolean;
}

export interface EnemyBarOverlay {
  id: string;
  x: number;
  y: number;
  hpRatio: number;
  staggerRatio?: number;
  shieldRatio?: number;
  stunned?: boolean;
  charging?: boolean;
  isElite?: boolean;
  label?: string;
}

export interface WeaponDef {
  id: WeaponId;
  name: string;
  subtitle: string;
  atkBonus: number;
  rangeBonus: number;
  cost: number;
  accentColor: string;
  awakenedName?: string;
  awakenedDesc?: string;
  awakenCostCrystals?: number;
  awakenAtkBonus?: number;
}

export interface HatDef {
  id: HatId;
  name: string;
  subtitle: string;
  hpBonus: number;
  speedBonus: number;
  cost: number;
  accentColor: string;
  gachaOnly?: boolean;
  specialOnly?: boolean;
}

export interface BlessingDef {
  id: BlessingId;
  name: string;
  category: BlessingCategory;
  categoryLabel: string;
  desc: string;
  accentColor: string;
}

export interface BadgeDef {
  id: BadgeId;
  name: string;
  desc: string;
  cost: number;
  accentColor: string;
}

export interface FigurineDef {
  id: FigurineId;
  name: string;
  subtitle: string;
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

export interface GachaResult {
  kind: 'hat' | 'skin' | 'trail' | 'figurine' | 'duplicate';
  id: string;
  name: string;
  subtitle: string;
  accentColor: string;
  isNew: boolean;
  refundSugar?: number;
  refundCrystals?: number;
}

export interface SaveData {
  version: number;
  chapter: ChapterId;
  questNode: QuestNodeId;
  level: number;
  exp: number;
  hp: number;
  starSugar: number;
  stardustCrystals: number;
  gearShardsHeld: number[];
  gearShardsInstalled: number;
  equippedWeapon: WeaponId;
  unlockedWeapons: WeaponId[];
  awakenedWeapons: WeaponId[];
  equippedWeaponSkin: WeaponSkinId;
  unlockedWeaponSkins: WeaponSkinId[];
  equippedHat: HatId;
  unlockedHats: HatId[];
  equippedTrail: TrailId;
  unlockedTrails: TrailId[];
  gachaFigurines: FigurineId[];
  unlockedBadges: BadgeId[];
  equippedBadges: BadgeId[];
  plazaDecor: Record<PlazaSlotId, PlazaDecorStyle>;
  unlockedDecorKeys: string[];
  jukeboxTrack: JukeboxTrackId;
  dashUpgraded: boolean;
  discoveredEnemies: EnemyType[];
  defeatedCounts: Partial<Record<EnemyType, number>>;
  endlessBestWave: number;
  towerBestFloor: number;
  totalPlaySeconds: number;
  workshopUnlocked: boolean;
  workshopCleared: boolean;
  devUnlockAll: boolean;
  muted: boolean;
  unlockedStage: string;
  stageStars: Record<string, number>;
  unlockedSkills: UnlockableSkillId[];
}

export interface ProjectedLabel {
  id: string;
  kind: 'hint' | 'damage' | 'emote' | 'pickup' | 'npc_mark';
  text: string;
  subtext?: string;
  x: number;
  y: number;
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
  stagger?: number;
  maxStagger?: number;
  stunned?: boolean;
  charging?: boolean;
  invincible?: boolean;
  iceArmor?: boolean;
}

export interface DialogueSession {
  lines: DialogueLine[];
  index: number;
}

export interface TowerHudState {
  active: boolean;
  floor: number;
  roomType: 'combat' | 'rest' | 'boss';
  themeName: string;
  blessings: Partial<Record<BlessingId, number>>;
  pendingBlessingChoices: BlessingId[];
  restShopOpen: boolean;
  restHealed: boolean;
  restBoughtBlessing: boolean;
}

export interface WorkshopHudState {
  active: boolean;
  bossRushStage: number; // 0 idle, 1 jelly, 2 bear, 3 whale, 4 done
  celebrationActive: boolean;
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
  stardustCrystals: number;
  gearShardsInstalled: number;
  gearShardsHeld: number[];
  equippedWeapon: WeaponId;
  unlockedWeapons: WeaponId[];
  awakenedWeapons: WeaponId[];
  equippedWeaponSkin: WeaponSkinId;
  unlockedWeaponSkins: WeaponSkinId[];
  equippedHat: HatId;
  unlockedHats: HatId[];
  equippedTrail: TrailId;
  unlockedTrails: TrailId[];
  gachaFigurines: FigurineId[];
  unlockedBadges: BadgeId[];
  equippedBadges: BadgeId[];
  plazaDecor: Record<PlazaSlotId, PlazaDecorStyle>;
  unlockedDecorKeys: string[];
  jukeboxTrack: JukeboxTrackId;
  dashUpgraded: boolean;
  skill1Unlocked: boolean;
  skill2Unlocked: boolean;
  skill1Highlight: boolean;
  comboStep: number;
  dashCooldownRatio: number;
  dashCharges: number;
  maxDashCharges: number;
  chargeRatio: number;
  coldMeter: number; // 0..100 for Ch5 snow peak
  isChilled: boolean;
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
  towerBestFloor: number;
  totalPlaySeconds: number;
  tower: TowerHudState;
  workshop: WorkshopHudState;
  workshopUnlocked: boolean;
  workshopCleared: boolean;
  devUnlockAll: boolean;
  muted: boolean;
  canSwitchChapters: boolean;
  unlockedChapters: ChapterId[];
  projectedLabels: ProjectedLabel[];
  enemyBars: EnemyBarOverlay[];
  hasSaveData: boolean;
  unlockedStage: string;
  stageStars: Record<string, number>;
  unlockedSkills: UnlockableSkillId[];
  activeStage: ActiveStageHudState | null;
  stageClearSummary: StageClearSummary | null;
}

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import { buildChapterMap, buildStageArenaMap, BuiltChapterMap, rebuildPlazaDecorGroup } from './maps';
import { createMaterialLibrary, MaterialLibrary } from './materials';
import {
  createBounceMushroom,
  createBubbleBarrier,
  createEnemyModel,
  createGearGeometry,
  createGlowSprite,
  createNpcModel,
  createPlayerRig,
  createResonanceCrystal,
  PlayerRig,
} from './models';
import {
  getChapterThemeMeta,
  getNextStageId,
  getStageConfig,
  isStageUnlocked,
  SKILL_META,
} from './stagesConfig';
import {
  BADGES,
  BLESSINGS,
  CHAPTER_INFO,
  CHROMATIC_BOSS_META,
  computePlayerStats,
  DIALOGUES,
  expRequiredForLevel,
  FIGURINES,
  HATS,
  JUKEBOX_TRACKS,
  PLAZA_DECOR_STYLES,
  PLAZA_SLOTS,
  QUEST_TEXT,
  TRAILS,
  WEAPON_SKINS,
  WEAPONS,
} from './storyData';
import {
  ActiveStageHudState,
  BadgeId,
  BlessingId,
  BossHudInfo,
  ChapterId,
  ChromaticBossVariant,
  DialogueLine,
  EmoteType,
  EnemyBarOverlay,
  EnemyType,
  FigurineId,
  GachaResult,
  GameScreen,
  HatId,
  HudSnapshot,
  JukeboxTrackId,
  NpcId,
  PlazaDecorStyle,
  PlazaSlotId,
  ProjectedLabel,
  QuestNodeId,
  SaveData,
  StageClearSummary,
  StageConfig,
  TowerHudState,
  TrailId,
  UnlockableSkillId,
  WeaponId,
  WeaponSkinId,
  WorkshopHudState,
} from './types';

const SAVE_KEY = 'star_sugar_tale_save_v1';

// Pre-allocated math helpers outside the render loop (zero GC churn)
const _v3 = new THREE.Vector3();
const _v3b = new THREE.Vector3();
const _proj = new THREE.Vector3();
const _tmpCol = new THREE.Color();

const _isoForward = new THREE.Vector3(-1, 0, -1).normalize();
const _isoRight = new THREE.Vector3(1, 0, -1).normalize();

interface EnemyEntity {
  id: string;
  type: EnemyType;
  mesh: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  homePos: THREE.Vector3;
  hp: number;
  maxHp: number;
  radius: number;
  atk: number;
  expReward: number;
  sugarReward: number;
  facing: number;
  state: 'idle' | 'chase' | 'windup' | 'attack' | 'guard' | 'recover' | 'soothed';
  stateTimer: number;
  attackCooldown: number;
  hitFlash: number;
  squash: number; // >0 squashed, recovers via spring
  phase: number;
  maxPhase: number;
  telegraphMesh: THREE.Mesh;
  isBoss: boolean;
  isElite?: boolean;
  stagger: number;
  maxStagger: number;
  stunTimer: number;
  isChargingUlt: boolean;
  shieldHp: number;
  maxShieldHp: number;
  invincible: boolean;
  shellChargeCount: number;
  iceArmor: boolean;
  warmNearTimer: number;
  subTimer: number;
  comboCount: number;
  dashTarget?: THREE.Vector3;
  zoneTag?: string;
  variant?: ChromaticBossVariant;
  chromaticRingCooldown?: number;
}

interface SlowPuddleEntity {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  radius: number;
  life: number;
}

interface RollingSnowballEntity {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  dir: THREE.Vector3;
  speed: number;
  radius: number;
  maxRadius: number;
  life: number;
  damage: number;
  hitPlayer: boolean;
}

interface StarRainZoneEntity {
  ringMesh: THREE.Mesh;
  starMesh: THREE.Mesh;
  pos: THREE.Vector3;
  radius: number;
  timer: number;
  maxTimer: number;
  damage: number;
  exploded: boolean;
}

interface PhantomSlashEntity {
  mesh: THREE.Group;
  warnMesh: THREE.Mesh;
  pos: THREE.Vector3;
  dir: THREE.Vector3;
  timer: number;
  slashed: boolean;
  damage: number;
}

interface ActiveStageRuntime {
  config: StageConfig;
  waveIndex: number;
  elapsed: number;
  tidePhase: number;
  tideHigh: boolean;
  auroraMode: 'none' | 'ice' | 'wind';
  auroraSwitchTimer: number;
  windDir: THREE.Vector3;
  completed: boolean;
}

interface ProjectileEntity {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  radius: number;
  damage: number;
  life: number;
  fromPlayer: boolean;
  isSlowMoTutorial?: boolean;
  dodged?: boolean;
  piercing?: boolean;
  hitIds?: Set<string>;
  homing?: boolean;
}

interface StarMineEntity {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  timer: number;
  damage: number;
}

interface DelayedSlamEntity {
  pos: THREE.Vector3;
  timer: number;
  damage: number;
  radius: number;
}

interface PickupEntity {
  id: string;
  kind: 'sugar' | 'shard' | 'heart';
  shardIndex?: number;
  mesh: THREE.Object3D;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
}

interface NpcEntity {
  id: NpcId;
  name: string;
  mesh: THREE.Group;
  pos: THREE.Vector3;
  facing: number;
  emote: EmoteType;
  emoteTimer: number;
}

interface BubbleBarrierEntity {
  id: string;
  mesh: THREE.Group;
  pos: THREE.Vector3;
  hp: number;
  hitFlash: number;
}

interface ResonanceCrystalEntity {
  id: string;
  mesh: THREE.Group;
  pos: THREE.Vector3;
  cooldown: number;
  hitFlash: number;
}

interface Particle {
  mesh: THREE.Mesh;
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  scale: number;
  gravity: number;
}

interface FloatingText {
  id: string;
  kind: 'damage' | 'pickup' | 'hint';
  text: string;
  worldPos: THREE.Vector3;
  age: number;
  maxAge: number;
  color: string;
  scale: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onOpenModal: (modal: 'forge' | 'wardrobe' | 'victory' | 'gacha' | 'decor' | 'jukebox' | 'postcard') => void;
}

export class GameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private isSoftwareGl: boolean;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private mats: MaterialLibrary;
  private sound = new SoundEngine();

  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private playerRig: PlayerRig;
  private levelPillarMesh: THREE.Mesh;
  private levelPillarTimer = 0;

  private mapGroup: THREE.Group;
  private dynamicGroup: THREE.Group;
  private currentMap!: BuiltChapterMap;

  private screen: GameScreen = 'title';
  private save: SaveData;

  // Player kinematic & combat state
  private playerPos = new THREE.Vector3(0, 0.12, 3.8);
  private playerVel = new THREE.Vector3();
  private playerFacing = 0;
  private playerEmote: EmoteType = null;
  private playerEmoteTimer = 0;
  private playerSquash = 0;
  private walkAnimTime = 0;
  private playerInvulnTimer = 0;

  // Bounce mushroom arc flight state
  private bounceFlight: {
    active: boolean;
    t: number;
    duration: number;
    start: THREE.Vector3;
    end: THREE.Vector3;
    peakY: number;
  } = { active: false, t: 0, duration: 1.05, start: new THREE.Vector3(), end: new THREE.Vector3(), peakY: 6.5 };

  // Combo & Skills (+ Ch4 Charged Heavy & Ch6 Double Dash)
  private comboStep = 0;
  private comboWindowTimer = 0;
  private attackAnimTimer = 0;
  private attackCooldown = 0;
  private attackKeyHeld = false;
  private attackHoldTime = 0;
  private chargeAuraMesh!: THREE.Mesh;
  private dashTimer = 0;
  private dashCooldown = 0;
  private dashCharges = 1;
  private dashRechargeTimer = 0;
  private dashDir = new THREE.Vector3(0, 0, 1);
  private skill1Timer = 0;
  private skill1Cooldown = 0;
  private skill2Cooldown = 0;
  private skill1HitTick = 0;

  // Ch4–7 21-Stage Campaign Runtime State
  private stageRuntime: ActiveStageRuntime | null = null;
  private stageClearSummary: StageClearSummary | null = null;
  private slowPuddles: SlowPuddleEntity[] = [];
  private rollingSnowballs: RollingSnowballEntity[] = [];
  private starRainZones: StarRainZoneEntity[] = [];
  private phantomSlashes: PhantomSlashEntity[] = [];
  private iceVel = new THREE.Vector3();
  private coldMeter = 0;
  private isChilled = false;

  // Juice timers
  private hitstopTimer = 0;
  private slowMoTimer = 0;
  private slowMoScale = 1.0;
  private slowMoBanner: string | null = null;
  private shakeStrength = 0;
  private cameraTarget = new THREE.Vector3();
  private cameraFocusOverride: { pos: THREE.Vector3; timer: number; zoom: number } | null = null;
  private titleOrbitAngle = 0.6;

  // Entities
  private npcs: NpcEntity[] = [];
  private enemies: EnemyEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private pickups: PickupEntity[] = [];
  private barriers: BubbleBarrierEntity[] = [];
  private crystals: ResonanceCrystalEntity[] = [];
  private bounceMushroom: { mesh: THREE.Group; pos: THREE.Vector3; active: boolean } | null = null;
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private fireflies: THREE.Mesh[] = [];

  // Quest & progression runtime flags
  private questIdleTimer = 0;
  private hasMovedWasd = false;
  private firstComboHintShown = false;
  private firstSlowMoDone = false;
  private meadowWaveSpawned = false;
  private slopeWaveSpawned = false;
  private jellyBossTriggered = false;
  private bearBossTriggered = false;
  private whaleBossTriggered = false;
  private blacksmithFightCleared = false;
  private endlessActive = false;
  private endlessWave = 0;
  private endlessSpawnTimer = 0;

  // V1.1 Dream Tower roguelike state
  private towerState: TowerHudState = {
    active: false,
    floor: 1,
    roomType: 'combat',
    themeName: '焦糖暖阳',
    blessings: {},
    pendingBlessingChoices: [],
    restShopOpen: false,
    restHealed: false,
    restBoughtBlessing: false,
  };
  private towerFloorCleared = false;
  private starMines: StarMineEntity[] = [];
  private delayedSlams: DelayedSlamEntity[] = [];
  private nextAttackGuaranteedCrit = false;

  // V1.2 Passive Badge & Trail & Gacha crank state
  private standStillTimer = 0;
  private lazyRegenAccum = 0;
  private trailEmitTimer = 0;
  private gachaCrankTimer = 0;

  // V1.3 Workshop Boss Rush & True Ending Celebration state
  private workshopState: WorkshopHudState = {
    active: false,
    bossRushStage: 0,
    celebrationActive: false,
  };
  private celebrationTimer = 0;
  private fireworkTimer = 0;
  private celebrationPostcardShown = false;

  // Dialogue & Toast state
  private activeDialogue: { lines: DialogueLine[]; index: number; onComplete?: () => void } | null = null;
  private bannerToast: { text: string; subtext?: string; accent?: string; timer: number } | null = null;

  // Input state
  private heldKeys = new Set<string>();
  private bufferedAttack = 0;
  private bufferedDash = 0;
  private virtualMove = new THREE.Vector2(0, 0);
  private lastFootstepIndex = 0;

  // Loop housekeeping
  private frameId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private hudSyncTimer = 0;
  private disposed = false;
  private nextId = 1;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.save = this.loadSave() ?? this.createFreshSave();
    this.sound.setMuted(this.save.muted);

    // 1. Software WebGL detection (strictly for rendering cost; identical scene & logic)
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    // 2. Renderer setup (clean native MSAA, bright pastel exposure, zero dirty ground shadow maps)
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = false;
    const initW = container.clientWidth || window.innerWidth;
    const initH = container.clientHeight || window.innerHeight;
    this.renderer.setSize(initW, initH);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // 3. Scene & Studio RoomEnvironment (clean soft specular sheen without dark crevices)
    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.52;
    pmrem.dispose();

    // 4. Camera (Isometric 45 deg perspective diorama)
    const aspect = initW / initH;
    this.camera = new THREE.PerspectiveCamera(40, aspect, 0.5, 220);

    // 5. Clean Soft Pastel Daylight Rig (zero cast ground shadows, zero harsh dark shadow boundaries)
    this.hemiLight = new THREE.HemisphereLight(0xdaf3ff, 0x95b386, 1.15);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff4de, 1.78);
    this.keyLight.position.set(18, 22, -10);
    this.keyLight.castShadow = false;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0xffebd0, 0.62);
    this.rimLight.position.set(-16, 12, 14);
    this.scene.add(this.rimLight);

    // 6. Materials, Maps & Player Rig
    this.mats = createMaterialLibrary(this.renderer.capabilities.getMaxAnisotropy(), this.isSoftwareGl);
    this.mapGroup = new THREE.Group();
    this.dynamicGroup = new THREE.Group();
    this.scene.add(this.mapGroup);
    this.scene.add(this.dynamicGroup);

    this.playerRig = createPlayerRig(this.mats);
    this.scene.add(this.playerRig.root);

    // Soft golden level-up light pillar (hidden unless actively leveling up)
    this.levelPillarMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6, 1.6, 14, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffe88c,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.levelPillarMesh.position.y = 7;
    this.levelPillarMesh.visible = false;
    this.scene.add(this.levelPillarMesh);

    // Golden charge aura ring for Ch4 Charged Heavy (蓄力重击)
    this.chargeAuraMesh = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.1, 10, 28),
      new THREE.MeshBasicMaterial({
        color: 0xffd75e,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    this.chargeAuraMesh.rotation.x = Math.PI / 2;
    this.chargeAuraMesh.position.y = 0.35;
    this.playerRig.root.add(this.chargeAuraMesh);

    this.initParticlePool();
    this.initFireflies();

    // Load starting chapter scene for atmospheric title screen
    this.loadChapter(this.save.chapter, false);
    this.syncEquipmentVisuals();

    // Pre-warm shaders on GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);

    this.lastTime = performance.now();
    this.emitHud();
    this.tick();
  }

  private createFreshSave(): SaveData {
    return {
      version: 1,
      chapter: 'meadow',
      questNode: 'Q1_01',
      level: 1,
      exp: 0,
      hp: 100,
      starSugar: 0,
      stardustCrystals: 0,
      gearShardsHeld: [],
      gearShardsInstalled: 0,
      equippedWeapon: 'none',
      unlockedWeapons: ['none'],
      awakenedWeapons: [],
      equippedWeaponSkin: 'default',
      unlockedWeaponSkins: ['default'],
      equippedHat: 'none',
      unlockedHats: ['none'],
      equippedTrail: 'none',
      unlockedTrails: ['none'],
      gachaFigurines: [],
      unlockedBadges: [],
      equippedBadges: [],
      plazaDecor: {
        lamp: 'classic',
        flowerbed: 'none',
        bench: 'none',
        balloons: 'none',
        stall: 'none',
        fountain: 'none',
      },
      unlockedDecorKeys: ['lamp:classic'],
      jukeboxTrack: 'sunny',
      dashUpgraded: false,
      discoveredEnemies: [],
      defeatedCounts: {},
      endlessBestWave: 0,
      towerBestFloor: 0,
      totalPlaySeconds: 0,
      workshopUnlocked: false,
      workshopCleared: false,
      devUnlockAll: false,
      muted: false,
      unlockedStage: '1-1',
      stageStars: {},
      unlockedSkills: [],
    };
  }

  private loadSave(): SaveData | null {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      if (parsed && parsed.version === 1) {
        const fresh = this.createFreshSave();
        return {
          ...fresh,
          ...parsed,
          plazaDecor: {
            ...fresh.plazaDecor,
            ...(parsed.plazaDecor ?? {}),
          },
          stageStars: {
            ...(parsed.stageStars ?? {}),
          },
          unlockedSkills: Array.isArray(parsed.unlockedSkills) ? [...parsed.unlockedSkills] : [],
          unlockedStage: parsed.unlockedStage ?? '1-1',
        };
      }
    } catch {
      // ignore storage errors
    }
    return null;
  }

  private persistSave() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.save));
    } catch {
      // ignore quota errors
    }
  }

  private getBlessingCount(id: BlessingId): number {
    if (!this.towerState.active) return 0;
    return this.towerState.blessings[id] ?? 0;
  }

  private getPlayerStats() {
    return computePlayerStats(
      this.save.level,
      this.save.equippedWeapon,
      this.save.equippedHat,
      this.save.awakenedWeapons,
      this.save.equippedBadges,
      this.getBlessingCount('dg_haste')
    );
  }

  public hasExistingSave(): boolean {
    return this.loadSave() !== null;
  }

  private initParticlePool() {
    const geo = new THREE.SphereGeometry(0.18, 8, 6);
    const palette = [0xff9ebc, 0x80e3ff, 0xffe27a, 0x9cf0b8, 0xd4b3ff, 0xffffff];
    for (let i = 0; i < 90; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: palette[i % palette.length],
        transparent: true,
        opacity: 0.9,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.5,
        scale: 1,
        gravity: 9,
      });
    }
  }

  private initFireflies() {
    const geo = new THREE.SphereGeometry(0.16, 8, 8);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xfff099,
      transparent: true,
      opacity: 0.85,
    });
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(geo, mat);
      f.visible = false;
      this.scene.add(f);
      this.fireflies.push(f);
    }
  }

  private spawnParticles(origin: THREE.Vector3, count: number, colorHex?: number, speed = 4.5, scale = 1) {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.active) continue;
      p.active = true;
      p.pos.copy(origin);
      p.pos.y += 0.45 + Math.random() * 0.4;
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.45 + Math.random() * 0.85);
      p.vel.set(Math.cos(a) * spd, 2.5 + Math.random() * 4.2, Math.sin(a) * spd);
      p.life = 0;
      p.maxLife = 0.36 + Math.random() * 0.34;
      p.scale = scale * (0.65 + Math.random() * 0.7);
      p.gravity = 10;
      if (colorHex !== undefined) {
        (p.mesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
      }
      p.mesh.position.copy(p.pos);
      p.mesh.scale.setScalar(p.scale);
      p.mesh.visible = true;
      spawned++;
      if (spawned >= count) break;
    }
  }

  private addFloatingText(text: string, worldPos: THREE.Vector3, color = '#ffffff', kind: 'damage' | 'pickup' | 'hint' = 'damage', scale = 1) {
    this.floatingTexts.push({
      id: `ft_${this.nextId++}`,
      kind,
      text,
      worldPos: worldPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.6, 1.5, (Math.random() - 0.5) * 0.6)),
      age: 0,
      maxAge: kind === 'hint' ? 1.6 : 0.9,
      color,
      scale,
    });
  }

  private showBanner(text: string, subtext?: string, accent = '#ff85b3', duration = 3.2) {
    this.bannerToast = { text, subtext, accent, timer: duration };
  }

  private syncEquipmentVisuals() {
    const awakened = this.save.awakenedWeapons.includes(this.save.equippedWeapon);
    this.playerRig.setWeapon(this.save.equippedWeapon, this.save.equippedWeaponSkin, awakened);
    this.playerRig.setHat(this.save.equippedHat);
  }

  // ==================== PUBLIC CONTROLS FOR REACT SHELL ====================

  public startGame(continueSave: boolean) {
    this.sound.unlock();
    if (!continueSave) {
      this.save = this.createFreshSave();
      this.hasMovedWasd = false;
      this.firstComboHintShown = false;
      this.firstSlowMoDone = false;
      this.persistSave();
    } else {
      const loaded = this.loadSave();
      if (loaded) this.save = loaded;
      this.hasMovedWasd = this.save.questNode !== 'Q1_01';
    }
    this.screen = 'playing';
    this.endlessActive = false;
    this.towerState.active = false;
    this.workshopState = { active: false, bossRushStage: 0, celebrationActive: false };
    this.sound.setJukeboxTrack(this.save.jukeboxTrack);
    this.loadChapter(this.save.chapter, true);
    this.syncEquipmentVisuals();
    this.sound.setMusicState(this.save.gearShardsInstalled >= 3 ? 'celebration' : 'lullaby', this.save.gearShardsInstalled);
    this.emitHud();
  }

  public setPaused(paused: boolean) {
    if (this.screen === 'title' || this.screen === 'victory') return;
    this.screen = paused ? 'paused' : 'playing';
    if (paused) {
      this.heldKeys.clear();
      this.virtualMove.set(0, 0);
    }
    this.emitHud();
  }

  public returnToTitle() {
    this.screen = 'title';
    this.activeDialogue = null;
    this.endlessActive = false;
    this.heldKeys.clear();
    this.virtualMove.set(0, 0);
    this.loadChapter('meadow', false);
    this.emitHud();
  }

  public toggleMute() {
    this.sound.unlock();
    this.save.muted = !this.save.muted;
    this.sound.setMuted(this.save.muted);
    this.persistSave();
    this.emitHud();
  }

  public setVirtualJoystick(x: number, y: number) {
    if (Math.abs(x) > 0.05 || Math.abs(y) > 0.05) {
      this.sound.unlock();
    }
    this.virtualMove.set(x, y);
  }

  public triggerAction(action: 'attack' | 'dash' | 'skill1' | 'skill2' | 'interact') {
    this.sound.unlock();
    if (this.screen !== 'playing') return;
    if (this.activeDialogue) {
      if (action === 'interact' || action === 'attack') this.advanceDialogue();
      return;
    }
    if (action === 'attack') this.bufferedAttack = 0.16;
    else if (action === 'dash') this.bufferedDash = 0.16;
    else if (action === 'skill1') this.tryWhirlwindSlash();
    else if (action === 'skill2') this.tryStarlightCall();
    else if (action === 'interact') this.tryInteract();
  }

  public setAttackHolding(holding: boolean) {
    this.sound.unlock();
    if (this.screen !== 'playing' || this.activeDialogue) {
      this.attackKeyHeld = false;
      this.attackHoldTime = 0;
      return;
    }
    if (holding) {
      if (!this.attackKeyHeld) {
        this.attackKeyHeld = true;
        this.attackHoldTime = 0;
      }
    } else if (this.attackKeyHeld) {
      const held = this.attackHoldTime;
      this.attackKeyHeld = false;
      this.attackHoldTime = 0;
      if (this.save.unlockedSkills.includes('charged_heavy') && held >= 0.45) {
        this.performChargedHeavy();
      } else {
        this.bufferedAttack = 0.16;
      }
    }
  }

  public advanceDialogue() {
    if (!this.activeDialogue) return;
    this.sound.playDialogueBlip(720);
    this.activeDialogue.index++;
    if (this.activeDialogue.index >= this.activeDialogue.lines.length) {
      const cb = this.activeDialogue.onComplete;
      this.activeDialogue = null;
      this.cameraFocusOverride = null;
      if (cb) cb();
    } else {
      this.applyDialogueEmote(this.activeDialogue.lines[this.activeDialogue.index]);
    }
    this.emitHud();
  }

  public buyOrEquipWeapon(id: WeaponId): boolean {
    const def = WEAPONS[id];
    if (!def) return false;
    if (this.save.unlockedWeapons.includes(id)) {
      this.save.equippedWeapon = id;
      this.syncEquipmentVisuals();
      this.sound.playPickup();
      this.persistSave();
      this.emitHud();
      return true;
    }
    if (this.save.starSugar >= def.cost) {
      this.save.starSugar -= def.cost;
      this.save.unlockedWeapons.push(id);
      this.save.equippedWeapon = id;
      this.syncEquipmentVisuals();
      this.sound.playLevelUp();
      this.spawnParticles(this.playerPos, 18, 0xffe27a, 5, 1.1);
      this.showBanner(`锻造成功：${def.name}`, def.subtitle, def.accentColor);
      this.persistSave();
      this.emitHud();
      return true;
    }
    return false;
  }

  public buyOrEquipHat(id: HatId): boolean {
    const def = HATS[id];
    if (!def) return false;
    if (this.save.unlockedHats.includes(id)) {
      this.save.equippedHat = id;
      this.syncEquipmentVisuals();
      this.sound.playPickup();
      this.persistSave();
      this.emitHud();
      return true;
    }
    if (this.save.starSugar >= def.cost) {
      this.save.starSugar -= def.cost;
      this.save.unlockedHats.push(id);
      this.save.equippedHat = id;
      this.syncEquipmentVisuals();
      this.sound.playLevelUp();
      this.spawnParticles(this.playerPos, 16, 0xffa6c9, 4.5, 1.0);
      this.showBanner(`已穿戴：${def.name}`, def.subtitle, def.accentColor);
      this.persistSave();
      this.emitHud();
      return true;
    }
    return false;
  }

  public travelToChapter(ch: ChapterId) {
    this.sound.unlock();
    this.endlessActive = false;
    this.towerState.active = false;
    this.towerState.pendingBlessingChoices = [];
    this.towerState.restShopOpen = false;
    this.workshopState = {
      active: ch === 'workshop',
      bossRushStage: 0,
      celebrationActive: false,
    };
    this.save.chapter = ch;
    this.loadChapter(ch, true);
    this.sound.setMusicState(this.save.gearShardsInstalled >= 3 && ch === 'meadow' ? 'celebration' : 'lullaby', this.save.gearShardsInstalled);
    this.persistSave();
    this.emitHud();
  }

  public startEndlessMode() {
    this.startDreamTower();
  }

  public closeVictoryAndContinue() {
    this.screen = 'playing';
    this.workshopState.celebrationActive = false;
    this.emitHud();
  }

  // ==================== V1.1 DREAM TOWER ROGUELIKE API ====================

  public startDreamTower() {
    this.sound.unlock();
    if (this.save.equippedWeapon === 'none') {
      if (!this.save.unlockedWeapons.includes('spoon')) this.save.unlockedWeapons.push('spoon');
      this.save.equippedWeapon = 'spoon';
      this.syncEquipmentVisuals();
    }
    this.screen = 'playing';
    this.endlessActive = false;
    this.workshopState = { active: false, bossRushStage: 0, celebrationActive: false };
    this.towerState = {
      active: true,
      floor: 1,
      roomType: 'combat',
      themeName: '焦糖暖阳',
      blessings: {},
      pendingBlessingChoices: [],
      restShopOpen: false,
      restHealed: false,
      restBoughtBlessing: false,
    };
    const stats = this.getPlayerStats();
    this.save.hp = stats.maxHp;
    this.loadTowerFloor(1);
    this.emitHud();
  }

  public exitDreamTower() {
    this.towerState.active = false;
    this.towerState.pendingBlessingChoices = [];
    this.towerState.restShopOpen = false;
    this.travelToChapter('meadow');
  }

  private loadTowerFloor(floor: number) {
    this.towerState.floor = floor;
    this.towerState.pendingBlessingChoices = [];
    this.towerState.restShopOpen = false;
    this.towerState.restHealed = false;
    this.towerState.restBoughtBlessing = false;
    this.towerFloorCleared = false;

    const cyclePos = ((floor - 1) % 5) + 1;
    this.towerState.roomType = cyclePos === 4 ? 'rest' : cyclePos === 5 ? 'boss' : 'combat';

    // Reuse the 3 chapter arenas cleanly per floor
    const arenaOrder: ChapterId[] = ['meadow', 'forest', 'clocktower'];
    const arenaChapter = arenaOrder[(floor - 1) % arenaOrder.length];
    this.loadChapter(arenaChapter, false);

    // Clear story NPCs/barriers/crystals for pure arena floor combat
    this.clearDynamicEntities();

    // Place player cleanly in each arena's circular center
    if (arenaChapter === 'meadow') {
      this.playerPos.set(0, 0.12, 4.6);
    } else if (arenaChapter === 'forest') {
      this.playerPos.set(18, 0.1, -5.5);
    } else {
      this.playerPos.set(0, 0.12, 5.2);
    }
    this.playerRig.root.position.copy(this.playerPos);
    this.cameraTarget.copy(this.playerPos);

    // Rich high-contrast macaron diorama palettes per floor (zero milky foreground washout!)
    const themes = [
      { name: '焦糖暖阳', sky: 0x96d4c8, key: 0xfff0d4, hemi: 0xcceeff, ground: 0x5a7a52, rim: 0xffd09c, dark: false },
      { name: '薄荷晨雾', sky: 0x79b8a8, key: 0xffe8c2, hemi: 0xb8f0e4, ground: 0x2f5448, rim: 0x8ef0d4, dark: false },
      { name: '莓果暮光', sky: 0x72598c, key: 0xffd2e2, hemi: 0xd8c6ff, ground: 0x4b3860, rim: 0xffb3d6, dark: true },
      { name: '极光星海', sky: 0x322b5e, key: 0xbcdfff, hemi: 0xc8b8ff, ground: 0x3b346b, rim: 0x8ef2dc, dark: true },
      { name: '奶油桃红', sky: 0xa2cce0, key: 0xffe2c6, hemi: 0xd8f0ff, ground: 0x7c6858, rim: 0xffa6c4, dark: false },
    ];
    const theme = themes[(floor * 3 + Math.floor(floor / 5)) % themes.length];
    this.towerState.themeName = theme.name;
    this.scene.background = new THREE.Color(theme.sky);
    this.scene.fog = theme.dark ? new THREE.FogExp2(theme.sky, 0.0065) : null;
    this.keyLight.color.setHex(theme.key);
    this.keyLight.intensity = theme.dark ? 1.75 : 2.15;
    this.hemiLight.color.setHex(theme.hemi);
    this.hemiLight.groundColor.setHex(theme.ground);
    this.hemiLight.intensity = 0.92;
    this.rimLight.color.setHex(theme.rim);
    this.rimLight.intensity = 0.48;
    this.scene.environmentIntensity = 0.42;

    const centerX = arenaChapter === 'forest' ? 18 : 0;
    const centerZ = arenaChapter === 'forest' ? -10 : arenaChapter === 'clocktower' ? -1 : 0;

    if (this.towerState.roomType === 'rest') {
      this.towerState.restShopOpen = true;
      this.spawnNpc('tuantuan', '星糖补给员团团', centerX, centerZ - 1.5, 0);
      this.sound.setMusicState('lullaby', 3);
      this.showBanner(`无尽梦境塔 · 第 ${floor} 层（休息室）`, '整备回血或选购额外祝福，准备迎战守层异色 Boss！', '#86e3ce', 3.4);
      this.emitHud();
      return;
    }

    const tierScale = 1 + Math.floor((floor - 1) / 5) * 0.45 + ((floor - 1) % 5) * 0.08;

    if (this.towerState.roomType === 'boss') {
      const variants: ChromaticBossVariant[] = ['caramel_jelly', 'midnight_bear', 'aurora_whale'];
      const variant = variants[(Math.floor(floor / 5) - 1) % variants.length];
      const meta = CHROMATIC_BOSS_META[variant];
      const boss = this.spawnEnemy(meta.baseType, centerX, centerZ - 3.2, 'tower_boss', variant, tierScale);
      boss.chromaticRingCooldown = 3.2;
      this.sound.setMusicState('boss', 3);
      this.showBanner(`梦境塔第 ${floor} 层 · ${meta.name}`, meta.subtitle, '#ff8cb7', 3.8);
    } else {
      const pool: EnemyType[] = ['slime', 'mushroom', 'shellbug', 'bat'];
      const count = 4 + Math.min(6, Math.floor(floor / 2));
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + floor * 0.4;
        const r = 6.2 + (i % 2) * 1.8;
        const t = pool[(i + floor) % pool.length];
        this.spawnEnemy(t, centerX + Math.cos(a) * r, centerZ + Math.sin(a) * r, 'tower_mob', undefined, tierScale);
      }
      this.sound.setMusicState('boss', 2);
      this.showBanner(`无尽梦境塔 · 第 ${floor} 层（${theme.name}）`, `清空全部 ${count} 只梦境小怪后领取 3 选 1 祝福！`, '#c496ff', 3.0);
    }
    this.emitHud();
  }

  private rollThreeBlessings(): BlessingId[] {
    const all = Object.keys(BLESSINGS) as BlessingId[];
    const copy = [...all];
    const picked: BlessingId[] = [];
    while (picked.length < 3 && copy.length > 0) {
      const idx = Math.floor(Math.random() * copy.length);
      picked.push(copy.splice(idx, 1)[0]);
    }
    return picked;
  }

  public selectTowerBlessing(id: BlessingId) {
    if (!this.towerState.active) return;
    this.towerState.blessings[id] = (this.towerState.blessings[id] ?? 0) + 1;
    this.towerState.pendingBlessingChoices = [];
    this.sound.playBlessingPick();
    const def = BLESSINGS[id];
    this.showBanner(`获得祝福：${def.name}`, def.desc, def.accentColor, 2.6);
    this.loadTowerFloor(this.towerState.floor + 1);
    this.emitHud();
  }

  public towerRestHeal(): boolean {
    if (!this.towerState.restShopOpen || this.towerState.restHealed) return false;
    if (this.save.starSugar < 30) return false;
    this.save.starSugar -= 30;
    this.towerState.restHealed = true;
    const stats = this.getPlayerStats();
    this.save.hp = stats.maxHp;
    this.sound.playHeal();
    this.spawnParticles(this.playerPos, 20, 0x9cf0b8, 5.2, 1.15);
    this.persistSave();
    this.emitHud();
    return true;
  }

  public towerRestBuyBlessing(): boolean {
    if (!this.towerState.restShopOpen || this.towerState.restBoughtBlessing) return false;
    if (this.save.starSugar < 50) return false;
    this.save.starSugar -= 50;
    this.towerState.restBoughtBlessing = true;
    const all = Object.keys(BLESSINGS) as BlessingId[];
    const chosen = all[Math.floor(Math.random() * all.length)];
    this.towerState.blessings[chosen] = (this.towerState.blessings[chosen] ?? 0) + 1;
    this.sound.playBlessingPick();
    this.showBanner(`购入祝福：${BLESSINGS[chosen].name}`, BLESSINGS[chosen].desc, BLESSINGS[chosen].accentColor, 3.0);
    this.persistSave();
    this.emitHud();
    return true;
  }

  public towerRestProceed() {
    if (!this.towerState.active) return;
    this.towerState.restShopOpen = false;
    this.loadTowerFloor(this.towerState.floor + 1);
  }

  // ==================== V1.2 GACHA, DIY DECOR, AWAKENING & BADGES API ====================

  public rollGacha(): GachaResult | null {
    this.sound.unlock();
    if (this.save.starSugar < 100) return null;
    this.save.starSugar -= 100;
    this.gachaCrankTimer = 0.85;
    this.sound.playGachaSpin();

    // Build complete prize catalog
    type PrizeEntry = { kind: 'hat' | 'skin' | 'trail' | 'figurine'; id: string; name: string; subtitle: string; accentColor: string; owned: boolean };
    const pool: PrizeEntry[] = [
      ...(['catears', 'bow', 'crown', 'starclip'] as HatId[]).map((id) => ({
        kind: 'hat' as const,
        id,
        name: HATS[id].name,
        subtitle: HATS[id].subtitle,
        accentColor: HATS[id].accentColor,
        owned: this.save.unlockedHats.includes(id),
      })),
      ...(['sakura', 'mint_crystal', 'aurora_gold'] as WeaponSkinId[]).map((id) => ({
        kind: 'skin' as const,
        id,
        name: `武器涂装 · ${WEAPON_SKINS[id].name}`,
        subtitle: WEAPON_SKINS[id].subtitle,
        accentColor: WEAPON_SKINS[id].accentColor,
        owned: this.save.unlockedWeaponSkins.includes(id),
      })),
      ...(['gold_stardust', 'sakura_petals', 'aurora_bubbles'] as TrailId[]).map((id) => ({
        kind: 'trail' as const,
        id,
        name: `星尘拖尾 · ${TRAILS[id].name}`,
        subtitle: TRAILS[id].subtitle,
        accentColor: TRAILS[id].accentColor,
        owned: this.save.unlockedTrails.includes(id),
      })),
      ...FIGURINES.map((f) => ({
        kind: 'figurine' as const,
        id: f.id,
        name: f.name,
        subtitle: f.subtitle,
        accentColor: f.accentColor,
        owned: this.save.gachaFigurines.includes(f.id),
      })),
    ];

    // Gentle pity weighting toward unowned collectibles (78% chance if any unowned exist)
    const unowned = pool.filter((p) => !p.owned);
    const chosen =
      unowned.length > 0 && Math.random() < 0.78
        ? unowned[Math.floor(Math.random() * unowned.length)]
        : pool[Math.floor(Math.random() * pool.length)];

    window.setTimeout(() => {
      this.sound.playGachaReveal();
      if (this.currentMap.gachaMachine) {
        this.spawnParticles(this.currentMap.gachaMachine.position.clone().add(new THREE.Vector3(0, 1.5, 0)), 22, 0xffa6d0, 5.5, 1.1);
      }
    }, 450);

    let result: GachaResult;
    if (!chosen.owned) {
      if (chosen.kind === 'hat') {
        this.save.unlockedHats.push(chosen.id as HatId);
        this.save.equippedHat = chosen.id as HatId;
      } else if (chosen.kind === 'skin') {
        this.save.unlockedWeaponSkins.push(chosen.id as WeaponSkinId);
        this.save.equippedWeaponSkin = chosen.id as WeaponSkinId;
      } else if (chosen.kind === 'trail') {
        this.save.unlockedTrails.push(chosen.id as TrailId);
        this.save.equippedTrail = chosen.id as TrailId;
      } else {
        this.save.gachaFigurines.push(chosen.id as FigurineId);
      }
      this.syncEquipmentVisuals();
      result = {
        kind: chosen.kind,
        id: chosen.id,
        name: chosen.name,
        subtitle: chosen.subtitle,
        accentColor: chosen.accentColor,
        isNew: true,
      };
    } else {
      this.save.starSugar += 45;
      this.save.stardustCrystals += 1;
      result = {
        kind: 'duplicate',
        id: chosen.id,
        name: chosen.name,
        subtitle: '重复盲盒已自动转化为星糖与星尘结晶！',
        accentColor: chosen.accentColor,
        isNew: false,
        refundSugar: 45,
        refundCrystals: 1,
      };
    }

    this.persistSave();
    this.emitHud();
    return result;
  }

  public equipWeaponSkin(id: WeaponSkinId) {
    if (!this.save.unlockedWeaponSkins.includes(id)) return;
    this.save.equippedWeaponSkin = id;
    this.syncEquipmentVisuals();
    this.sound.playPickup();
    this.persistSave();
    this.emitHud();
  }

  public equipTrail(id: TrailId) {
    if (!this.save.unlockedTrails.includes(id)) return;
    this.save.equippedTrail = id;
    this.sound.playPickup();
    this.persistSave();
    this.emitHud();
  }

  public setPlazaDecor(slot: PlazaSlotId, style: PlazaDecorStyle): boolean {
    const key = `${slot}:${style}`;
    const styleDef = PLAZA_DECOR_STYLES.find((s) => s.id === style);
    if (!styleDef) return false;

    if (style !== 'none' && !this.save.unlockedDecorKeys.includes(key)) {
      if (this.save.starSugar < styleDef.cost) return false;
      this.save.starSugar -= styleDef.cost;
      this.save.unlockedDecorKeys.push(key);
    }

    this.save.plazaDecor[slot] = style;
    if (this.currentMap.id === 'meadow' && this.currentMap.plazaDecorGroup) {
      this.currentMap.plazaLampLights = rebuildPlazaDecorGroup(this.currentMap.plazaDecorGroup, this.save.plazaDecor, this.mats);
      const slotInfo = PLAZA_SLOTS.find((s) => s.id === slot);
      if (slotInfo) {
        this.spawnParticles(new THREE.Vector3(slotInfo.x, 0.8, slotInfo.z), 20, 0xffe27a, 5.2, 1.15);
      }
    }
    this.sound.playLevelUp();
    this.persistSave();
    this.emitHud();
    return true;
  }

  public awakenWeapon(id: WeaponId): boolean {
    const def = WEAPONS[id];
    if (!def || !def.awakenCostCrystals || !def.awakenedName) return false;
    if (!this.save.unlockedWeapons.includes(id)) return false;
    if (this.save.awakenedWeapons.includes(id)) return false;
    if (this.save.stardustCrystals < def.awakenCostCrystals) return false;

    this.save.stardustCrystals -= def.awakenCostCrystals;
    this.save.awakenedWeapons.push(id);
    this.save.equippedWeapon = id;
    this.syncEquipmentVisuals();
    this.sound.playGearChime();
    this.spawnParticles(this.playerPos, 28, 0xffe066, 6.2, 1.35);
    this.showBanner(`武器觉醒：${def.awakenedName}！`, def.awakenedDesc, '#ffd452', 4.2);
    this.persistSave();
    this.emitHud();
    return true;
  }

  public buyOrToggleBadge(id: BadgeId): boolean {
    const def = BADGES[id];
    if (!def) return false;
    if (!this.save.unlockedBadges.includes(id)) {
      if (this.save.starSugar < def.cost) return false;
      this.save.starSugar -= def.cost;
      this.save.unlockedBadges.push(id);
      if (this.save.equippedBadges.length < 3) {
        this.save.equippedBadges.push(id);
      }
      this.sound.playLevelUp();
      this.showBanner(`已解锁徽章：${def.name}`, def.desc, def.accentColor, 3.0);
    } else if (this.save.equippedBadges.includes(id)) {
      this.save.equippedBadges = this.save.equippedBadges.filter((b) => b !== id);
      this.sound.playPickup();
    } else {
      if (this.save.equippedBadges.length >= 3) {
        this.save.equippedBadges.shift();
      }
      this.save.equippedBadges.push(id);
      this.sound.playPickup();
    }
    this.persistSave();
    this.emitHud();
    return true;
  }

  // ==================== V1.3 JUKEBOX & DEV TEST UNLOCK API ====================

  public setJukeboxTrack(track: JukeboxTrackId) {
    this.sound.unlock();
    this.save.jukeboxTrack = track;
    this.sound.setJukeboxTrack(track);
    this.sound.playPickup();
    const meta = JUKEBOX_TRACKS.find((t) => t.id === track);
    if (meta) {
      this.showBanner(`八音盒切歌：${meta.name}`, meta.weatherLabel, meta.accentColor, 2.8);
    }
    this.persistSave();
    this.emitHud();
  }

  public toggleDevUnlock() {
    this.sound.unlock();
    this.save.devUnlockAll = true;
    this.save.workshopUnlocked = true;
    this.save.unlockedStage = '7-3';
    if (!this.save.unlockedSkills.includes('charged_heavy')) this.save.unlockedSkills.push('charged_heavy');
    if (!this.save.unlockedSkills.includes('double_dash')) this.save.unlockedSkills.push('double_dash');
    this.dashCharges = 2;
    if (this.save.equippedWeapon === 'none') {
      if (!this.save.unlockedWeapons.includes('spoon')) this.save.unlockedWeapons.push('spoon');
      this.save.equippedWeapon = 'spoon';
    }
    this.save.starSugar = Math.max(this.save.starSugar, 600);
    this.save.stardustCrystals = Math.max(this.save.stardustCrystals, 20);
    if (this.save.level < 4) {
      this.save.level = 4;
      const stats = this.getPlayerStats();
      this.save.hp = stats.maxHp;
    }
    this.syncEquipmentVisuals();
    this.updateMeadowPortalWalls();
    this.sound.playLevelUp();
    this.showBanner('开发者测试模式已开启！', '已解锁全 21 关、蓄力重击/二段冲刺、梦境塔与星糖工坊', '#ffd452', 3.6);
    this.persistSave();
    this.emitHud();
  }

  // ==================== STRICT GPU MEMORY CLEANUP & 21-STAGE CAMPAIGN ====================

  /**
   * Traverses a temporary scene subtree and disposes all geometries and non-shared materials
   * (preserving globally cached MaterialLibrary materials & shared procedural CanvasTextures).
   */
  private disposeObjectTree(root: THREE.Object3D) {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Line) {
        if (obj.geometry) {
          obj.geometry.dispose();
        }
        const mat = obj.material;
        if (Array.isArray(mat)) {
          mat.forEach((m) => {
            if (m && !this.mats.isSharedMaterial(m)) m.dispose();
          });
        } else if (mat && !this.mats.isSharedMaterial(mat)) {
          mat.dispose();
        }
      } else if (obj instanceof THREE.Sprite) {
        if (obj.material && !this.mats.isSharedMaterial(obj.material)) {
          obj.material.dispose();
        }
      }
    });
  }

  private clearDynamicEntities() {
    this.disposeObjectTree(this.dynamicGroup);
    this.dynamicGroup.clear();
    this.npcs = [];
    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.barriers = [];
    this.crystals = [];
    this.bounceMushroom = null;
    this.floatingTexts = [];
    this.starMines = [];
    this.delayedSlams = [];
    this.slowPuddles = [];
    this.rollingSnowballs = [];
    this.starRainZones = [];
    this.phantomSlashes = [];
    this.meadowWaveSpawned = false;
    this.slopeWaveSpawned = false;
    this.jellyBossTriggered = false;
    this.bearBossTriggered = false;
    this.whaleBossTriggered = false;
    this.blacksmithFightCleared = false;
  }

  public clearCurrentStage() {
    this.clearDynamicEntities();
    this.disposeObjectTree(this.mapGroup);
    this.mapGroup.clear();
    this.stageRuntime = null;
    this.stageClearSummary = null;
    this.coldMeter = 0;
    this.isChilled = false;
    this.iceVel.set(0, 0, 0);
    this.attackKeyHeld = false;
    this.attackHoldTime = 0;
  }

  public loadStage(stageId: string) {
    const cfg = getStageConfig(stageId);
    if (!cfg) return;
    this.sound.unlock();
    this.screen = 'playing';
    this.endlessActive = false;
    this.towerState.active = false;
    this.towerState.pendingBlessingChoices = [];
    this.towerState.restShopOpen = false;
    this.workshopState = { active: false, bossRushStage: 0, celebrationActive: false };

    // Ensure player holds at least the Wooden Spoon so combat always works immediately
    if (this.save.equippedWeapon === 'none') {
      if (!this.save.unlockedWeapons.includes('spoon')) this.save.unlockedWeapons.push('spoon');
      this.save.equippedWeapon = 'spoon';
      this.syncEquipmentVisuals();
    }

    // Strict VRAM cleanup of previous map & dynamic entities
    this.clearCurrentStage();

    // Apply Chapter Theme Lighting, Sky & Fog (zero milky foreground fog on daylight themes!)
    const themeMeta = getChapterThemeMeta(cfg.theme);
    if (cfg.theme === 'rainbow_sanctuary') {
      this.scene.background = this.mats.auroraSkyTex;
      this.scene.fog = new THREE.FogExp2(themeMeta.fogColor, 0.0065);
    } else if (cfg.theme === 'clocktower') {
      this.scene.background = this.mats.twilightSkyTex;
      this.scene.fog = new THREE.FogExp2(themeMeta.fogColor, 0.0065);
    } else if (cfg.theme === 'cocoa_crypt') {
      this.scene.background = new THREE.Color(themeMeta.skyColor);
      this.scene.fog = new THREE.FogExp2(themeMeta.fogColor, 0.007);
    } else if (cfg.theme === 'forest') {
      this.scene.background = new THREE.Color(themeMeta.skyColor);
      this.scene.fog = new THREE.Fog(themeMeta.fogColor, 54, 150);
    } else {
      // Crisp sunlit miniature craft clarity for meadow, caramel_bay, and snow_peak
      this.scene.background = new THREE.Color(themeMeta.skyColor);
      this.scene.fog = null;
    }
    this.keyLight.color.setHex(themeMeta.keyColor);
    this.keyLight.intensity = themeMeta.keyIntensity;
    this.hemiLight.color.setHex(themeMeta.hemiSky);
    this.hemiLight.groundColor.setHex(themeMeta.hemiGround);
    this.hemiLight.intensity = 0.92;
    this.rimLight.color.setHex(themeMeta.rimColor);
    this.rimLight.intensity = 0.45;
    this.scene.environmentIntensity = 0.42;

    this.currentMap = buildStageArenaMap(cfg, this.mats);
    this.mapGroup.add(this.currentMap.root);

    // Restore full HP & Dash Charges on stage entry
    const stats = this.getPlayerStats();
    this.save.hp = stats.maxHp;
    this.dashCharges = this.save.unlockedSkills.includes('double_dash') ? 2 : 1;
    this.dashRechargeTimer = 0;

    this.playerPos.copy(this.currentMap.spawnPos);
    this.playerVel.set(0, 0, 0);
    this.playerFacing = Math.PI;
    this.playerRig.root.position.copy(this.playerPos);
    this.cameraTarget.copy(this.playerPos);

    this.stageRuntime = {
      config: cfg,
      waveIndex: 0,
      elapsed: 0,
      tidePhase: 0,
      tideHigh: false,
      auroraMode: cfg.mechanics.includes('aurora_shift') ? 'ice' : 'none',
      auroraSwitchTimer: 8.5,
      windDir: new THREE.Vector3(1, 0, 0),
      completed: false,
    };

    // Spawn 3 Resonance Crystals for Whale (3-3) & Owl (7-3) Bosses!
    if (cfg.bossId === 'boss_whale' || cfg.bossId === 'boss_owl') {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
        const cx = Math.cos(a) * 9.6;
        const cz = Math.sin(a) * 9.6;
        const mesh = createResonanceCrystal(this.mats, i);
        mesh.position.set(cx, 0.1, cz);
        this.dynamicGroup.add(mesh);
        this.crystals.push({
          id: `stage_crystal_${i}`,
          mesh,
          pos: new THREE.Vector3(cx, 0.1, cz),
          cooldown: 0,
          hitFlash: 0,
        });
      }
    }

    this.sound.setChapter(cfg.theme === 'forest' ? 'forest' : cfg.theme === 'clocktower' ? 'clocktower' : 'meadow');
    this.sound.setMusicState(cfg.stageType === 'boss' ? 'boss' : 'lullaby', Math.min(3, cfg.chapter));

    const beginCombat = () => {
      this.spawnStageWaveOrBoss();
      this.showBanner(`第 ${cfg.chapter} 章 · ${cfg.id} ${cfg.title}`, themeMeta.subtitle, themeMeta.accentColor, 3.2);
    };

    if (cfg.storyDialog.intro.length > 0) {
      this.startDialogue(cfg.storyDialog.intro, beginCombat);
    } else {
      beginCombat();
    }
    this.emitHud();
  }

  private spawnStageWaveOrBoss() {
    if (!this.stageRuntime) return;
    const cfg = this.stageRuntime.config;
    const wIdx = this.stageRuntime.waveIndex;

    if (wIdx < cfg.waves.length) {
      const wave = cfg.waves[wIdx];
      let spawnIndex = 0;
      const total = wave.enemies.reduce((acc, g) => acc + g.count, 0);
      for (const group of wave.enemies) {
        for (let k = 0; k < group.count; k++) {
          const a = (spawnIndex / Math.max(1, total)) * Math.PI * 2 - Math.PI / 2;
          const r = 6.2 + (spawnIndex % 2) * 2.4;
          const e = this.spawnEnemy(
            group.type,
            Math.cos(a) * r,
            Math.sin(a) * r - 1.2,
            `stage_${cfg.id}`,
            undefined,
            cfg.statScale ?? 1,
            group.elite ?? false
          );
          if (cfg.chapter >= 4 && (group.elite || group.type === 'biscuit_shield')) {
            e.isElite = true;
            e.maxStagger = 100;
            e.stagger = 100;
          }
          spawnIndex++;
        }
      }
      if (wIdx > 0) {
        this.showBanner(`第 ${wIdx + 1} / ${cfg.waves.length} 波敌人来袭！`, undefined, '#ffd166', 2.2);
      }
    } else if (cfg.bossId) {
      const bossScale = 1 + (cfg.chapter - 1) * 0.16;
      const boss = this.spawnEnemy(cfg.bossId, 0, -4.6, `stage_boss_${cfg.id}`, undefined, bossScale, true);
      if (cfg.chapter >= 4) {
        boss.maxStagger = cfg.bossId === 'boss_owl' ? 220 : 170;
        boss.stagger = boss.maxStagger;
      }
      if (cfg.bossId === 'boss_penguin') {
        boss.iceArmor = true;
      }
      this.sound.setMusicState('boss', 3);
      this.cameraFocusOverride = { pos: boss.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), timer: 2.0, zoom: 1.22 };
    }
    this.emitHud();
  }

  private completeActiveStage() {
    if (!this.stageRuntime || this.stageRuntime.completed) return;
    this.stageRuntime.completed = true;
    const cfg = this.stageRuntime.config;
    const stats = this.getPlayerStats();
    const hpRatio = this.save.hp / Math.max(1, stats.maxHp);
    const hpAbove50 = hpRatio >= 0.5;
    const withinTime = this.stageRuntime.elapsed <= cfg.starConditions.maxSeconds;
    const stars = 1 + (hpAbove50 ? 1 : 0) + (withinTime ? 1 : 0);

    const prevStars = this.save.stageStars[cfg.id] ?? 0;
    this.save.stageStars[cfg.id] = Math.max(prevStars, stars);

    const nextId = getNextStageId(cfg.id);
    if (nextId && !isStageUnlocked(nextId, this.save.unlockedStage, false)) {
      this.save.unlockedStage = nextId;
    }

    // Rewards
    const starSugarEarned = cfg.rewards.starSugar;
    const crystalsEarned = cfg.rewards.stardustCrystals;
    this.save.starSugar += starSugarEarned;
    this.save.stardustCrystals += crystalsEarned;

    let unlockedSkill: UnlockableSkillId | undefined;
    if (cfg.rewards.unlockSkill && !this.save.unlockedSkills.includes(cfg.rewards.unlockSkill)) {
      this.save.unlockedSkills.push(cfg.rewards.unlockSkill);
      unlockedSkill = cfg.rewards.unlockSkill;
      if (unlockedSkill === 'double_dash') {
        this.dashCharges = 2;
      }
    }

    // Stage 7-3 True Finale: Play full celebration lullaby & unlock Endless Dream Tower!
    let unlockedTower = false;
    if (cfg.id === '7-3') {
      if (this.save.gearShardsInstalled < 3) {
        this.save.gearShardsInstalled = 3;
        unlockedTower = true;
      }
      this.save.questNode = 'ENDLESS';
      this.sound.setMusicState('celebration', 3);
    } else {
      this.sound.playGearChime();
    }

    this.spawnParticles(this.playerPos, 32, 0xffe26a, 6.5, 1.35);
    this.persistSave();

    const showResultCard = () => {
      this.stageClearSummary = {
        stageId: cfg.id,
        title: cfg.title,
        stars,
        condClear: true,
        condHp: hpAbove50,
        condTime: withinTime,
        elapsedSeconds: Math.round(this.stageRuntime?.elapsed ?? 0),
        maxSeconds: cfg.starConditions.maxSeconds,
        hpRatio,
        rewardSugar: starSugarEarned,
        rewardCrystals: crystalsEarned,
        unlockedSkill,
        nextStageId: nextId,
        isFinalEnding: cfg.id === '7-3' || unlockedTower,
      };
      if (unlockedSkill) {
        const sm = SKILL_META[unlockedSkill];
        this.showBanner(`解锁新能力：${sm.name}！`, sm.desc, sm.color, 4.2);
      }
      this.emitHud();
    };

    if (cfg.storyDialog.outro.length > 0) {
      this.startDialogue(cfg.storyDialog.outro, showResultCard);
    } else {
      showResultCard();
    }
  }

  public exitStageToPlaza() {
    this.stageClearSummary = null;
    this.travelToChapter('meadow');
  }

  public dismissStageClear() {
    this.stageClearSummary = null;
    this.emitHud();
  }

  private loadChapter(chapter: ChapterId, showChapterBanner: boolean) {
    this.clearCurrentStage();

    const info = CHAPTER_INFO[chapter];
    // Per-chapter diorama lighting, sky backdrop, and atmospheric fog
    if (chapter === 'meadow') {
      // Clean, luminous pastel afternoon daylight — zero ground shadows & zero muddy dark crevices
      this.scene.background = new THREE.Color(0x96d4c8);
      this.scene.fog = null;
      this.keyLight.color.setHex(0xfff4de);
      this.keyLight.intensity = 1.78;
      this.hemiLight.color.setHex(0xdaf3ff);
      this.hemiLight.groundColor.setHex(0x95b386);
      this.hemiLight.intensity = 1.15;
      this.rimLight.color.setHex(0xffebd0);
      this.rimLight.intensity = 0.62;
      this.scene.environmentIntensity = 0.52;
    } else if (chapter === 'forest') {
      // Deep mint twilight canopy with warm golden sun shafts & crisp distant mist (zero milky white fog!)
      this.scene.background = new THREE.Color(0x79b8a8);
      this.scene.fog = new THREE.Fog(0x6ba898, 54, 148);
      this.keyLight.color.setHex(0xffe8c2);
      this.keyLight.intensity = 1.85;
      this.hemiLight.color.setHex(0xb8f0e4);
      this.hemiLight.groundColor.setHex(0x2f5448);
      this.hemiLight.intensity = 0.9;
      this.rimLight.color.setHex(0xffc88a);
      this.rimLight.intensity = 0.46;
      this.scene.environmentIntensity = 0.42;
    } else if (chapter === 'workshop') {
      this.scene.background = new THREE.Color(info.skyColor);
      this.scene.fog = new THREE.FogExp2(info.fogColor, 0.01);
      this.keyLight.color.setHex(0xffd996);
      this.keyLight.intensity = 1.9;
      this.hemiLight.color.setHex(0xffecd0);
      this.hemiLight.groundColor.setHex(0x523622);
      this.hemiLight.intensity = 0.85;
      this.rimLight.color.setHex(0xffa8d0);
      this.rimLight.intensity = 0.52;
      this.scene.environmentIntensity = 0.46;
    } else {
      // Chapter 3: Twilight lavender-to-starry-blue sky + moonlit blue-violet key + warm gold center
      this.scene.background = this.mats.twilightSkyTex;
      this.scene.fog = new THREE.FogExp2(0x322659, 0.0065);
      this.keyLight.color.setHex(0xc6d4ff);
      this.keyLight.intensity = 1.65;
      this.hemiLight.color.setHex(0xb8c6ff);
      this.hemiLight.groundColor.setHex(0x423066);
      this.hemiLight.intensity = 0.82;
      this.rimLight.color.setHex(0xffd27d);
      this.rimLight.intensity = 0.55;
      this.scene.environmentIntensity = 0.42;
    }

    this.currentMap = buildChapterMap(chapter, this.mats);
    this.mapGroup.add(this.currentMap.root);
    this.sound.setChapter(chapter);
    this.virtualMove.set(0, 0);
    this.playerPos.copy(this.currentMap.spawnPos);
    this.playerVel.set(0, 0, 0);
    this.playerRig.root.position.copy(this.playerPos);
    this.cameraTarget.copy(this.playerPos);
    this.questIdleTimer = 0;

    if (chapter === 'meadow') {
      // NPCs: Mayor Bobo & Baker Tuantuan (+ Tailor appears in plaza once unlocked/after Ch1)
      this.spawnNpc('bobo', '波波村长', 2.8, -1.8, -0.45);
      this.spawnNpc('tuantuan', '面包师团团', 6.4, 8.8, -2.2);
      if (this.save.gearShardsInstalled >= 1) {
        this.spawnNpc('tailor', '裁缝小兔', -3.6, -1.6, 0.45);
      }

      // Chapter 1 Dream Bubble Barriers on Frosting Bridge (while Q1_01 or Q1_02)
      if (this.save.questNode === 'Q1_01' || this.save.questNode === 'Q1_02') {
        const bPositions: Array<[number, number]> = [
          [9.6, 12.1],
          [10.8, 10.6],
          [11.7, 11.9],
        ];
        bPositions.forEach(([bx, bz], i) => {
          const mesh = createBubbleBarrier(this.mats);
          mesh.position.set(bx, 0.25, bz);
          this.dynamicGroup.add(mesh);
          this.barriers.push({ id: `barrier_${i}`, mesh, pos: new THREE.Vector3(bx, 0.25, bz), hp: 20, hitFlash: 0 });
        });
      }

      // Blue Bounce Mushroom in Dandelion Clearing (active once Jelly Boss is defeated)
      const bm = createBounceMushroom(this.mats);
      const bmPos = new THREE.Vector3(16.5, this.currentMap.groundHeightAt(16.5, -14.5), -14.5);
      bm.position.copy(bmPos);
      const bmActive = this.save.gearShardsInstalled >= 1 || this.save.gearShardsHeld.includes(1);
      bm.visible = bmActive;
      this.dynamicGroup.add(bm);
      this.bounceMushroom = { mesh: bm, pos: bmPos, active: bmActive };

      // If player already beat Ch1, respawn gentle grazing slimes in meadow for casual farming
      if (this.save.gearShardsInstalled >= 1) {
        this.spawnEnemy('slime', 20, 14, 'meadow');
        this.spawnEnemy('slime', 23, 12, 'meadow');
        this.spawnEnemy('mushroom', 26, 2, 'slope');
        this.meadowWaveSpawned = true;
        this.slopeWaveSpawned = true;
      }

      if (this.currentMap.plazaDecorGroup) {
        this.currentMap.plazaLampLights = rebuildPlazaDecorGroup(this.currentMap.plazaDecorGroup, this.save.plazaDecor, this.mats);
      }
      this.updateMeadowPortalWalls();
    } else if (chapter === 'forest') {
      this.spawnNpc('blacksmith', '铁匠大叔', 0, 1.5, -0.5);
      if (this.save.questNode === 'Q2_01') {
        this.spawnEnemy('shellbug', -3.2, 4.2, 'blacksmith_camp');
        this.spawnEnemy('shellbug', 3.4, 3.8, 'blacksmith_camp');
        this.spawnEnemy('bat', -1.8, -1.5, 'blacksmith_camp');
        this.spawnEnemy('bat', 2.6, -1.2, 'blacksmith_camp');
      } else {
        this.blacksmithFightCleared = true;
        this.spawnEnemy('shellbug', -8, 6, 'forest_roam');
        this.spawnEnemy('bat', 9, -4, 'forest_roam');
      }
    } else if (chapter === 'workshop') {
      this.workshopState = { active: true, bossRushStage: 0, celebrationActive: false };
      this.spawnNpc('clockwork_sprite', '发条小精灵', 0, -2.0, 0);
    } else if (chapter === 'clocktower') {
      this.spawnNpc('tailor', '裁缝小兔', -4.2, 16.5, 0.7);
      // Spawn 3 Resonance Crystals around the clock dial for Cloud Whale encounter
      if (!this.endlessActive && !this.towerState.active && this.save.gearShardsInstalled < 3 && !this.save.gearShardsHeld.includes(3)) {
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
          const cx = Math.cos(a) * 9.5;
          const cz = -1 + Math.sin(a) * 9.5;
          const mesh = createResonanceCrystal(this.mats, i);
          mesh.position.set(cx, 0.1, cz);
          this.dynamicGroup.add(mesh);
          this.crystals.push({
            id: `crystal_${i}`,
            mesh,
            pos: new THREE.Vector3(cx, 0.1, cz),
            cooldown: 0,
            hitFlash: 0,
          });
        }
      }
    }

    if (showChapterBanner) {
      this.showBanner(info.name, info.subtitle, '#7ac7ff', 2.8);
    }
  }

  private updateMeadowPortalWalls() {
    if (!this.currentMap || this.currentMap.id !== 'meadow') return;
    const towerOpen = this.save.gearShardsInstalled >= 3 || this.save.devUnlockAll;
    const workshopOpen = this.save.towerBestFloor >= 15 || this.save.workshopUnlocked || this.save.devUnlockAll;
    for (const p of this.currentMap.portals) {
      if (p.id === 'to_forest' && p.fogWall) {
        p.fogWall.visible = this.save.gearShardsInstalled < 1 && !this.save.devUnlockAll;
      }
      if (p.id === 'to_clocktower' && p.fogWall) {
        p.fogWall.visible = this.save.gearShardsInstalled < 2 && !this.save.devUnlockAll;
      }
      if (p.id === 'to_tower' && p.fogWall) {
        p.fogWall.visible = !towerOpen;
      }
      if (p.id === 'to_workshop' && p.fogWall) {
        p.fogWall.visible = !workshopOpen;
      }
    }
  }

  private spawnNpc(id: NpcId, name: string, x: number, z: number, facing: number) {
    const mesh = createNpcModel(id, this.mats);
    const y = this.currentMap.groundHeightAt(x, z) + 0.08;
    mesh.position.set(x, y, z);
    mesh.rotation.y = facing;
    this.dynamicGroup.add(mesh);
    this.npcs.push({ id, name, mesh, pos: new THREE.Vector3(x, y, z), facing, emote: null, emoteTimer: 0 });
  }

  private spawnEnemy(
    type: EnemyType,
    x: number,
    z: number,
    zoneTag?: string,
    variant?: ChromaticBossVariant,
    statScale = 1,
    isElite = false
  ): EnemyEntity {
    const mesh = createEnemyModel(type, this.mats, variant);
    const y = this.currentMap.groundHeightAt(x, z) + 0.08;
    mesh.position.set(x, y, z);
    if (isElite && !type.startsWith('boss_')) {
      mesh.scale.setScalar(1.22);
    }
    this.dynamicGroup.add(mesh);

    // Discover in Bestiary
    if (!this.save.discoveredEnemies.includes(type)) {
      this.save.discoveredEnemies.push(type);
    }

    const telegraphMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 2.2, 24),
      new THREE.MeshBasicMaterial({
        color: variant ? CHROMATIC_BOSS_META[variant].bulletColor : type === 'boss_whale' || type === 'boss_owl' ? 0xb59cff : 0xff7aa8,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    telegraphMesh.rotation.x = -Math.PI / 2;
    telegraphMesh.position.set(x, y + 0.08, z);
    this.dynamicGroup.add(telegraphMesh);

    const cfg: Record<EnemyType, { hp: number; atk: number; r: number; exp: number; sugar: number; boss: boolean; phases: number }> = {
      slime: { hp: 36, atk: 8, r: 0.72, exp: 26, sugar: 8, boss: false, phases: 1 },
      mushroom: { hp: 46, atk: 7, r: 0.78, exp: 32, sugar: 10, boss: false, phases: 1 },
      shellbug: { hp: 78, atk: 12, r: 0.82, exp: 42, sugar: 14, boss: false, phases: 1 },
      bat: { hp: 52, atk: 10, r: 0.65, exp: 38, sugar: 12, boss: false, phases: 1 },
      marshmallow_priest: { hp: 72, atk: 10, r: 0.78, exp: 48, sugar: 16, boss: false, phases: 1 },
      caramel_slime: { hp: 64, atk: 11, r: 0.8, exp: 44, sugar: 15, boss: false, phases: 1 },
      biscuit_shield: { hp: 96, atk: 13, r: 0.88, exp: 54, sugar: 18, boss: false, phases: 1 },
      boss_jelly: { hp: 220, atk: 12, r: 1.75, exp: 120, sugar: 35, boss: true, phases: 1 },
      boss_bear: { hp: 390, atk: 16, r: 1.95, exp: 180, sugar: 50, boss: true, phases: 2 },
      boss_whale: { hp: 480, atk: 14, r: 2.3, exp: 240, sugar: 75, boss: true, phases: 3 },
      boss_crab: { hp: 540, atk: 18, r: 2.15, exp: 260, sugar: 85, boss: true, phases: 3 },
      boss_penguin: { hp: 620, atk: 19, r: 2.15, exp: 300, sugar: 95, boss: true, phases: 2 },
      boss_knight: { hp: 680, atk: 21, r: 1.95, exp: 340, sugar: 110, boss: true, phases: 2 },
      boss_owl: { hp: 820, atk: 20, r: 2.35, exp: 450, sugar: 160, boss: true, phases: 3 },
    };
    const c = cfg[type];
    const waveScale = (this.endlessActive ? 1 + (this.endlessWave - 1) * 0.22 : 1) * statScale * (isElite && !c.boss ? 1.45 : 1);

    const e: EnemyEntity = {
      id: `en_${this.nextId++}`,
      type,
      mesh,
      pos: new THREE.Vector3(x, y, z),
      vel: new THREE.Vector3(),
      homePos: new THREE.Vector3(x, y, z),
      hp: Math.round(c.hp * waveScale),
      maxHp: Math.round(c.hp * waveScale),
      radius: c.r * (isElite && !c.boss ? 1.15 : 1),
      atk: Math.round(c.atk * waveScale),
      expReward: c.exp,
      sugarReward: c.sugar,
      facing: 0,
      state: 'idle',
      stateTimer: 0.5,
      attackCooldown: 1.1 + Math.random() * 0.6,
      hitFlash: 0,
      squash: 0,
      phase: 1,
      maxPhase: c.phases,
      telegraphMesh,
      isBoss: c.boss,
      isElite,
      stagger: 0,
      maxStagger: 0,
      stunTimer: 0,
      isChargingUlt: false,
      shieldHp: 0,
      maxShieldHp: 0,
      invincible: false,
      shellChargeCount: 0,
      iceArmor: false,
      warmNearTimer: 0,
      subTimer: 2.2,
      comboCount: 0,
      zoneTag,
      variant,
    };
    this.enemies.push(e);
    return e;
  }

  private spawnPickup(kind: 'sugar' | 'shard' | 'heart', pos: THREE.Vector3, shardIndex?: number) {
    let mesh: THREE.Object3D;
    if (kind === 'shard') {
      const grp = new THREE.Group();
      const gear = new THREE.Mesh(createGearGeometry(0.65, 0.44, 10, 0.16), this.mats.gold());
      grp.add(gear);
      const glow = new THREE.Mesh(
        new THREE.SphereGeometry(0.85, 12, 10),
        this.mats.bubble(0xffe999, 0.36)
      );
      grp.add(glow);
      mesh = grp;
    } else if (kind === 'heart') {
      mesh = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), this.mats.candy(0xff7ca8, 0xff4081, 0.4));
    } else {
      mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), this.mats.candy(0xffe169, 0xffbe2e, 0.45));
    }
    mesh.position.copy(pos);
    mesh.position.y += 0.6;
    this.dynamicGroup.add(mesh);
    const a = Math.random() * Math.PI * 2;
    this.pickups.push({
      id: `pk_${this.nextId++}`,
      kind,
      shardIndex,
      mesh,
      pos: pos.clone().add(new THREE.Vector3(0, 0.6, 0)),
      vel: new THREE.Vector3(Math.cos(a) * 2.5, 4.2, Math.sin(a) * 2.5),
      age: 0,
    });
  }

  private spawnEndlessWave(wave: number) {
    const types: EnemyType[] = ['slime', 'mushroom', 'shellbug', 'bat'];
    const count = 4 + Math.min(wave, 6);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r = 8.5 + (i % 2) * 2.2;
      const t = types[(i + wave) % types.length];
      this.spawnEnemy(t, Math.cos(a) * r, -1 + Math.sin(a) * r, 'endless');
    }
    if (wave % 3 === 0) {
      this.spawnEnemy(wave % 6 === 0 ? 'boss_bear' : 'boss_jelly', 0, -5, 'endless');
    }
  }

  // ==================== DIALOGUE & INTERACTION ====================

  private startDialogue(lines: DialogueLine[], onComplete?: () => void) {
    this.activeDialogue = { lines, index: 0, onComplete };
    this.heldKeys.clear();
    this.virtualMove.set(0, 0);
    this.applyDialogueEmote(lines[0]);
    this.sound.playDialogueBlip(640);
    this.emitHud();
  }

  private applyDialogueEmote(line: DialogueLine) {
    if (!line.emote) return;
    if (line.speakerId === 'player') {
      this.playerEmote = line.emote;
      this.playerEmoteTimer = 2.4;
    } else {
      const npc = this.npcs.find((n) => n.id === line.speakerId);
      if (npc) {
        npc.emote = line.emote;
        npc.emoteTimer = 2.4;
      }
    }
  }

  private getNearestInteractable():
    | { kind: 'npc'; npc: NpcEntity }
    | { kind: 'portal'; portal: BuiltChapterMap['portals'][number] }
    | { kind: 'gacha' }
    | { kind: 'jukebox' }
    | null {
    for (const npc of this.npcs) {
      if (npc.pos.distanceTo(this.playerPos) < 2.9) {
        return { kind: 'npc', npc };
      }
    }
    if (!this.towerState.active) {
      for (const portal of this.currentMap.portals) {
        if (Math.hypot(portal.x - this.playerPos.x, portal.z - this.playerPos.z) < 2.9) {
          if (portal.id === 'to_forest' && this.save.gearShardsInstalled < 1 && !this.save.devUnlockAll) continue;
          if (portal.id === 'to_clocktower' && this.save.gearShardsInstalled < 2 && !this.save.devUnlockAll) continue;
          if (portal.id === 'to_tower' && this.save.gearShardsInstalled < 3 && !this.save.devUnlockAll) continue;
          if (
            portal.id === 'to_workshop' &&
            this.save.towerBestFloor < 15 &&
            !this.save.workshopUnlocked &&
            !this.save.devUnlockAll
          ) {
            continue;
          }
          return { kind: 'portal', portal };
        }
      }
      if (this.currentMap.id === 'meadow' && !this.workshopState.celebrationActive) {
        if (Math.hypot(-5.8 - this.playerPos.x, 3.2 - this.playerPos.z) < 2.8) {
          return { kind: 'gacha' };
        }
        if (Math.hypot(0 - this.playerPos.x, -4.2 - this.playerPos.z) < 4.2) {
          return { kind: 'jukebox' };
        }
      }
    }
    return null;
  }

  private tryInteract() {
    const target = this.getNearestInteractable();
    if (!target) return;

    if (target.kind === 'gacha') {
      this.sound.playPickup();
      this.callbacks.onOpenModal('gacha');
      return;
    }

    if (target.kind === 'jukebox') {
      this.sound.playPickup();
      this.callbacks.onOpenModal('jukebox');
      return;
    }

    if (target.kind === 'portal') {
      this.sound.playBounce();
      if (target.portal.id === 'to_tower') {
        this.startDreamTower();
      } else {
        this.travelToChapter(target.portal.targetChapter);
      }
      return;
    }

    const npc = target.npc;
    if (npc.id === 'bobo') {
      this.handleBoboInteraction();
    } else if (npc.id === 'tuantuan') {
      if (this.towerState.active && this.towerState.roomType === 'rest') {
        this.towerState.restShopOpen = true;
        this.emitHud();
        return;
      }
      this.startDialogue(DIALOGUES.tuantuan_heal, () => {
        const stats = this.getPlayerStats();
        if (this.save.hp < stats.maxHp) {
          this.save.hp = stats.maxHp;
          this.sound.playHeal();
          this.spawnParticles(this.playerPos, 16, 0x9cf0b8, 4.5, 1.1);
          this.addFloatingText('HP已恢复！', this.playerPos, '#48d68d', 'pickup', 1.15);
          this.emitHud();
        }
      });
    } else if (npc.id === 'blacksmith') {
      if (!this.blacksmithFightCleared && this.enemies.some((e) => e.zoneTag === 'blacksmith_camp')) {
        this.showBanner('先帮铁匠大叔赶走周围的小怪吧！', undefined, '#ffb86c', 2.2);
      } else {
        this.callbacks.onOpenModal('forge');
      }
    } else if (npc.id === 'tailor') {
      if (this.save.questNode === 'Q3_01') {
        this.startDialogue(DIALOGUES.tailor_greet, () => {
          this.callbacks.onOpenModal('wardrobe');
        });
      } else {
        this.callbacks.onOpenModal('wardrobe');
      }
    } else if (npc.id === 'clockwork_sprite') {
      this.startDialogue(DIALOGUES.workshop_sprite_intro, () => {
        this.startWorkshopBossRush();
      });
    }
  }

  private handleBoboInteraction() {
    // Q1_01 -> Q1_02 Opening Commission
    if (this.save.questNode === 'Q1_01') {
      this.startDialogue(DIALOGUES.bobo_intro, () => {
        this.save.questNode = 'Q1_02';
        if (!this.save.unlockedWeapons.includes('spoon')) this.save.unlockedWeapons.push('spoon');
        this.save.equippedWeapon = 'spoon';
        this.syncEquipmentVisuals();
        this.sound.playLevelUp();
        this.spawnParticles(this.playerPos, 18, 0xffe27a, 4.5, 1.0);
        this.showBanner('主线：找回第一块发条碎片', '已装备【祖传搅拌木勺】· 去桥头按 J 敲碎梦境泡泡！', '#ff8cb7', 4.0);
        this.questIdleTimer = 0;
        this.persistSave();
        this.emitHud();
      });
      return;
    }

    // Deliver Gear Shard 1 (Q1_07 -> Q2_01)
    if (this.save.gearShardsHeld.includes(1)) {
      this.startDialogue(DIALOGUES.bobo_shard1_done, () => {
        this.save.gearShardsHeld = this.save.gearShardsHeld.filter((s) => s !== 1);
        this.save.gearShardsInstalled = Math.max(this.save.gearShardsInstalled, 1);
        this.save.questNode = 'Q2_01';
        if (!this.save.unlockedHats.includes('leaf')) this.save.unlockedHats.push('leaf');
        this.save.equippedHat = 'leaf';
        this.syncEquipmentVisuals();
        this.sound.playGearChime();
        this.sound.setMusicState('lullaby', 1);
        this.updateMeadowPortalWalls();
        if (!this.npcs.some((n) => n.id === 'tailor')) {
          this.spawnNpc('tailor', '裁缝小兔', -3.6, -1.6, 0.45);
        }
        this.spawnParticles(new THREE.Vector3(0, 2.2, -4.5), 26, 0xffe169, 6, 1.3);
        this.showBanner('第一章完成！已解锁【嫩叶发卡】', '东侧薄荷迷雾已消散，可前往第二章【薄荷迷雾林】', '#5dd9b3', 4.5);
        this.questIdleTimer = 0;
        this.persistSave();
        this.emitHud();
      });
      return;
    }

    // Deliver Gear Shard 2 (Q2_04 -> Q3_01)
    if (this.save.gearShardsHeld.includes(2)) {
      this.startDialogue(DIALOGUES.bobo_shard2_done, () => {
        this.save.gearShardsHeld = this.save.gearShardsHeld.filter((s) => s !== 2);
        this.save.gearShardsInstalled = Math.max(this.save.gearShardsInstalled, 2);
        this.save.questNode = 'Q3_01';
        this.sound.playGearChime();
        this.sound.setMusicState('lullaby', 2);
        this.updateMeadowPortalWalls();
        this.spawnParticles(new THREE.Vector3(0, 2.2, -4.5), 28, 0xb894ff, 6.5, 1.3);
        this.showBanner('第二章完成！通往【糖霜钟楼】已开启', '西侧星光传送门已经点亮！', '#b894ff', 4.5);
        this.questIdleTimer = 0;
        this.persistSave();
        this.emitHud();
      });
      return;
    }

    // Deliver Gear Shard 3 -> Finale!
    if (this.save.gearShardsHeld.includes(3)) {
      this.startDialogue(DIALOGUES.bobo_finale, () => {
        this.save.gearShardsHeld = this.save.gearShardsHeld.filter((s) => s !== 3);
        this.save.gearShardsInstalled = 3;
        this.save.questNode = 'ENDLESS';
        if (!this.save.unlockedHats.includes('crown')) this.save.unlockedHats.push('crown');
        this.save.equippedHat = 'crown';
        this.syncEquipmentVisuals();
        this.sound.playGearChime();
        this.sound.setMusicState('celebration', 3);
        this.spawnParticles(new THREE.Vector3(0, 2.6, -4.5), 40, 0xffd75e, 7.5, 1.4);
        this.persistSave();
        this.screen = 'victory';
        this.callbacks.onOpenModal('victory');
        this.emitHud();
      });
      return;
    }

    this.startDialogue(DIALOGUES.bobo_remind_q1);
  }

  // ==================== COMBAT & SKILLS ====================

  private findSoftLockTarget(maxRange = 3.4): THREE.Vector3 | null {
    let bestDist = maxRange;
    let bestPos: THREE.Vector3 | null = null;

    for (const e of this.enemies) {
      if (e.state === 'soothed') continue;
      const d = e.pos.distanceTo(this.playerPos);
      if (d < bestDist + e.radius) {
        bestDist = d;
        bestPos = e.pos;
      }
    }
    for (const b of this.barriers) {
      const d = b.pos.distanceTo(this.playerPos);
      if (d < bestDist + 0.9) {
        bestDist = d;
        bestPos = b.pos;
      }
    }
    for (const c of this.crystals) {
      if (c.cooldown > 0) continue;
      const d = c.pos.distanceTo(this.playerPos);
      if (d < bestDist + 1.0) {
        bestDist = d;
        bestPos = c.pos;
      }
    }
    return bestPos;
  }

  private performAttack() {
    if (this.save.equippedWeapon === 'none') {
      this.showBanner('先去广场中央找波波村长领取木勺吧！', '靠近波波村长后按 E 对话', '#ffb86c', 2.4);
      return;
    }

    const stats = this.getPlayerStats();

    // 3-hit combo progression
    if (this.comboWindowTimer > 0 && this.comboStep < 3) {
      this.comboStep++;
    } else {
      this.comboStep = 1;
    }
    const chillMult = this.isChilled ? 0.72 : 1.0;
    const hasteMult = (1 + 0.2 * this.getBlessingCount('dg_haste')) * chillMult;
    this.comboWindowTimer = 0.72;
    this.attackCooldown = (this.comboStep === 3 ? 0.42 : 0.24) / hasteMult;
    this.attackAnimTimer = (this.comboStep === 3 ? 0.34 : 0.22) / hasteMult;

    // Auto soft lock-on within 3.4m (zero isometric whiff frustration!)
    const lockPos = this.findSoftLockTarget(3.4);
    if (lockPos) {
      this.playerFacing = Math.atan2(lockPos.x - this.playerPos.x, lockPos.z - this.playerPos.z);
    }

    // Small forward combat step
    const step = this.comboStep === 3 ? 0.55 : 0.26;
    this.tryMovePlayer(Math.sin(this.playerFacing) * step, Math.cos(this.playerFacing) * step);

    this.sound.playSwing(this.comboStep);
    this.playerSquash = this.comboStep === 3 ? 0.38 : 0.2;

    // Show slash VFX arc
    const slashMat = this.playerRig.slashArc.material as THREE.MeshBasicMaterial;
    slashMat.opacity = 0.85;
    slashMat.color.setHex(this.comboStep === 3 ? 0xff94c2 : 0xffe484);
    this.playerRig.slashArc.scale.setScalar(this.comboStep === 3 ? 1.35 : 1.0);
    this.playerRig.slashArc.rotation.z = -this.playerFacing + Math.PI / 2;

    const dmgMult = this.comboStep === 1 ? 1.0 : this.comboStep === 2 ? 1.18 : 1.72;
    const range = stats.attackRange + (this.comboStep === 3 ? 0.95 : 0);
    let dmg = Math.round(stats.atk * dmgMult);
    const isHeavy = this.comboStep === 3;
    let critLabel: string | undefined;

    if (this.nextAttackGuaranteedCrit) {
      this.nextAttackGuaranteedCrit = false;
      dmg = Math.round(dmg * 2.0);
      critLabel = `暴击 ${dmg}!`;
      this.spawnParticles(this.playerPos, 14, 0xffe26a, 5.5, 1.15);
    }

    const staggerDmg = isHeavy ? 38 : 10;
    this.applyMeleeHit(range, dmg, isHeavy, false, false, critLabel, staggerDmg, false);

    // V1.2 Awakened Weapon 3rd-hit Signature Effects!
    if (isHeavy) {
      const fwdX = Math.sin(this.playerFacing);
      const fwdZ = Math.cos(this.playerFacing);
      if (this.save.equippedWeapon === 'spoon' && this.save.awakenedWeapons.includes('spoon')) {
        // 黄金搅拌勺: launch forward piercing cream-gold shockwave
        const waveMesh = new THREE.Mesh(
          new THREE.TorusGeometry(0.95, 0.22, 10, 22, Math.PI),
          this.mats.candy(0xfff1b5, 0xffd252, 0.85)
        );
        waveMesh.rotation.x = Math.PI / 2;
        waveMesh.rotation.z = -this.playerFacing + Math.PI;
        const startPos = this.playerPos.clone().add(new THREE.Vector3(fwdX * 0.9, 0.72, fwdZ * 0.9));
        waveMesh.position.copy(startPos);
        this.dynamicGroup.add(waveMesh);
        this.projectiles.push({
          mesh: waveMesh,
          pos: startPos,
          vel: new THREE.Vector3(fwdX * 13.5, 0, fwdZ * 13.5),
          radius: 1.2,
          damage: Math.round(stats.atk * 1.45),
          life: 0.75,
          fromPlayer: true,
          piercing: true,
          hitIds: new Set<string>(),
        });
        this.sound.playShockwave();
        this.spawnParticles(startPos, 14, 0xffe994, 5.0, 1.05);
      } else if (this.save.equippedWeapon === 'lollipop' && this.save.awakenedWeapons.includes('lollipop')) {
        // 跳跳糖巨锤: schedule delayed secondary bounce AoE slam!
        const impactPos = this.playerPos.clone().add(new THREE.Vector3(fwdX * 1.9, 0.1, fwdZ * 1.9));
        this.delayedSlams.push({
          pos: impactPos,
          timer: 0.36,
          damage: Math.round(stats.atk * 1.35),
          radius: 3.4,
        });
        this.spawnParticles(impactPos, 10, 0xff9ec7, 4.2, 0.95);
      }
    }
  }

  private performChargedHeavy() {
    if (this.save.equippedWeapon === 'none') {
      this.showBanner('先装备武器才能释放蓄力重击！', undefined, '#ffb86c', 2.2);
      return;
    }
    const stats = this.getPlayerStats();
    const chillMult = this.isChilled ? 0.72 : 1.0;
    this.comboStep = 3;
    this.comboWindowTimer = 0.4;
    this.attackCooldown = 0.46 / chillMult;
    this.attackAnimTimer = 0.38 / chillMult;

    const lockPos = this.findSoftLockTarget(4.8);
    if (lockPos) {
      this.playerFacing = Math.atan2(lockPos.x - this.playerPos.x, lockPos.z - this.playerPos.z);
    }

    this.tryMovePlayer(Math.sin(this.playerFacing) * 0.75, Math.cos(this.playerFacing) * 0.75);
    this.sound.playShockwave();
    this.playerSquash = 0.52;
    this.hitstopTimer = 0.06;
    this.shakeStrength = Math.max(this.shakeStrength, 0.42);

    const slashMat = this.playerRig.slashArc.material as THREE.MeshBasicMaterial;
    slashMat.opacity = 0.95;
    slashMat.color.setHex(0xffd24a);
    this.playerRig.slashArc.scale.setScalar(1.75);
    this.playerRig.slashArc.rotation.z = -this.playerFacing + Math.PI / 2;

    this.spawnParticles(this.playerPos, 24, 0xffe066, 6.4, 1.3);
    this.addFloatingText('蓄力重击!', this.playerPos, '#ffd24a', 'pickup', 1.25);

    let dmg = Math.round(stats.atk * 2.45);
    if (this.nextAttackGuaranteedCrit) {
      this.nextAttackGuaranteedCrit = false;
      dmg = Math.round(dmg * 1.65);
    }

    this.applyMeleeHit(stats.attackRange + 1.5, dmg, true, true, false, `破盾重击 ${dmg}`, 82, true);
  }

  private applyMeleeHit(
    range: number,
    damage: number,
    heavy: boolean,
    is360: boolean,
    fromWhirlwind = false,
    customLabel?: string,
    staggerDmg = 12,
    isChargedHeavy = false
  ) {
    let landedHit = false;
    const fwdX = Math.sin(this.playerFacing);
    const fwdZ = Math.cos(this.playerFacing);

    // 0. Chapter 5 Fire Braziers: hitting a brazier relights it immediately!
    const braziers = this.currentMap.stageMechanics?.braziers;
    if (braziers && braziers.length > 0) {
      for (const b of braziers) {
        if (b.pos.distanceTo(this.playerPos) <= range + 1.15) {
          const wasUnlit = !b.lit;
          b.lit = true;
          b.litTimer = 24;
          if (b.flame) b.flame.visible = true;
          if (b.light) b.light.intensity = 3.0;
          landedHit = true;
          this.sound.playPickup();
          this.spawnParticles(b.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), 14, 0xff9b42, 4.8, 1.05);
          if (wasUnlit) {
            this.addFloatingText('点燃烤火盆！', b.pos, '#ffae42', 'pickup', 1.15);
          }
        }
      }
    }

    // 1. Dream Bubble Barriers (Q1_02)
    for (let i = this.barriers.length - 1; i >= 0; i--) {
      const b = this.barriers[i];
      const dist = b.pos.distanceTo(this.playerPos);
      if (dist <= range + 0.95) {
        b.hp -= damage;
        b.hitFlash = 0.16;
        landedHit = true;
        this.sound.playBubblePop();
        this.spawnParticles(b.pos, 10, 0xffb6d9, 4.2, 0.95);
        this.addFloatingText(`${damage}`, b.pos, '#ff7aa8', 'damage');
        if (b.hp <= 0) {
          this.disposeObjectTree(b.mesh);
          this.dynamicGroup.remove(b.mesh);
          this.barriers.splice(i, 1);
          this.spawnParticles(b.pos, 18, 0x9ee6ff, 5.5, 1.15);
          this.spawnPickup('sugar', b.pos);
          if (this.barriers.length === 0 && this.save.questNode === 'Q1_02') {
            this.save.questNode = 'Q1_03';
            this.questIdleTimer = 0;
            this.showBanner('路障已清除！', '顺着糖霜木桥进入苏打草甸深处吧', '#7dd3fc', 2.8);
            this.persistSave();
          }
        }
      }
    }

    // 2. Resonance Crystals (Chapter 3 Cloud Whale & Chapter 7 Dream Owl!)
    for (const c of this.crystals) {
      if (c.cooldown > 0) continue;
      if (c.pos.distanceTo(this.playerPos) <= range + 1.0) {
        c.cooldown = 3.2;
        c.hitFlash = 0.45;
        landedHit = true;
        this.sound.playGearChime();
        this.spawnParticles(c.pos, 22, 0x88f2ff, 6.2, 1.25);
        this.addFloatingText('♪ 共鸣安抚！', c.pos, '#5ce1ff', 'pickup', 1.25);
        const whale = this.enemies.find((e) => e.type === 'boss_whale' && e.state !== 'soothed');
        if (whale) {
          this.damageEnemy(whale, Math.round(whale.maxHp * 0.17), true, '♪ 共鸣 +安抚', 60, true);
        }
        const owl = this.enemies.find((e) => e.type === 'boss_owl' && e.state !== 'soothed');
        if (owl) {
          this.damageEnemy(owl, Math.round(owl.maxHp * 0.11), true, '♪ 极光共鸣破防', 75, true);
        }
      }
    }

    // 3. Enemies
    const wwBlastStacks = fromWhirlwind ? this.getBlessingCount('ww_blast') : 0;
    const smDmgMult = 1 + 0.3 * this.getBlessingCount('sm_dmg');
    const stats = this.getPlayerStats();

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e || e.state === 'soothed') continue;
      const dx = e.pos.x - this.playerPos.x;
      const dz = e.pos.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > range + e.radius) continue;

      if (!is360 && dist > 0.35) {
        const dot = (dx * fwdX + dz * fwdZ) / dist;
        if (dot < -0.15) continue; // generous ~200 deg front arc
      }

      landedHit = true;
      let finalDmg = e.state === 'guard' ? Math.max(3, Math.round(damage * 0.35)) : damage;
      let hitStagger = staggerDmg;
      let hitLabel = customLabel;

      // Functional Mob: Biscuit Shield Guard blocks frontal non-charged hits!
      if (e.type === 'biscuit_shield' && e.stunTimer <= 0 && !isChargedHeavy && dist > 0.2) {
        const toPlayerDot = (Math.sin(e.facing) * (-dx) + Math.cos(e.facing) * (-dz)) / dist;
        if (toPlayerDot > 0.18) {
          finalDmg = Math.max(2, Math.round(damage * 0.25));
          hitStagger = 6;
          hitLabel = `正面格挡 ${finalDmg}`;
        } else {
          hitStagger = Math.round(staggerDmg * 1.65);
          hitLabel = customLabel ?? `背袭 ${finalDmg}!`;
        }
      }

      const hitPos = e.pos.clone();
      this.damageEnemy(e, finalDmg, heavy, hitLabel, hitStagger, isChargedHeavy);

      // V1.1 旋风流祝福：跳跳星糖爆裂
      if (wwBlastStacks > 0) {
        const blastDmg = Math.round(stats.atk * 0.55 * wwBlastStacks * smDmgMult);
        this.spawnParticles(hitPos, 10, 0xffe26a, 5.4, 1.0);
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const other = this.enemies[j];
          if (other && other.state !== 'soothed' && other.pos.distanceTo(hitPos) <= 2.7 + other.radius) {
            this.damageEnemy(other, blastDmg, false, `✦ ${blastDmg}`, 6, false);
          }
        }
      }

      // Q1_03 first hit combo prompt
      if (this.save.questNode === 'Q1_03' && !this.firstComboHintShown) {
        this.firstComboHintShown = true;
        this.showBanner('连续按 J 触发三段重击！', '第三段重击范围更大、伤害更高', '#ffd166', 2.6);
      }
    }

    if (landedHit && heavy) {
      this.hitstopTimer = 0.05;
      this.shakeStrength = Math.max(this.shakeStrength, 0.32);
    } else if (landedHit) {
      this.shakeStrength = Math.max(this.shakeStrength, 0.12);
    }
  }

  private damageEnemy(
    e: EnemyEntity,
    dmg: number,
    heavy: boolean,
    customLabel?: string,
    staggerDmg = 0,
    isChargedHeavy = false
  ) {
    if (!this.enemies.includes(e) || e.hp <= 0) return;

    // Invincible state (e.g., 4-3 Waffle Cone Crab retreating into shell!)
    if (e.invincible) {
      this.sound.playHit(false, 'shellbug');
      this.spawnParticles(e.pos, 6, 0xffe099, 3.2, 0.8);
      this.addFloatingText('缩壳无敌！引诱撞击礁石', e.pos, '#ffd166', 'pickup', 1.0);
      return;
    }

    let effDmg = dmg;
    let label = customLabel;
    let textColor = heavy ? '#ffbe2e' : '#ffffff';

    // Chapter 5 Penguin Boss Ice Armor
    if (e.iceArmor) {
      if (isChargedHeavy) {
        e.iceArmor = false;
        const iceMesh = e.mesh.getObjectByName('iceArmor');
        if (iceMesh) iceMesh.visible = false;
        this.spawnParticles(e.pos, 24, 0x99e8ff, 6.0, 1.3);
        this.sound.playBubblePop();
        this.addFloatingText('蓄力粉碎冰甲！', e.pos, '#7ce8ff', 'pickup', 1.3);
        staggerDmg += 65;
      } else {
        effDmg = Math.max(2, Math.round(effDmg * 0.55));
        label = label ?? `冰甲 ${effDmg}`;
        textColor = '#8ce8ff';
      }
    }

    // Stunned vulnerability -> 2.0x damage!
    if (e.stunTimer > 0) {
      effDmg = Math.round(effDmg * 2.0);
      label = `破防易伤 ${effDmg}!`;
      textColor = '#ff7ab8';
    }

    // Marshmallow Priest Shield absorbs damage first
    if (e.shieldHp > 0) {
      const absorbed = Math.min(e.shieldHp, effDmg);
      e.shieldHp -= absorbed;
      effDmg -= absorbed;
      const bubble = e.mesh.getObjectByName('shieldBubble');
      if (bubble) bubble.visible = e.shieldHp > 0;
      this.spawnParticles(e.pos, 8, 0x9ef0ff, 3.8, 0.9);
      if (effDmg <= 0) {
        this.sound.playBubblePop();
        this.addFloatingText(`护盾 -${absorbed}`, e.pos, '#7de8ff', 'damage', 0.95);
        return;
      }
    }

    e.hp = Math.max(0, e.hp - effDmg);
    e.hitFlash = 0.16;
    e.squash = heavy ? 0.52 : 0.32;
    this.sound.playHit(heavy, e.type);

    // Universal Stagger Bar reduction (+50% when enemy is charging ult!)
    if (e.maxStagger > 0 && e.stunTimer <= 0 && staggerDmg > 0) {
      const ultBonus = e.isChargingUlt ? 1.5 : 1.0;
      e.stagger = Math.max(0, e.stagger - staggerDmg * ultBonus);
      if (e.stagger <= 0) {
        e.stunTimer = 3.2;
        e.stagger = 0;
        e.isChargingUlt = false;
        e.invincible = false;
        e.state = 'recover';
        e.stateTimer = 3.2;
        const stars = e.mesh.getObjectByName('stunStars');
        if (stars) stars.visible = true;
        this.hitstopTimer = 0.07;
        this.shakeStrength = Math.max(this.shakeStrength, 0.45);
        this.sound.playGearChime();
        this.spawnParticles(e.pos, 26, 0xffe066, 6.2, 1.35);
        this.addFloatingText('破防眩晕！2倍易伤', e.pos, '#ffd24a', 'pickup', 1.35);
      }
    }

    // Knockback away from player
    if (!e.isBoss) {
      const kb = heavy ? 6.5 : 3.2;
      const ang = Math.atan2(e.pos.x - this.playerPos.x, e.pos.z - this.playerPos.z);
      e.vel.x += Math.sin(ang) * kb;
      e.vel.z += Math.cos(ang) * kb;
    }

    this.spawnParticles(e.pos, heavy ? 14 : 7, heavy ? 0xffe27a : 0xff9ebc, heavy ? 5.6 : 3.8, heavy ? 1.15 : 0.85);
    this.addFloatingText(label ?? `${effDmg}`, e.pos, textColor, 'damage', heavy ? 1.28 : 1.0);

    // Boss phase transitions
    if (e.type === 'boss_bear' && e.phase === 1 && e.hp <= e.maxHp * 0.5 && e.hp > 0) {
      e.phase = 2;
      this.showBanner('松果熊翻身打了个大呼噜！', '进入第二阶段 · 注意躲避呼噜震荡波', '#f4a261', 2.8);
      this.shakeStrength = 0.45;
    } else if (e.type === 'boss_whale' && e.hp > 0) {
      const nextPhase = e.hp <= e.maxHp * 0.34 ? 3 : e.hp <= e.maxHp * 0.67 ? 2 : 1;
      if (nextPhase > e.phase) {
        e.phase = nextPhase;
        this.showBanner(
          `云朵鲸情绪逐渐平复 · 第 ${nextPhase} 乐章`,
          this.towerState.active || this.workshopState.active ? '小心更密集的星光音符弹幕！' : '继续敲响共鸣水晶奏出摇篮曲！',
          '#a5b4fc',
          2.8
        );
      }
    } else if (e.type === 'boss_crab' && e.hp > 0) {
      if ((e.hp <= e.maxHp * 0.6 && e.shellChargeCount < 1) || (e.hp <= e.maxHp * 0.3 && e.shellChargeCount < 2)) {
        e.shellChargeCount++;
        e.phase = Math.min(3, e.shellChargeCount + 1);
        e.invincible = true;
        e.isChargingUlt = true;
        e.state = 'windup';
        e.stateTimer = 1.15;
        e.dashTarget = this.playerPos.clone();
        this.shakeStrength = 0.4;
        this.showBanner('甜筒寄居蟹王缩壳无敌！', '快站到焦糖礁石后方，引诱它撞碎礁石触发破防眩晕！', '#f4a261', 3.8);
      }
    } else if (e.type === 'boss_penguin' && e.hp > 0 && e.phase === 1 && e.hp <= e.maxHp * 0.5) {
      e.phase = 2;
      e.iceArmor = true;
      const iceMesh = e.mesh.getObjectByName('iceArmor');
      if (iceMesh) iceMesh.visible = true;
      this.showBanner('贪睡雪球大企鹅重新凝结冰甲！', '将其引到燃烧火盆旁或用【蓄力重击】融化冰甲', '#7dd3fc', 3.4);
    } else if (e.type === 'boss_knight' && e.hp > 0 && e.phase === 1 && e.hp <= e.maxHp * 0.5) {
      e.phase = 2;
      this.showBanner('过载发条骑士进入超频阶段！', '三连突进加快，并召唤双发条残影同时斩击！', '#ff8c69', 3.2);
    } else if (e.type === 'boss_owl' && e.hp > 0) {
      const nextPhase = e.hp <= e.maxHp * 0.35 ? 3 : e.hp <= e.maxHp * 0.7 ? 2 : 1;
      if (nextPhase > e.phase) {
        e.phase = nextPhase;
        if (nextPhase === 2 && this.stageRuntime) {
          this.stageRuntime.auroraMode = 'ice';
          this.stageRuntime.auroraSwitchTimer = 8.5;
          this.showBanner('第二乐章 · 极光幻境切换！', '场地交替冻结成冰面或刮起梦境强风', '#a5b4fc', 3.6);
        } else if (nextPhase === 3 && this.stageRuntime) {
          this.stageRuntime.auroraMode = 'none';
          this.showBanner('终末乐章 · 全屏星光雨降临！', '看准地面金圈落点，用二段冲刺穿梭星雨！', '#ffd452', 3.8);
        }
      }
    }

    if (e.hp <= 0) {
      this.handleEnemyDefeated(e);
    }
  }

  private handleEnemyDefeated(e: EnemyEntity) {
    this.save.defeatedCounts[e.type] = (this.save.defeatedCounts[e.type] ?? 0) + 1;
    this.sound.playEnemyDefeat(e.isBoss);
    this.spawnParticles(e.pos, e.isBoss ? 34 : 16, 0x9ef0ff, e.isBoss ? 6.8 : 4.6, e.isBoss ? 1.4 : 1.0);
    this.gainExp(e.expReward);

    // Functional Mob: Caramel Slime leaves a persistent amber slow puddle!
    if (e.type === 'caramel_slime') {
      const puddleMat = new THREE.MeshBasicMaterial({
        color: 0xd98026,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
      });
      const puddleMesh = new THREE.Mesh(new THREE.CircleGeometry(2.35, 22), puddleMat);
      puddleMesh.rotation.x = -Math.PI / 2;
      puddleMesh.position.set(e.pos.x, this.currentMap.groundHeightAt(e.pos.x, e.pos.z) + 0.08, e.pos.z);
      this.dynamicGroup.add(puddleMesh);
      this.slowPuddles.push({
        mesh: puddleMesh,
        pos: e.pos.clone(),
        radius: 2.35,
        life: 6.5,
      });
    }

    // Drop magnetized Star Sugar candies (Glutton badge boosts drops by +30%!)
    const gluttonBonus = this.save.equippedBadges.includes('glutton') ? 1.3 : 1.0;
    const sugarDrops = Math.max(1, Math.round((e.isBoss ? 7 : 2) * gluttonBonus));
    for (let s = 0; s < sugarDrops; s++) {
      this.spawnPickup('sugar', e.pos);
    }
    if (!e.isBoss && Math.random() < 0.25) {
      this.spawnPickup('heart', e.pos);
    }

    // 21-Stage Campaign progression (strict VRAM disposal!)
    if (this.stageRuntime) {
      this.disposeObjectTree(e.mesh);
      this.disposeObjectTree(e.telegraphMesh);
      this.dynamicGroup.remove(e.mesh);
      this.dynamicGroup.remove(e.telegraphMesh);
      this.enemies = this.enemies.filter((x) => x !== e);

      if (this.enemies.length === 0 && !this.stageRuntime.completed) {
        this.stageRuntime.waveIndex++;
        const cfg = this.stageRuntime.config;
        const totalSteps = cfg.waves.length + (cfg.bossId ? 1 : 0);
        if (this.stageRuntime.waveIndex < totalSteps) {
          this.spawnStageWaveOrBoss();
        } else {
          this.completeActiveStage();
        }
      }
      return;
    }

    // V1.1 Dream Tower floor progression
    if (this.towerState.active) {
      this.disposeObjectTree(e.mesh);
      this.disposeObjectTree(e.telegraphMesh);
      this.dynamicGroup.remove(e.mesh);
      this.dynamicGroup.remove(e.telegraphMesh);
      this.enemies = this.enemies.filter((x) => x !== e);

      if (this.enemies.length === 0 && !this.towerFloorCleared) {
        this.towerFloorCleared = true;
        this.save.towerBestFloor = Math.max(this.save.towerBestFloor, this.towerState.floor);

        if (this.towerState.roomType === 'boss') {
          const crystals = 3 + Math.floor(this.towerState.floor / 5) * 2;
          this.save.stardustCrystals += crystals;
          const bonusSugar = Math.round((55 + this.towerState.floor * 5) * gluttonBonus);
          this.save.starSugar += bonusSugar;
          this.sound.playGearChime();
          this.addFloatingText(`+${crystals} 星尘结晶`, this.playerPos, '#a8e6ff', 'pickup', 1.35);

          if (this.towerState.floor >= 15 && !this.save.workshopUnlocked) {
            this.save.workshopUnlocked = true;
            this.showBanner('隐藏彩蛋解锁：【星糖工坊】已开启！', `击败异色首领获得 ${crystals} 星尘结晶！返回广场即可进入`, '#ffd452', 4.6);
          } else {
            this.showBanner(`突破梦境塔第 ${this.towerState.floor} 层！`, `获得 +${bonusSugar} 星糖 与 +${crystals} 星尘结晶`, '#ffd452', 3.6);
          }
        }

        this.towerState.pendingBlessingChoices = this.rollThreeBlessings();
        this.persistSave();
        this.emitHud();
      }
      return;
    }

    // V1.3 Hidden Chapter 4 Workshop Boss Rush progression
    if (this.workshopState.active && this.workshopState.bossRushStage > 0) {
      this.disposeObjectTree(e.mesh);
      this.disposeObjectTree(e.telegraphMesh);
      this.dynamicGroup.remove(e.mesh);
      this.dynamicGroup.remove(e.telegraphMesh);
      this.enemies = this.enemies.filter((x) => x !== e);
      if (this.enemies.length === 0) {
        this.advanceWorkshopBossRush();
      }
      return;
    }

    // Special Story Boss outcomes (healing/soothing story!)
    if (e.type === 'boss_jelly' && !this.endlessActive) {
      this.disposeObjectTree(e.mesh);
      this.disposeObjectTree(e.telegraphMesh);
      this.dynamicGroup.remove(e.mesh);
      this.dynamicGroup.remove(e.telegraphMesh);
      this.enemies = this.enemies.filter((x) => x !== e);
      this.spawnPickup('shard', e.pos, 1);
      if (this.bounceMushroom) {
        this.bounceMushroom.active = true;
        this.bounceMushroom.mesh.visible = true;
      }
      this.sound.setMusicState('lullaby', this.save.gearShardsInstalled);
      this.showBanner('巨型果冻怪化成一团小棉花云飘走啦！', '拾取【发条碎片·一】，踩上蓝色弹跳蘑菇飞回广场！', '#6ad4ff', 4.4);
      this.persistSave();
      return;
    }

    if (e.type === 'boss_bear' && !this.endlessActive) {
      e.state = 'soothed';
      this.disposeObjectTree(e.telegraphMesh);
      this.dynamicGroup.remove(e.telegraphMesh);
      this.spawnPickup('shard', e.pos.clone().add(new THREE.Vector3(0, 0, 2.2)), 2);
      this.sound.setMusicState('lullaby', this.save.gearShardsInstalled);
      this.startDialogue(DIALOGUES.bear_boss_after, () => {
        this.showBanner('松果熊香甜地睡着了！', '拾取【发条碎片·二】并带回八音盒广场吧', '#8be0b8', 3.8);
      });
      this.persistSave();
      return;
    }

    if (e.type === 'boss_whale' && !this.endlessActive) {
      e.state = 'soothed';
      this.disposeObjectTree(e.telegraphMesh);
      this.dynamicGroup.remove(e.telegraphMesh);
      this.projectiles = this.projectiles.filter((p) => {
        this.disposeObjectTree(p.mesh);
        this.dynamicGroup.remove(p.mesh);
        return false;
      });
      this.spawnPickup('shard', new THREE.Vector3(0, 0.2, 2.5), 3);
      this.sound.setMusicState('celebration', 3);
      this.startDialogue(DIALOGUES.whale_boss_soothed, () => {
        this.showBanner('失眠云朵鲸安心入眠！', '拾取【发条碎片·三】回到广场重启八音盒吧！', '#ffd452', 4.5);
      });
      this.persistSave();
      return;
    }

    // Normal enemy removal
    this.disposeObjectTree(e.mesh);
    this.disposeObjectTree(e.telegraphMesh);
    this.dynamicGroup.remove(e.mesh);
    this.dynamicGroup.remove(e.telegraphMesh);
    this.enemies = this.enemies.filter((x) => x !== e);

    // Check zone clears
    if (e.zoneTag === 'meadow' && this.save.questNode === 'Q1_03') {
      if (!this.enemies.some((x) => x.zoneTag === 'meadow')) {
        this.save.questNode = 'Q1_04';
        this.questIdleTimer = 0;
        this.showBanner('草甸清理完成！', '继续沿着斜坡前进，小心喷气蘑菇怪的泡泡弹！', '#86e3ce', 3.0);
        this.persistSave();
      }
    }

    if (e.zoneTag === 'slope' && this.save.questNode === 'Q1_04') {
      if (!this.enemies.some((x) => x.zoneTag === 'slope')) {
        if (this.save.level < 2) {
          this.gainExp(Math.max(0, 100 - this.save.exp));
        } else {
          this.save.questNode = 'Q1_06';
        }
        this.questIdleTimer = 0;
        this.persistSave();
      }
    }

    if (e.zoneTag === 'blacksmith_camp' && !this.blacksmithFightCleared) {
      if (!this.enemies.some((x) => x.zoneTag === 'blacksmith_camp')) {
        this.blacksmithFightCleared = true;
        this.save.dashUpgraded = true;
        this.save.questNode = 'Q2_02';
        this.questIdleTimer = 0;
        this.startDialogue(DIALOGUES.blacksmith_rescued, () => {
          this.showBanner('冲刺技能已强化！', '与铁匠大叔对话可锻造强力武器，或直接前往树洞空地', '#86e3ce', 3.6);
          this.persistSave();
        });
      }
    }
  }

  // ==================== V1.3 WORKSHOP BOSS RUSH & TRUE ENDING CELEBRATION ====================

  private startWorkshopBossRush() {
    this.workshopState.active = true;
    this.workshopState.bossRushStage = 1;
    this.workshopState.celebrationActive = false;

    // Clear Clockwork Sprite NPC during combat
    for (const npc of this.npcs) {
      this.dynamicGroup.remove(npc.mesh);
    }
    this.npcs = [];

    const stats = this.getPlayerStats();
    this.save.hp = stats.maxHp;
    this.spawnEnemy('boss_jelly', 0, -4.5, 'workshop_boss', 'caramel_jelly', 1.5);
    this.sound.setMusicState('boss', 3);
    this.showBanner('星糖工坊 Boss Rush · 第 1/3 战', '迎战强化版【焦糖布丁巨兽】！', '#f4a261', 3.4);
    this.emitHud();
  }

  private advanceWorkshopBossRush() {
    const stats = this.getPlayerStats();
    const healAmt = Math.round(stats.maxHp * 0.5);
    if (this.workshopState.bossRushStage === 1) {
      this.workshopState.bossRushStage = 2;
      this.save.hp = Math.min(stats.maxHp, this.save.hp + healAmt);
      this.sound.playHeal();
      this.addFloatingText(`+${healAmt} HP`, this.playerPos, '#6ee7b7', 'pickup', 1.25);
      this.spawnEnemy('boss_bear', 0, -4.8, 'workshop_boss', 'midnight_bear', 1.45);
      this.showBanner('星糖工坊 Boss Rush · 第 2/3 战', '已自动恢复 50% 血量 · 迎战强化版【暗夜蓝莓熊】！', '#a78bfa', 3.4);
      this.emitHud();
    } else if (this.workshopState.bossRushStage === 2) {
      this.workshopState.bossRushStage = 3;
      this.save.hp = Math.min(stats.maxHp, this.save.hp + healAmt);
      this.sound.playHeal();
      this.addFloatingText(`+${healAmt} HP`, this.playerPos, '#6ee7b7', 'pickup', 1.25);
      this.spawnEnemy('boss_whale', 0, -4.2, 'workshop_boss', 'aurora_whale', 1.4);
      this.showBanner('星糖工坊 Boss Rush · 最终第 3/3 战', '已自动恢复 50% 血量 · 迎战终极【极光云朵鲸】！', '#7dd3fc', 3.6);
      this.emitHud();
    } else {
      this.workshopState.bossRushStage = 4;
      this.triggerTrueEndingCelebration();
    }
  }

  private triggerTrueEndingCelebration() {
    this.save.workshopCleared = true;
    this.save.stardustCrystals += 10;
    this.save.starSugar += 200;
    if (!this.save.unlockedHats.includes('goldcrown')) {
      this.save.unlockedHats.push('goldcrown');
    }
    this.save.equippedHat = 'goldcrown';
    this.syncEquipmentVisuals();
    this.persistSave();

    // Return to Meadow Plaza and gather the whole town in front of the Music Box!
    this.save.chapter = 'meadow';
    this.loadChapter('meadow', false);
    this.clearDynamicEntities();

    this.playerPos.set(0, 0.12, 2.0);
    this.playerFacing = 0;
    this.playerRig.root.position.copy(this.playerPos);

    this.spawnNpc('bobo', '波波村长', -2.5, 1.2, 0.25);
    this.spawnNpc('tuantuan', '面包师团团', 2.4, 1.3, -0.25);
    this.spawnNpc('blacksmith', '铁匠大叔', -4.2, -0.2, 0.5);
    this.spawnNpc('tailor', '裁缝小兔', 4.1, -0.1, -0.5);
    this.spawnNpc('clockwork_sprite', '发条小精灵', 0, -0.6, 0);

    this.workshopState = { active: false, bossRushStage: 4, celebrationActive: true };
    this.celebrationTimer = 0;
    this.fireworkTimer = 0.2;
    this.celebrationPostcardShown = false;
    this.sound.setMusicState('celebration', 3);
    this.sound.playGearChime();
    this.showBanner('真结局达成！解锁【星糖金皇冠】', '全镇伙伴齐聚八音盒广场为你绽放星糖烟花！', '#ffd452', 4.5);
    this.emitHud();
  }

  private gainExp(amount: number) {
    if (this.save.level >= 30) return;
    this.save.exp += amount;
    let leveled = false;
    while (this.save.level < 30 && this.save.exp >= expRequiredForLevel(this.save.level)) {
      this.save.exp -= expRequiredForLevel(this.save.level);
      this.save.level++;
      leveled = true;
    }

    if (leveled) {
      const stats = this.getPlayerStats();
      this.save.hp = stats.maxHp; // full heal on level up!
      this.levelPillarTimer = 1.4;
      this.sound.playLevelUp();
      this.shakeStrength = 0.35;
      this.spawnParticles(this.playerPos, 28, 0xffe478, 6.2, 1.3);

      // Knock back nearby enemies on level up!
      for (const e of this.enemies) {
        if (e.pos.distanceTo(this.playerPos) < 5.5 && !e.isBoss) {
          const ang = Math.atan2(e.pos.x - this.playerPos.x, e.pos.z - this.playerPos.z);
          e.vel.x += Math.sin(ang) * 9;
          e.vel.z += Math.cos(ang) * 9;
        }
      }

      if (this.save.level === 2 && (this.save.questNode === 'Q1_04' || this.save.questNode === 'Q1_03')) {
        this.save.questNode = 'Q1_05';
        this.questIdleTimer = 0;
        this.showBanner('升级！Lv.2 解锁【星糖旋风斩】', '按下 [L] 释放范围旋转斩，血量已回满！', '#ff8cb7', 4.2);
      } else if (this.save.level === 4) {
        this.showBanner('升级！Lv.4 解锁【星光召唤】', '按下 [U] 或 [Space] 召唤星光流星雨！', '#a78bfa', 4.0);
      } else {
        this.showBanner(`升级啦！Lv.${this.save.level}`, '生命上限与攻击力提升，状态已回满！', '#ffd166', 2.8);
      }
      this.persistSave();
    }
  }

  private performDash() {
    const cd = this.save.dashUpgraded ? 0.65 : 1.0;
    const maxCharges = this.save.unlockedSkills.includes('double_dash') ? 2 : 1;
    this.dashCharges = Math.max(0, this.dashCharges - 1);
    if (this.dashRechargeTimer <= 0 && this.dashCharges < maxCharges) {
      this.dashRechargeTimer = cd;
    }
    this.dashCooldown = this.dashCharges > 0 ? 0.22 : Math.max(0.22, this.dashRechargeTimer);
    this.dashTimer = 0.24;
    this.playerInvulnTimer = 0.36;
    this.playerSquash = -0.35;

    const inp = this.getMoveInputVector();
    if (inp.lengthSq() > 0.01) {
      this.dashDir.copy(inp).normalize();
      this.playerFacing = Math.atan2(this.dashDir.x, this.dashDir.z);
    } else {
      this.dashDir.set(Math.sin(this.playerFacing), 0, Math.cos(this.playerFacing));
    }

    this.sound.playDash();
    this.spawnParticles(this.playerPos, 10, this.save.dashUpgraded ? 0x80f0d4 : 0x99e2ff, 3.6, 0.85);

    const stats = this.getPlayerStats();

    // V1.1 闪避流：冲刺回血 5%
    const dgHeal = this.getBlessingCount('dg_heal');
    if (dgHeal > 0) {
      const heal = Math.max(4, Math.round(stats.maxHp * 0.05 * dgHeal));
      this.save.hp = Math.min(stats.maxHp, this.save.hp + heal);
      this.addFloatingText(`+${heal} HP`, this.playerPos, '#6ee7b7', 'pickup', 1.0);
    }

    // V1.1 闪避流：冲刺后下一次普攻必暴击
    if (this.getBlessingCount('dg_crit') > 0) {
      this.nextAttackGuaranteedCrit = true;
      this.addFloatingText('必杀星击就绪!', this.playerPos, '#ffe066', 'pickup', 1.05);
    }

    // V1.1 召唤流：冲刺原地留下延迟爆炸小星星
    const smMine = this.getBlessingCount('sm_mine');
    if (smMine > 0) {
      const smDmgMult = 1 + 0.3 * this.getBlessingCount('sm_dmg');
      const starMesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42, 0),
        this.mats.candy(0xffe46b, 0xffae2e, 0.8)
      );
      const minePos = this.playerPos.clone();
      starMesh.position.set(minePos.x, minePos.y + 0.5, minePos.z);
      this.dynamicGroup.add(starMesh);
      this.starMines.push({
        mesh: starMesh,
        pos: minePos,
        timer: 0.75,
        damage: Math.round(stats.atk * 1.45 * smMine * smDmgMult),
      });
    }

    // V1.1 闪避流：贴近敌人攻击前摇冲刺触发 1.5s 子弹时间
    if (this.getBlessingCount('dg_bullet_time') > 0 && this.slowMoTimer <= 0) {
      const nearAttack = this.enemies.some(
        (e) => (e.state === 'windup' || e.state === 'attack') && e.pos.distanceTo(this.playerPos) < 3.8 + e.radius
      );
      if (nearAttack) {
        this.slowMoScale = 0.38;
        this.slowMoTimer = 1.5;
        this.slowMoBanner = '极限闪避 · 子弹时间！';
        this.sound.playPickup();
      }
    } else if (this.slowMoTimer > 0 && this.save.questNode === 'Q1_04') {
      // End Q1_04 tutorial slow-mo cleanly
      this.slowMoTimer = 0;
      this.slowMoScale = 1.0;
      this.slowMoBanner = null;
      this.addFloatingText('丝滑冲刺！', this.playerPos, '#7dd3fc', 'pickup', 1.25);
    }
  }

  private tryWhirlwindSlash() {
    if (this.save.level < 2 || this.skill1Cooldown > 0) return;
    const cdrStacks = this.getBlessingCount('ww_cdr');
    this.skill1Cooldown = Math.max(1.1, 4.2 * Math.pow(0.75, cdrStacks));
    this.skill1Timer = 0.55;
    this.skill1HitTick = 0;
    this.sound.playWhirlwind();
    this.spawnParticles(this.playerPos, 20, 0xff94c2, 5.8, 1.15);

    if (this.save.questNode === 'Q1_05') {
      this.save.questNode = 'Q1_06';
      this.questIdleTimer = 0;
      this.showBanner('太帅啦！继续前进吧', '前方蒲公英空地有发光的发条碎片在等你！', '#ff8cb7', 3.2);
      this.persistSave();
    }
    this.emitHud();
  }

  private tryStarlightCall() {
    if (this.save.level < 4 || this.skill2Cooldown > 0) return;
    this.skill2Cooldown = 7.5;
    this.sound.playStarfall();
    this.shakeStrength = 0.35;
    const stats = this.getPlayerStats();
    const smDmgMult = 1 + 0.3 * this.getBlessingCount('sm_dmg');
    const dmg = Math.round(stats.atk * 2.35 * smDmgMult);
    const totalDrops = 5 + 2 * this.getBlessingCount('sm_count');
    const homing = this.getBlessingCount('sm_homing') > 0;

    // Collect living enemies (sort by lowest HP% when 巡星追迹 blessing is active!)
    const activeEnemies = this.enemies.filter((e) => e.state !== 'soothed' && e.pos.distanceTo(this.playerPos) < 14);
    if (homing) {
      activeEnemies.sort((a, b) => a.hp / Math.max(1, a.maxHp) - b.hp / Math.max(1, b.maxHp));
    }

    const targets: THREE.Vector3[] = [];
    for (let k = 0; k < activeEnemies.length && targets.length < totalDrops; k++) {
      targets.push(activeEnemies[k].pos.clone());
    }
    if (homing && activeEnemies.length > 0) {
      // Extra stars continue homing onto lowest-HP enemies!
      while (targets.length < totalDrops) {
        const pick = activeEnemies[targets.length % activeEnemies.length];
        targets.push(pick.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.8, 0, (Math.random() - 0.5) * 0.8)));
      }
    } else {
      while (targets.length < totalDrops) {
        const a = (targets.length / totalDrops) * Math.PI * 2;
        targets.push(this.playerPos.clone().add(new THREE.Vector3(Math.cos(a) * 3.6, 0, Math.sin(a) * 3.6)));
      }
    }

    targets.slice(0, totalDrops).forEach((tPos) => {
      this.spawnParticles(tPos, 16, 0xffe478, 6.2, 1.3);
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e && e.state !== 'soothed' && e.pos.distanceTo(tPos) < 2.8 + e.radius) {
          this.damageEnemy(e, dmg, true, `★ ${dmg}`, 28, false);
        }
      }
      for (const c of this.crystals) {
        if (c.cooldown <= 0 && c.pos.distanceTo(tPos) < 2.8) {
          c.cooldown = 3.2;
          c.hitFlash = 0.45;
          const whale = this.enemies.find((e) => e.type === 'boss_whale' && e.state !== 'soothed');
          if (whale) this.damageEnemy(whale, Math.round(whale.maxHp * 0.17), true, '♪ 星光共鸣', 60, true);
          const owl = this.enemies.find((e) => e.type === 'boss_owl' && e.state !== 'soothed');
          if (owl) this.damageEnemy(owl, Math.round(owl.maxHp * 0.11), true, '♪ 星光共鸣', 75, true);
        }
      }
    });
    this.emitHud();
  }

  private hurtPlayer(damage: number, sourcePos: THREE.Vector3) {
    if (this.playerInvulnTimer > 0 || this.bounceFlight.active) return;
    const glassCannon = this.save.equippedBadges.includes('glass_cannon');
    const finalDamage = glassCannon ? Math.round(damage * 1.5) : damage;

    this.save.hp = Math.max(0, this.save.hp - finalDamage);
    this.playerInvulnTimer = 0.9;
    this.playerSquash = 0.4;
    this.shakeStrength = 0.28;
    this.sound.playPlayerHurt();
    this.addFloatingText(`-${finalDamage}`, this.playerPos, '#ff6b8b', 'damage', 1.1);
    this.spawnParticles(this.playerPos, 10, 0xff7ca8, 4, 0.9);

    const ang = Math.atan2(this.playerPos.x - sourcePos.x, this.playerPos.z - sourcePos.z);
    this.tryMovePlayer(Math.sin(ang) * 0.85, Math.cos(ang) * 0.85);

    if (this.save.hp <= 0) {
      const stats = this.getPlayerStats();
      this.save.hp = stats.maxHp;
      if (this.stageRuntime) {
        const failedTitle = `${this.stageRuntime.config.id} ${this.stageRuntime.config.title}`;
        this.exitStageToPlaza();
        this.showBanner(`挑战【${failedTitle}】暂歇`, '已送回八音盒广场回满血量，可随时从冒险地图再次挑战！', '#ff9ebc', 3.8);
      } else if (this.towerState.active) {
        const reached = this.towerState.floor;
        this.save.towerBestFloor = Math.max(this.save.towerBestFloor, reached - 1);
        this.towerState.active = false;
        this.towerState.pendingBlessingChoices = [];
        this.towerState.restShopOpen = false;
        this.showBanner(`梦境塔探险结束 · 抵达第 ${reached} 层`, '已送回八音盒广场恢复满血！', '#b894ff', 3.8);
        this.travelToChapter('meadow');
      } else if (this.workshopState.active) {
        this.workshopState.bossRushStage = 0;
        this.clearDynamicEntities();
        this.spawnNpc('clockwork_sprite', '发条小精灵', 0, -2.0, 0);
        this.playerPos.copy(this.currentMap.spawnPos);
        this.sound.setMusicState('lullaby', 3);
        this.showBanner('发条试炼暂停休息一下！', '血量已回满，随时再次与发条小精灵对话重新挑战', '#ffd452', 3.4);
      } else if (this.endlessActive) {
        this.save.endlessBestWave = Math.max(this.save.endlessBestWave, this.endlessWave);
        this.endlessActive = false;
        this.showBanner(`无尽梦境结束 · 抵达第 ${this.endlessWave} 波`, '已送回八音盒广场休息回血！', '#b894ff', 3.6);
        this.travelToChapter('meadow');
      } else {
        this.playerPos.copy(this.currentMap.spawnPos);
        this.showBanner('小精灵有点困啦，回到安全点歇了口气！', '血量已完全恢复，可以继续冒险', '#ff9ebc', 3.2);
      }
      this.persistSave();
    }
    this.emitHud();
  }

  // ==================== WALKABILITY & COLLISION ====================

  private isInsideWalkZone(x: number, z: number): boolean {
    for (const zDef of this.currentMap.walkZones) {
      if (zDef.type === 'circle' && zDef.r !== undefined) {
        if (Math.hypot(x - zDef.x, z - zDef.z) <= zDef.r) return true;
      } else if (zDef.type === 'box' && zDef.w !== undefined && zDef.d !== undefined) {
        if (Math.abs(x - zDef.x) <= zDef.w * 0.5 && Math.abs(z - zDef.z) <= zDef.d * 0.5) return true;
      }
    }
    return false;
  }

  private tryMovePlayer(dx: number, dz: number) {
    const nx = this.playerPos.x + dx;
    const nz = this.playerPos.z + dz;

    const isBlocked = (tx: number, tz: number): boolean => {
      if (!this.isInsideWalkZone(tx, tz)) return true;
      for (const obs of this.currentMap.obstacles) {
        if (Math.hypot(tx - obs.x, tz - obs.z) < obs.r + 0.55) return true;
      }
      for (const b of this.barriers) {
        if (Math.hypot(tx - b.pos.x, tz - b.pos.z) < 1.25) return true;
      }
      const reefs = this.currentMap.stageMechanics?.caramelReefs;
      if (reefs) {
        for (const r of reefs) {
          if (r.intact && Math.hypot(tx - r.pos.x, tz - r.pos.z) < r.radius + 0.45) return true;
        }
      }
      return false;
    };

    if (!isBlocked(nx, nz)) {
      this.playerPos.x = nx;
      this.playerPos.z = nz;
    } else if (!isBlocked(nx, this.playerPos.z)) {
      this.playerPos.x = nx;
    } else if (!isBlocked(this.playerPos.x, nz)) {
      this.playerPos.z = nz;
    }
    this.playerPos.y = this.currentMap.groundHeightAt(this.playerPos.x, this.playerPos.z) + 0.08;
  }

  private getMoveInputVector(): THREE.Vector3 {
    let sx = this.virtualMove.x;
    let sy = this.virtualMove.y;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) sy += 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) sy -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) sx += 1;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) sx -= 1;

    _v3.set(0, 0, 0);
    if (Math.abs(sx) > 0.05 || Math.abs(sy) > 0.05) {
      _v3.addScaledVector(_isoRight, sx).addScaledVector(_isoForward, sy);
      if (_v3.lengthSq() > 1) _v3.normalize();
    }
    return _v3;
  }

  // ==================== MAIN SIMULATION STEP ====================

  private updateSimulation(rawDt: number) {
    const dt = Math.min(rawDt, 0.05);
    this.elapsed += dt;
    this.mats.timeUniform.value = this.elapsed;

    // Clouds, sine-wave marshmallow cloud sea, and drifting spores / twinkling stardust
    for (let i = 0; i < this.currentMap.clouds.length; i++) {
      const cl = this.currentMap.clouds[i];
      cl.position.y += Math.sin(this.elapsed * 0.7 + i) * 0.004;
      cl.position.x += Math.cos(this.elapsed * 0.15 + i) * 0.005;
    }

    for (let i = 0; i < this.currentMap.cloudSeaPuffs.length; i++) {
      const puff = this.currentMap.cloudSeaPuffs[i];
      puff.mesh.position.y = puff.baseY + Math.sin(this.elapsed * 1.35 + puff.phase) * 0.45;
    }

    if (this.currentMap.ambientParticles) {
      const ap = this.currentMap.ambientParticles;
      const posAttr = ap.points.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const base = ap.basePositions;
      const phases = ap.phases;
      const count = phases.length;
      if (ap.mode === 'spores') {
        for (let i = 0; i < count; i++) {
          const ph = phases[i];
          const idx = i * 3;
          arr[idx] = base[idx] + Math.sin(this.elapsed * 0.55 + ph) * 0.9;
          arr[idx + 1] = 0.6 + ((base[idx + 1] + this.elapsed * 0.28 + ph) % 4.8);
          arr[idx + 2] = base[idx + 2] + Math.cos(this.elapsed * 0.48 + ph * 1.3) * 0.9;
        }
        posAttr.needsUpdate = true;
      } else if (ap.mode === 'snow') {
        for (let i = 0; i < count; i++) {
          const ph = phases[i];
          const idx = i * 3;
          arr[idx + 1] -= dt * 2.1;
          if (arr[idx + 1] < 0.35) arr[idx + 1] = 13.5;
          arr[idx] = base[idx] + Math.sin(this.elapsed * 0.9 + ph) * 0.85;
          arr[idx + 2] = base[idx + 2] + Math.cos(this.elapsed * 0.75 + ph) * 0.85;
        }
        posAttr.needsUpdate = true;
      } else {
        for (let i = 0; i < count; i++) {
          const ph = phases[i];
          const idx = i * 3;
          arr[idx] = base[idx] + Math.sin(this.elapsed * 0.25 + ph) * 0.45;
          arr[idx + 1] = base[idx + 1] + Math.sin(this.elapsed * 0.7 + ph * 1.7) * 0.35;
          arr[idx + 2] = base[idx + 2] + Math.cos(this.elapsed * 0.22 + ph) * 0.45;
        }
        posAttr.needsUpdate = true;
        const pMat = ap.points.material as THREE.PointsMaterial;
        pMat.opacity = 0.68 + Math.sin(this.elapsed * 2.6) * 0.22;
      }
    }

    // Music Box 6 interlocking brass gears, floating Hot Air Balloon & plaza flowers
    if (this.currentMap.musicBox) {
      const gears = this.save.gearShardsInstalled;
      const spin = gears === 0 ? 0.14 : gears === 1 ? 0.9 : gears === 2 ? 1.7 : 2.6;
      this.currentMap.musicBox.gears.forEach((g, idx) => {
        const activeSpin = gears === 0 ? (idx === 0 ? 0.12 : 0) : idx < gears * 2 || gears >= 3 ? spin : 0.18;
        g.rotation.z += dt * activeSpin * (idx % 2 === 0 ? 1 : -1.25);
      });
      this.currentMap.musicBox.windKey.rotation.x += dt * (gears === 0 ? 0.08 : spin * 0.85);
      this.currentMap.musicBox.domeGlow.intensity = 0.65 + gears * 0.5 + Math.sin(this.elapsed * 2.5) * 0.15;

      const targetFlowerScale = 0.62 + gears * 0.25;
      for (const fl of this.currentMap.plazaFlowers) {
        const s = THREE.MathUtils.damp(fl.scale.x, targetFlowerScale, 3, dt);
        fl.scale.setScalar(s);
        fl.rotation.y = Math.sin(this.elapsed * 1.4 + fl.position.x) * 0.18;
      }
    }

    if (this.currentMap.hotAirBalloon) {
      this.currentMap.hotAirBalloon.position.y = 3.8 + Math.sin(this.elapsed * 1.15) * 0.35;
      this.currentMap.hotAirBalloon.rotation.y = Math.sin(this.elapsed * 0.45) * 0.24;
    }

    // Chapter 1: Sparkling stream UV ripple scroll, bobbing pastel bridge balloons & floating petals
    if (this.currentMap.id === 'meadow') {
      this.mats.waterRippleTex.offset.y -= dt * 0.16;
      this.mats.waterRippleTex.offset.x += dt * 0.02;
      this.mats.waterBumpTex.offset.y -= dt * 0.22;

      if (this.currentMap.bridgeBalloons) {
        const pink = this.currentMap.bridgeBalloons.getObjectByName('balloonPink');
        const blue = this.currentMap.bridgeBalloons.getObjectByName('balloonBlue');
        if (pink) {
          pink.position.y = Math.sin(this.elapsed * 2.1) * 0.09;
          pink.rotation.z = Math.sin(this.elapsed * 1.4) * 0.08;
        }
        if (blue) {
          blue.position.y = Math.sin(this.elapsed * 2.3 + 1.6) * 0.08;
          blue.rotation.z = Math.cos(this.elapsed * 1.55 + 0.8) * 0.09;
        }
      }

      if (this.currentMap.floatingPetals.length > 0) {
        for (let i = 0; i < this.currentMap.floatingPetals.length; i++) {
          const p = this.currentMap.floatingPetals[i];
          if (p.mesh instanceof THREE.Group) {
            // Sculpted lily pads gently bob and sway in place on the shallow stream
            p.mesh.position.x = p.baseX + Math.sin(this.elapsed * 0.95 + p.phase) * 0.14;
            p.mesh.position.z = p.baseZ + Math.cos(this.elapsed * 0.8 + p.phase) * 0.14;
            p.mesh.position.y = -0.025 + Math.sin(this.elapsed * 2.1 + p.phase) * 0.015;
            p.mesh.rotation.y = p.phase + Math.sin(this.elapsed * 0.65 + p.phase) * 0.16;
          } else {
            const cycle = ((this.elapsed * 0.68 + p.phase) % 6.4) - 3.2;
            const sway = Math.sin(this.elapsed * 1.8 + p.phase) * 0.24;
            p.mesh.position.x = p.baseX + cycle * 0.22 + sway;
            p.mesh.position.z = p.baseZ + cycle * 0.97;
            p.mesh.rotation.y = this.elapsed * 0.9 + p.phase;
          }
        }
      }

      // V1.2 Gacha Machine crank spin
      if (this.gachaCrankTimer > 0 && this.currentMap.gachaMachine) {
        this.gachaCrankTimer = Math.max(0, this.gachaCrankTimer - dt);
        const crank = this.currentMap.gachaMachine.getObjectByName('gachaCrank');
        if (crank) crank.rotation.z += dt * 11;
      }

      // V1.3 Music Box Jukebox smooth weather, lighting & sky particle transition
      if (!this.towerState.active) {
        const track = this.save.jukeboxTrack;
        const targetBg = track === 'sunny' ? 0x96d4c8 : track === 'rainy' ? 0x4b4c7a : 0x3b2d68;
        const targetKey = track === 'sunny' ? 0xfff0d4 : track === 'rainy' ? 0x9cb4eb : 0xe4b8ff;
        const targetKeyInt = track === 'sunny' ? 2.2 : track === 'rainy' ? 1.05 : 1.25;
        const targetHemi = track === 'sunny' ? 0xcceeff : track === 'rainy' ? 0x8d95cc : 0xb3f2ea;
        const targetRim = track === 'sunny' ? 0xffe0b2 : track === 'rainy' ? 0xffcb80 : 0xff94d8;
        const targetLampInt = track === 'rainy' ? 2.4 : track === 'aurora' ? 1.5 : 0.35;

        const lerpRate = Math.min(1, dt * 2.2);
        if (this.scene.background instanceof THREE.Color) {
          this.scene.background.lerp(_tmpCol.setHex(targetBg), lerpRate);
        }
        if (track === 'sunny') {
          if (this.scene.fog) this.scene.fog = null;
        } else {
          if (!this.scene.fog) this.scene.fog = new THREE.Fog(targetBg, 48, 145);
          this.scene.fog.color.lerp(_tmpCol.setHex(targetBg), lerpRate);
        }
        this.keyLight.color.lerp(_tmpCol.setHex(targetKey), lerpRate);
        this.keyLight.intensity = THREE.MathUtils.damp(this.keyLight.intensity, targetKeyInt, 2.5, dt);
        this.hemiLight.color.lerp(_tmpCol.setHex(targetHemi), lerpRate);
        this.rimLight.color.lerp(_tmpCol.setHex(targetRim), lerpRate);
        for (const lamp of this.currentMap.plazaLampLights) {
          lamp.intensity = THREE.MathUtils.damp(lamp.intensity, targetLampInt, 3, dt);
        }

        if (this.currentMap.ambientParticles) {
          this.currentMap.ambientParticles.points.visible = track === 'sunny';
        }
        if (this.currentMap.rainParticles) {
          this.currentMap.rainParticles.points.visible = track === 'rainy';
          if (track === 'rainy') {
            const posAttr = this.currentMap.rainParticles.points.geometry.getAttribute('position') as THREE.BufferAttribute;
            const arr = posAttr.array as Float32Array;
            for (let i = 0; i < arr.length; i += 3) {
              arr[i + 1] -= dt * 15;
              if (arr[i + 1] < 0.3) arr[i + 1] = 14;
            }
            posAttr.needsUpdate = true;
          }
        }
        if (this.currentMap.auroraBubbles) {
          this.currentMap.auroraBubbles.points.visible = track === 'aurora';
          if (track === 'aurora') {
            const posAttr = this.currentMap.auroraBubbles.points.geometry.getAttribute('position') as THREE.BufferAttribute;
            const arr = posAttr.array as Float32Array;
            for (let i = 0; i < arr.length; i += 3) {
              arr[i + 1] += dt * 1.35;
              arr[i] += Math.sin(this.elapsed * 1.2 + i) * dt * 0.35;
              if (arr[i + 1] > 10.5) arr[i + 1] = 0.5;
            }
            posAttr.needsUpdate = true;
          }
        }
      }
    }

    // Chapter 4 Workshop giant rotating gears & floating candy jars
    if (this.currentMap.id === 'workshop') {
      this.currentMap.workshopGears.forEach((g, idx) => {
        g.rotation.z += dt * (idx % 2 === 0 ? 0.32 : -0.45);
      });
      this.currentMap.workshopJars.forEach((jar) => {
        jar.mesh.position.y = jar.baseY + Math.sin(this.elapsed * 1.6 + jar.phase) * 0.25;
        jar.mesh.rotation.y += dt * 0.4;
      });
    }

    // Portal swirl animation
    for (const p of this.currentMap.portals) {
      const swirl = p.mesh.getObjectByName('portalSwirl');
      if (swirl) swirl.rotation.z += dt * 1.4;
      if (p.fogWall && p.fogWall.visible) {
        p.fogWall.scale.setScalar(1 + Math.sin(this.elapsed * 2.2) * 0.05);
      }
    }

    // Title screen atmospheric orbit camera
    if (this.screen === 'title') {
      this.titleOrbitAngle += dt * 0.14;
      const r = 16.5;
      this.camera.position.set(
        Math.sin(this.titleOrbitAngle) * r,
        11.2 + Math.sin(this.elapsed * 0.5) * 0.5,
        Math.cos(this.titleOrbitAngle) * r - 1.5
      );
      this.camera.lookAt(0, 1.4, -2.2);
      this.animatePlayerVisuals(dt, false);
      return;
    }

    if (this.screen !== 'playing') return;

    // Hitstop freeze frame (0.05s) for juicy combat impact
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    // Slow-motion bullet time (0.4x for Q1_04 first dodge!)
    if (this.slowMoTimer > 0) {
      this.slowMoTimer -= dt;
      if (this.slowMoTimer <= 0) {
        this.slowMoScale = 1.0;
        this.slowMoBanner = null;
      }
    }
    const simDt = dt * this.slowMoScale;

    // Banner toast timer
    if (this.bannerToast) {
      this.bannerToast.timer -= dt;
      if (this.bannerToast.timer <= 0) this.bannerToast = null;
    }

    // Update WASD ground decal fade once player moves
    if (this.currentMap.wasdDecal) {
      const targetOp = this.save.questNode === 'Q1_01' && !this.hasMovedWasd ? 0.92 : 0;
      const mat = this.currentMap.wasdDecal.material as THREE.MeshBasicMaterial;
      mat.opacity = THREE.MathUtils.damp(mat.opacity, targetOp, 5, dt);
      this.currentMap.wasdDecal.visible = mat.opacity > 0.02;
    }

    // Update Cooldowns
    this.attackCooldown = Math.max(0, this.attackCooldown - simDt);
    this.comboWindowTimer = Math.max(0, this.comboWindowTimer - simDt);
    if (this.comboWindowTimer <= 0) this.comboStep = 0;
    this.attackAnimTimer = Math.max(0, this.attackAnimTimer - simDt);
    this.dashCooldown = Math.max(0, this.dashCooldown - simDt);
    this.skill1Cooldown = Math.max(0, this.skill1Cooldown - simDt);
    this.skill2Cooldown = Math.max(0, this.skill2Cooldown - simDt);
    this.playerInvulnTimer = Math.max(0, this.playerInvulnTimer - simDt);
    this.bufferedAttack = Math.max(0, this.bufferedAttack - dt);
    this.bufferedDash = Math.max(0, this.bufferedDash - dt);
    if (this.playerEmoteTimer > 0) {
      this.playerEmoteTimer -= dt;
      if (this.playerEmoteTimer <= 0) this.playerEmote = null;
    }

    // Level-up light pillar decay
    if (this.levelPillarTimer > 0) {
      this.levelPillarTimer -= dt;
      this.levelPillarMesh.visible = this.levelPillarTimer > 0;
      this.levelPillarMesh.position.set(this.playerPos.x, 7, this.playerPos.z);
      const pm = this.levelPillarMesh.material as THREE.MeshBasicMaterial;
      pm.opacity = Math.max(0, (this.levelPillarTimer / 1.4) * 0.55);
      this.levelPillarMesh.scale.setScalar(1 + (1.4 - this.levelPillarTimer) * 0.45);
    } else if (this.levelPillarMesh.visible) {
      this.levelPillarMesh.visible = false;
    }

    // Handle Bounce Mushroom joyful arc launch!
    if (this.bounceFlight.active) {
      this.bounceFlight.t += dt;
      const u = Math.min(1, this.bounceFlight.t / this.bounceFlight.duration);
      this.playerPos.lerpVectors(this.bounceFlight.start, this.bounceFlight.end, u);
      this.playerPos.y += Math.sin(u * Math.PI) * this.bounceFlight.peakY;
      this.playerRig.root.position.copy(this.playerPos);
      this.playerRig.bodyGroup.rotation.y += dt * 10;
      if (u >= 1) {
        this.bounceFlight.active = false;
        this.playerRig.bodyGroup.rotation.y = 0;
        this.playerSquash = 0.45;
        this.spawnParticles(this.playerPos, 16, 0x7dd3fc, 4.5, 1.0);
        this.sound.playPickup();
      }
      this.updateCamera(dt);
      return;
    }

    this.save.totalPlaySeconds += dt;

    // V1.3 True Ending Celebration: group photo waving + pastel sky fireworks!
    if (this.workshopState.celebrationActive) {
      this.celebrationTimer += dt;
      this.fireworkTimer -= dt;
      if (this.fireworkTimer <= 0) {
        this.fireworkTimer = 0.55;
        const fwColors = [0xff8cb7, 0xffe26a, 0x7ce8ff, 0xb89cff, 0x8ef0c0];
        const fx = (Math.random() - 0.5) * 14;
        const fy = 5.5 + Math.random() * 4.5;
        const fz = -4 + (Math.random() - 0.5) * 8;
        this.spawnParticles(new THREE.Vector3(fx, fy, fz), 26, fwColors[Math.floor(Math.random() * fwColors.length)], 7.2, 1.35);
        this.sound.playFirework();
      }
      // Joyful bouncing wave for player & all townsfolk
      this.playerRig.bodyGroup.position.y = Math.abs(Math.sin(this.elapsed * 5.2)) * 0.35;
      this.playerRig.rightArm.rotation.x = -2.2 + Math.sin(this.elapsed * 9) * 0.45;
      for (let i = 0; i < this.npcs.length; i++) {
        const npc = this.npcs[i];
        npc.mesh.position.y = npc.pos.y + Math.abs(Math.sin(this.elapsed * 4.8 + i * 0.9)) * 0.32;
      }
      if (!this.celebrationPostcardShown && this.celebrationTimer >= 2.8) {
        this.celebrationPostcardShown = true;
        this.callbacks.onOpenModal('postcard');
      }
      this.updateParticles(dt);
      this.updateCamera(dt);
      return;
    }

    // Double Dash charge regeneration
    const dashCdMax = this.save.dashUpgraded ? 0.65 : 1.0;
    const maxDashCharges = this.save.unlockedSkills.includes('double_dash') ? 2 : 1;
    if (this.dashCharges < maxDashCharges) {
      this.dashRechargeTimer -= simDt;
      if (this.dashRechargeTimer <= 0) {
        this.dashCharges = Math.min(maxDashCharges, this.dashCharges + 1);
        this.dashRechargeTimer = this.dashCharges < maxDashCharges ? dashCdMax : 0;
      }
    } else {
      this.dashRechargeTimer = 0;
    }

    // Charged Heavy hold timer & golden charge aura visual
    const chargeMat = this.chargeAuraMesh.material as THREE.MeshBasicMaterial;
    if (
      this.attackKeyHeld &&
      this.save.unlockedSkills.includes('charged_heavy') &&
      !this.activeDialogue &&
      !this.stageClearSummary
    ) {
      this.attackHoldTime = Math.min(1.0, this.attackHoldTime + dt);
      const ratio = Math.min(1, this.attackHoldTime / 0.55);
      chargeMat.opacity = ratio > 0.2 ? 0.25 + ratio * 0.65 : 0;
      chargeMat.color.setHex(ratio >= 0.82 ? 0xffd24a : 0xfff0a6);
      this.chargeAuraMesh.scale.setScalar(0.65 + ratio * 0.95);
      this.chargeAuraMesh.rotation.z += dt * (4 + ratio * 8);
    } else {
      chargeMat.opacity = THREE.MathUtils.damp(chargeMat.opacity, 0, 12, dt);
    }

    let isMoving = false;
    if (
      !this.activeDialogue &&
      !this.stageClearSummary &&
      this.towerState.pendingBlessingChoices.length === 0 &&
      !this.towerState.restShopOpen
    ) {
      // Buffered inputs
      if (this.bufferedDash > 0 && this.dashCooldown <= 0 && this.dashCharges > 0) {
        this.bufferedDash = 0;
        this.performDash();
      } else if (this.bufferedAttack > 0 && this.attackCooldown <= 0 && this.dashTimer <= 0 && this.skill1Timer <= 0) {
        this.bufferedAttack = 0;
        this.performAttack();
      }

      // Compute stage terrain speed / ice / wind modifiers
      const sm = this.currentMap.stageMechanics;
      let moveMult = this.isChilled ? 0.72 : 1.0;

      // Ch4 High Tide slows player 35% unless standing on a highland reef
      if (this.stageRuntime?.tideHigh && sm) {
        const onHighland = sm.highlandZones.some((h) => Math.hypot(this.playerPos.x - h.x, this.playerPos.z - h.z) <= h.r);
        if (!onHighland) moveMult *= 0.65;
      }

      // Caramel Slime amber slow puddles
      for (const pd of this.slowPuddles) {
        if (Math.hypot(this.playerPos.x - pd.pos.x, this.playerPos.z - pd.pos.z) <= pd.radius) {
          moveMult *= 0.58;
          break;
        }
      }

      // Ch5 / Ch7 Ice surface low-friction gliding detection
      let onIce = false;
      if (sm && sm.iceZones.length > 0) {
        onIce = sm.iceZones.some((z) => Math.hypot(this.playerPos.x - z.x, this.playerPos.z - z.z) <= z.r);
      }
      if (this.stageRuntime?.auroraMode === 'ice') onIce = true;

      // Movement & Dash
      const stats = this.getPlayerStats();
      if (this.dashTimer > 0) {
        this.dashTimer -= simDt;
        const dashSpd = this.save.dashUpgraded ? 21.5 : 18.0;
        this.tryMovePlayer(this.dashDir.x * dashSpd * simDt, this.dashDir.z * dashSpd * simDt);
        this.iceVel.set(this.dashDir.x * 5, 0, this.dashDir.z * 5);
        isMoving = true;
      } else {
        const moveVec = this.getMoveInputVector();
        const baseSpd = (this.skill1Timer > 0 ? stats.moveSpeed * 0.85 : stats.moveSpeed) * moveMult;
        if (onIce) {
          const targetVx = moveVec.x * baseSpd * 1.1;
          const targetVz = moveVec.z * baseSpd * 1.1;
          const accel = moveVec.lengthSq() > 0.01 ? 3.2 : 1.5;
          this.iceVel.x = THREE.MathUtils.damp(this.iceVel.x, targetVx, accel, simDt);
          this.iceVel.z = THREE.MathUtils.damp(this.iceVel.z, targetVz, accel, simDt);
          if (this.iceVel.lengthSq() > 0.05) {
            isMoving = true;
            this.hasMovedWasd = true;
            this.tryMovePlayer(this.iceVel.x * simDt, this.iceVel.z * simDt);
          }
          if (moveVec.lengthSq() > 0.01) {
            const targetFace = Math.atan2(moveVec.x, moveVec.z);
            let diff = targetFace - this.playerFacing;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            this.playerFacing += diff * Math.min(1, dt * 12);
          }
        } else {
          this.iceVel.set(0, 0, 0);
          if (moveVec.lengthSq() > 0.01) {
            isMoving = true;
            this.hasMovedWasd = true;
            this.tryMovePlayer(moveVec.x * baseSpd * simDt, moveVec.z * baseSpd * simDt);
            const targetFace = Math.atan2(moveVec.x, moveVec.z);
            let diff = targetFace - this.playerFacing;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            this.playerFacing += diff * Math.min(1, dt * 14);
          }
        }
      }

      // Ch6 Rotating Floor Gear tangential carry
      if (sm && sm.floorGears.length > 0 && this.dashTimer <= 0) {
        for (const fg of sm.floorGears) {
          const rx = this.playerPos.x - fg.x;
          const rz = this.playerPos.z - fg.z;
          const d = Math.hypot(rx, rz);
          if (d <= fg.r && d > 0.1) {
            const angleStep = fg.omega * simDt;
            // Gear rotates around Y axis (mesh.rotation.y += omega * dt) -> tangential delta
            const nx = rx * Math.cos(angleStep) + rz * Math.sin(angleStep);
            const nz = -rx * Math.sin(angleStep) + rz * Math.cos(angleStep);
            this.tryMovePlayer(nx - rx, nz - rz);
            break;
          }
        }
      }

      // Ch7 Dream Wind push
      if (this.stageRuntime?.auroraMode === 'wind' && this.dashTimer <= 0) {
        this.tryMovePlayer(
          this.stageRuntime.windDir.x * 2.5 * simDt,
          this.stageRuntime.windDir.z * 2.5 * simDt
        );
      }

      // V1.2 Lazy Badge: stand still > 2s -> regen 3% max HP per sec
      if (!isMoving && this.save.equippedBadges.includes('lazy')) {
        this.standStillTimer += dt;
        if (this.standStillTimer >= 2.0 && this.save.hp < stats.maxHp) {
          this.lazyRegenAccum += dt;
          if (this.lazyRegenAccum >= 1.0) {
            this.lazyRegenAccum -= 1.0;
            const heal = Math.max(2, Math.round(stats.maxHp * 0.03));
            this.save.hp = Math.min(stats.maxHp, this.save.hp + heal);
            this.spawnParticles(this.playerPos, 6, 0x8ef0b8, 2.8, 0.75);
            this.addFloatingText(`+${heal}`, this.playerPos, '#6ee7b7', 'pickup', 0.9);
          }
        }
      } else {
        this.standStillTimer = 0;
        this.lazyRegenAccum = 0;
      }

      // V1.2 Stardust Movement Trail particles
      if (isMoving && this.save.equippedTrail !== 'none') {
        this.trailEmitTimer -= dt;
        if (this.trailEmitTimer <= 0) {
          this.trailEmitTimer = 0.07;
          const trailCol = TRAILS[this.save.equippedTrail].colorHex;
          this.spawnParticles(
            this.playerPos.clone().add(new THREE.Vector3(0, 0.25, 0)),
            2,
            trailCol,
            1.6,
            0.7
          );
        }
      }

      // Whirlwind active spin damage ticks (+ V1.1 旋风流 Range, Vortex, Blast & Skill DMG!)
      if (this.skill1Timer > 0) {
        this.skill1Timer -= simDt;
        this.skill1HitTick -= simDt;
        this.playerRig.bodyGroup.rotation.y += simDt * 22;
        const wwRangeMult = 1 + 0.5 * this.getBlessingCount('ww_range');
        const wm = this.playerRig.whirlwindRing.material as THREE.MeshBasicMaterial;
        wm.opacity = Math.min(0.85, this.skill1Timer * 2.2);
        this.playerRig.whirlwindRing.scale.setScalar(wwRangeMult);
        this.playerRig.whirlwindRing.rotation.z += simDt * 12;

        // Vortex pull blessing
        if (this.getBlessingCount('ww_vortex') > 0) {
          const pullRadius = 6.2 * wwRangeMult;
          for (const e of this.enemies) {
            if (e.state === 'soothed' || e.isBoss) continue;
            const dx = this.playerPos.x - e.pos.x;
            const dz = this.playerPos.z - e.pos.z;
            const d = Math.hypot(dx, dz);
            if (d > 1.2 && d < pullRadius) {
              e.pos.x += (dx / d) * 6.5 * simDt;
              e.pos.z += (dz / d) * 6.5 * simDt;
            }
          }
        }

        if (this.skill1HitTick <= 0) {
          this.skill1HitTick = 0.17;
          const smDmgMult = 1 + 0.3 * this.getBlessingCount('sm_dmg');
          const dmg = Math.round(stats.atk * 0.95 * smDmgMult);
          this.applyMeleeHit(3.6 * wwRangeMult, dmg, true, true, true, undefined, 16, false);
        }
      } else {
        this.playerRig.bodyGroup.rotation.y = THREE.MathUtils.damp(this.playerRig.bodyGroup.rotation.y, 0, 12, dt);
        (this.playerRig.whirlwindRing.material as THREE.MeshBasicMaterial).opacity = 0;
        this.playerRig.whirlwindRing.scale.setScalar(1);
      }

      // Check triggers & Bounce Mushroom (only outside Dream Tower / Workshop / 21-Stage)
      if (!this.towerState.active && !this.workshopState.active && !this.stageRuntime) {
        this.checkZoneTriggers();
      }
    }

    // Update V1.1 Star Mines (dash-left exploding stars)
    for (let i = this.starMines.length - 1; i >= 0; i--) {
      const m = this.starMines[i];
      m.timer -= simDt;
      m.mesh.rotation.y += dt * 7;
      m.mesh.scale.setScalar(1 + Math.sin(this.elapsed * 20) * 0.2);
      if (m.timer <= 0) {
        this.disposeObjectTree(m.mesh);
        this.dynamicGroup.remove(m.mesh);
        this.starMines.splice(i, 1);
        this.sound.playStarMineBoom();
        this.spawnParticles(m.pos, 18, 0xffe066, 6.2, 1.2);
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          if (e && e.state !== 'soothed' && e.pos.distanceTo(m.pos) <= 3.1 + e.radius) {
            this.damageEnemy(e, m.damage, true, `✦ ${m.damage}`, 20, false);
          }
        }
      }
    }

    // Update V1.2 Popping Candy Hammer delayed bounce slams
    for (let i = this.delayedSlams.length - 1; i >= 0; i--) {
      const sl = this.delayedSlams[i];
      sl.timer -= simDt;
      if (sl.timer <= 0) {
        this.delayedSlams.splice(i, 1);
        this.sound.playHit(true);
        this.shakeStrength = Math.max(this.shakeStrength, 0.34);
        this.spawnParticles(sl.pos, 22, 0xff8cb7, 6.4, 1.25);
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          if (e && e.state !== 'soothed' && e.pos.distanceTo(sl.pos) <= sl.radius + e.radius) {
            this.damageEnemy(e, sl.damage, true, `跳跳爆裂 ${sl.damage}`, 24, false);
          }
        }
      }
    }

    this.updateStageMechanics(simDt);
    this.animatePlayerVisuals(dt, isMoving);
    this.updateNpcs(dt);
    this.updateEnemies(simDt);
    this.updateProjectiles(simDt);
    this.updatePickups(simDt);
    this.updateCrystalsAndBarriers(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);
    this.updateGuidingFireflies(dt);
    this.updateEndlessWaves(dt);
    this.updateCamera(dt);
  }

  private updateStageMechanics(dt: number) {
    const sm = this.currentMap.stageMechanics;

    if (this.stageRuntime && !this.activeDialogue && !this.stageClearSummary) {
      this.stageRuntime.elapsed += dt;
    }

    // 1. Chapter 4 Tide Rise/Recede (15s cycle) & Caramel Reef respawn
    if (sm?.tideWaterMesh && this.stageRuntime) {
      this.mats.sodaSeaTex.offset.y -= dt * 0.14;
      this.mats.sodaSeaTex.offset.x += dt * 0.05;
      this.mats.sodaSeaBumpTex.offset.y -= dt * 0.2;

      if (!this.activeDialogue && !this.stageClearSummary) {
        this.stageRuntime.tidePhase += dt;
      }
      // 15s low/high smooth cycle
      const waveVal = Math.sin((this.stageRuntime.tidePhase / 15) * Math.PI * 2 - Math.PI / 2);
      const targetY = THREE.MathUtils.lerp(-0.42, 0.26, (waveVal + 1) * 0.5);
      sm.tideWaterMesh.position.y = targetY;
      if (sm.tideFoamMesh) {
        sm.tideFoamMesh.position.y = targetY + 0.04;
        sm.tideFoamMesh.rotation.z += dt * 0.12;
      }
      const nowHigh = targetY > 0.06;
      if (nowHigh && !this.stageRuntime.tideHigh) {
        this.showBanner('涨潮啦！低洼沙滩减速 35%', '快躲到奶油高地礁石上灵活走位！', '#6ad4ff', 2.4);
      }
      this.stageRuntime.tideHigh = nowHigh;
    }

    if (sm && sm.caramelReefs.length > 0) {
      for (const r of sm.caramelReefs) {
        if (!r.intact) {
          r.respawnTimer -= dt;
          if (r.respawnTimer <= 0) {
            r.intact = true;
            r.mesh.visible = true;
            this.spawnParticles(r.pos, 12, 0xffd288, 4.2, 1.0);
          }
        }
      }
    }

    // 2. Chapter 5 Fire Braziers, Cold Meter & Penguin Boss Ice Armor Melting
    if (sm && sm.braziers.length > 0 && this.stageRuntime && !this.activeDialogue && !this.stageClearSummary) {
      let nearLitBrazier = false;
      for (const b of sm.braziers) {
        if (b.lit) {
          b.litTimer -= dt;
          if (b.flame) {
            b.flame.scale.setScalar(0.92 + Math.sin(this.elapsed * 12 + b.pos.x) * 0.14);
          }
          if (b.litTimer <= 0) {
            b.lit = false;
            if (b.flame) b.flame.visible = false;
            if (b.light) b.light.intensity = 0.0;
          } else {
            if (Math.hypot(this.playerPos.x - b.pos.x, this.playerPos.z - b.pos.z) < 4.5) {
              nearLitBrazier = true;
            }
            // Melt Penguin Boss Ice Armor if lured near a lit brazier!
            for (const e of this.enemies) {
              if (e.type === 'boss_penguin' && e.iceArmor && Math.hypot(e.pos.x - b.pos.x, e.pos.z - b.pos.z) < 4.8) {
                e.warmNearTimer += dt;
                if (e.warmNearTimer >= 1.3) {
                  e.iceArmor = false;
                  e.warmNearTimer = 0;
                  const iceMesh = e.mesh.getObjectByName('iceArmor');
                  if (iceMesh) iceMesh.visible = false;
                  this.sound.playBubblePop();
                  this.spawnParticles(e.pos, 24, 0xffb36b, 5.8, 1.25);
                  this.addFloatingText('火盆融化冰甲！', e.pos, '#ffae42', 'pickup', 1.35);
                  this.damageEnemy(e, 1, false, undefined, 70, false);
                }
              }
            }
          }
        }
      }
      if (this.stageRuntime.config.mechanics.includes('cold')) {
        if (nearLitBrazier) {
          this.coldMeter = Math.max(0, this.coldMeter - dt * 28);
        } else {
          this.coldMeter = Math.min(100, this.coldMeter + dt * 6.8);
        }
        const prevChilled = this.isChilled;
        this.isChilled = this.coldMeter >= 98;
        if (this.isChilled && !prevChilled) {
          this.showBanner('寒气值已满 · 移速与攻速下降！', '快靠近或击打烤火盆重新点燃取暖！', '#7dd3fc', 2.6);
        }
      }
    }

    // 3. Chapter 6 Rotating Floor Gears & 6s Clockwork Laser Pillars
    if (sm && sm.floorGears.length > 0) {
      for (const fg of sm.floorGears) {
        fg.mesh.rotation.y += fg.omega * dt;
      }
    }

    if (sm && sm.laserEmitters.length > 0 && !this.activeDialogue && !this.stageClearSummary) {
      for (const em of sm.laserEmitters) {
        em.timer += dt;
        const cycle = em.timer % 6.0;
        const warnMat = em.warnLine.material as THREE.MeshBasicMaterial;
        const beamMat = em.beamMesh.material as THREE.MeshBasicMaterial;

        if (cycle < 2.2) {
          em.phase = 'idle';
          em.warnLine.visible = false;
          em.beamMesh.visible = false;
          em.angle = em.baseAngle + Math.sin(this.elapsed * 0.4) * 0.25;
        } else if (cycle < 3.6) {
          em.phase = 'warn';
          em.warnLine.visible = true;
          em.beamMesh.visible = false;
          warnMat.opacity = 0.4 + Math.sin(this.elapsed * 18) * 0.25;
        } else {
          em.phase = 'fire';
          em.warnLine.visible = false;
          em.beamMesh.visible = true;
          beamMat.opacity = 0.85;
          em.angle += em.sweepSpeed * dt;

          // Distance from player to laser segment
          const dirX = Math.sin(em.angle);
          const dirZ = Math.cos(em.angle);
          const relX = this.playerPos.x - em.origin.x;
          const relZ = this.playerPos.z - em.origin.z;
          const proj = THREE.MathUtils.clamp(relX * dirX + relZ * dirZ, 0, em.length);
          const closestX = em.origin.x + dirX * proj;
          const closestZ = em.origin.z + dirZ * proj;
          const dist = Math.hypot(this.playerPos.x - closestX, this.playerPos.z - closestZ);
          if (dist < 0.72) {
            if (this.playerInvulnTimer > 0 && this.dashTimer > 0) {
              if (Math.random() < 0.15) {
                this.addFloatingText('完美穿光！', this.playerPos, '#7df0d4', 'pickup', 1.1);
              }
            } else {
              this.hurtPlayer(16, new THREE.Vector3(closestX, 0.5, closestZ));
            }
          }
        }

        const dirX = Math.sin(em.angle);
        const dirZ = Math.cos(em.angle);
        const midX = em.origin.x + dirX * (em.length * 0.5);
        const midZ = em.origin.z + dirZ * (em.length * 0.5);
        em.warnLine.position.set(midX, 0.24, midZ);
        em.warnLine.rotation.y = em.angle;
        em.beamMesh.position.set(midX, 0.9, midZ);
        em.beamMesh.rotation.y = em.angle;
      }
    }

    // 4. Chapter 7 Rotating Note Rings & Dynamic Aurora Mode (Ice / Wind)
    if (sm && sm.noteRings.length > 0) {
      sm.noteRings.forEach((ring, idx) => {
        ring.rotation.y += dt * (idx % 2 === 0 ? 0.25 : -0.32);
      });
    }
    if (sm?.dynamicIceOverlay && this.stageRuntime) {
      const iceMat = sm.dynamicIceOverlay.material as THREE.MeshStandardMaterial;
      const targetOp = this.stageRuntime.auroraMode === 'ice' ? 0.58 : 0;
      iceMat.opacity = THREE.MathUtils.damp(iceMat.opacity, targetOp, 3.5, dt);
      sm.dynamicIceOverlay.visible = iceMat.opacity > 0.02;

      if (this.stageRuntime.auroraMode !== 'none' && !this.activeDialogue && !this.stageClearSummary) {
        this.stageRuntime.auroraSwitchTimer -= dt;
        if (this.stageRuntime.auroraSwitchTimer <= 0) {
          this.stageRuntime.auroraSwitchTimer = 8.5;
          if (this.stageRuntime.auroraMode === 'ice') {
            this.stageRuntime.auroraMode = 'wind';
            const wa = Math.random() * Math.PI * 2;
            this.stageRuntime.windDir.set(Math.cos(wa), 0, Math.sin(wa));
            this.showBanner('极光幻境 · 梦境强风吹起！', '稳住步伐，小心被强风推向音符弹幕', '#c496ff', 2.4);
          } else {
            this.stageRuntime.auroraMode = 'ice';
            this.showBanner('极光幻境 · 星辰冰面冻结！', '地面变得光滑，注意滑行惯性', '#7dd3fc', 2.4);
          }
        }
      }
    }

    // 5. Caramel Slime Slow Puddles
    for (let i = this.slowPuddles.length - 1; i >= 0; i--) {
      const pd = this.slowPuddles[i];
      pd.life -= dt;
      const pm = pd.mesh.material as THREE.MeshBasicMaterial;
      pm.opacity = Math.min(0.68, pd.life * 0.45);
      if (pd.life <= 0) {
        this.disposeObjectTree(pd.mesh);
        this.dynamicGroup.remove(pd.mesh);
        this.slowPuddles.splice(i, 1);
      }
    }

    // 6. Chapter 5 Penguin Growing Rolling Snowballs
    for (let i = this.rollingSnowballs.length - 1; i >= 0; i--) {
      const sb = this.rollingSnowballs[i];
      sb.life -= dt;
      sb.pos.addScaledVector(sb.dir, sb.speed * dt);
      sb.radius = Math.min(sb.maxRadius, sb.radius + dt * 0.42);
      sb.mesh.position.set(sb.pos.x, sb.radius + 0.1, sb.pos.z);
      sb.mesh.scale.setScalar(sb.radius);
      sb.mesh.rotation.x += dt * 4.5;

      if (!sb.hitPlayer && Math.hypot(sb.pos.x - this.playerPos.x, sb.pos.z - this.playerPos.z) < sb.radius + 0.48) {
        if (this.playerInvulnTimer > 0 && this.dashTimer > 0) {
          this.addFloatingText('完美穿球！', this.playerPos, '#7df0d4', 'pickup', 1.1);
        } else {
          sb.hitPlayer = true;
          this.hurtPlayer(sb.damage, sb.pos);
        }
      }
      if (sb.life <= 0 || sb.pos.length() > 17) {
        this.spawnParticles(sb.pos, 14, 0xffffff, 4.5, 1.1);
        this.disposeObjectTree(sb.mesh);
        this.dynamicGroup.remove(sb.mesh);
        this.rollingSnowballs.splice(i, 1);
      }
    }

    // 7. Chapter 7 Owl Phase-3 Telegraphed Star Rain Zones
    for (let i = this.starRainZones.length - 1; i >= 0; i--) {
      const sz = this.starRainZones[i];
      sz.timer -= dt;
      const u = 1 - Math.max(0, sz.timer / sz.maxTimer);
      sz.starMesh.position.set(sz.pos.x, THREE.MathUtils.lerp(13.5, 0.45, u * u), sz.pos.z);
      sz.starMesh.rotation.y += dt * 6;
      const rm = sz.ringMesh.material as THREE.MeshBasicMaterial;
      rm.opacity = 0.35 + u * 0.55;
      sz.ringMesh.scale.setScalar(0.85 + u * 0.2);

      if (sz.timer <= 0 && !sz.exploded) {
        sz.exploded = true;
        this.sound.playStarMineBoom();
        this.spawnParticles(sz.pos, 18, 0xffe066, 5.8, 1.2);
        if (Math.hypot(sz.pos.x - this.playerPos.x, sz.pos.z - this.playerPos.z) < sz.radius) {
          this.hurtPlayer(sz.damage, sz.pos);
        }
        this.disposeObjectTree(sz.ringMesh);
        this.disposeObjectTree(sz.starMesh);
        this.dynamicGroup.remove(sz.ringMesh);
        this.dynamicGroup.remove(sz.starMesh);
        this.starRainZones.splice(i, 1);
      }
    }

    // 8. Chapter 6 Clockwork Knight Phantom Clone Slashes
    for (let i = this.phantomSlashes.length - 1; i >= 0; i--) {
      const ps = this.phantomSlashes[i];
      ps.timer -= dt;
      if (ps.timer > 0.35) {
        // Warning phase
        (ps.warnMesh.material as THREE.MeshBasicMaterial).opacity = 0.55 + Math.sin(this.elapsed * 20) * 0.25;
      } else if (!ps.slashed) {
        ps.slashed = true;
        ps.warnMesh.visible = false;
        this.sound.playSwing(3);
      } else {
        ps.pos.addScaledVector(ps.dir, 18 * dt);
        ps.mesh.position.copy(ps.pos);
        if (Math.hypot(ps.pos.x - this.playerPos.x, ps.pos.z - this.playerPos.z) < 1.5) {
          this.hurtPlayer(ps.damage, ps.pos);
        }
      }
      if (ps.timer <= 0) {
        this.disposeObjectTree(ps.mesh);
        this.disposeObjectTree(ps.warnMesh);
        this.dynamicGroup.remove(ps.mesh);
        this.dynamicGroup.remove(ps.warnMesh);
        this.phantomSlashes.splice(i, 1);
      }
    }
  }

  private animatePlayerVisuals(dt: number, isMoving: boolean) {
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerFacing;

    // Squash & stretch recovery
    this.playerSquash = THREE.MathUtils.damp(this.playerSquash, 0, 14, dt);
    const sx = 1 + this.playerSquash * 0.35;
    const sy = 1 - this.playerSquash * 0.32;
    this.playerRig.bodyGroup.scale.set(sx, sy, sx);

    // Cute bouncy walk cycle + surface-aware footstep foley
    if (isMoving) {
      this.walkAnimTime += dt * 13;
      this.playerRig.leftLeg.position.y = 0.22 + Math.max(0, Math.sin(this.walkAnimTime)) * 0.14;
      this.playerRig.rightLeg.position.y = 0.22 + Math.max(0, Math.sin(this.walkAnimTime + Math.PI)) * 0.14;
      this.playerRig.bodyGroup.position.y = Math.abs(Math.sin(this.walkAnimTime)) * 0.1;

      if (this.dashTimer <= 0 && !this.bounceFlight.active) {
        const stepIdx = Math.floor(this.walkAnimTime / Math.PI);
        if (stepIdx !== this.lastFootstepIndex) {
          this.lastFootstepIndex = stepIdx;
          let surface: 'grass' | 'stone' | 'wood' = 'grass';
          if (this.currentMap.id === 'clocktower') {
            surface = 'stone';
          } else if (this.currentMap.id === 'meadow') {
            if (Math.hypot(this.playerPos.x - 10.5, this.playerPos.z - 11.2) < 5.6) {
              surface = 'wood';
            } else if (Math.hypot(this.playerPos.x, this.playerPos.z) < 11.3) {
              surface = 'stone';
            }
          }
          this.sound.playFootstep(surface);
        }
      }
    } else {
      this.playerRig.leftLeg.position.y = THREE.MathUtils.damp(this.playerRig.leftLeg.position.y, 0.22, 10, dt);
      this.playerRig.rightLeg.position.y = THREE.MathUtils.damp(this.playerRig.rightLeg.position.y, 0.22, 10, dt);
      this.playerRig.bodyGroup.position.y = Math.sin(this.elapsed * 3.2) * 0.035;
    }

    // Weapon swing pose
    if (this.attackAnimTimer > 0) {
      const swingDir = this.comboStep === 2 ? -1 : 1;
      this.playerRig.rightArm.rotation.x = -1.35;
      this.playerRig.rightArm.rotation.y = swingDir * (0.9 - this.attackAnimTimer * 5.2);
    } else {
      this.playerRig.rightArm.rotation.x = THREE.MathUtils.damp(this.playerRig.rightArm.rotation.x, 0, 12, dt);
      this.playerRig.rightArm.rotation.y = THREE.MathUtils.damp(this.playerRig.rightArm.rotation.y, 0, 12, dt);
    }

    // Fade slash arc
    const slashMat = this.playerRig.slashArc.material as THREE.MeshBasicMaterial;
    if (slashMat.opacity > 0.01) {
      slashMat.opacity = Math.max(0, slashMat.opacity - dt * 5.2);
    }
  }

  private checkZoneTriggers() {
    // Bounce Mushroom shortcut in Meadow Dandelion Clearing
    if (this.bounceMushroom && this.bounceMushroom.active) {
      if (this.playerPos.distanceTo(this.bounceMushroom.pos) < 1.6) {
        this.bounceFlight.active = true;
        this.bounceFlight.t = 0;
        this.bounceFlight.start.copy(this.playerPos);
        this.bounceFlight.end.set(4.5, 0.15, -2.5);
        this.sound.playBounce();
        this.spawnParticles(this.bounceMushroom.pos, 18, 0x62d4ff, 5, 1.1);
        return;
      }
    }

    if (this.currentMap.id === 'meadow') {
      // Trigger_Meadow_01 (Q1_03)
      if (!this.meadowWaveSpawned && this.playerPos.distanceTo(_v3.set(20, 0, 14)) < 7.5) {
        this.meadowWaveSpawned = true;
        this.spawnEnemy('slime', 19.5, 15.5, 'meadow');
        this.spawnEnemy('slime', 23.0, 13.5, 'meadow');
        this.spawnEnemy('slime', 21.0, 11.2, 'meadow');
        if (this.save.questNode === 'Q1_02') this.save.questNode = 'Q1_03';
        this.showBanner('迷糊史莱姆蹦出来啦！', '按下 J 挥舞木勺，连续按 J 触发三段重击', '#7dd3fc', 3.0);
      }

      // Trigger_Slope_02 (Q1_04)
      if (!this.slopeWaveSpawned && this.playerPos.distanceTo(_v3.set(26.5, 0, 2)) < 7.5) {
        this.slopeWaveSpawned = true;
        this.spawnEnemy('mushroom', 26.8, -1.2, 'slope');
        this.spawnEnemy('mushroom', 28.5, -5.0, 'slope');
        if (this.save.questNode === 'Q1_03') this.save.questNode = 'Q1_04';
      }

      // Trigger_Clearing_03 (Q1_06 Giant Hiccuping Jelly Boss!)
      if (
        !this.jellyBossTriggered &&
        this.save.gearShardsInstalled < 1 &&
        !this.save.gearShardsHeld.includes(1) &&
        this.playerPos.distanceTo(_v3.set(24, 0, -18)) < 9.8
      ) {
        this.jellyBossTriggered = true;
        if (this.save.questNode === 'Q1_05' || this.save.questNode === 'Q1_04') {
          this.save.questNode = 'Q1_06';
        }
        const boss = this.spawnEnemy('boss_jelly', 24, -19.5, 'clearing');
        this.cameraFocusOverride = { pos: boss.pos.clone(), timer: 4.5, zoom: 1.2 };
        this.sound.setMusicState('boss', this.save.gearShardsInstalled);
        this.startDialogue(DIALOGUES.jelly_boss_intro, () => {
          this.showBanner('小头目 · 打嗝的巨型果冻怪', '躲避果冻弹跳震波，夺回【发条碎片·一】！', '#7ce0ff', 3.2);
        });
      }
    } else if (this.currentMap.id === 'forest') {
      // Trigger Giant Snoring Pinecone Bear in Tree Hollow Arena (18, -10)
      if (
        !this.bearBossTriggered &&
        this.save.gearShardsInstalled < 2 &&
        !this.save.gearShardsHeld.includes(2) &&
        this.playerPos.distanceTo(_v3.set(18, 0, -10)) < 11.2
      ) {
        this.bearBossTriggered = true;
        this.save.questNode = 'Q2_03';
        const bear = this.spawnEnemy('boss_bear', 19.5, -11.5, 'tree_hollow');
        this.cameraFocusOverride = { pos: bear.pos.clone(), timer: 4.5, zoom: 1.25 };
        this.sound.setMusicState('boss', this.save.gearShardsInstalled);
        this.startDialogue(DIALOGUES.bear_boss_intro, () => {
          this.showBanner('区域Boss · 打呼噜的巨型松果熊', '用冲刺躲开震波，安抚失眠的大熊！', '#f4a261', 3.2);
        });
      }
    } else if (this.currentMap.id === 'clocktower' && !this.endlessActive) {
      // Trigger Insomniac Cloud Whale on Clock Dial Arena (0, -1)
      if (
        !this.whaleBossTriggered &&
        this.save.gearShardsInstalled < 3 &&
        !this.save.gearShardsHeld.includes(3) &&
        this.playerPos.distanceTo(_v3.set(0, 0, -1)) < 13.5
      ) {
        this.whaleBossTriggered = true;
        this.save.questNode = 'Q3_02';
        const whale = this.spawnEnemy('boss_whale', 0, -3.5, 'clock_arena');
        this.cameraFocusOverride = { pos: whale.pos.clone().add(new THREE.Vector3(0, 2, 0)), timer: 4.5, zoom: 1.32 };
        this.sound.setMusicState('boss', 2);
        this.startDialogue(DIALOGUES.whale_boss_intro, () => {
          this.showBanner('终章Boss · 失眠云朵鲸', '躲避音符弹幕，敲响周围 3 座「共鸣水晶」安抚它！', '#b894ff', 4.0);
        });
      }
    }
  }

  private updateNpcs(dt: number) {
    for (const npc of this.npcs) {
      npc.mesh.position.y = npc.pos.y + Math.sin(this.elapsed * 2.5 + npc.pos.x) * 0.04;
      if (npc.emoteTimer > 0) {
        npc.emoteTimer -= dt;
        if (npc.emoteTimer <= 0) npc.emote = null;
      }
      // Face player gently when close
      if (npc.pos.distanceTo(this.playerPos) < 4.5) {
        const targetRot = Math.atan2(this.playerPos.x - npc.pos.x, this.playerPos.z - npc.pos.z);
        npc.mesh.rotation.y = THREE.MathUtils.damp(npc.mesh.rotation.y, targetRot, 5, dt);
      }
    }
  }

  private updateEnemies(dt: number) {
    for (const e of this.enemies) {
      // Soothed Boss peacefully bobs & snoozes
      if (e.state === 'soothed') {
        e.mesh.position.y = e.pos.y + Math.sin(this.elapsed * 1.8) * 0.14;
        e.mesh.scale.set(1 + Math.sin(this.elapsed * 1.8) * 0.04, 1 - Math.sin(this.elapsed * 1.8) * 0.04, 1);
        continue;
      }

      // Hit flash & squash-stretch recovery
      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        e.mesh.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
            if (mat && 'emissiveIntensity' in mat) {
              mat.emissiveIntensity = e.hitFlash > 0 ? 0.9 : 0.15;
            }
          }
        });
      }
      e.squash = THREE.MathUtils.damp(e.squash, 0, 12, dt);
      const sx = 1 + e.squash * 0.42;
      const sy = 1 - e.squash * 0.36;
      e.mesh.scale.set(sx, sy, sx);

      // Sync universal Shield Bubble, Stun Stars & Ice Armor visuals
      const shieldBubble = e.mesh.getObjectByName('shieldBubble');
      if (shieldBubble) shieldBubble.visible = e.shieldHp > 0;
      const stunStars = e.mesh.getObjectByName('stunStars');
      if (stunStars) {
        stunStars.visible = e.stunTimer > 0;
        if (e.stunTimer > 0) stunStars.rotation.y += dt * 4.5;
      }
      const iceArmorMesh = e.mesh.getObjectByName('iceArmor');
      if (iceArmorMesh) iceArmorMesh.visible = e.iceArmor;

      // Animate decorative sub-parts
      const wingL = e.mesh.getObjectByName('wingL');
      const wingR = e.mesh.getObjectByName('wingR');
      if (wingL && wingR) {
        const flap = Math.sin(this.elapsed * 16) * 0.55;
        wingL.rotation.z = 0.25 + flap;
        wingR.rotation.z = -0.25 - flap;
      }
      const owlWingL = e.mesh.getObjectByName('owlWingL');
      const owlWingR = e.mesh.getObjectByName('owlWingR');
      if (owlWingL && owlWingR) {
        const flap = Math.sin(this.elapsed * 4.5) * 0.35;
        owlWingL.rotation.z = 0.35 + flap;
        owlWingR.rotation.z = -0.35 - flap;
      }
      const backKey = e.mesh.getObjectByName('backKey');
      if (backKey) backKey.rotation.z += dt * (e.phase === 2 ? 6.5 : 3.2);
      const chestGear = e.mesh.getObjectByName('chestGear');
      if (chestGear) chestGear.rotation.z -= dt * (e.phase === 2 ? 5.2 : 2.5);
      const shard = e.mesh.getObjectByName('heldShard');
      if (shard) shard.rotation.z += dt * 1.8;
      const snore = e.mesh.getObjectByName('snoreBubble');
      if (snore) snore.scale.setScalar(0.85 + Math.sin(this.elapsed * 3.2) * 0.32);
      const whaleCrown = e.mesh.getObjectByName('whaleCrown');
      if (whaleCrown) {
        whaleCrown.position.y = 4.55 + Math.sin(this.elapsed * 2.6) * 0.16;
        whaleCrown.rotation.y += dt * 0.9;
      }

      // Knockback velocity decay
      if (e.vel.lengthSq() > 0.01) {
        e.pos.x += e.vel.x * dt;
        e.pos.z += e.vel.z * dt;
        e.vel.multiplyScalar(Math.exp(-8 * dt));
      }

      if (this.activeDialogue || this.stageClearSummary) {
        e.mesh.position.copy(e.pos);
        continue;
      }

      // Stunned state (Stagger Break -> 3.2s immobilized & 2x vulnerable!)
      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        const teleMat = e.telegraphMesh.material as THREE.MeshBasicMaterial;
        teleMat.opacity = 0;
        e.mesh.position.set(e.pos.x, this.currentMap.groundHeightAt(e.pos.x, e.pos.z) + 0.08, e.pos.z);
        if (e.stunTimer <= 0) {
          e.stunTimer = 0;
          e.stagger = e.maxStagger;
          e.state = 'idle';
          if (stunStars) stunStars.visible = false;
        }
        continue;
      }

      const toPlayerX = this.playerPos.x - e.pos.x;
      const toPlayerZ = this.playerPos.z - e.pos.z;
      const dist = Math.hypot(toPlayerX, toPlayerZ);
      const angToPlayer = Math.atan2(toPlayerX, toPlayerZ);

      e.attackCooldown = Math.max(0, e.attackCooldown - dt);
      e.stateTimer -= dt;
      const teleMat = e.telegraphMesh.material as THREE.MeshBasicMaterial;
      teleMat.opacity = THREE.MathUtils.damp(teleMat.opacity, 0, 8, dt);

      if (e.type === 'slime' || e.type === 'caramel_slime') {
        // Hoppy melee chase
        if (dist < 15 && dist > 1.3) {
          e.facing = angToPlayer;
          const hop = Math.abs(Math.sin(this.elapsed * 5.2 + e.homePos.x));
          const spd = (e.type === 'caramel_slime' ? 2.4 : 2.6) + hop * 1.4;
          e.pos.x += Math.sin(e.facing) * spd * dt;
          e.pos.z += Math.cos(e.facing) * spd * dt;
          e.mesh.position.y = e.pos.y + hop * 0.45;
        }
        if (dist < e.radius + 0.85 && e.attackCooldown <= 0) {
          e.attackCooldown = 1.4;
          e.squash = 0.4;
          this.hurtPlayer(e.atk, e.pos);
        }
      } else if (e.type === 'marshmallow_priest') {
        // Functional Mob: stays at mid-range and casts translucent bubble shields on allies!
        e.facing = angToPlayer;
        if (dist < 6.0) {
          e.pos.x -= Math.sin(angToPlayer) * 2.2 * dt;
          e.pos.z -= Math.cos(angToPlayer) * 2.2 * dt;
        } else if (dist > 10.5) {
          e.pos.x += Math.sin(angToPlayer) * 2.2 * dt;
          e.pos.z += Math.cos(angToPlayer) * 2.2 * dt;
        }
        e.subTimer -= dt;
        if (e.subTimer <= 0) {
          e.subTimer = 4.6;
          const ally = this.enemies.find((other) => other !== e && other.state !== 'soothed' && other.shieldHp <= 0);
          if (ally) {
            ally.shieldHp = Math.round(ally.maxHp * 0.42);
            ally.maxShieldHp = ally.shieldHp;
            const ab = ally.mesh.getObjectByName('shieldBubble');
            if (ab) ab.visible = true;
            this.sound.playHeal();
            this.spawnParticles(ally.pos, 14, 0x9ef0ff, 4.5, 1.0);
            this.addFloatingText('护盾加持！', ally.pos, '#7ce8ff', 'pickup', 1.05);
          } else {
            this.spawnEnemyProjectile(e.pos, angToPlayer, 5.6, e.atk, 0xc7a8ff, 0.42);
          }
        }
      } else if (e.type === 'biscuit_shield') {
        // Functional Mob: steady frontal guard advance + thrust with 1.0s recovery window for flanking!
        if (e.state === 'recover') {
          if (e.stateTimer <= 0) e.state = 'idle';
        } else if (e.state === 'windup') {
          teleMat.opacity = 0.65;
          e.telegraphMesh.position.set(e.pos.x, e.pos.y + 0.1, e.pos.z);
          e.telegraphMesh.scale.setScalar(1.3);
          if (e.stateTimer <= 0) {
            e.state = 'recover';
            e.stateTimer = 1.05;
            e.attackCooldown = 1.6;
            e.vel.set(Math.sin(e.facing) * 8.5, 0, Math.cos(e.facing) * 8.5);
            if (dist < e.radius + 1.4) this.hurtPlayer(e.atk, e.pos);
          }
        } else {
          // Turn slowly so player can dash behind its biscuit shield!
          let diff = angToPlayer - e.facing;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          e.facing += diff * Math.min(1, dt * 3.4);
          if (dist < 14 && dist > 1.8) {
            e.pos.x += Math.sin(e.facing) * 2.1 * dt;
            e.pos.z += Math.cos(e.facing) * 2.1 * dt;
          }
          if (dist < 3.4 && e.attackCooldown <= 0) {
            e.state = 'windup';
            e.stateTimer = 0.7;
          }
        }
      } else if (e.type === 'mushroom') {
        // Ranged slow bubble shooter with pink telegraph ring (+ Q1_04 0.4x slow-mo!)
        e.facing = angToPlayer;
        if (e.state === 'windup') {
          teleMat.opacity = 0.65;
          e.telegraphMesh.position.set(e.pos.x, e.pos.y + 0.1, e.pos.z);
          e.telegraphMesh.scale.setScalar(0.85 + Math.sin(this.elapsed * 18) * 0.12);
          if (e.stateTimer <= 0) {
            e.state = 'idle';
            e.attackCooldown = 2.3;
            const isTutorial = this.save.questNode === 'Q1_04';
            this.spawnEnemyProjectile(e.pos, angToPlayer, isTutorial ? 4.8 : 6.4, isTutorial ? 4 : e.atk, 0xff9ec7, 0.48, isTutorial);
            this.sound.playBubblePop();
          }
        } else if (dist < 14 && e.attackCooldown <= 0) {
          e.state = 'windup';
          e.stateTimer = 0.72;
          // Trigger Q1_04 0.4x slow-mo on the very first mushroom telegraph!
          if (this.save.questNode === 'Q1_04' && !this.firstSlowMoDone) {
            this.firstSlowMoDone = true;
            this.slowMoScale = 0.4;
            this.slowMoTimer = 1.5;
            this.slowMoBanner = '[K] 冲刺穿过泡泡！';
          }
        }
      } else if (e.type === 'shellbug') {
        e.facing = angToPlayer;
        if (e.state === 'guard') {
          teleMat.opacity = 0.5;
          e.telegraphMesh.position.set(e.pos.x, e.pos.y + 0.1, e.pos.z);
          if (e.stateTimer <= 0) {
            e.state = 'attack';
            e.stateTimer = 0.55;
            e.vel.set(Math.sin(angToPlayer) * 11, 0, Math.cos(angToPlayer) * 11);
            this.sound.playDash();
          }
        } else if (e.state === 'attack') {
          if (dist < e.radius + 0.9) this.hurtPlayer(e.atk, e.pos);
          if (e.stateTimer <= 0) {
            e.state = 'idle';
            e.attackCooldown = 1.9;
          }
        } else if (dist < 12) {
          if (e.attackCooldown <= 0 && dist < 5.5) {
            e.state = 'guard';
            e.stateTimer = 0.95;
          } else {
            e.pos.x += Math.sin(e.facing) * 2.5 * dt;
            e.pos.z += Math.cos(e.facing) * 2.5 * dt;
          }
        }
      } else if (e.type === 'bat') {
        // Fast orbiting harasser
        const orbitAng = angToPlayer + Math.sin(this.elapsed * 2.6 + e.homePos.x) * 0.85;
        e.facing = angToPlayer;
        if (dist < 15) {
          const spd = dist > 3.5 ? 4.4 : 3.2;
          e.pos.x += Math.sin(orbitAng) * spd * dt;
          e.pos.z += Math.cos(orbitAng) * spd * dt;
        }
        if (dist < e.radius + 0.85 && e.attackCooldown <= 0) {
          e.attackCooldown = 1.5;
          this.hurtPlayer(e.atk, e.pos);
        }
      } else if (e.type === 'boss_jelly') {
        e.facing = angToPlayer;
        if (e.state === 'windup') {
          teleMat.opacity = 0.7;
          e.telegraphMesh.position.set(e.pos.x, e.pos.y + 0.12, e.pos.z);
          e.telegraphMesh.scale.setScalar(2.1);
          if (e.stateTimer <= 0) {
            e.state = 'idle';
            e.attackCooldown = 2.4;
            e.squash = 0.55;
            this.sound.playBubblePop();
            this.shakeStrength = 0.25;
            const count = 6;
            for (let k = 0; k < count; k++) {
              const a = angToPlayer + (k / count) * Math.PI * 2;
              this.spawnEnemyProjectile(e.pos, a, 5.4, e.atk, k % 2 === 0 ? 0x8ce8ff : 0xffa6d0, 0.52);
            }
            if (dist < 4.3) this.hurtPlayer(e.atk, e.pos);
          }
        } else {
          if (dist > 3.2 && dist < 16) {
            e.pos.x += Math.sin(angToPlayer) * 2.1 * dt;
            e.pos.z += Math.cos(angToPlayer) * 2.1 * dt;
          }
          if (e.attackCooldown <= 0) {
            e.state = 'windup';
            e.stateTimer = 0.9;
          }
        }
      } else if (e.type === 'boss_bear') {
        e.facing = angToPlayer;
        if (e.state === 'windup') {
          teleMat.opacity = 0.72;
          e.telegraphMesh.position.set(e.pos.x, e.pos.y + 0.12, e.pos.z);
          e.telegraphMesh.scale.setScalar(2.4);
          if (e.stateTimer <= 0) {
            e.state = 'idle';
            e.attackCooldown = e.phase === 2 ? 1.75 : 2.3;
            e.squash = 0.5;
            this.shakeStrength = 0.35;
            this.sound.playHit(true);
            const count = e.phase === 2 ? 8 : 5;
            for (let k = 0; k < count; k++) {
              const a = angToPlayer + (k / count) * Math.PI * 2;
              this.spawnEnemyProjectile(e.pos, a, e.phase === 2 ? 7.2 : 5.8, e.atk, 0xe8a86b, 0.5);
            }
            if (dist < 4.8) this.hurtPlayer(e.atk, e.pos);
          }
        } else {
          if (dist > 2.8) {
            const spd = e.phase === 2 ? 3.4 : 2.4;
            e.pos.x += Math.sin(angToPlayer) * spd * dt;
            e.pos.z += Math.cos(angToPlayer) * spd * dt;
          }
          if (e.attackCooldown <= 0) {
            e.state = 'windup';
            e.stateTimer = e.phase === 2 ? 0.7 : 0.95;
          }
        }
      } else if (e.type === 'boss_whale') {
        const orbitX = Math.sin(this.elapsed * 0.55) * 4.5;
        const orbitZ = -1 + Math.cos(this.elapsed * 0.55) * 3.2;
        e.pos.x = THREE.MathUtils.damp(e.pos.x, orbitX, 2, dt);
        e.pos.z = THREE.MathUtils.damp(e.pos.z, orbitZ, 2, dt);
        e.facing = angToPlayer;

        if (e.attackCooldown <= 0) {
          const noteColors = [0xffa6d0, 0x8ce8ff, 0xffe27a, 0xc7a8ff];
          if (e.phase === 1) {
            e.attackCooldown = 2.0;
            for (let k = 0; k < 8; k++) {
              const a = (k / 8) * Math.PI * 2 + this.elapsed;
              this.spawnEnemyProjectile(e.pos, a, 5.2, e.atk, noteColors[k % 4], 0.45);
            }
          } else if (e.phase === 2) {
            e.attackCooldown = 1.45;
            for (let k = 0; k < 10; k++) {
              const a = (k / 10) * Math.PI * 2 + this.elapsed * 1.4;
              this.spawnEnemyProjectile(e.pos, a, 6.0, e.atk, noteColors[k % 4], 0.45);
            }
          } else {
            e.attackCooldown = 1.15;
            for (let k = 0; k < 12; k++) {
              const a = (k / 12) * Math.PI * 2 + Math.sin(this.elapsed) * 1.2;
              this.spawnEnemyProjectile(e.pos, a, 6.5, e.atk, noteColors[k % 4], 0.45);
            }
          }
          this.sound.playBubblePop();
        }
      } else if (e.type === 'boss_crab') {
        // Chapter 4-3 Boss: Waffle-Cone Hermit Crab King
        if (e.invincible) {
          // Invincible Shell Charge! Lure into a Caramel Reef to shatter & stun!
          if (e.state === 'windup') {
            e.facing = angToPlayer;
            teleMat.opacity = 0.8;
            e.telegraphMesh.position.set(e.pos.x, e.pos.y + 0.14, e.pos.z);
            e.telegraphMesh.scale.setScalar(2.6);
            if (e.stateTimer <= 0) {
              e.state = 'attack';
              e.stateTimer = 1.35;
              e.dashTarget = new THREE.Vector3(Math.sin(angToPlayer), 0, Math.cos(angToPlayer));
              this.sound.playDash();
            }
          } else if (e.state === 'attack') {
            const dir = e.dashTarget ?? new THREE.Vector3(Math.sin(e.facing), 0, Math.cos(e.facing));
            e.pos.x += dir.x * 13.5 * dt;
            e.pos.z += dir.z * 13.5 * dt;
            e.mesh.rotation.y += dt * 10;

            if (dist < e.radius + 0.9) this.hurtPlayer(Math.round(e.atk * 1.25), e.pos);

            // Check collision with intact Caramel Reef -> SHATTER & STUN!
            const reefs = this.currentMap.stageMechanics?.caramelReefs ?? [];
            let hitReef = false;
            for (const r of reefs) {
              if (r.intact && Math.hypot(e.pos.x - r.pos.x, e.pos.z - r.pos.z) < r.radius + e.radius * 0.85) {
                r.intact = false;
                r.mesh.visible = false;
                r.respawnTimer = 14;
                hitReef = true;
                e.invincible = false;
                e.isChargingUlt = false;
                e.stagger = 0;
                e.stunTimer = 3.8;
                e.state = 'recover';
                if (stunStars) stunStars.visible = true;
                this.hitstopTimer = 0.08;
                this.shakeStrength = 0.55;
                this.sound.playGearChime();
                this.spawnParticles(r.pos, 32, 0xffd288, 7.2, 1.45);
                this.addFloatingText('撞碎焦糖礁石 · 破防眩晕！', e.pos, '#ffd24a', 'pickup', 1.4);
                break;
              }
            }

            if (!hitReef && (e.stateTimer <= 0 || e.pos.length() > 14.5)) {
              e.pos.clampLength(0, 14.2);
              e.state = 'windup';
              e.stateTimer = 0.95;
            }
          }
        } else {
          // Normal pincer chase + bubble fan
          e.facing = angToPlayer;
          if (e.state === 'windup') {
            teleMat.opacity = 0.72;
            e.telegraphMesh.position.set(e.pos.x, e.pos.y + 0.14, e.pos.z);
            e.telegraphMesh.scale.setScalar(2.2);
            if (e.stateTimer <= 0) {
              e.state = 'idle';
              e.attackCooldown = 2.1;
              e.squash = 0.45;
              this.sound.playHit(true);
              for (let k = -2; k <= 2; k++) {
                this.spawnEnemyProjectile(e.pos, angToPlayer + k * 0.28, 6.2, e.atk, 0x6ad4ff, 0.46);
              }
              if (dist < 4.3) this.hurtPlayer(e.atk, e.pos);
            }
          } else {
            if (dist > 3.2) {
              e.pos.x += Math.sin(angToPlayer) * 2.5 * dt;
              e.pos.z += Math.cos(angToPlayer) * 2.5 * dt;
            }
            if (e.attackCooldown <= 0) {
              e.state = 'windup';
              e.stateTimer = 0.85;
            }
          }
        }
      } else if (e.type === 'boss_penguin') {
        // Chapter 5-3 Boss: Sleepy Snowball Penguin (growing snowballs + homing icicles)
        e.facing = angToPlayer;
        if (e.state === 'windup') {
          e.isChargingUlt = true;
          teleMat.opacity = 0.75;
          e.telegraphMesh.position.set(e.pos.x, e.pos.y + 0.14, e.pos.z);
          e.telegraphMesh.scale.setScalar(2.4);
          if (e.stateTimer <= 0) {
            e.state = 'idle';
            e.isChargingUlt = false;
            e.attackCooldown = e.phase === 2 ? 1.85 : 2.35;
            e.comboCount++;
            if (e.comboCount % 2 === 1) {
              // Spawn 1 (or 2 in phase 2) growing giant snowballs!
              const shots = e.phase === 2 ? [-0.26, 0.26] : [0];
              for (const off of shots) {
                const a = angToPlayer + off;
                const sbMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), this.mats.candy(0xf6fbff, 0xa8e0ff, 0.2));
                const startPos = e.pos.clone().add(new THREE.Vector3(Math.sin(a) * 1.8, 0.7, Math.cos(a) * 1.8));
                sbMesh.position.copy(startPos);
                this.dynamicGroup.add(sbMesh);
                this.rollingSnowballs.push({
                  mesh: sbMesh,
                  pos: startPos,
                  dir: new THREE.Vector3(Math.sin(a), 0, Math.cos(a)),
                  speed: 7.4,
                  radius: 0.75,
                  maxRadius: 2.15,
                  life: 3.4,
                  damage: Math.round(e.atk * 1.15),
                  hitPlayer: false,
                });
              }
              this.sound.playShockwave();
            } else {
              // Spawn 3 homing icicles!
              for (let k = -1; k <= 1; k++) {
                this.spawnEnemyProjectile(e.pos, angToPlayer + k * 0.48, 5.8, e.atk, 0x8ce8ff, 0.42, false, true);
              }
              this.sound.playBubblePop();
            }
          }
        } else {
          if (dist > 4.0) {
            e.pos.x += Math.sin(angToPlayer) * 2.2 * dt;
            e.pos.z += Math.cos(angToPlayer) * 2.2 * dt;
          }
          if (e.attackCooldown <= 0) {
            e.state = 'windup';
            e.stateTimer = 0.85;
          }
        }
      } else if (e.type === 'boss_knight') {
        // Chapter 6-3 Boss: Overclocked Clockwork Knight (fast 3-slash dash combo + 2 phantom clones!)
        if (e.state === 'windup') {
          e.facing = angToPlayer;
          e.isChargingUlt = true;
          teleMat.opacity = 0.78;
          e.telegraphMesh.position.set(e.pos.x, e.pos.y + 0.14, e.pos.z);
          e.telegraphMesh.scale.setScalar(2.3);
          if (e.stateTimer <= 0) {
            e.state = 'attack';
            e.isChargingUlt = false;
            e.stateTimer = 0.36;
            e.vel.set(Math.sin(angToPlayer) * 16.5, 0, Math.cos(angToPlayer) * 16.5);
            this.sound.playSwing(3);

            // Spawn 2 Phantom Clone Slashes on final hit (or every hit in phase 2)!
            if (e.comboCount === 2 || e.phase === 2) {
              for (const side of [-1, 1]) {
                const ghost = new THREE.Group();
                const gMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.48 });
                const gBody = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 2.0, 10), gMat);
                gBody.position.y = 1.0;
                ghost.add(gBody);
                const perpAng = angToPlayer + side * 0.55;
                const startPos = e.pos.clone().add(new THREE.Vector3(Math.sin(perpAng) * 2.8, 0, Math.cos(perpAng) * 2.8));
                ghost.position.copy(startPos);
                const pDir = new THREE.Vector3(this.playerPos.x - startPos.x, 0, this.playerPos.z - startPos.z).normalize();
                ghost.rotation.y = Math.atan2(pDir.x, pDir.z);
                this.dynamicGroup.add(ghost);

                const warnMesh = new THREE.Mesh(
                  new THREE.PlaneGeometry(0.9, 10),
                  new THREE.MeshBasicMaterial({ color: 0xff9470, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
                );
                warnMesh.rotation.x = -Math.PI / 2;
                warnMesh.rotation.z = -Math.atan2(pDir.x, pDir.z);
                warnMesh.position.set(startPos.x + pDir.x * 5, 0.22, startPos.z + pDir.z * 5);
                this.dynamicGroup.add(warnMesh);

                this.phantomSlashes.push({
                  mesh: ghost,
                  warnMesh,
                  pos: startPos,
                  dir: pDir,
                  timer: 0.85,
                  slashed: false,
                  damage: Math.round(e.atk * 0.9),
                });
              }
            }
          }
        } else if (e.state === 'attack') {
          if (dist < e.radius + 1.25) this.hurtPlayer(e.atk, e.pos);
          if (e.stateTimer <= 0) {
            e.comboCount++;
            if (e.comboCount < 3) {
              e.state = 'windup';
              e.stateTimer = e.phase === 2 ? 0.36 : 0.48;
            } else {
              e.comboCount = 0;
              e.state = 'idle';
              e.attackCooldown = e.phase === 2 ? 1.5 : 2.1;
            }
          }
        } else {
          e.facing = angToPlayer;
          if (dist > 3.2) {
            e.pos.x += Math.sin(angToPlayer) * 3.4 * dt;
            e.pos.z += Math.cos(angToPlayer) * 3.4 * dt;
          }
          if (e.attackCooldown <= 0) {
            e.state = 'windup';
            e.stateTimer = 0.72;
          }
        }
      } else if (e.type === 'boss_owl') {
        // Chapter 7-3 Final Boss: Dreamweaver Starlight Owl
        const orbitX = Math.sin(this.elapsed * 0.65) * 5.2;
        const orbitZ = Math.cos(this.elapsed * 0.65) * 4.0;
        e.pos.x = THREE.MathUtils.damp(e.pos.x, orbitX, 2.2, dt);
        e.pos.z = THREE.MathUtils.damp(e.pos.z, orbitZ, 2.2, dt);
        e.facing = angToPlayer;

        if (e.attackCooldown <= 0) {
          const noteColors = [0xffa6d0, 0x8ce8ff, 0xffe27a, 0xc7a8ff];
          if (e.phase === 1) {
            e.attackCooldown = 1.9;
            for (let k = 0; k < 8; k++) {
              const a = (k / 8) * Math.PI * 2 + this.elapsed;
              this.spawnEnemyProjectile(e.pos, a, 5.6, e.atk, noteColors[k % 4], 0.45);
            }
          } else if (e.phase === 2) {
            e.attackCooldown = 1.5;
            for (let k = 0; k < 10; k++) {
              const a = (k / 10) * Math.PI * 2 + this.elapsed * 1.3;
              this.spawnEnemyProjectile(e.pos, a, 6.2, e.atk, noteColors[k % 4], 0.45);
            }
          } else {
            // Phase 3: Arena-wide Star Rain + dense rainbow note ring!
            e.attackCooldown = 2.0;
            for (let k = 0; k < 10; k++) {
              const a = (k / 10) * Math.PI * 2 + this.elapsed * 1.1;
              this.spawnEnemyProjectile(e.pos, a, 6.4, e.atk, noteColors[k % 4], 0.45);
            }
            const rainCount = 5;
            for (let s = 0; s < rainCount; s++) {
              const tx = s === 0 ? this.playerPos.x : (Math.random() - 0.5) * 20;
              const tz = s === 0 ? this.playerPos.z : (Math.random() - 0.5) * 20;
              const zPos = new THREE.Vector3(tx, 0.14, tz);
              const ringMesh = new THREE.Mesh(
                new THREE.RingGeometry(1.75, 2.25, 24),
                new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
              );
              ringMesh.rotation.x = -Math.PI / 2;
              ringMesh.position.copy(zPos);
              const starMesh = new THREE.Mesh(
                new THREE.OctahedronGeometry(0.65, 0),
                this.mats.candy(0xffe46b, 0xffae2e, 0.9)
              );
              starMesh.position.set(tx, 13.5, tz);
              this.dynamicGroup.add(ringMesh, starMesh);
              this.starRainZones.push({
                ringMesh,
                starMesh,
                pos: zPos,
                radius: 2.25,
                timer: 1.35 + s * 0.12,
                maxTimer: 1.35 + s * 0.12,
                damage: Math.round(e.atk * 1.1),
                exploded: false,
              });
            }
          }
          this.sound.playBubblePop();
        }
      }

      // V1.1 Chromatic Variant Boss extra expanding radial ring bullet attack!
      if (e.variant) {
        e.chromaticRingCooldown = (e.chromaticRingCooldown ?? 3.6) - dt;
        if (e.chromaticRingCooldown <= 0) {
          e.chromaticRingCooldown = 3.8;
          const bCol = CHROMATIC_BOSS_META[e.variant].bulletColor;
          for (let k = 0; k < 12; k++) {
            const a = (k / 12) * Math.PI * 2 + this.elapsed * 0.7;
            this.spawnEnemyProjectile(e.pos, a, 5.8, Math.round(e.atk * 0.9), bCol, 0.44);
          }
          this.sound.playBubblePop();
        }
      }

      // Keep stage enemies cleanly inside the arena radius
      if (this.stageRuntime && e.pos.length() > 14.8) {
        e.pos.clampLength(0, 14.8);
      }

      e.pos.y = this.currentMap.groundHeightAt(e.pos.x, e.pos.z) + 0.08;
      e.mesh.position.x = e.pos.x;
      e.mesh.position.z = e.pos.z;
      if (e.type !== 'slime' && e.type !== 'caramel_slime') {
        e.mesh.position.y = e.pos.y + (e.type === 'boss_whale' || e.type === 'boss_owl' ? Math.sin(this.elapsed * 1.8) * 0.35 : 0);
      }
      if (!(e.type === 'boss_crab' && e.invincible && e.state === 'attack')) {
        e.mesh.rotation.y = THREE.MathUtils.damp(e.mesh.rotation.y, e.facing, 8, dt);
      }
    }
  }

  private spawnEnemyProjectile(
    origin: THREE.Vector3,
    angle: number,
    speed: number,
    damage: number,
    color: number,
    radius = 0.45,
    isSlowMoTutorial = false,
    homing = false
  ) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 12, 10),
      this.mats.candy(color, color, this.currentMap.id === 'clocktower' ? 0.8 : 0.45)
    );
    if (this.currentMap.id === 'clocktower') {
      const noteGlow = createGlowSprite(this.mats, color, radius * 4.4, 0.78);
      mesh.add(noteGlow);
    }
    const pos = new THREE.Vector3(origin.x, origin.y + 0.95, origin.z);
    mesh.position.copy(pos);
    this.dynamicGroup.add(mesh);
    this.projectiles.push({
      mesh,
      pos,
      vel: new THREE.Vector3(Math.sin(angle) * speed, 0, Math.cos(angle) * speed),
      radius,
      damage,
      life: homing ? 3.2 : 4.0,
      fromPlayer: false,
      isSlowMoTutorial,
      homing,
    });
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.homing && !p.fromPlayer) {
        const desired = new THREE.Vector3(this.playerPos.x - p.pos.x, 0, this.playerPos.z - p.pos.z);
        if (desired.lengthSq() > 0.1) {
          const spd = p.vel.length();
          desired.normalize().multiplyScalar(spd);
          p.vel.lerp(desired, Math.min(1, dt * 2.1));
        }
      }
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);
      if (!p.fromPlayer) {
        p.mesh.scale.setScalar(1 + Math.sin(this.elapsed * 10 + i) * 0.1);
      }

      if (p.fromPlayer) {
        // Player Awakened Golden Whisk piercing cream shockwave!
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          if (!e || e.state === 'soothed') continue;
          if (p.hitIds?.has(e.id)) continue;
          if (Math.hypot(p.pos.x - e.pos.x, p.pos.z - e.pos.z) < p.radius + e.radius) {
            p.hitIds?.add(e.id);
            this.damageEnemy(e, p.damage, true, `奶油波 ${p.damage}`, 22, false);
          }
        }
      } else {
        const distToPlayer = Math.hypot(p.pos.x - this.playerPos.x, p.pos.z - this.playerPos.z);
        if (distToPlayer < p.radius + 0.55) {
          if (this.playerInvulnTimer > 0 && this.dashTimer > 0) {
            if (!p.dodged) {
              p.dodged = true;
              this.sound.playPickup();
              this.addFloatingText('完美穿弹！', this.playerPos, '#7df0d4', 'pickup', 1.2);
              // V1.1 闪避流：穿弹触发 1.5s 子弹时间!
              if (this.getBlessingCount('dg_bullet_time') > 0) {
                this.slowMoScale = 0.38;
                this.slowMoTimer = 1.5;
                this.slowMoBanner = '完美穿弹 · 子弹时间！';
              }
            }
          } else {
            this.hurtPlayer(p.damage, p.pos);
            this.disposeObjectTree(p.mesh);
            this.dynamicGroup.remove(p.mesh);
            this.projectiles.splice(i, 1);
            continue;
          }
        }
      }

      if (p.life <= 0) {
        this.disposeObjectTree(p.mesh);
        this.dynamicGroup.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updatePickups(dt: number) {
    const glutton = this.save.equippedBadges.includes('glutton');
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.age += dt;
      pk.mesh.rotation.y += dt * 3.2;

      const groundY = this.currentMap.groundHeightAt(pk.pos.x, pk.pos.z) + 0.55;
      if (pk.pos.y > groundY || pk.vel.y > 0) {
        pk.vel.y -= 14 * dt;
        pk.pos.addScaledVector(pk.vel, dt);
        if (pk.pos.y <= groundY) {
          pk.pos.y = groundY;
          pk.vel.set(0, 0, 0);
        }
      }

      // Auto-magnetize Star Sugar & Hearts into player (Glutton badge doubles magnet radius!)
      const dist = pk.pos.distanceTo(this.playerPos);
      const magnetRadius = pk.kind === 'shard' ? 3.2 : glutton ? 12.4 : 6.2;
      if (pk.age > 0.25 && dist < magnetRadius) {
        _v3b.copy(this.playerPos).add(new THREE.Vector3(0, 0.7, 0));
        pk.pos.lerp(_v3b, Math.min(1, dt * (pk.kind === 'shard' ? 7 : 11)));
      }
      pk.mesh.position.copy(pk.pos);

      if (dist < 1.15 && pk.age > 0.2) {
        this.dynamicGroup.remove(pk.mesh);
        this.pickups.splice(i, 1);
        if (pk.kind === 'sugar') {
          const val = glutton ? 7 : 5;
          this.save.starSugar += val;
          this.sound.playPickup();
          this.addFloatingText(`+${val} 星糖`, this.playerPos, '#ffe066', 'pickup', 0.95);
        } else if (pk.kind === 'heart') {
          const stats = this.getPlayerStats();
          this.save.hp = Math.min(stats.maxHp, this.save.hp + 25);
          this.sound.playHeal();
          this.addFloatingText('+25 HP', this.playerPos, '#7be09b', 'pickup', 1.0);
        } else if (pk.kind === 'shard' && pk.shardIndex) {
          if (!this.save.gearShardsHeld.includes(pk.shardIndex)) {
            this.save.gearShardsHeld.push(pk.shardIndex);
          }
          this.sound.playGearChime();
          this.spawnParticles(this.playerPos, 24, 0xffd75e, 6, 1.3);
          if (pk.shardIndex === 1) {
            this.save.questNode = 'Q1_07';
            this.showBanner('获得【发条碎片·一】！', '发条碎片还在微微震动，踩上蓝色弹跳蘑菇带回给波波村长吧！', '#ffd452', 4.4);
          } else if (pk.shardIndex === 2) {
            this.save.questNode = 'Q2_04';
            this.showBanner('获得【发条碎片·二】！', '快返回八音盒广场交给波波村长吧！', '#ffd452', 4.0);
          } else if (pk.shardIndex === 3) {
            this.save.questNode = 'Q3_03';
            this.showBanner('获得【核心发条碎片·三】！', '回到八音盒广场，一起重启许愿八音盒！', '#ffd452', 4.4);
          }
          this.questIdleTimer = 0;
          this.persistSave();
        }
        this.emitHud();
      }
    }
  }

  private updateCrystalsAndBarriers(dt: number) {
    for (const b of this.barriers) {
      b.mesh.position.y = b.pos.y + Math.sin(this.elapsed * 3 + b.pos.x) * 0.08;
      const motes = b.mesh.getObjectByName('starMotes');
      if (motes) {
        motes.rotation.y += dt * 0.95;
        motes.rotation.x = Math.sin(this.elapsed * 1.4 + b.pos.z) * 0.22;
      }
      if (b.hitFlash > 0) {
        b.hitFlash -= dt;
        b.mesh.scale.setScalar(1 + b.hitFlash * 1.4);
      } else {
        b.mesh.scale.setScalar(1);
      }
    }
    for (const c of this.crystals) {
      c.cooldown = Math.max(0, c.cooldown - dt);
      const crystalMesh = c.mesh.getObjectByName('crystalMesh');
      const halo = c.mesh.getObjectByName('crystalHalo');
      const crystalGlow = c.mesh.getObjectByName('crystalGlow') as THREE.Sprite | undefined;
      if (crystalMesh) {
        crystalMesh.rotation.y += dt * (c.cooldown > 0 ? 0.5 : 2.2);
        crystalMesh.position.y = 1.55 + Math.sin(this.elapsed * 3.2 + c.pos.x) * 0.14;
        const mat = (crystalMesh as THREE.Mesh).material as THREE.MeshPhysicalMaterial;
        mat.emissiveIntensity = c.cooldown > 0 ? 0.08 : 0.72 + Math.sin(this.elapsed * 3.8 + c.pos.z) * 0.12;
      }
      if (halo) {
        halo.visible = c.cooldown <= 0;
        halo.rotation.z += dt * 1.8;
      }
      if (crystalGlow) {
        crystalGlow.material.opacity = c.cooldown > 0 ? 0.12 : 0.72 + Math.sin(this.elapsed * 3.6 + c.pos.x) * 0.14;
      }
    }
  }

  private updateParticles(dt: number) {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);
      const u = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(p.scale * u);
    }
  }

  private updateFloatingTexts(dt: number) {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.age += dt;
      f.worldPos.y += dt * 1.35;
      if (f.age >= f.maxAge) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  private getObjectiveWorldPosition(): THREE.Vector3 | null {
    if (this.currentMap.id === 'meadow') {
      if (this.save.questNode === 'Q1_01' || this.save.questNode === 'Q1_07' || this.save.questNode === 'Q2_04' || this.save.questNode === 'Q3_03') {
        return new THREE.Vector3(2.8, 1.2, -1.8); // Bobo Mayor
      }
      if (this.save.questNode === 'Q1_02') return new THREE.Vector3(10.8, 1.2, 11.2); // Bridge barriers
      if (this.save.questNode === 'Q1_03') return new THREE.Vector3(21, 1.2, 14); // Meadow entry
      if (this.save.questNode === 'Q1_04' || this.save.questNode === 'Q1_05') return new THREE.Vector3(27, 1.5, -2); // Bubble slope
      if (this.save.questNode === 'Q1_06') return new THREE.Vector3(24, 1.8, -18); // Dandelion clearing
      if (this.save.questNode === 'Q2_01') return new THREE.Vector3(8.8, 1.5, -5.2); // East Forest Portal
      if (this.save.questNode === 'Q3_01') return new THREE.Vector3(-8.8, 1.5, -5.2); // West Clocktower Portal
    } else if (this.currentMap.id === 'forest') {
      if (this.save.questNode === 'Q2_01') return new THREE.Vector3(0, 1.2, 1.5);
      if (this.save.questNode === 'Q2_02' || this.save.questNode === 'Q2_03') return new THREE.Vector3(18, 1.2, -10);
      return new THREE.Vector3(-19, 1.4, 13.5);
    } else if (this.currentMap.id === 'clocktower') {
      if (this.save.questNode === 'Q3_01' || this.save.questNode === 'Q3_02') return new THREE.Vector3(0, 1.5, -1);
      return new THREE.Vector3(0, 1.4, 22.8);
    }
    return null;
  }

  private updateGuidingFireflies(dt: number) {
    // 4th painless tutorial detail: guiding fireflies appear after 20s without advancing node!
    this.questIdleTimer += dt;
    const objPos = this.getObjectiveWorldPosition();
    const show = this.questIdleTimer > 20 && objPos !== null && !this.endlessActive && this.save.questNode !== 'ENDLESS';
    for (let i = 0; i < this.fireflies.length; i++) {
      const f = this.fireflies[i];
      f.visible = show;
      if (!show || !objPos) continue;
      const t = ((this.elapsed * 0.45 + i * 0.25) % 1);
      _v3b.lerpVectors(this.playerPos, objPos, Math.min(1, t * 0.65 + 0.08));
      f.position.set(
        _v3b.x + Math.sin(this.elapsed * 3.5 + i * 1.7) * 0.7,
        _v3b.y + 1.1 + Math.cos(this.elapsed * 4.2 + i) * 0.35,
        _v3b.z + Math.cos(this.elapsed * 3.1 + i * 1.3) * 0.7
      );
    }
  }

  private updateEndlessWaves(dt: number) {
    if (!this.endlessActive) return;
    if (this.enemies.length === 0) {
      this.endlessSpawnTimer -= dt;
      if (this.endlessSpawnTimer <= 0) {
        this.endlessWave++;
        this.save.endlessBestWave = Math.max(this.save.endlessBestWave, this.endlessWave);
        this.endlessSpawnTimer = 2.0;
        this.showBanner(`无尽梦境 · 第 ${this.endlessWave} 波`, '击败所有梦境小怪赢取大量星糖！', '#b894ff', 2.6);
        this.spawnEndlessWave(this.endlessWave);
        this.persistSave();
        this.emitHud();
      }
    }
  }

  private updateCamera(dt: number) {
    if (this.workshopState.celebrationActive) {
      const ang = Math.sin(this.celebrationTimer * 0.45) * 0.42;
      const dist = 12.8;
      this.camera.position.set(Math.sin(ang) * dist, 7.6, 2.0 + Math.cos(ang) * dist);
      this.camera.lookAt(0, 1.6, -1.6);
      this.keyLight.position.set(14, 24, 12);
      this.keyLight.target.position.set(0, 0, -1);
      return;
    }

    let targetPos = this.playerPos;
    let zoom = 1.0;

    if (this.cameraFocusOverride) {
      this.cameraFocusOverride.timer -= dt;
      targetPos = this.cameraFocusOverride.pos;
      zoom = this.cameraFocusOverride.zoom;
      if (this.cameraFocusOverride.timer <= 0 && !this.activeDialogue) {
        this.cameraFocusOverride = null;
      }
    } else if (this.enemies.some((e) => e.isBoss && e.state !== 'soothed')) {
      zoom = 1.18;
    }

    this.cameraTarget.x = THREE.MathUtils.damp(this.cameraTarget.x, targetPos.x, 6, dt);
    this.cameraTarget.y = THREE.MathUtils.damp(this.cameraTarget.y, targetPos.y, 6, dt);
    this.cameraTarget.z = THREE.MathUtils.damp(this.cameraTarget.z, targetPos.z, 6, dt);

    // Decaying camera shake
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeStrength > 0.005) {
      shakeX = (Math.random() - 0.5) * this.shakeStrength * 1.4;
      shakeY = (Math.random() - 0.5) * this.shakeStrength * 1.4;
      this.shakeStrength = THREE.MathUtils.damp(this.shakeStrength, 0, 12, dt);
    }

    const aspect = this.camera.aspect || 1;
    const portraitBoost = aspect < 0.9 ? THREE.MathUtils.clamp(1 + (0.9 - aspect) * 0.72, 1, 1.32) : 1.0;
    const effectiveZoom = Math.min(1.44, zoom * portraitBoost);

    const offset = 12.2 * effectiveZoom;
    const height = 14.5 * effectiveZoom;
    this.camera.position.set(
      this.cameraTarget.x + offset + shakeX,
      this.cameraTarget.y + height + shakeY,
      this.cameraTarget.z + offset
    );
    this.camera.lookAt(this.cameraTarget.x, this.cameraTarget.y + 0.8, this.cameraTarget.z);

    // Keep shadow camera centered around player with warm upper-right raking sunlight
    this.keyLight.position.set(this.cameraTarget.x + 18, this.cameraTarget.y + 22, this.cameraTarget.z - 10);
    this.keyLight.target.position.copy(this.cameraTarget);
  }

  // ==================== 3D -> 2D SCREEN PROJECTIONS FOR ZERO-BLOCKING HINTS ====================

  private projectToScreen(worldPos: THREE.Vector3): { x: number; y: number; visible: boolean } {
    _proj.copy(worldPos).project(this.camera);
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    return {
      x: (_proj.x * 0.5 + 0.5) * w,
      y: (-_proj.y * 0.5 + 0.5) * h,
      visible: _proj.z < 1 && _proj.z > -1,
    };
  }

  private buildProjectedLabels(): ProjectedLabel[] {
    if (this.screen !== 'playing') return [];
    const labels: ProjectedLabel[] = [];

    // 1. Floating Damage / Pickup texts
    for (const f of this.floatingTexts) {
      const p = this.projectToScreen(f.worldPos);
      if (!p.visible) continue;
      labels.push({
        id: f.id,
        kind: f.kind,
        text: f.text,
        x: p.x,
        y: p.y,
        opacity: Math.max(0, 1 - Math.pow(f.age / f.maxAge, 1.6)),
        scale: f.scale,
        color: f.color,
      });
    }

    // 2. Player Emote Bubble (?, !, sweat, happy)
    if (this.playerEmote) {
      const p = this.projectToScreen(_v3.copy(this.playerPos).add(new THREE.Vector3(0, 2.35, 0)));
      if (p.visible) {
        const icon = this.playerEmote === 'sweat' ? '💦' : this.playerEmote === 'happy' ? '♪' : this.playerEmote;
        labels.push({
          id: 'player_emote',
          kind: 'emote',
          text: icon,
          x: p.x,
          y: p.y,
          opacity: 1,
        });
      }
    }

    // 3. NPC quest markers (!) & proximity [E] Talk prompt
    const nearest = !this.activeDialogue ? this.getNearestInteractable() : null;
    for (const npc of this.npcs) {
      const topPos = _v3.copy(npc.pos).add(new THREE.Vector3(0, 2.75, 0));
      const p = this.projectToScreen(topPos);
      if (!p.visible) continue;

      const isBoboQuest =
        npc.id === 'bobo' &&
        (this.save.questNode === 'Q1_01' || this.save.gearShardsHeld.length > 0);
      const isInteractTarget = nearest?.kind === 'npc' && nearest.npc.id === npc.id;

      if (isInteractTarget) {
        labels.push({
          id: `prompt_${npc.id}`,
          kind: 'hint',
          text: `[E] 与${npc.name}对话`,
          x: p.x,
          y: p.y,
          opacity: 1,
          highlight: true,
        });
      } else if (isBoboQuest) {
        labels.push({
          id: `mark_${npc.id}`,
          kind: 'npc_mark',
          text: '!',
          subtext: npc.name,
          x: p.x,
          y: p.y,
          opacity: 1,
          highlight: true,
        });
      } else if (npc.emote) {
        const icon = npc.emote === 'sweat' ? '💦' : npc.emote === 'happy' ? '★' : npc.emote;
        labels.push({
          id: `emote_${npc.id}`,
          kind: 'emote',
          text: icon,
          x: p.x,
          y: p.y,
          opacity: 1,
        });
      }
    }

    // 4. Portal / Gacha / Jukebox proximity [E] prompt
    if (nearest?.kind === 'portal') {
      const p = this.projectToScreen(_v3.set(nearest.portal.x, 3.2, nearest.portal.z));
      if (p.visible) {
        labels.push({
          id: `portal_${nearest.portal.id}`,
          kind: 'hint',
          text: `[E] ${nearest.portal.label}`,
          x: p.x,
          y: p.y,
          opacity: 1,
          highlight: true,
        });
      }
    } else if (nearest?.kind === 'gacha') {
      const p = this.projectToScreen(_v3.set(-5.8, 2.8, 3.2));
      if (p.visible) {
        labels.push({
          id: 'prompt_gacha',
          kind: 'hint',
          text: '[E] 星糖盲盒扭蛋机 (100星糖)',
          x: p.x,
          y: p.y,
          opacity: 1,
          highlight: true,
        });
      }
    } else if (nearest?.kind === 'jukebox') {
      const p = this.projectToScreen(_v3.set(0, 3.8, -4.2));
      if (p.visible) {
        labels.push({
          id: 'prompt_jukebox',
          kind: 'hint',
          text: '[E] 八音盒点歌台 · 切换曲目与天气',
          x: p.x,
          y: p.y,
          opacity: 1,
          highlight: true,
        });
      }
    }

    // 5. Q1_02 Floating "[J] 敲碎它" over Dream Bubble Barriers
    if (this.save.questNode === 'Q1_02' && this.barriers.length > 0) {
      const b = this.barriers[0];
      const p = this.projectToScreen(_v3.copy(b.pos).add(new THREE.Vector3(0, 2.25, 0)));
      if (p.visible) {
        labels.push({
          id: 'hint_barrier_j',
          kind: 'hint',
          text: '[J] 敲碎梦境泡泡',
          x: p.x,
          y: p.y,
          opacity: 1,
          highlight: true,
        });
      }
    }

    // 6. Resonance Crystal "[J] 敲响共鸣水晶" hint during Cloud Whale fight
    const whale = this.enemies.find((e) => e.type === 'boss_whale' && e.state !== 'soothed');
    if (whale && this.crystals.length > 0) {
      for (const c of this.crystals) {
        if (c.cooldown > 0) continue;
        const p = this.projectToScreen(_v3.copy(c.pos).add(new THREE.Vector3(0, 2.8, 0)));
        if (p.visible) {
          labels.push({
            id: `hint_${c.id}`,
            kind: 'hint',
            text: '[J] 敲响水晶 ♪',
            x: p.x,
            y: p.y,
            opacity: 0.95,
          });
        }
      }
    }

    // 7. Bounce Mushroom shortcut label
    if (this.bounceMushroom && this.bounceMushroom.active) {
      const p = this.projectToScreen(_v3.copy(this.bounceMushroom.pos).add(new THREE.Vector3(0, 2.1, 0)));
      if (p.visible) {
        labels.push({
          id: 'hint_bounce',
          kind: 'hint',
          text: '踩上弹跳蘑菇飞回广场 ↑',
          x: p.x,
          y: p.y,
          opacity: 0.92,
        });
      }
    }

    return labels;
  }

  private buildHudSnapshot(): HudSnapshot {
    const stats = this.getPlayerStats();
    const activeBoss = this.enemies.find((e) => e.isBoss && e.state !== 'soothed') ?? null;
    let bossInfo: BossHudInfo | null = null;
    if (activeBoss) {
      if (activeBoss.variant) {
        const cm = CHROMATIC_BOSS_META[activeBoss.variant];
        bossInfo = {
          name: cm.name,
          subtitle: this.workshopState.active
            ? `星糖工坊 Boss Rush · 第 ${this.workshopState.bossRushStage}/3 战`
            : `梦境塔第 ${this.towerState.floor} 层 · ${cm.subtitle}`,
          hp: activeBoss.hp,
          maxHp: activeBoss.maxHp,
          phase: activeBoss.phase,
          maxPhase: activeBoss.maxPhase,
          stagger: activeBoss.stagger,
          maxStagger: activeBoss.maxStagger,
          stunned: activeBoss.stunTimer > 0,
          charging: activeBoss.isChargingUlt,
          invincible: activeBoss.invincible,
          iceArmor: activeBoss.iceArmor,
        };
      } else {
        const meta: Record<string, { name: string; sub: string; soothe?: boolean }> = {
          boss_jelly: { name: '打嗝的巨型果冻怪', sub: '苏打草甸 · 小头目' },
          boss_bear: { name: '打呼噜的巨型松果熊', sub: '薄荷迷雾林 · 区域守护者' },
          boss_whale: { name: '失眠云朵鲸', sub: '糖霜钟楼 · 敲响共鸣水晶安抚它', soothe: true },
          boss_crab: { name: '甜筒寄居蟹王', sub: '焦糖沙漏湾 · 引诱缩壳冲锋撞击礁石破防' },
          boss_penguin: { name: '贪睡雪球大企鹅', sub: '草莓雪顶山 · 引近火盆或蓄力重击融化冰甲' },
          boss_knight: { name: '过载发条骑士', sub: '可可齿轮地宫 · 小心三连冲刺与双残影' },
          boss_owl: { name: '梦境编织者·星光猫头鹰', sub: '彩虹星糖圣殿 · 最终守关首领', soothe: true },
        };
        const m = meta[activeBoss.type] ?? { name: '梦境首领', sub: '' };
        bossInfo = {
          name: m.name,
          subtitle: m.sub,
          hp: activeBoss.hp,
          maxHp: activeBoss.maxHp,
          phase: activeBoss.phase,
          maxPhase: activeBoss.maxPhase,
          isSoothingMode: m.soothe,
          stagger: activeBoss.stagger,
          maxStagger: activeBoss.maxStagger,
          stunned: activeBoss.stunTimer > 0,
          charging: activeBoss.isChargingUlt,
          invincible: activeBoss.invincible,
          iceArmor: activeBoss.iceArmor,
        };
      }
    }

    // Build compact world-projected overhead HP/Stagger/Shield bars for Ch4+ elites & functional mobs
    const enemyBars: EnemyBarOverlay[] = [];
    if (this.screen === 'playing') {
      for (const e of this.enemies) {
        if (e.isBoss || e.state === 'soothed') continue;
        if (e.maxStagger <= 0 && e.shieldHp <= 0 && !e.isElite) continue;
        const p = this.projectToScreen(_v3.set(e.pos.x, e.pos.y + 2.35, e.pos.z));
        if (!p.visible) continue;
        enemyBars.push({
          id: e.id,
          x: p.x,
          y: p.y,
          hpRatio: Math.max(0, e.hp / Math.max(1, e.maxHp)),
          staggerRatio: e.maxStagger > 0 ? Math.max(0, e.stagger / e.maxStagger) : undefined,
          shieldRatio: e.maxShieldHp > 0 ? Math.max(0, e.shieldHp / e.maxShieldHp) : undefined,
          stunned: e.stunTimer > 0,
          charging: e.isChargingUlt,
          isElite: Boolean(e.isElite),
        });
      }
    }

    const nearest = !this.activeDialogue ? this.getNearestInteractable() : null;
    const unlockedChapters: ChapterId[] = ['meadow'];
    if (this.save.gearShardsInstalled >= 1 || this.save.devUnlockAll) unlockedChapters.push('forest');
    if (this.save.gearShardsInstalled >= 2 || this.save.devUnlockAll) unlockedChapters.push('clocktower');
    if (this.save.towerBestFloor >= 15 || this.save.workshopUnlocked || this.save.devUnlockAll) {
      unlockedChapters.push('workshop');
    }

    const qText = QUEST_TEXT[this.save.questNode];
    const dashCdMax = this.save.dashUpgraded ? 0.65 : 1.0;
    const maxDashCharges = this.save.unlockedSkills.includes('double_dash') ? 2 : 1;
    const skill1CdMax = Math.max(1.1, 4.2 * Math.pow(0.75, this.getBlessingCount('ww_cdr')));

    let promptLabel: string | null = null;
    if (nearest) {
      if (nearest.kind === 'npc') promptLabel = `与${nearest.npc.name}对话`;
      else if (nearest.kind === 'portal') promptLabel = nearest.portal.label;
      else if (nearest.kind === 'gacha') promptLabel = '扭蛋机 (100星糖)';
      else if (nearest.kind === 'jukebox') promptLabel = '八音盒点歌台';
    }

    let activeStageHud: ActiveStageHudState | null = null;
    if (this.stageRuntime) {
      const cfg = this.stageRuntime.config;
      const tideCountdown = Math.max(0, Math.ceil(15 - (this.stageRuntime.tidePhase % 15)));
      activeStageHud = {
        stageId: cfg.id,
        chapter: cfg.chapter,
        title: cfg.title,
        theme: cfg.theme,
        waveIndex: this.stageRuntime.waveIndex,
        totalWaves: cfg.waves.length + (cfg.bossId ? 1 : 0),
        elapsedSeconds: Math.floor(this.stageRuntime.elapsed),
        maxSeconds: cfg.starConditions.maxSeconds,
        mechanics: [...cfg.mechanics],
        tideHigh: this.stageRuntime.tideHigh,
        tideCountdown,
        auroraMode: this.stageRuntime.auroraMode === 'none' ? 'normal' : this.stageRuntime.auroraMode,
      };
    }

    const activeThemeMeta = this.stageRuntime ? getChapterThemeMeta(this.stageRuntime.config.theme) : null;
    const activeThemeName = activeThemeMeta ? activeThemeMeta.name : CHAPTER_INFO[this.save.chapter].name;

    return {
      screen: this.screen,
      chapter: this.save.chapter,
      chapterName: activeThemeName,
      questNode: this.save.questNode,
      questTitle: this.stageRuntime ? `${this.stageRuntime.config.id} · ${this.stageRuntime.config.title}` : qText.title,
      questObjective: this.stageRuntime
        ? activeThemeMeta?.subtitle ?? this.stageRuntime.config.title
        : qText.objective,
      level: this.save.level,
      exp: this.save.exp,
      expToNext: expRequiredForLevel(this.save.level),
      hp: Math.round(this.save.hp),
      maxHp: stats.maxHp,
      atk: stats.atk,
      starSugar: this.save.starSugar,
      stardustCrystals: this.save.stardustCrystals,
      gearShardsInstalled: this.save.gearShardsInstalled,
      gearShardsHeld: [...this.save.gearShardsHeld],
      equippedWeapon: this.save.equippedWeapon,
      unlockedWeapons: [...this.save.unlockedWeapons],
      awakenedWeapons: [...this.save.awakenedWeapons],
      equippedWeaponSkin: this.save.equippedWeaponSkin,
      unlockedWeaponSkins: [...this.save.unlockedWeaponSkins],
      equippedHat: this.save.equippedHat,
      unlockedHats: [...this.save.unlockedHats],
      equippedTrail: this.save.equippedTrail,
      unlockedTrails: [...this.save.unlockedTrails],
      gachaFigurines: [...this.save.gachaFigurines],
      unlockedBadges: [...this.save.unlockedBadges],
      equippedBadges: [...this.save.equippedBadges],
      plazaDecor: { ...this.save.plazaDecor },
      unlockedDecorKeys: [...this.save.unlockedDecorKeys],
      jukeboxTrack: this.save.jukeboxTrack,
      dashUpgraded: this.save.dashUpgraded,
      skill1Unlocked: this.save.level >= 2,
      skill2Unlocked: this.save.level >= 4,
      skill1Highlight: this.save.questNode === 'Q1_05',
      comboStep: this.comboStep,
      dashCooldownRatio: this.dashCharges > 0 ? 0 : Math.min(1, this.dashRechargeTimer / dashCdMax),
      dashCharges: this.dashCharges,
      maxDashCharges,
      chargeRatio: this.attackKeyHeld && this.save.unlockedSkills.includes('charged_heavy')
        ? Math.min(1, this.attackHoldTime / 0.55)
        : 0,
      coldMeter: Math.round(this.coldMeter),
      isChilled: this.isChilled,
      skill1CooldownRatio: Math.min(1, this.skill1Cooldown / skill1CdMax),
      skill2CooldownRatio: Math.min(1, this.skill2Cooldown / 7.5),
      boss: bossInfo,
      enemyBars,
      dialogue: this.activeDialogue ? { lines: this.activeDialogue.lines, index: this.activeDialogue.index } : null,
      activePrompt: promptLabel ? { key: 'E', label: promptLabel } : null,
      bannerToast: this.bannerToast
        ? { text: this.bannerToast.text, subtext: this.bannerToast.subtext, accent: this.bannerToast.accent }
        : null,
      slowMoBanner: this.slowMoBanner,
      discoveredEnemies: [...this.save.discoveredEnemies],
      defeatedCounts: { ...this.save.defeatedCounts },
      endlessActive: this.endlessActive,
      endlessWave: this.endlessWave,
      endlessBestWave: this.save.endlessBestWave,
      towerBestFloor: this.save.towerBestFloor,
      totalPlaySeconds: Math.floor(this.save.totalPlaySeconds),
      tower: {
        ...this.towerState,
        blessings: { ...this.towerState.blessings },
        pendingBlessingChoices: [...this.towerState.pendingBlessingChoices],
      },
      workshop: { ...this.workshopState },
      workshopUnlocked: this.save.towerBestFloor >= 15 || this.save.workshopUnlocked || this.save.devUnlockAll,
      workshopCleared: this.save.workshopCleared,
      devUnlockAll: this.save.devUnlockAll,
      muted: this.save.muted,
      canSwitchChapters: unlockedChapters.length > 1,
      unlockedChapters,
      unlockedStage: this.save.unlockedStage,
      stageStars: { ...this.save.stageStars },
      unlockedSkills: [...this.save.unlockedSkills],
      activeStage: activeStageHud,
      stageClearSummary: this.stageClearSummary ? { ...this.stageClearSummary } : null,
      projectedLabels: this.buildProjectedLabels(),
      hasSaveData: this.hasExistingSave(),
    };
  }

  private emitHud() {
    this.callbacks.onHudUpdate(this.buildHudSnapshot());
  }

  // ==================== LOOP & SOFTWARE WEBGL PACING ====================

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = Math.max(0.001, (now - this.lastTime) / 1000);
    this.lastTime = now;

    this.updateSimulation(rawDt);
    this.renderer.render(this.scene, this.camera);

    this.hudSyncTimer += rawDt;
    if (this.hudSyncTimer >= 0.05) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  // ==================== INPUT LISTENERS ====================

  private onKeyDown = (e: KeyboardEvent) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    this.sound.unlock();

    if (this.screen === 'title') {
      if (e.code === 'Enter' || e.code === 'Space') {
        this.startGame(this.hasExistingSave());
      }
      return;
    }

    if (e.code === 'Escape') {
      if (this.screen === 'playing') this.setPaused(true);
      else if (this.screen === 'paused') this.setPaused(false);
      return;
    }

    if (this.screen !== 'playing') return;

    if (this.activeDialogue) {
      if (!e.repeat && (e.code === 'KeyE' || e.code === 'KeyJ' || e.code === 'Space' || e.code === 'Enter')) {
        this.advanceDialogue();
      }
      return;
    }

    this.heldKeys.add(e.code);
    if (!e.repeat) {
      if (e.code === 'KeyJ') {
        if (this.save.unlockedSkills.includes('charged_heavy')) {
          this.setAttackHolding(true);
        } else {
          this.bufferedAttack = 0.16;
        }
      } else if (e.code === 'KeyK') this.bufferedDash = 0.16;
      else if (e.code === 'KeyL') this.tryWhirlwindSlash();
      else if (e.code === 'KeyU' || e.code === 'Space') this.tryStarlightCall();
      else if (e.code === 'KeyE') this.tryInteract();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
    if (e.code === 'KeyJ' && this.attackKeyHeld) {
      this.setAttackHolding(false);
    }
  };

  private onWindowBlur = () => {
    this.heldKeys.clear();
    this.virtualMove.set(0, 0);
    this.attackKeyHeld = false;
    this.attackHoldTime = 0;
  };

  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const pr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(pr);
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.sound.dispose();
    this.mats.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

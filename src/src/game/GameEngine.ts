import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import { buildChapterMap, BuiltChapterMap } from './maps';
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
import { CHAPTER_INFO, computePlayerStats, DIALOGUES, expRequiredForLevel, HATS, QUEST_TEXT, WEAPONS } from './storyData';
import {
  BossHudInfo,
  ChapterId,
  DialogueLine,
  EmoteType,
  EnemyType,
  GameScreen,
  HatId,
  HudSnapshot,
  NpcId,
  ProjectedLabel,
  QuestNodeId,
  SaveData,
  WeaponId,
} from './types';

const SAVE_KEY = 'star_sugar_tale_save_v1';

// Pre-allocated math helpers outside the render loop (zero GC churn)
const _v3 = new THREE.Vector3();
const _v3b = new THREE.Vector3();
const _proj = new THREE.Vector3();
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
  zoneTag?: string;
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
  onOpenModal: (modal: 'forge' | 'wardrobe' | 'victory') => void;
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

  // Combo & Skills
  private comboStep = 0;
  private comboWindowTimer = 0;
  private attackAnimTimer = 0;
  private attackCooldown = 0;
  private dashTimer = 0;
  private dashCooldown = 0;
  private dashDir = new THREE.Vector3(0, 0, 1);
  private skill1Timer = 0;
  private skill1Cooldown = 0;
  private skill2Cooldown = 0;
  private skill1HitTick = 0;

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

    // 2. Renderer setup
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // 3. Scene & Studio RoomEnvironment (soft calibrated reflection for brass/glass)
    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;
    pmrem.dispose();

    // 4. Camera (Isometric 45 deg perspective diorama)
    const aspect = (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(40, aspect, 0.5, 220);

    // 5. Warm Golden-Hour Sunlight + Cozy Meadow GI Bounce Rig
    this.hemiLight = new THREE.HemisphereLight(0xfff4d6, 0x739e52, 0.92);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffe1a8, 1.85);
    this.keyLight.position.set(18, 22, 11);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 76;
    const d = 22;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.025;
    this.keyLight.shadow.radius = 3.2;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0xffd6b0, 0.52);
    this.rimLight.position.set(-15, 11, -14);
    this.scene.add(this.rimLight);

    // 6. Materials, Maps & Player Rig
    this.mats = createMaterialLibrary(this.renderer.capabilities.getMaxAnisotropy());
    this.mapGroup = new THREE.Group();
    this.dynamicGroup = new THREE.Group();
    this.scene.add(this.mapGroup);
    this.scene.add(this.dynamicGroup);

    this.playerRig = createPlayerRig(this.mats);
    this.scene.add(this.playerRig.root);

    // Soft golden level-up light pillar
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
    this.scene.add(this.levelPillarMesh);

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
      gearShardsHeld: [],
      gearShardsInstalled: 0,
      equippedWeapon: 'none',
      unlockedWeapons: ['none'],
      equippedHat: 'none',
      unlockedHats: ['none'],
      dashUpgraded: false,
      discoveredEnemies: [],
      defeatedCounts: {},
      endlessBestWave: 0,
      muted: false,
    };
  }

  private loadSave(): SaveData | null {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as SaveData;
      if (parsed && parsed.version === 1) return parsed;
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
    this.playerRig.setWeapon(this.save.equippedWeapon);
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
    this.save.chapter = ch;
    this.loadChapter(ch, true);
    this.persistSave();
    this.emitHud();
  }

  public startEndlessMode() {
    this.sound.unlock();
    this.screen = 'playing';
    this.endlessActive = true;
    this.endlessWave = 1;
    this.endlessSpawnTimer = 1.0;
    this.save.chapter = 'clocktower';
    this.loadChapter('clocktower', true);
    this.playerPos.set(0, 0.12, 4);
    const stats = computePlayerStats(this.save.level, this.save.equippedWeapon, this.save.equippedHat);
    this.save.hp = stats.maxHp;
    this.showBanner('无尽梦境派对 · 第 1 波', '尽情收集星糖与全怪物图鉴吧！', '#b894ff', 3.2);
    this.sound.setMusicState('boss', 3);
    this.spawnEndlessWave(1);
    this.emitHud();
  }

  public closeVictoryAndContinue() {
    this.screen = 'playing';
    this.emitHud();
  }

  // ==================== CHAPTER LOADING & ENTITY SPAWNING ====================

  private clearDynamicEntities() {
    this.dynamicGroup.clear();
    this.npcs = [];
    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.barriers = [];
    this.crystals = [];
    this.bounceMushroom = null;
    this.floatingTexts = [];
    this.meadowWaveSpawned = false;
    this.slopeWaveSpawned = false;
    this.jellyBossTriggered = false;
    this.bearBossTriggered = false;
    this.whaleBossTriggered = false;
    this.blacksmithFightCleared = false;
  }

  private loadChapter(chapter: ChapterId, showChapterBanner: boolean) {
    this.clearDynamicEntities();
    this.mapGroup.clear();

    const info = CHAPTER_INFO[chapter];
    // Per-chapter diorama lighting, sky backdrop, and atmospheric fog
    if (chapter === 'meadow') {
      this.scene.background = new THREE.Color(info.skyColor);
      this.scene.fog = new THREE.Fog(info.fogColor, 72, 185);
      this.keyLight.color.setHex(0xffe1a8);
      this.keyLight.intensity = 1.85;
      this.hemiLight.color.setHex(0xfff4d6);
      this.hemiLight.groundColor.setHex(0x739e52);
      this.hemiLight.intensity = 0.92;
      this.rimLight.color.setHex(0xffd6b0);
      this.rimLight.intensity = 0.52;
      this.scene.environmentIntensity = 0.55;
    } else if (chapter === 'forest') {
      this.scene.background = new THREE.Color(0xd9f0ea);
      this.scene.fog = new THREE.FogExp2(0xd9f0ea, 0.018);
      this.keyLight.color.setHex(0xf2f0d4);
      this.keyLight.intensity = 1.32;
      this.hemiLight.color.setHex(0xdaf7ef);
      this.hemiLight.groundColor.setHex(0x4b7868);
      this.hemiLight.intensity = 0.88;
      this.rimLight.color.setHex(0xa8e0d2);
      this.rimLight.intensity = 0.45;
      this.scene.environmentIntensity = 0.48;
    } else {
      // Chapter 3: Twilight lavender-to-starry-blue sky + moonlit blue-violet key + warm gold center
      this.scene.background = this.mats.twilightSkyTex;
      this.scene.fog = new THREE.FogExp2(0x3a2e63, 0.008);
      this.keyLight.color.setHex(0xb8c6ff);
      this.keyLight.intensity = 1.35;
      this.hemiLight.color.setHex(0xb8c6ff);
      this.hemiLight.groundColor.setHex(0x4e3c72);
      this.hemiLight.intensity = 0.78;
      this.rimLight.color.setHex(0xffd27d);
      this.rimLight.intensity = 0.58;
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
    } else if (chapter === 'clocktower') {
      this.spawnNpc('tailor', '裁缝小兔', -4.2, 16.5, 0.7);
      // Spawn 3 Resonance Crystals around the clock dial for Cloud Whale encounter
      if (!this.endlessActive && this.save.gearShardsInstalled < 3 && !this.save.gearShardsHeld.includes(3)) {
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
    for (const p of this.currentMap.portals) {
      if (p.id === 'to_forest' && p.fogWall) {
        p.fogWall.visible = this.save.gearShardsInstalled < 1;
      }
      if (p.id === 'to_clocktower' && p.fogWall) {
        p.fogWall.visible = this.save.gearShardsInstalled < 2;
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

  private spawnEnemy(type: EnemyType, x: number, z: number, zoneTag?: string): EnemyEntity {
    const mesh = createEnemyModel(type, this.mats);
    const y = this.currentMap.groundHeightAt(x, z) + 0.08;
    mesh.position.set(x, y, z);
    this.dynamicGroup.add(mesh);

    // Discover in Bestiary
    if (!this.save.discoveredEnemies.includes(type)) {
      this.save.discoveredEnemies.push(type);
    }

    const telegraphMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 2.2, 24),
      new THREE.MeshBasicMaterial({
        color: type === 'boss_whale' ? 0xb59cff : 0xff7aa8,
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
      boss_jelly: { hp: 220, atk: 12, r: 1.75, exp: 120, sugar: 35, boss: true, phases: 1 },
      boss_bear: { hp: 390, atk: 16, r: 1.95, exp: 180, sugar: 50, boss: true, phases: 2 },
      boss_whale: { hp: 480, atk: 14, r: 2.3, exp: 240, sugar: 75, boss: true, phases: 3 },
    };
    const c = cfg[type];
    const waveScale = this.endlessActive ? 1 + (this.endlessWave - 1) * 0.22 : 1;

    const e: EnemyEntity = {
      id: `en_${this.nextId++}`,
      type,
      mesh,
      pos: new THREE.Vector3(x, y, z),
      vel: new THREE.Vector3(),
      homePos: new THREE.Vector3(x, y, z),
      hp: Math.round(c.hp * waveScale),
      maxHp: Math.round(c.hp * waveScale),
      radius: c.r,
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
      zoneTag,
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

  private getNearestInteractable(): { kind: 'npc'; npc: NpcEntity } | { kind: 'portal'; portal: BuiltChapterMap['portals'][number] } | null {
    for (const npc of this.npcs) {
      if (npc.pos.distanceTo(this.playerPos) < 2.9) {
        return { kind: 'npc', npc };
      }
    }
    for (const portal of this.currentMap.portals) {
      if (Math.hypot(portal.x - this.playerPos.x, portal.z - this.playerPos.z) < 2.9) {
        if (portal.id === 'to_forest' && this.save.gearShardsInstalled < 1) continue;
        if (portal.id === 'to_clocktower' && this.save.gearShardsInstalled < 2) continue;
        return { kind: 'portal', portal };
      }
    }
    return null;
  }

  private tryInteract() {
    const target = this.getNearestInteractable();
    if (!target) return;

    if (target.kind === 'portal') {
      this.sound.playBounce();
      this.travelToChapter(target.portal.targetChapter);
      return;
    }

    const npc = target.npc;
    if (npc.id === 'bobo') {
      this.handleBoboInteraction();
    } else if (npc.id === 'tuantuan') {
      this.startDialogue(DIALOGUES.tuantuan_heal, () => {
        const stats = computePlayerStats(this.save.level, this.save.equippedWeapon, this.save.equippedHat);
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

    const stats = computePlayerStats(this.save.level, this.save.equippedWeapon, this.save.equippedHat);

    // 3-hit combo progression
    if (this.comboWindowTimer > 0 && this.comboStep < 3) {
      this.comboStep++;
    } else {
      this.comboStep = 1;
    }
    this.comboWindowTimer = 0.72;
    this.attackCooldown = this.comboStep === 3 ? 0.42 : 0.24;
    this.attackAnimTimer = this.comboStep === 3 ? 0.34 : 0.22;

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
    const dmg = Math.round(stats.atk * dmgMult);
    const isHeavy = this.comboStep === 3;

    this.applyMeleeHit(range, dmg, isHeavy, false);
  }

  private applyMeleeHit(range: number, damage: number, heavy: boolean, is360: boolean) {
    let landedHit = false;
    const fwdX = Math.sin(this.playerFacing);
    const fwdZ = Math.cos(this.playerFacing);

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

    // 2. Resonance Crystals (Chapter 3 Cloud Whale Soothing!)
    for (const c of this.crystals) {
      if (c.cooldown > 0) continue;
      if (c.pos.distanceTo(this.playerPos) <= range + 1.0) {
        c.cooldown = 3.2;
        c.hitFlash = 0.45;
        landedHit = true;
        this.sound.playGearChime();
        this.spawnParticles(c.pos, 22, 0x88f2ff, 6.2, 1.25);
        this.addFloatingText('♪ 共鸣安抚！', c.pos, '#5ce1ff', 'pickup', 1.25);
        // Send soothing resonance wave to Cloud Whale!
        const whale = this.enemies.find((e) => e.type === 'boss_whale' && e.state !== 'soothed');
        if (whale) {
          this.damageEnemy(whale, Math.round(whale.maxHp * 0.17), true, '♪ 共鸣 +安抚');
        }
      }
    }

    // 3. Enemies
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.state === 'soothed') continue;
      const dx = e.pos.x - this.playerPos.x;
      const dz = e.pos.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > range + e.radius) continue;

      if (!is360 && dist > 0.35) {
        const dot = (dx * fwdX + dz * fwdZ) / dist;
        if (dot < -0.15) continue; // generous ~200 deg front arc
      }

      landedHit = true;
      // Shell Bug guarding reduces damage and triggers counter bounce
      const finalDmg = e.state === 'guard' ? Math.max(3, Math.round(damage * 0.35)) : damage;
      this.damageEnemy(e, finalDmg, heavy);

      // Q1_03 first hit combo prompt
      if (this.save.questNode === 'Q1_03' && !this.firstComboHintShown) {
        this.firstComboHintShown = true;
        this.showBanner('连续按 J 触发三段重击！', '第三段重击范围更大、伤害更高', '#ffd166', 2.6);
      }
    }

    if (landedHit && heavy) {
      this.hitstopTimer = 0.05; // crisp 50ms hitstop from design spec!
      this.shakeStrength = Math.max(this.shakeStrength, 0.32);
    } else if (landedHit) {
      this.shakeStrength = Math.max(this.shakeStrength, 0.12);
    }
  }

  private damageEnemy(e: EnemyEntity, dmg: number, heavy: boolean, customLabel?: string) {
    e.hp = Math.max(0, e.hp - dmg);
    e.hitFlash = 0.16;
    e.squash = heavy ? 0.52 : 0.32;
    this.sound.playHit(heavy, e.type);

    // Knockback away from player
    if (!e.isBoss) {
      const kb = heavy ? 6.5 : 3.2;
      const ang = Math.atan2(e.pos.x - this.playerPos.x, e.pos.z - this.playerPos.z);
      e.vel.x += Math.sin(ang) * kb;
      e.vel.z += Math.cos(ang) * kb;
    }

    this.spawnParticles(e.pos, heavy ? 14 : 7, heavy ? 0xffe27a : 0xff9ebc, heavy ? 5.6 : 3.8, heavy ? 1.15 : 0.85);
    this.addFloatingText(customLabel ?? `${dmg}`, e.pos, heavy ? '#ffbe2e' : '#ffffff', 'damage', heavy ? 1.28 : 1.0);

    // Boss phase transitions
    if (e.type === 'boss_bear' && e.phase === 1 && e.hp <= e.maxHp * 0.5 && e.hp > 0) {
      e.phase = 2;
      this.showBanner('松果熊翻身打了个大呼噜！', '进入第二阶段 · 注意躲避呼噜震荡波', '#f4a261', 2.8);
      this.shakeStrength = 0.45;
    } else if (e.type === 'boss_whale' && e.hp > 0) {
      const nextPhase = e.hp <= e.maxHp * 0.34 ? 3 : e.hp <= e.maxHp * 0.67 ? 2 : 1;
      if (nextPhase > e.phase) {
        e.phase = nextPhase;
        this.showBanner(`云朵鲸情绪逐渐平复 · 第 ${nextPhase} 乐章`, '继续敲响共鸣水晶奏出摇篮曲！', '#a5b4fc', 2.8);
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

    // Drop magnetized Star Sugar candies
    const sugarDrops = e.isBoss ? 7 : 2;
    for (let s = 0; s < sugarDrops; s++) {
      this.spawnPickup('sugar', e.pos);
    }
    if (!e.isBoss && Math.random() < 0.25) {
      this.spawnPickup('heart', e.pos);
    }

    // Special Boss outcomes (healing/soothing story!)
    if (e.type === 'boss_jelly' && !this.endlessActive) {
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
      this.dynamicGroup.remove(e.telegraphMesh);
      this.projectiles = this.projectiles.filter((p) => {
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
        // Ensure player reaches Lv.2 (100 EXP) right after slope as designed in Q1_05!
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

  private gainExp(amount: number) {
    if (this.save.level >= 15) return;
    this.save.exp += amount;
    let leveled = false;
    while (this.save.level < 15 && this.save.exp >= expRequiredForLevel(this.save.level)) {
      this.save.exp -= expRequiredForLevel(this.save.level);
      this.save.level++;
      leveled = true;
    }

    if (leveled) {
      const stats = computePlayerStats(this.save.level, this.save.equippedWeapon, this.save.equippedHat);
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
    this.dashCooldown = cd;
    this.dashTimer = 0.24;
    this.playerInvulnTimer = 0.34;
    this.playerSquash = -0.35; // stretch forward!

    // Compute dash direction from held input or facing
    const inp = this.getMoveInputVector();
    if (inp.lengthSq() > 0.01) {
      this.dashDir.copy(inp).normalize();
      this.playerFacing = Math.atan2(this.dashDir.x, this.dashDir.z);
    } else {
      this.dashDir.set(Math.sin(this.playerFacing), 0, Math.cos(this.playerFacing));
    }

    this.sound.playDash();
    this.spawnParticles(this.playerPos, 10, this.save.dashUpgraded ? 0x80f0d4 : 0x99e2ff, 3.6, 0.85);

    // End Q1_04 slow-mo right away with rewarding feedback when player presses K!
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = 0;
      this.slowMoScale = 1.0;
      this.slowMoBanner = null;
      this.addFloatingText('丝滑冲刺！', this.playerPos, '#7dd3fc', 'pickup', 1.25);
    }
  }

  private tryWhirlwindSlash() {
    if (this.save.level < 2 || this.skill1Cooldown > 0) return;
    this.skill1Cooldown = 4.2;
    this.skill1Timer = 0.55;
    this.skill1HitTick = 0;
    this.sound.playWhirlwind();
    this.spawnParticles(this.playerPos, 20, 0xff94c2, 5.8, 1.15);

    // Clear Q1_05 tutorial prompt and advance to Q1_06!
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
    const stats = computePlayerStats(this.save.level, this.save.equippedWeapon, this.save.equippedHat);
    const dmg = Math.round(stats.atk * 2.35);

    // Drop 5 starlight bursts on enemies or around player
    const targets: THREE.Vector3[] = [];
    for (const e of this.enemies) {
      if (e.state !== 'soothed' && e.pos.distanceTo(this.playerPos) < 12) {
        targets.push(e.pos.clone());
      }
    }
    while (targets.length < 5) {
      const a = (targets.length / 5) * Math.PI * 2;
      targets.push(this.playerPos.clone().add(new THREE.Vector3(Math.cos(a) * 3.6, 0, Math.sin(a) * 3.6)));
    }

    targets.slice(0, 5).forEach((tPos) => {
      this.spawnParticles(tPos, 16, 0xffe478, 6.2, 1.3);
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e.state !== 'soothed' && e.pos.distanceTo(tPos) < 2.8 + e.radius) {
          this.damageEnemy(e, dmg, true, `★ ${dmg}`);
        }
      }
      for (const c of this.crystals) {
        if (c.cooldown <= 0 && c.pos.distanceTo(tPos) < 2.8) {
          c.cooldown = 3.2;
          c.hitFlash = 0.45;
          const whale = this.enemies.find((e) => e.type === 'boss_whale' && e.state !== 'soothed');
          if (whale) this.damageEnemy(whale, Math.round(whale.maxHp * 0.17), true, '♪ 星光共鸣');
        }
      }
    });
    this.emitHud();
  }

  private hurtPlayer(damage: number, sourcePos: THREE.Vector3) {
    if (this.playerInvulnTimer > 0 || this.bounceFlight.active) return;
    this.save.hp = Math.max(0, this.save.hp - damage);
    this.playerInvulnTimer = 0.9;
    this.playerSquash = 0.4;
    this.shakeStrength = 0.28;
    this.sound.playPlayerHurt();
    this.addFloatingText(`-${damage}`, this.playerPos, '#ff6b8b', 'damage', 1.1);
    this.spawnParticles(this.playerPos, 10, 0xff7ca8, 4, 0.9);

    const ang = Math.atan2(this.playerPos.x - sourcePos.x, this.playerPos.z - sourcePos.z);
    this.tryMovePlayer(Math.sin(ang) * 0.85, Math.cos(ang) * 0.85);

    if (this.save.hp <= 0) {
      // Gentle cozy recovery (zero harsh game over wall)
      const stats = computePlayerStats(this.save.level, this.save.equippedWeapon, this.save.equippedHat);
      this.save.hp = stats.maxHp;
      if (this.endlessActive) {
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
          const cycle = ((this.elapsed * 0.72 + p.phase) % 6.4) - 3.2;
          const sway = Math.sin(this.elapsed * 1.8 + p.phase) * 0.26;
          p.mesh.position.x = p.baseX + cycle * 0.22 + sway;
          p.mesh.position.z = p.baseZ + cycle * 0.97;
          p.mesh.rotation.y = this.elapsed * 0.9 + p.phase;
        }
      }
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
      this.levelPillarMesh.position.set(this.playerPos.x, 7, this.playerPos.z);
      const pm = this.levelPillarMesh.material as THREE.MeshBasicMaterial;
      pm.opacity = Math.max(0, (this.levelPillarTimer / 1.4) * 0.55);
      this.levelPillarMesh.scale.setScalar(1 + (1.4 - this.levelPillarTimer) * 0.45);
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

    let isMoving = false;
    if (!this.activeDialogue) {
      // Buffered inputs
      if (this.bufferedDash > 0 && this.dashCooldown <= 0) {
        this.bufferedDash = 0;
        this.performDash();
      } else if (this.bufferedAttack > 0 && this.attackCooldown <= 0 && this.dashTimer <= 0 && this.skill1Timer <= 0) {
        this.bufferedAttack = 0;
        this.performAttack();
      }

      // Movement & Dash
      const stats = computePlayerStats(this.save.level, this.save.equippedWeapon, this.save.equippedHat);
      if (this.dashTimer > 0) {
        this.dashTimer -= simDt;
        const dashSpd = this.save.dashUpgraded ? 21.5 : 18.0;
        this.tryMovePlayer(this.dashDir.x * dashSpd * simDt, this.dashDir.z * dashSpd * simDt);
        isMoving = true;
      } else {
        const moveVec = this.getMoveInputVector();
        if (moveVec.lengthSq() > 0.01) {
          isMoving = true;
          this.hasMovedWasd = true;
          const spd = this.skill1Timer > 0 ? stats.moveSpeed * 0.85 : stats.moveSpeed;
          this.tryMovePlayer(moveVec.x * spd * simDt, moveVec.z * spd * simDt);
          const targetFace = Math.atan2(moveVec.x, moveVec.z);
          let diff = targetFace - this.playerFacing;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.playerFacing += diff * Math.min(1, dt * 14);
        }
      }

      // Whirlwind active spin damage ticks
      if (this.skill1Timer > 0) {
        this.skill1Timer -= simDt;
        this.skill1HitTick -= simDt;
        this.playerRig.bodyGroup.rotation.y += simDt * 22;
        const wm = this.playerRig.whirlwindRing.material as THREE.MeshBasicMaterial;
        wm.opacity = Math.min(0.85, this.skill1Timer * 2.2);
        this.playerRig.whirlwindRing.rotation.z += simDt * 12;
        if (this.skill1HitTick <= 0) {
          this.skill1HitTick = 0.17;
          const dmg = Math.round(stats.atk * 0.95);
          this.applyMeleeHit(3.6, dmg, true, true);
        }
      } else {
        this.playerRig.bodyGroup.rotation.y = THREE.MathUtils.damp(this.playerRig.bodyGroup.rotation.y, 0, 12, dt);
        (this.playerRig.whirlwindRing.material as THREE.MeshBasicMaterial).opacity = 0;
      }

      // Check triggers & Bounce Mushroom
      this.checkZoneTriggers();
    }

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

      // Animate decorative sub-parts
      const wingL = e.mesh.getObjectByName('wingL');
      const wingR = e.mesh.getObjectByName('wingR');
      if (wingL && wingR) {
        const flap = Math.sin(this.elapsed * 16) * 0.55;
        wingL.rotation.z = 0.25 + flap;
        wingR.rotation.z = -0.25 - flap;
      }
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

      if (this.activeDialogue) {
        e.mesh.position.copy(e.pos);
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

      if (e.type === 'slime') {
        // Hoppy melee chase
        if (dist < 13 && dist > 1.3) {
          e.facing = angToPlayer;
          const hop = Math.abs(Math.sin(this.elapsed * 5.2 + e.homePos.x));
          const spd = 2.6 + hop * 1.4;
          e.pos.x += Math.sin(e.facing) * spd * dt;
          e.pos.z += Math.cos(e.facing) * spd * dt;
          e.mesh.position.y = e.pos.y + hop * 0.45;
        }
        if (dist < e.radius + 0.85 && e.attackCooldown <= 0) {
          e.attackCooldown = 1.4;
          e.squash = 0.4;
          this.hurtPlayer(e.atk, e.pos);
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
        // Giant Hiccuping Jelly: bounces toward player + hiccups 5-way slow rainbow bubbles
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
            // Radial hiccup bubbles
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
        // Giant Snoring Pinecone Bear (2 phases)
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
        // Insomniac Cloud Whale: glides gracefully in figure-8 above center + 3-phase musical note bullet-hell!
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
      }

      e.pos.y = this.currentMap.groundHeightAt(e.pos.x, e.pos.z) + 0.08;
      e.mesh.position.x = e.pos.x;
      e.mesh.position.z = e.pos.z;
      if (e.type !== 'slime') {
        e.mesh.position.y = e.pos.y + (e.type === 'boss_whale' ? Math.sin(this.elapsed * 1.8) * 0.35 : 0);
      }
      e.mesh.rotation.y = THREE.MathUtils.damp(e.mesh.rotation.y, e.facing, 8, dt);
    }
  }

  private spawnEnemyProjectile(
    origin: THREE.Vector3,
    angle: number,
    speed: number,
    damage: number,
    color: number,
    radius = 0.45,
    isSlowMoTutorial = false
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
      life: 4.0,
      fromPlayer: false,
      isSlowMoTutorial,
    });
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);
      p.mesh.scale.setScalar(1 + Math.sin(this.elapsed * 10 + i) * 0.1);

      const distToPlayer = Math.hypot(p.pos.x - this.playerPos.x, p.pos.z - this.playerPos.z);
      if (!p.fromPlayer && distToPlayer < p.radius + 0.55) {
        if (this.playerInvulnTimer > 0 && this.dashTimer > 0) {
          // Stylish dash-through-bubble dodge!
          if (!p.dodged) {
            p.dodged = true;
            this.sound.playPickup();
            this.addFloatingText('完美穿弹！', this.playerPos, '#7df0d4', 'pickup', 1.2);
          }
        } else {
          this.hurtPlayer(p.damage, p.pos);
          this.dynamicGroup.remove(p.mesh);
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      if (p.life <= 0) {
        this.dynamicGroup.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updatePickups(dt: number) {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.age += dt;
      pk.mesh.rotation.y += dt * 3.2;

      // Bounce physics initially
      const groundY = this.currentMap.groundHeightAt(pk.pos.x, pk.pos.z) + 0.55;
      if (pk.pos.y > groundY || pk.vel.y > 0) {
        pk.vel.y -= 14 * dt;
        pk.pos.addScaledVector(pk.vel, dt);
        if (pk.pos.y <= groundY) {
          pk.pos.y = groundY;
          pk.vel.set(0, 0, 0);
        }
      }

      // Auto-magnetize Star Sugar & Hearts into player!
      const dist = pk.pos.distanceTo(this.playerPos);
      const magnetRadius = pk.kind === 'shard' ? 3.2 : 6.2;
      if (pk.age > 0.25 && dist < magnetRadius) {
        _v3b.copy(this.playerPos).add(new THREE.Vector3(0, 0.7, 0));
        pk.pos.lerp(_v3b, Math.min(1, dt * (pk.kind === 'shard' ? 7 : 11)));
      }
      pk.mesh.position.copy(pk.pos);

      if (dist < 1.15 && pk.age > 0.2) {
        this.dynamicGroup.remove(pk.mesh);
        this.pickups.splice(i, 1);
        if (pk.kind === 'sugar') {
          const val = 5;
          this.save.starSugar += val;
          this.sound.playPickup();
          this.addFloatingText(`+${val} 星糖`, this.playerPos, '#ffe066', 'pickup', 0.95);
        } else if (pk.kind === 'heart') {
          const stats = computePlayerStats(this.save.level, this.save.equippedWeapon, this.save.equippedHat);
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

    // Keep shadow camera centered around player for crisp shadows everywhere
    this.keyLight.position.set(this.cameraTarget.x + 14, this.cameraTarget.y + 24, this.cameraTarget.z + 12);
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

    // 4. Portal proximity [E] prompt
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
    if (whale) {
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
    const stats = computePlayerStats(this.save.level, this.save.equippedWeapon, this.save.equippedHat);
    const activeBoss = this.enemies.find((e) => e.isBoss && e.state !== 'soothed') ?? null;
    let bossInfo: BossHudInfo | null = null;
    if (activeBoss) {
      const meta: Record<string, { name: string; sub: string; soothe?: boolean }> = {
        boss_jelly: { name: '打嗝的巨型果冻怪', sub: '苏打草甸 · 小头目' },
        boss_bear: { name: '打呼噜的巨型松果熊', sub: '薄荷迷雾林 · 区域守护者' },
        boss_whale: { name: '失眠云朵鲸', sub: '糖霜钟楼 · 敲响共鸣水晶安抚它', soothe: true },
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
      };
    }

    const nearest = !this.activeDialogue ? this.getNearestInteractable() : null;
    const unlockedChapters: ChapterId[] = ['meadow'];
    if (this.save.gearShardsInstalled >= 1) unlockedChapters.push('forest');
    if (this.save.gearShardsInstalled >= 2) unlockedChapters.push('clocktower');

    const qText = QUEST_TEXT[this.save.questNode];
    const dashCdMax = this.save.dashUpgraded ? 0.65 : 1.0;

    return {
      screen: this.screen,
      chapter: this.save.chapter,
      chapterName: CHAPTER_INFO[this.save.chapter].name,
      questNode: this.save.questNode,
      questTitle: qText.title,
      questObjective: qText.objective,
      level: this.save.level,
      exp: this.save.exp,
      expToNext: expRequiredForLevel(this.save.level),
      hp: Math.round(this.save.hp),
      maxHp: stats.maxHp,
      atk: stats.atk,
      starSugar: this.save.starSugar,
      gearShardsInstalled: this.save.gearShardsInstalled,
      gearShardsHeld: [...this.save.gearShardsHeld],
      equippedWeapon: this.save.equippedWeapon,
      unlockedWeapons: [...this.save.unlockedWeapons],
      equippedHat: this.save.equippedHat,
      unlockedHats: [...this.save.unlockedHats],
      dashUpgraded: this.save.dashUpgraded,
      skill1Unlocked: this.save.level >= 2,
      skill2Unlocked: this.save.level >= 4,
      skill1Highlight: this.save.questNode === 'Q1_05',
      comboStep: this.comboStep,
      dashCooldownRatio: Math.min(1, this.dashCooldown / dashCdMax),
      skill1CooldownRatio: Math.min(1, this.skill1Cooldown / 4.2),
      skill2CooldownRatio: Math.min(1, this.skill2Cooldown / 7.5),
      boss: bossInfo,
      dialogue: this.activeDialogue ? { lines: this.activeDialogue.lines, index: this.activeDialogue.index } : null,
      activePrompt: nearest
        ? {
            key: 'E',
            label: nearest.kind === 'npc' ? `与${nearest.npc.name}对话` : nearest.portal.label,
          }
        : null,
      bannerToast: this.bannerToast
        ? { text: this.bannerToast.text, subtext: this.bannerToast.subtext, accent: this.bannerToast.accent }
        : null,
      slowMoBanner: this.slowMoBanner,
      discoveredEnemies: [...this.save.discoveredEnemies],
      defeatedCounts: { ...this.save.defeatedCounts },
      endlessActive: this.endlessActive,
      endlessWave: this.endlessWave,
      endlessBestWave: this.save.endlessBestWave,
      muted: this.save.muted,
      canSwitchChapters: unlockedChapters.length > 1,
      unlockedChapters,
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
      if (e.code === 'KeyJ') this.bufferedAttack = 0.16;
      else if (e.code === 'KeyK') this.bufferedDash = 0.16;
      else if (e.code === 'KeyL') this.tryWhirlwindSlash();
      else if (e.code === 'KeyU' || e.code === 'Space') this.tryStarlightCall();
      else if (e.code === 'KeyE') this.tryInteract();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
  };

  private onWindowBlur = () => {
    this.heldKeys.clear();
    this.virtualMove.set(0, 0);
  };

  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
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

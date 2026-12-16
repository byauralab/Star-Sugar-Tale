import { StageConfig, StageThemeId, UnlockableSkillId } from './types';

export interface ChapterThemeMeta {
  chapter: number;
  theme: StageThemeId;
  name: string;
  subtitle: string;
  cardBg: string;
  accentColor: string;
  badgeText: string;
  skyColor: number;
  fogColor: number;
  keyColor: number;
  keyIntensity: number;
  hemiSky: number;
  hemiGround: number;
  rimColor: number;
}

export const CHAPTER_THEMES: ChapterThemeMeta[] = [
  {
    chapter: 1,
    theme: 'meadow',
    name: '第一章 · 苏打草甸',
    subtitle: '午后暖阳与初遇果冻怪',
    cardBg: '#f6f8e8',
    accentColor: '#74b854',
    badgeText: '新手草甸',
    skyColor: 0x96d4c8,
    fogColor: 0x96d4c8,
    keyColor: 0xfff0d4,
    keyIntensity: 2.2,
    hemiSky: 0xcceeff,
    hemiGround: 0x5a7a52,
    rimColor: 0xffe0b2,
  },
  {
    chapter: 2,
    theme: 'forest',
    name: '第二章 · 薄荷迷雾林',
    subtitle: '发光蘑菇与松果熊树洞',
    cardBg: '#ebf7f3',
    accentColor: '#48b295',
    badgeText: '薄荷林地',
    skyColor: 0x79b8a8,
    fogColor: 0x6ba898,
    keyColor: 0xffe8c2,
    keyIntensity: 1.85,
    hemiSky: 0xb8f0e4,
    hemiGround: 0x2f5448,
    rimColor: 0xffc88a,
  },
  {
    chapter: 3,
    theme: 'clocktower',
    name: '第三章 · 糖霜钟楼',
    subtitle: '星海怀表与云朵鲸摇篮曲',
    cardBg: '#f2ecfb',
    accentColor: '#8d6fd1',
    badgeText: '暮光星台',
    skyColor: 0x322659,
    fogColor: 0x322659,
    keyColor: 0xc6d4ff,
    keyIntensity: 1.65,
    hemiSky: 0xb8c6ff,
    hemiGround: 0x423066,
    rimColor: 0xffd27d,
  },
  {
    chapter: 4,
    theme: 'caramel_bay',
    name: '第四章 · 焦糖沙漏湾',
    subtitle: '暖橘沙滩、苏打海潮与寄居蟹王',
    cardBg: '#fff3e4',
    accentColor: '#e88b3a',
    badgeText: '潮汐涨落',
    skyColor: 0x8fd6e8,
    fogColor: 0x8fd6e8,
    keyColor: 0xffe5b0,
    keyIntensity: 2.25,
    hemiSky: 0xcceeff,
    hemiGround: 0xb57a44,
    rimColor: 0x7ce6f5,
  },
  {
    chapter: 5,
    theme: 'snow_peak',
    name: '第五章 · 草莓雪顶山',
    subtitle: '滑行冰面、烤火盆与大企鹅',
    cardBg: '#eef6fc',
    accentColor: '#e0627e',
    badgeText: '冰面 · 寒气',
    skyColor: 0x9bc8e8,
    fogColor: 0x9bc8e8,
    keyColor: 0xfff0d6,
    keyIntensity: 1.95,
    hemiSky: 0xcce8ff,
    hemiGround: 0x6488a8,
    rimColor: 0xffa6be,
  },
  {
    chapter: 6,
    theme: 'cocoa_crypt',
    name: '第六章 · 可可齿轮地宫',
    subtitle: '旋转黄铜盘、发条激光与发条骑士',
    cardBg: '#f6ede4',
    accentColor: '#b57338',
    badgeText: '齿轮 · 激光',
    skyColor: 0x2e1c14,
    fogColor: 0x3a241a,
    keyColor: 0xffcf88,
    keyIntensity: 1.85,
    hemiSky: 0xffdfb8,
    hemiGround: 0x4a2e1e,
    rimColor: 0xf5b841,
  },
  {
    chapter: 7,
    theme: 'rainbow_sanctuary',
    name: '第七章 · 彩虹星糖圣殿',
    subtitle: '极光浮空岛与星光猫头鹰终战',
    cardBg: '#f8effa',
    accentColor: '#c46fd6',
    badgeText: '终极圣殿',
    skyColor: 0x4d3d7c,
    fogColor: 0x564688,
    keyColor: 0xffe6bd,
    keyIntensity: 1.85,
    hemiSky: 0xf6c2e6,
    hemiGround: 0x5d7ac9,
    rimColor: 0x8ef2e0,
  },
];

export const SKILL_META: Record<UnlockableSkillId, { name: string; hotkey: string; desc: string; color: string }> = {
  charged_heavy: {
    name: '蓄力重击',
    hotkey: '长按 J',
    desc: '长按攻击键蓄力，释放金色星糖重击，大幅削减架势条并融化冰甲！',
    color: '#e88b3a',
  },
  double_dash: {
    name: '二段冲刺',
    hotkey: '连按 K',
    desc: '冲刺充能提升至 2 层，可连续冲刺穿越长距离激光与星光弹幕！',
    color: '#45a8cc',
  },
};

export const STAGES_CONFIG: StageConfig[] = [
  // ==================== CHAPTER 1: 苏打草甸 ====================
  {
    id: '1-1',
    chapter: 1,
    title: '草甸初醒',
    theme: 'meadow',
    stageType: 'intro',
    mechanics: [],
    statScale: 0.9,
    waves: [
      { label: '果冻访客', enemies: [{ type: 'slime', count: 3 }] },
      { label: '气泡合奏', enemies: [{ type: 'slime', count: 2 }, { type: 'mushroom', count: 1 }] },
    ],
    storyDialog: {
      intro: [
        { speaker: '波波村长', speakerId: 'bobo', emote: 'happy', text: '欢迎来到冒险地图第一关！先在苏打草甸活动一下筋骨吧！' },
      ],
      outro: [
        { speaker: '波波村长', speakerId: 'bobo', emote: 'happy', text: '漂亮的三段连击！前面的草甸已经安静下来啦！' },
      ],
    },
    starConditions: { clear: true, minHpRatio: 0.5, maxSeconds: 75 },
    rewards: { starSugar: 35, stardustCrystals: 0 },
  },
  {
    id: '1-2',
    chapter: 1,
    title: '泡泡斜坡',
    theme: 'meadow',
    stageType: 'explore',
    mechanics: [],
    statScale: 1.0,
    waves: [
      { label: '泡泡前哨', enemies: [{ type: 'mushroom', count: 2 }, { type: 'slime', count: 2 }] },
      { label: '斜坡巡游', enemies: [{ type: 'mushroom', count: 2 }, { type: 'caramel_slime', count: 2 }] },
    ],
    storyDialog: {
      intro: [
        { speaker: '面包师团团', speakerId: 'tuantuan', emote: '!', text: '小心脚下！听说焦糖史莱姆倒下后会留下黏糊糊的减速糖浆哦！' },
      ],
      outro: [
        { speaker: '面包师团团', speakerId: 'tuantuan', emote: 'happy', text: '太厉害了，连焦糖糖浆都拦不住你轻盈的步伐！' },
      ],
    },
    starConditions: { clear: true, minHpRatio: 0.5, maxSeconds: 85 },
    rewards: { starSugar: 45, stardustCrystals: 1 },
  },
  {
    id: '1-3',
    chapter: 1,
    title: '蒲公英果冻王',
    theme: 'meadow',
    stageType: 'boss',
    mechanics: [],
    statScale: 1.05,
    waves: [
      { label: '小头目护卫', enemies: [{ type: 'slime', count: 2 }, { type: 'mushroom', count: 1 }] },
    ],
    bossId: 'boss_jelly',
    storyDialog: {
      intro: [
        { speaker: '巨型果冻怪', speakerId: 'boss_jelly', emote: 'zzz', text: '嗝——谁在打扰我晒太阳呀？尝尝我的彩虹泡泡！' },
      ],
      outro: [
        { speaker: '波波村长', speakerId: 'bobo', emote: 'happy', text: '干得好！苏打草甸已经完全恢复宁静，下一站是薄荷迷雾林！' },
      ],
    },
    starConditions: { clear: true, minHpRatio: 0.5, maxSeconds: 105 },
    rewards: { starSugar: 65, stardustCrystals: 2 },
  },

  // ==================== CHAPTER 2: 薄荷迷雾林 ====================
  {
    id: '2-1',
    chapter: 2,
    title: '林间铁匠营',
    theme: 'forest',
    stageType: 'intro',
    mechanics: [],
    statScale: 1.15,
    waves: [
      { label: '迷雾巡逻', enemies: [{ type: 'shellbug', count: 2 }, { type: 'bat', count: 2 }] },
      { label: '护盾小队', enemies: [{ type: 'biscuit_shield', count: 1 }, { type: 'bat', count: 2 }] },
    ],
    storyDialog: {
      intro: [
        { speaker: '铁匠大叔', speakerId: 'blacksmith', emote: '!', text: '注意那种举着大饼干盾牌的小怪！正面打会被格挡，冲刺绕到背后攻击吧！' },
      ],
      outro: [
        { speaker: '铁匠大叔', speakerId: 'blacksmith', emote: 'happy', text: '哈哈！绕背破盾的手感真利落！' },
      ],
    },
    starConditions: { clear: true, minHpRatio: 0.5, maxSeconds: 90 },
    rewards: { starSugar: 55, stardustCrystals: 1 },
  },
  {
    id: '2-2',
    chapter: 2,
    title: '发光蘑菇径',
    theme: 'forest',
    stageType: 'explore',
    mechanics: [],
    statScale: 1.22,
    waves: [
      { label: '棉花糖祝祷', enemies: [{ type: 'marshmallow_priest', count: 1 }, { type: 'shellbug', count: 2 }] },
      { label: '幽林伏击', enemies: [{ type: 'marshmallow_priest', count: 1 }, { type: 'biscuit_shield', count: 2 }, { type: 'bat', count: 2 }] },
    ],
    storyDialog: {
      intro: [
        { speaker: '铁匠大叔', speakerId: 'blacksmith', emote: '?', text: '林子里出现了会给队友套护盾的「棉花糖祭司」，优先把她请出场吧！' },
      ],
      outro: [
        { speaker: '铁匠大叔', speakerId: 'blacksmith', emote: 'happy', text: '前方树洞里传来呼噜声，巨型松果熊就在前面了！' },
      ],
    },
    starConditions: { clear: true, minHpRatio: 0.5, maxSeconds: 95 },
    rewards: { starSugar: 60, stardustCrystals: 1 },
  },
  {
    id: '2-3',
    chapter: 2,
    title: '树洞松果熊',
    theme: 'forest',
    stageType: 'boss',
    mechanics: [],
    statScale: 1.25,
    waves: [
      { label: '树洞前哨', enemies: [{ type: 'shellbug', count: 2 }, { type: 'caramel_slime', count: 1 }] },
    ],
    bossId: 'boss_bear',
    storyDialog: {
      intro: [
        { speaker: '巨型松果熊', speakerId: 'boss_bear', emote: 'zzz', text: '呼噜……谁在敲我的松果屋呀……' },
      ],
      outro: [
        { speaker: '巨型松果熊', speakerId: 'boss_bear', emote: 'happy', text: '呼呼……听着舒服多了，祝你在糖霜钟楼旅途顺利……' },
      ],
    },
    starConditions: { clear: true, minHpRatio: 0.5, maxSeconds: 115 },
    rewards: { starSugar: 80, stardustCrystals: 2 },
  },

  // ==================== CHAPTER 3: 糖霜钟楼 ====================
  {
    id: '3-1',
    chapter: 3,
    title: '怀表星阶',
    theme: 'clocktower',
    stageType: 'intro',
    mechanics: [],
    statScale: 1.32,
    waves: [
      { label: '星夜守卫', enemies: [{ type: 'bat', count: 3 }, { type: 'marshmallow_priest', count: 1 }] },
      { label: '钟盘合奏', enemies: [{ type: 'biscuit_shield', count: 2 }, { type: 'mushroom', count: 2 }] },
    ],
    storyDialog: {
      intro: [
        { speaker: '裁缝小兔', speakerId: 'tailor', emote: 'happy', text: '糖霜钟楼的星光真迷人！不过失眠的小怪们也更活跃了呢。' },
      ],
      outro: [
        { speaker: '裁缝小兔', speakerId: 'tailor', emote: 'happy', text: '太棒啦！再往上走就是云朵鲸栖息的钟楼之巅！' },
      ],
    },
    starConditions: { clear: true, minHpRatio: 0.5, maxSeconds: 95 },
    rewards: { starSugar: 65, stardustCrystals: 1 },
  },
  {
    id: '3-2',
    chapter: 3,
    title: '云海共鸣台',
    theme: 'clocktower',
    stageType: 'explore',
    mechanics: [],
    statScale: 1.4,
    waves: [
      { label: '焦糖音符阵', enemies: [{ type: 'caramel_slime', count: 2 }, { type: 'marshmallow_priest', count: 1 }, { type: 'bat', count: 2 }] },
      { label: '盾兵圆舞', enemies: [{ type: 'biscuit_shield', count: 2 }, { type: 'shellbug', count: 2 }] },
    ],
    storyDialog: {
      intro: [
        { speaker: '裁缝小兔', speakerId: 'tailor', emote: '!', text: '小心多种功能小怪的配合，先清祭司再绕后破盾最稳妥！' },
      ],
      outro: [
        { speaker: '裁缝小兔', speakerId: 'tailor', emote: 'happy', text: '云朵鲸正飘在钟楼中央，快去用共鸣水晶安抚它吧！' },
      ],
    },
    starConditions: { clear: true, minHpRatio: 0.5, maxSeconds: 100 },
    rewards: { starSugar: 75, stardustCrystals: 2 },
  },
  {
    id: '3-3',
    chapter: 3,
    title: '失眠云朵鲸',
    theme: 'clocktower',
    stageType: 'boss',
    mechanics: [],
    statScale: 1.42,
    waves: [],
    bossId: 'boss_whale',
    storyDialog: {
      intro: [
        { speaker: '失眠云朵鲸', speakerId: 'boss_whale', emote: 'sweat', text: '呜——肚子里的齿轮还在叮当响，陪我听完这首摇篮曲吧……' },
      ],
      outro: [
        { speaker: '波波村长', speakerId: 'bobo', emote: 'happy', text: '太不可思议了！远处海面上的【焦糖沙漏湾】迷雾也随之散开了！' },
      ],
    },
    starConditions: { clear: true, minHpRatio: 0.5, maxSeconds: 120 },
    rewards: { starSugar: 95, stardustCrystals: 3 },
  },

  // ==================== CHAPTER 4: 焦糖沙漏湾 ====================
  {
    id: '4-1',
    chapter: 4,
    title: '苏打浅滩',
    theme: 'caramel_bay',
    stageType: 'intro',
    mechanics: ['tide'],
    statScale: 1.5,
    waves: [
      { label: '海滩潮声', enemies: [{ type: 'caramel_slime', count: 2 }, { type: 'slime', count: 2 }] },
      { label: '礁石精英', enemies: [{ type: 'biscuit_shield', count: 1, elite: true }, { type: 'marshmallow_priest', count: 1 }, { type: 'caramel_slime', count: 1 }] },
    ],
    storyDialog: {
      intro: [
        { speaker: '波波村长', speakerId: 'bobo', emote: '!', text: '欢迎来到【焦糖沙漏湾】！苏打海水每 15 秒涨潮一次，涨潮时踩在水中移速会降低 35%，快登上奶油礁石高地战斗吧！' },
        { speaker: '波波村长', speakerId: 'bobo', emote: 'happy', text: '另外，从第四章起精英怪与首领都拥有黄色【架势条】，用三段重击或旋风斩清空架势条即可触发 3 秒眩晕与 2 倍易伤！' },
      ],
      outro: [
        { speaker: '波波村长', speakerId: 'bobo', emote: 'happy', text: '掌握潮汐节奏与破防技巧后，这片暖橘海滩简直是你的主场！' },
      ],
    },
    starConditions: { clear: true, minHpRatio: 0.5, maxSeconds: 105 },
    rewards: { starSugar: 85, stardustCrystals: 2 },
  },
  {
    id: '4-2',
    chapter: 4,
    title: '贝壳礁高地',
    theme: 'caramel_bay',
    stageType: 'explore',
    mechanics: ['tide'],
    statScale: 1.58,
    waves: [
      { label: '涨潮夹击', enemies: [{ type: 'caramel_slime', count: 2 }, { type: 'biscuit_shield', count: 2 }] },
      { label: '海湾祭礼', enemies: [{ type: 'shellbug', count: 1, elite: true }, { type: 'marshmallow_priest', count: 2 }, { type: 'mushroom', count: 2 }] },
    ],
    storyDialog: {
      intro: [
        { speaker: '面包师团团', speakerId: 'tuantuan', emote: 'sweat', text: '涨潮时海水会把低洼沙滩淹没，记得提前踩上四周的焦糖礁石高地哦！' },
      ],
      outro: [
        { speaker: '面包师团团', speakerId: 'tuantuan', emote: 'happy', text: '前面沙滩上背着巨大华夫甜筒壳的家伙醒过来了！' },
      ],
    },
    starConditions: { clear: true, minHpRatio: 0.5, maxSeconds: 110 },
    rewards: { starSugar: 95, stardustCrystals: 2 },
  },
  {
    id: '4-3',
    chapter: 4,
    title: '甜筒寄居蟹王',
    theme: 'caramel_bay',
    stageType: 'boss',
    mechanics: ['tide'],
    statScale: 1.65,
    waves: [],
    bossId: 'boss_crab',
    storyDialog: {
      intro: [
        { speaker: '甜筒寄居蟹王', speakerId: 'boss_crab', emote: '!', text: '咔嚓咔嚓！谁敢打扰本王的焦糖日光浴！看我无敌甜筒冲锋！' },
        { speaker: '波波村长', speakerId: 'bobo', emote: '!', text: '它血量降到 60% 和 30% 时会缩进华夫甜筒壳无敌冲锋！快把它引诱撞向场上的焦糖礁石，撞碎礁石就能让它破防眩晕！' },
      ],
      outro: [
        { speaker: '甜筒寄居蟹王', speakerId: 'boss_crab', emote: 'happy', text: '呜咕……我的甜筒晃得头晕啦……这份【蓄力重击】的窍门送给你吧！' },
        { speaker: '系统提示', speakerId: 'system', emote: 'happy', text: '已解锁全新动作【蓄力重击（长按 J）】，蓄力释放可高效破盾与大幅削减架势条！' },
      ],
    },
    starConditions: { clear: true, minHpRatio: 0.5, maxSeconds: 130 },
    rewards: { starSugar: 130, stardustCrystals: 4, unlockSkill: 'charged_heavy' },
  },

  // ==================== CHAPTER 5: 草莓雪顶山 ====================
  {
    id: '5-1',
    chapter: 5,
    title: '糖霜松林坡',
    theme: 'snow_peak',
    stageType: 'intro',
    mechanics: ['ice', 'cold'],
    statScale: 1.72,
    waves: [
      { label: '雪地轻滑', enemies: [{ type: 'slime', count: 2 }, { type: 'biscuit_shield', count: 1 }, { type: 'caramel_slime', count: 1 }] },
      { label: '冰霜守望', enemies: [{ type: 'shellbug', count: 1, elite: true }, { type: 'marshmallow_priest', count: 1 }, { type: 'bat', count: 2 }] },
    ],
    storyDialog: {
      intro: [
        { speaker: '铁匠大叔', speakerId: 'blacksmith', emote: '!', text: '【草莓雪顶山】寒风呼啸！在淡蓝冰面上移动会有滑行惯性，远离烤火盆会慢慢积攒左侧的「寒气槽」！' },
        { speaker: '铁匠大叔', speakerId: 'blacksmith', emote: 'happy', text: '寒气满槽会降低移速与攻速，随时靠近暖光火盆——或挥击熄灭的火盆重新点燃它就能迅速回暖！' },
      ],
      outro: [
        { speaker: '铁匠大叔', speakerId: 'blacksmith', emote: 'happy', text: '烤着暖烘烘的火盆滑冰战斗，是不是别有一番风味？' },
      ],
    },
    starConditions: { clear: true, minHpRatio: 0.5, maxSeconds: 110 },
    rewards: { starSugar: 100, stardustCrystals: 2 },
  },
  {
    id: '5-2',
    chapter: 5,
    title: '暖光冰镜湖',
    theme: 'snow_peak',
    stageType: 'explore',
    mechanics: ['ice', 'cold'],
    statScale: 1.82,
    waves: [
      { label: '冰面盾阵', enemies: [{ type: 'biscuit_shield', count: 2, elite: true }, { type: 'marshmallow_priest', count: 1 }] },
      { label: '雪原合围', enemies: [{ type: 'caramel_slime', count: 2 }, { type: 'mushroom', count: 2 }, { type: 'bat', count: 2 }] },
    ],
    storyDialog: {
      intro: [
        { speaker: '裁缝小兔', speakerId: 'tailor', emote: 'happy', text: '长按 J 使用刚学会的【蓄力重击】，能直接震碎精英怪的架势条哦！' },
      ],
      outro: [
        { speaker: '裁缝小兔', speakerId: 'tailor', emote: 'happy', text: '雪顶山顶的小木屋旁，那只爱滚大雪球的企鹅正打着哈欠呢！' },
      ],
    },
    starConditions: { clear: true, minHpRatio: 0.5, maxSeconds: 115 },
    rewards: { starSugar: 110, stardustCrystals: 3 },
  },
  {
    id: '5-3',
    chapter: 5,
    title: '贪睡雪球大企鹅',
    theme: 'snow_peak',
    stageType: 'boss',
    mechanics: ['ice', 'cold'],
    statScale: 1.9,
    waves: [],
    bossId: 'boss_penguin',
    storyDialog: {
      intro: [
        { speaker: '贪睡雪球大企鹅', speakerId: 'boss_penguin', emote: 'zzz', text: '嘎呜……好冷好困……滚个越来越大的雪球盖在身上当被子吧！' },
        { speaker: '铁匠大叔', speakerId: 'blacksmith', emote: '!', text: '大企鹅裹着厚厚的冰甲！把它引到燃烧的烤火盆旁，或者用【蓄力重击（长按 J）】狠狠敲击，就能融化它的冰甲！' },
      ],
      outro: [
        { speaker: '贪睡雪球大企鹅', speakerId: 'boss_penguin', emote: 'happy', text: '暖呼呼的……好舒服呀，企鹅要去火炉边睡午觉啦……' },
      ],
    },
    starConditions: { clear: true, minHpRatio: 0.5, maxSeconds: 135 },
    rewards: { starSugar: 150, stardustCrystals: 4 },
  },

  // ==================== CHAPTER 6: 可可齿轮地宫 ====================
  {
    id: '6-1',
    chapter: 6,
    title: '黄铜发条厅',
    theme: 'cocoa_crypt',
    stageType: 'intro',
    mechanics: ['gear', 'laser'],
    statScale: 1.98,
    waves: [
      { label: '发条守卫', enemies: [{ type: 'biscuit_shield', count: 2 }, { type: 'bat', count: 2 }] },
      { label: '齿轮巡检', enemies: [{ type: 'shellbug', count: 1, elite: true }, { type: 'marshmallow_priest', count: 1 }, { type: 'caramel_slime', count: 2 }] },
    ],
    storyDialog: {
      intro: [
        { speaker: '发条小精灵', speakerId: 'clockwork_sprite', emote: '!', text: '欢迎潜入【可可齿轮地宫】！地面的大黄铜齿轮旋转时会带着你一起移动哦！' },
        { speaker: '发条小精灵', speakerId: 'clockwork_sprite', emote: '!', text: '边缘的发条柱每隔 6 秒会亮起淡金色预警线并射出激光，抓准时机用冲刺无敌帧穿过去吧！' },
      ],
      outro: [
        { speaker: '发条小精灵', speakerId: 'clockwork_sprite', emote: 'happy', text: '叮咚！我帮你把靴子里的发条升到双发条啦！' },
        { speaker: '系统提示', speakerId: 'system', emote: 'happy', text: '已解锁全新能力【二段冲刺】，支持连续按两次 K 穿越长距离激光与弹幕！' },
      ],
    },
    starConditions: { clear: true, minHpRatio: 0.5, maxSeconds: 115 },
    rewards: { starSugar: 120, stardustCrystals: 3, unlockSkill: 'double_dash' },
  },
  {
    id: '6-2',
    chapter: 6,
    title: '熔炉激光廊',
    theme: 'cocoa_crypt',
    stageType: 'explore',
    mechanics: ['gear', 'laser'],
    statScale: 2.08,
    waves: [
      { label: '光束协奏', enemies: [{ type: 'biscuit_shield', count: 2, elite: true }, { type: 'marshmallow_priest', count: 1 }] },
      { label: '精密警备', enemies: [{ type: 'caramel_slime', count: 2 }, { type: 'mushroom', count: 2 }, { type: 'shellbug', count: 1, elite: true }] },
    ],
    storyDialog: {
      intro: [
        { speaker: '发条小精灵', speakerId: 'clockwork_sprite', emote: 'happy', text: '试试刚解锁的【二段冲刺】连按两次 K，轻松跃过双重发条激光吧！' },
      ],
      outro: [
        { speaker: '发条小精灵', speakerId: 'clockwork_sprite', emote: 'sweat', text: '前方主轴大厅的【过载发条骑士】已经拧紧了发条，做好准备！' },
      ],
    },
    starConditions: { clear: true, minHpRatio: 0.5, maxSeconds: 120 },
    rewards: { starSugar: 130, stardustCrystals: 3 },
  },
  {
    id: '6-3',
    chapter: 6,
    title: '过载发条骑士',
    theme: 'cocoa_crypt',
    stageType: 'boss',
    mechanics: ['gear', 'laser'],
    statScale: 2.18,
    waves: [],
    bossId: 'boss_knight',
    storyDialog: {
      intro: [
        { speaker: '过载发条骑士', speakerId: 'boss_knight', emote: '!', text: '咔哒——发条转速 200%！见识我的高频三连斩与幻影剑阵！' },
        { speaker: '发条小精灵', speakerId: 'clockwork_sprite', emote: '!', text: '他的招式很快，但每次破防眩晕都能打出超高爆发！用二段冲刺绕开幻影斩，趁红光蓄力时用蓄力重击破防吧！' },
      ],
      outro: [
        { speaker: '过载发条骑士', speakerId: 'boss_knight', emote: 'happy', text: '咔哒……过载解除。你配得上登上云海之上的【彩虹星糖圣殿】！' },
      ],
    },
    starConditions: { clear: true, minHpRatio: 0.5, maxSeconds: 140 },
    rewards: { starSugar: 170, stardustCrystals: 5 },
  },

  // ==================== CHAPTER 7: 彩虹星糖圣殿 ====================
  {
    id: '7-1',
    chapter: 7,
    title: '极光浮云阶',
    theme: 'rainbow_sanctuary',
    stageType: 'intro',
    mechanics: ['wind'],
    statScale: 2.28,
    waves: [
      { label: '星辰引路', enemies: [{ type: 'marshmallow_priest', count: 2 }, { type: 'biscuit_shield', count: 2, elite: true }] },
      { label: '极光卫队', enemies: [{ type: 'caramel_slime', count: 2 }, { type: 'bat', count: 3 }, { type: 'shellbug', count: 1, elite: true }] },
    ],
    storyDialog: {
      intro: [
        { speaker: '波波村长', speakerId: 'bobo', emote: 'happy', text: '我们终于抵达云海之巅的【彩虹星糖圣殿】！流光大理石浮空岛在极光下闪闪发亮呢！' },
      ],
      outro: [
        { speaker: '波波村长', speakerId: 'bobo', emote: 'happy', text: '空气中的星尘越来越温暖，梦境编织者就在圣殿深处！' },
      ],
    },
    starConditions: { clear: true, minHpRatio: 0.5, maxSeconds: 120 },
    rewards: { starSugar: 145, stardustCrystals: 4 },
  },
  {
    id: '7-2',
    chapter: 7,
    title: '音符回廊',
    theme: 'rainbow_sanctuary',
    stageType: 'explore',
    mechanics: ['wind', 'aurora_shift'],
    statScale: 2.4,
    waves: [
      { label: '协奏序曲', enemies: [{ type: 'biscuit_shield', count: 2, elite: true }, { type: 'marshmallow_priest', count: 2 }, { type: 'mushroom', count: 2 }] },
      { label: '梦境终章前奏', enemies: [{ type: 'shellbug', count: 2, elite: true }, { type: 'caramel_slime', count: 2 }, { type: 'marshmallow_priest', count: 1 }] },
    ],
    storyDialog: {
      intro: [
        { speaker: '发条小精灵', speakerId: 'clockwork_sprite', emote: '!', text: '圣殿的梦境能量会在冰面与微风之间流转，善用二段冲刺与蓄力重击吧！' },
      ],
      outro: [
        { speaker: '发条小精灵', speakerId: 'clockwork_sprite', emote: 'happy', text: '所有共鸣音符环都亮起来了，准备迎接终极之战——星光猫头鹰！' },
      ],
    },
    starConditions: { clear: true, minHpRatio: 0.5, maxSeconds: 130 },
    rewards: { starSugar: 160, stardustCrystals: 4 },
  },
  {
    id: '7-3',
    chapter: 7,
    title: '梦境编织者·星光猫头鹰',
    theme: 'rainbow_sanctuary',
    stageType: 'boss',
    mechanics: ['aurora_shift', 'wind'],
    statScale: 2.55,
    waves: [],
    bossId: 'boss_owl',
    storyDialog: {
      intro: [
        { speaker: '梦境编织者·星光猫头鹰', speakerId: 'boss_owl', emote: 'happy', text: '咕呜……旅途辛苦了，小小守梦人。让我用三乐章的星光梦境，聆听你一路收集的勇气吧！' },
      ],
      outro: [
        { speaker: '梦境编织者·星光猫头鹰', speakerId: 'boss_owl', emote: 'happy', text: '好温柔、好明亮的旋律……整个星糖世界的美梦都因你重新编织完成！' },
        { speaker: '波波村长', speakerId: 'bobo', emote: 'happy', text: '听啊！完整的八音盒摇篮曲在极光浮空岛上回响起来了！广场的【无尽梦境塔】也彻底为你敞开啦！' },
      ],
    },
    starConditions: { clear: true, minHpRatio: 0.5, maxSeconds: 165 },
    rewards: { starSugar: 260, stardustCrystals: 8 },
  },
];

export const STAGE_ORDER: string[] = STAGES_CONFIG.map((s) => s.id);

export function getStageConfig(stageId: string): StageConfig | undefined {
  return STAGES_CONFIG.find((s) => s.id === stageId);
}

export function getNextStageId(stageId: string): string | null {
  const idx = STAGE_ORDER.indexOf(stageId);
  if (idx < 0 || idx + 1 >= STAGE_ORDER.length) return null;
  return STAGE_ORDER[idx + 1];
}

export function isStageUnlocked(stageId: string, unlockedStage: string, devUnlockAll: boolean): boolean {
  if (devUnlockAll) return true;
  const idx = STAGE_ORDER.indexOf(stageId);
  const unlockedIdx = STAGE_ORDER.indexOf(unlockedStage);
  if (idx < 0) return false;
  if (unlockedIdx < 0) return idx === 0;
  return idx <= unlockedIdx;
}

export function getChapterThemeMeta(theme: StageThemeId): ChapterThemeMeta {
  return CHAPTER_THEMES.find((t) => t.theme === theme) ?? CHAPTER_THEMES[0];
}

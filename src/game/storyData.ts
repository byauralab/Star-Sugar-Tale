import {
  BadgeDef,
  BadgeId,
  BestiaryEntry,
  BlessingDef,
  BlessingId,
  ChapterId,
  ChromaticBossVariant,
  DialogueLine,
  FigurineDef,
  FigurineId,
  HatDef,
  JukeboxTrackId,
  PlazaDecorStyle,
  PlazaSlotId,
  QuestNodeId,
  TrailId,
  WeaponDef,
  WeaponSkinId,
} from './types';

export const CHAPTER_INFO: Record<ChapterId, { name: string; subtitle: string; skyColor: number; fogColor: number }> = {
  meadow: {
    name: '第一章 · 苏打草甸',
    subtitle: '启程与初遇',
    skyColor: 0xe8f1d4,
    fogColor: 0xe8f1d4,
  },
  forest: {
    name: '第二章 · 薄荷迷雾林',
    subtitle: '成长与转折',
    skyColor: 0xd9f0ea,
    fogColor: 0xd9f0ea,
  },
  clocktower: {
    name: '第三章 · 糖霜钟楼',
    subtitle: '真相与安抚',
    skyColor: 0x3a2e63,
    fogColor: 0x3a2e63,
  },
  workshop: {
    name: '隐藏章 · 星糖工坊',
    subtitle: '发条秘境 Boss Rush',
    skyColor: 0x3a2820,
    fogColor: 0x4b3326,
  },
};

export const WEAPONS: Record<string, WeaponDef> = {
  none: {
    id: 'none',
    name: '空手',
    subtitle: '先去广场找波波村长吧',
    atkBonus: 0,
    rangeBonus: 0,
    cost: 0,
    accentColor: '#c9bfd4',
  },
  spoon: {
    id: 'spoon',
    name: '祖传搅拌木勺',
    subtitle: '村长赠予的温润木勺，挥起来手感刚刚好',
    atkBonus: 8,
    rangeBonus: 0,
    cost: 0,
    accentColor: '#d99b66',
    awakenedName: '黄金搅拌勺',
    awakenedDesc: '三段重击向前方打出一道范围奶油冲击波，攻击力额外 +14',
    awakenCostCrystals: 5,
    awakenAtkBonus: 14,
  },
  lollipop: {
    id: 'lollipop',
    name: '草莓棒棒糖锤',
    subtitle: '铁匠大叔锻造的甜蜜重锤，挥击附带糖霜震波',
    atkBonus: 18,
    rangeBonus: 0.45,
    cost: 45,
    accentColor: '#ff7aa8',
    awakenedName: '跳跳糖巨锤',
    awakenedDesc: '重击落地产生二次弹跳范围爆炸伤害，攻击力额外 +18',
    awakenCostCrystals: 8,
    awakenAtkBonus: 18,
  },
  starwand: {
    id: 'starwand',
    name: '星光协奏法杖',
    subtitle: '镶嵌星糖晶体的梦境法杖，攻击范围与威力大幅提升',
    atkBonus: 32,
    rangeBonus: 0.85,
    cost: 95,
    accentColor: '#f7c948',
  },
};

export const WEAPON_SKINS: Record<WeaponSkinId, { id: WeaponSkinId; name: string; subtitle: string; colorHex: number; accentColor: string }> = {
  default: { id: 'default', name: '经典原色', subtitle: '手作木纹与草莓软陶质感', colorHex: 0xffffff, accentColor: '#d9a47c' },
  sakura: { id: 'sakura', name: '樱花奶霜', subtitle: '粉嫩马卡龙樱花光泽涂装', colorHex: 0xffa6c9, accentColor: '#ff8cb7' },
  mint_crystal: { id: 'mint_crystal', name: '薄荷冰晶', subtitle: '清凉剔透的薄荷星糖晶体', colorHex: 0x7be8c8, accentColor: '#5fd4b0' },
  aurora_gold: { id: 'aurora_gold', name: '极光星辉', subtitle: '流淌金紫极光的梦幻涂装', colorHex: 0xffdf7a, accentColor: '#f0b840' },
};

export const TRAILS: Record<TrailId, { id: TrailId; name: string; subtitle: string; colorHex: number; accentColor: string }> = {
  none: { id: 'none', name: '无拖尾', subtitle: '清爽自然的草地步伐', colorHex: 0xffffff, accentColor: '#c9bdb2' },
  gold_stardust: { id: 'gold_stardust', name: '金色星尘', subtitle: '每一步都洒下暖金色星光碎屑', colorHex: 0xffe478, accentColor: '#e8b339' },
  sakura_petals: { id: 'sakura_petals', name: '樱粉花瓣', subtitle: '奔跑时身后飘起马卡龙粉花瓣', colorHex: 0xffa8c8, accentColor: '#ee7ca4' },
  aurora_bubbles: { id: 'aurora_bubbles', name: '极光梦境泡', subtitle: '轻盈漂浮的粉青色彩虹星泡', colorHex: 0x8ef0ff, accentColor: '#66c9e8' },
};

export const HATS: Record<string, HatDef> = {
  none: {
    id: 'none',
    name: '小精灵兜帽',
    subtitle: '轻盈蓬松的软黏土初始造型',
    hpBonus: 0,
    speedBonus: 0,
    cost: 0,
    accentColor: '#b8d8f8',
  },
  leaf: {
    id: 'leaf',
    name: '嫩叶小发卡',
    subtitle: '波波村长赠送的草甸新叶，带来淡淡薄荷清香',
    hpBonus: 20,
    speedBonus: 0.4,
    cost: 0,
    accentColor: '#76d69a',
  },
  catears: {
    id: 'catears',
    name: '奶糖猫耳发箍',
    subtitle: '裁缝小兔手工缝制，步伐变得像小猫一样轻快',
    hpBonus: 35,
    speedBonus: 0.9,
    cost: 40,
    accentColor: '#ffa8c5',
  },
  bow: {
    id: 'bow',
    name: '草莓蝴蝶结',
    subtitle: '扭蛋机限定！蓬松丝带双层甜品蝴蝶结',
    hpBonus: 42,
    speedBonus: 0.8,
    cost: 0,
    accentColor: '#ff7fa6',
    gachaOnly: true,
  },
  starclip: {
    id: 'starclip',
    name: '星星发夹',
    subtitle: '扭蛋机限定！微微发光的奶油黄小星星发夹',
    hpBonus: 48,
    speedBonus: 1.0,
    cost: 0,
    accentColor: '#ffd452',
    gachaOnly: true,
  },
  crown: {
    id: 'crown',
    name: '星糖小皇冠',
    subtitle: '象征八音盒守护者的迷你金冠，闪耀治愈星芒',
    hpBonus: 65,
    speedBonus: 1.2,
    cost: 80,
    accentColor: '#ffd452',
  },
  goldcrown: {
    id: 'goldcrown',
    name: '星糖金皇冠',
    subtitle: '隐藏章真结局限定！闪耀璀璨星环的荣耀大金冠',
    hpBonus: 110,
    speedBonus: 1.5,
    cost: 0,
    accentColor: '#ffbe2e',
    specialOnly: true,
  },
};

export const FIGURINES: FigurineDef[] = [
  { id: 'fig_bobo', name: '波波村长手办', subtitle: '戴着圆眼镜和紫色睡帽的毛绒绵羊村长', accentColor: '#c3b5e6' },
  { id: 'fig_tuantuan', name: '面包师团团手办', subtitle: '捧着星星饼干烤盘的可爱小柴犬', accentColor: '#e39b56' },
  { id: 'fig_slime', name: '果冻史莱姆手办', subtitle: '半透明天蓝苏打果冻小怪，软乎乎 Q 弹', accentColor: '#79d8ff' },
  { id: 'fig_bear', name: '松果熊手办', subtitle: '打着梦境呼噜泡泡的层叠木纹大熊', accentColor: '#d99b6a' },
  { id: 'fig_whale', name: '云朵鲸手办', subtitle: '头顶悬浮星月王冠的温柔棉花糖巨鲸', accentColor: '#b7c8ff' },
  { id: 'fig_musicbox', name: '迷你八音盒手办', subtitle: '微缩复刻的星糖广场许愿八音盒雕像', accentColor: '#f5b2c2' },
];

export const BADGES: Record<BadgeId, BadgeDef> = {
  glutton: {
    id: 'glutton',
    name: '贪吃鬼徽章',
    desc: '星糖磁吸范围翻倍，所有来源的星糖掉落数量 +30%',
    cost: 60,
    accentColor: '#f5b83d',
  },
  glass_cannon: {
    id: 'glass_cannon',
    name: '玻璃大炮徽章',
    desc: '角色总攻击力 +40%，但受到的伤害 +50%',
    cost: 80,
    accentColor: '#e8688c',
  },
  lazy: {
    id: 'lazy',
    name: '懒洋洋徽章',
    desc: '站立不动超过 2 秒后，每秒自动恢复 3% 最大生命值',
    cost: 70,
    accentColor: '#69c993',
  },
};

export const PLAZA_SLOTS: Array<{
  id: PlazaSlotId;
  name: string;
  desc: string;
  x: number;
  z: number;
  rotY: number;
}> = [
  { id: 'lamp', name: '星星路灯', desc: '雨夜时自动亮起暖金色光晕', x: -8.6, z: -2.2, rotY: 0.4 },
  { id: 'flowerbed', name: '甜品花坛', desc: '点缀广场西南角的花朵甜品坛', x: -8.8, z: 4.4, rotY: 0.8 },
  { id: 'bench', name: '木质长椅', desc: '午后休憩的暖木色小长椅', x: -3.2, z: 9.8, rotY: 0.25 },
  { id: 'balloons', name: '彩色气球架', desc: '随风轻摇的马卡龙气球花架', x: 7.4, z: 4.8, rotY: -0.6 },
  { id: 'stall', name: '小甜品摊', desc: '摆满纸杯蛋糕与布丁的迷你摊车', x: 8.6, z: -0.6, rotY: -1.4 },
  { id: 'fountain', name: '迷你喷泉', desc: '流淌清澈苏打水的奶油色小喷泉', x: 4.2, z: -8.8, rotY: 0.0 },
];

export const PLAZA_DECOR_STYLES: Array<{
  id: PlazaDecorStyle;
  name: string;
  cost: number;
  color: string;
}> = [
  { id: 'classic', name: '经典奶油款', cost: 40, color: '#f3d2a8' },
  { id: 'pastel', name: '草莓马卡龙款', cost: 65, color: '#f7a6c0' },
  { id: 'starlight', name: '星光鎏金款', cost: 90, color: '#a8b8ff' },
  { id: 'none', name: '暂时收起', cost: 0, color: '#d8cfc6' },
];

export const JUKEBOX_TRACKS: Array<{
  id: JukeboxTrackId;
  name: string;
  subtitle: string;
  weatherLabel: string;
  accentColor: string;
}> = [
  {
    id: 'sunny',
    name: '晴天八音盒',
    subtitle: '午后暖阳与轻快清脆的八音盒摇篮曲',
    weatherLabel: '暖金午后 · 飘浮星尘',
    accentColor: '#f5b841',
  },
  {
    id: 'rainy',
    name: '雨夜 Lo-fi 轻音乐',
    subtitle: '慵懒温暖的雨声爵士电钢与柔雾路灯',
    weatherLabel: '蓝紫微雨 · 暖光路灯',
    accentColor: '#7898e8',
  },
  {
    id: 'aurora',
    name: '极光梦境圆舞曲',
    subtitle: '粉紫青梦幻极光下的三拍子星空圆舞曲',
    weatherLabel: '梦幻极光 · 发光梦境泡',
    accentColor: '#c486f5',
  },
];

export const BLESSINGS: Record<BlessingId, BlessingDef> = {
  // 旋风流
  ww_range: {
    id: 'ww_range',
    name: '超级糖霜旋风',
    category: 'whirlwind',
    categoryLabel: '旋风流',
    desc: '旋风斩攻击与视觉范围 +50%（可叠加）',
    accentColor: '#e8962e',
  },
  ww_vortex: {
    id: 'ww_vortex',
    name: '星糖引力涡流',
    category: 'whirlwind',
    categoryLabel: '旋风流',
    desc: '释放旋风斩时产生温柔引力，将附近小怪吸向身旁',
    accentColor: '#e8962e',
  },
  ww_blast: {
    id: 'ww_blast',
    name: '跳跳星糖爆裂',
    category: 'whirlwind',
    categoryLabel: '旋风流',
    desc: '旋风斩命中敌人时触发额外范围星糖小爆炸',
    accentColor: '#e8962e',
  },
  ww_cdr: {
    id: 'ww_cdr',
    name: '发条急转',
    category: 'whirlwind',
    categoryLabel: '旋风流',
    desc: '旋风斩冷却时间 -25%（可叠加）',
    accentColor: '#e8962e',
  },
  // 召唤流
  sm_count: {
    id: 'sm_count',
    name: '星雨倍增',
    category: 'summon',
    categoryLabel: '召唤流',
    desc: '星光召唤落下的星辰数量 +2（可叠加）',
    accentColor: '#8e6cd9',
  },
  sm_homing: {
    id: 'sm_homing',
    name: '巡星追迹',
    category: 'summon',
    categoryLabel: '召唤流',
    desc: '星光召唤优先自动锁定并追踪场上的残血目标',
    accentColor: '#8e6cd9',
  },
  sm_mine: {
    id: 'sm_mine',
    name: '残影星糖雷',
    category: 'summon',
    categoryLabel: '召唤流',
    desc: '每次冲刺都在原地留下一颗 0.75 秒后爆炸的小星星',
    accentColor: '#8e6cd9',
  },
  sm_dmg: {
    id: 'sm_dmg',
    name: '星辉共鸣',
    category: 'summon',
    categoryLabel: '召唤流',
    desc: '所有技能（旋风斩 / 星光召唤 / 星糖雷）伤害 +30%',
    accentColor: '#8e6cd9',
  },
  // 闪避流
  dg_bullet_time: {
    id: 'dg_bullet_time',
    name: '梦境子弹时间',
    category: 'dodge',
    categoryLabel: '闪避流',
    desc: '极限冲刺穿过弹幕或怪物攻击时，触发 1.5 秒子弹时间',
    accentColor: '#45a8cc',
  },
  dg_crit: {
    id: 'dg_crit',
    name: '闪袭必杀星击',
    category: 'dodge',
    categoryLabel: '闪避流',
    desc: '冲刺后的下一次普通攻击必定触发 200% 金色暴击',
    accentColor: '#45a8cc',
  },
  dg_heal: {
    id: 'dg_heal',
    name: '轻风糖霜治愈',
    category: 'dodge',
    categoryLabel: '闪避流',
    desc: '每次使用冲刺自动回复 5% 最大生命值（可叠加）',
    accentColor: '#45a8cc',
  },
  dg_haste: {
    id: 'dg_haste',
    name: '棉花糖疾风步',
    category: 'dodge',
    categoryLabel: '闪避流',
    desc: '移动速度与普通攻击速度提升 +20%（可叠加）',
    accentColor: '#45a8cc',
  },
};

export const CHROMATIC_BOSS_META: Record<
  ChromaticBossVariant,
  {
    baseType: 'boss_jelly' | 'boss_bear' | 'boss_whale';
    name: string;
    subtitle: string;
    bodyColor: number;
    accentColor: number;
    emissiveColor: number;
    bulletColor: number;
  }
> = {
  caramel_jelly: {
    baseType: 'boss_jelly',
    name: '异色 · 焦糖布丁怪',
    subtitle: '梦境塔守层 Boss · 焦糖环形扩散弹幕',
    bodyColor: 0xf4b259,
    accentColor: 0x8f4d1e,
    emissiveColor: 0xd97925,
    bulletColor: 0xffc766,
  },
  midnight_bear: {
    baseType: 'boss_bear',
    name: '异色 · 暗夜蓝莓熊',
    subtitle: '梦境塔守层 Boss · 蓝莓星环震荡波',
    bodyColor: 0x4b5399,
    accentColor: 0x9aa8ff,
    emissiveColor: 0x5668e0,
    bulletColor: 0x96a8ff,
  },
  aurora_whale: {
    baseType: 'boss_whale',
    name: '异色 · 极光云朵鲸',
    subtitle: '梦境塔守层 Boss · 极光双环音符雨',
    bodyColor: 0x8df0dc,
    accentColor: 0xffa6e8,
    emissiveColor: 0x62d9e8,
    bulletColor: 0x7ef5e2,
  },
};

export const BESTIARY: BestiaryEntry[] = [
  {
    type: 'slime',
    name: '迷糊果冻史莱姆',
    chapter: '苏打草甸',
    role: '近战冲撞',
    flavor: '由半夜跑出来的果冻美梦凝成，蹦蹦跳跳地寻找软绵绵的枕头。',
    color: '#79d8ff',
  },
  {
    type: 'mushroom',
    name: '喷气瞌睡蘑菇怪',
    chapter: '苏打草甸',
    role: '远程吐泡泡',
    flavor: '头顶圆润的草莓蘑菇帽，一打哈欠就会喷出慢悠悠的粉色梦境泡泡。',
    color: '#ff96b7',
  },
  {
    type: 'boss_jelly',
    name: '打嗝的巨型果冻怪',
    chapter: '苏打草甸 · 小头目',
    role: '弹性震荡',
    flavor: '紧紧抱着发光发条碎片当夜灯，其实只是因为睡不着而一直打嗝。',
    color: '#9ee8ff',
  },
  {
    type: 'shellbug',
    name: '薄荷壳壳虫',
    chapter: '薄荷迷雾林',
    role: '防御反击',
    flavor: '受到惊吓时会缩进硬糖般的外壳里，随后滚出一段弹跳反击。',
    color: '#74dbb8',
  },
  {
    type: 'bat',
    name: '梦境小蝙蝠',
    chapter: '薄荷迷雾林',
    role: '快速骚扰',
    flavor: '拍打着奶油色小翅膀绕圈飞舞，最喜欢抢走旅人的睡帽。',
    color: '#c29eff',
  },
  {
    type: 'boss_bear',
    name: '打呼噜的巨型松果熊',
    chapter: '薄荷迷雾林 · 区域Boss',
    role: '二阶段近战/声波',
    flavor: '守在树洞里翻来覆去睡不踏实的圆滚滚大熊，呼噜声能震落松果。',
    color: '#d99b6a',
  },
  {
    type: 'boss_whale',
    name: '失眠云朵鲸',
    chapter: '糖霜钟楼 · 终章Boss',
    role: '三阶段音符弹幕/共鸣安抚',
    flavor: '漂浮在星海云层的温柔巨鲸，不小心吞下核心齿轮后整晚无法入眠。',
    color: '#b7c8ff',
  },
  {
    type: 'marshmallow_priest',
    name: '棉花糖祭司',
    chapter: '全章节 · 功能小怪',
    role: '队友护盾辅助',
    flavor: '挥舞拐杖糖法杖的蓬松小祭司，会温柔地给周围同伴套上软乎乎的梦境护盾。',
    color: '#ffd1dc',
  },
  {
    type: 'caramel_slime',
    name: '焦糖史莱姆',
    chapter: '全章节 · 功能小怪',
    role: '阵亡留减速糖浆',
    flavor: '散发出烤焦糖香气的布丁史莱姆，被安抚后会在地上留下一滩黏黏的减速糖浆。',
    color: '#e59a42',
  },
  {
    type: 'biscuit_shield',
    name: '饼干盾牌兵',
    chapter: '全章节 · 功能小怪',
    role: '正面格挡 · 绕后破防',
    flavor: '举着厚实夹心饼干大盾的小卫士，正面硬敲会被格挡，绕到身后攻击才能事半功倍。',
    color: '#c4834b',
  },
  {
    type: 'boss_crab',
    name: '甜筒寄居蟹王',
    chapter: '第四章 · 焦糖沙漏湾 Boss',
    role: '缩壳无敌冲锋 · 撞礁破防',
    flavor: '背着巨大华夫饼甜筒壳的海滩霸主，缩进壳里高速冲锋时唯有焦糖礁石能挡住它。',
    color: '#f27c5c',
  },
  {
    type: 'boss_penguin',
    name: '贪睡雪球大企鹅',
    chapter: '第五章 · 草莓雪顶山 Boss',
    role: '巨型滚雪球 · 冰甲融化',
    flavor: '裹着晶莹冰甲的圆滚滚雪山企鹅，靠近烤火盆或挨一记蓄力重击就会暖得融化冰甲。',
    color: '#7bc6ed',
  },
  {
    type: 'boss_knight',
    name: '过载发条骑士',
    chapter: '第六章 · 可可齿轮地宫 Boss',
    role: '三连斩 · 幻影同步挥砍',
    flavor: '发条拧得太紧的玩具黄铜骑士，攻速飞快但一旦破防便会陷入长时间发条卡壳。',
    color: '#d99a44',
  },
  {
    type: 'boss_owl',
    name: '梦境编织者·星光猫头鹰',
    chapter: '第七章 · 彩虹星糖圣殿 终极Boss',
    role: '三阶段环境变幻 · 星光雨',
    flavor: '守护整个星糖世界美梦的星光猫头鹰，以极光、冰雪与微风编织最动人的摇篮曲。',
    color: '#c99eff',
  },
];

export const QUEST_TEXT: Record<QuestNodeId, { title: string; objective: string }> = {
  Q1_01: {
    title: '主线 · 停转的八音盒',
    objective: '使用 WASD 移动到广场中央，按 E 与波波村长对话',
  },
  Q1_02: {
    title: '主线 · 找回第一块发条碎片',
    objective: '前往糖霜木桥，按 J 敲碎挡路的梦境泡泡路障',
  },
  Q1_03: {
    title: '主线 · 苏打草甸的迷糊访客',
    objective: '连续按 J 触发三段重击，安抚草甸上的迷糊史莱姆',
  },
  Q1_04: {
    title: '主线 · 穿过泡泡斜坡',
    objective: '按 K 冲刺闪避蘑菇怪的泡泡弹，并清空斜坡区域',
  },
  Q1_05: {
    title: '主线 · 星糖的力量',
    objective: '已升至 Lv.2！按 L 释放「星糖旋风斩」体验范围技能',
  },
  Q1_06: {
    title: '主线 · 蒲公英空地的小头目',
    objective: '击败打嗝的巨型果冻怪，夺回【发条碎片·一】',
  },
  Q1_07: {
    title: '主线 · 返回八音盒广场',
    objective: '踩上蓝色弹跳蘑菇飞回广场，把碎片交给波波村长',
  },
  Q2_01: {
    title: '第二章 · 薄荷迷雾林',
    objective: '通过东侧传送门进入森林，解救被梦境怪围困的铁匠大叔',
  },
  Q2_02: {
    title: '第二章 · 铁匠的谢礼',
    objective: '与铁匠大叔对话强化装备，然后深入树洞空地',
  },
  Q2_03: {
    title: '第二章 · 树洞守护者',
    objective: '安抚打呼噜的巨型松果熊，找回【发条碎片·二】',
  },
  Q2_04: {
    title: '第二章 · 齿轮再启',
    objective: '返回八音盒广场，将第二枚发条碎片交给波波村长',
  },
  Q3_01: {
    title: '第三章 · 糖霜钟楼',
    objective: '前往糖霜钟楼广场，在钟楼台地查明八音盒停转的真相',
  },
  Q3_02: {
    title: '终章 · 失眠云朵鲸的摇篮曲',
    objective: '躲避音符弹幕，敲响周围的「共鸣水晶」安抚云朵鲸！',
  },
  Q3_03: {
    title: '终章 · 重启许愿八音盒',
    objective: '带着核心发条碎片回到广场，与波波村长一起重启八音盒',
  },
  ENDLESS: {
    title: '自由模式 · 梦境塔与星糖小镇',
    objective: '挑战广场「梦境回廊」爬塔至 15 层解锁隐藏工坊，或体验盲盒扭蛋与小镇装扮！',
  },
};

export const DIALOGUES: Record<string, DialogueLine[]> = {
  bobo_intro: [
    {
      speaker: '波波村长',
      speakerId: 'bobo',
      emotion: '原地转圈、头顶冒汗',
      emote: 'sweat',
      text: '哎呀呀，这可怎么办！广场的许愿八音盒昨晚突然停转了！',
    },
    {
      speaker: '小精灵',
      speakerId: 'player',
      emotion: '歪头，头顶冒出 ? 气泡',
      emote: '?',
      text: '……？（歪头看着停转的大齿轮）',
    },
    {
      speaker: '波波村长',
      speakerId: 'bobo',
      emotion: '指着停转的八音盒',
      text: '没有摇篮曲哄着，大家昨晚做的美梦全都变成泡泡逃跑啦！',
    },
    {
      speaker: '波波村长',
      speakerId: 'bobo',
      emotion: '叹气',
      text: '现在苏打草甸上到处都是乱蹦的梦境小怪，连发条碎片都被它们叼走了。',
    },
    {
      speaker: '波波村长',
      speakerId: 'bobo',
      emotion: '掏出一把大木勺递过来',
      emote: 'happy',
      text: '小家伙，全村就数你最精神！拿着这把祖传搅拌勺，帮我去把第一块发条碎片找回来吧！',
    },
    {
      speaker: '波波村长',
      speakerId: 'bobo',
      emotion: '挥手',
      text: '先敲开桥头挡路的梦境泡泡试试手感，记得注意安全哦！',
    },
  ],

  bobo_remind_q1: [
    {
      speaker: '波波村长',
      speakerId: 'bobo',
      emotion: '扶了扶圆框眼镜',
      text: '顺着糖霜木桥往前走就能到蒲公英空地，发条碎片就在那边闪闪发光呢！',
    },
  ],

  tuantuan_heal: [
    {
      speaker: '面包师团团',
      speakerId: 'tuantuan',
      emotion: '抱着空烤盘哭丧着脸',
      emote: 'sweat',
      text: '呜呜，一只胖史莱姆刚把我刚烤好的布丁全吞了……',
    },
    {
      speaker: '面包师团团',
      speakerId: 'tuantuan',
      emotion: '递出一块星星饼干',
      emote: 'happy',
      text: '如果你打跑它们的时候受了伤，随时回来找我吃饼干回血！',
    },
  ],

  jelly_boss_intro: [
    {
      speaker: '巨型果冻怪',
      speakerId: 'boss_jelly',
      emotion: '打了一个响亮的嗝，吐出一串彩色泡泡',
      emote: 'zzz',
      text: '嗝——亮晶晶的……是我的枕头……',
    },
    {
      speaker: '小精灵',
      speakerId: 'player',
      emotion: '举起木勺摆出战斗架势，头顶冒出 ! 气泡',
      emote: '!',
      text: '！（举起武器摆出架势）',
    },
  ],

  bobo_shard1_done: [
    {
      speaker: '波波村长',
      speakerId: 'bobo',
      emotion: '跳起来鼓掌',
      emote: 'happy',
      text: '太棒了！这就是第一块发条碎片，居然一点划痕都没有！',
    },
    {
      speaker: '波波村长',
      speakerId: 'bobo',
      emotion: '推了推眼镜，表情略带疑惑',
      emote: '?',
      text: '真奇怪……刚才那只大果冻怪，看起来好像不是想捣乱，只是困得想找个地方睡觉？',
    },
    {
      speaker: '波波村长',
      speakerId: 'bobo',
      emotion: '指向东侧消散的薄荷色迷雾',
      text: '不管怎么说，通往薄荷迷雾林的路已经打开了！铁匠大叔昨晚进林子找另外两块碎片，到现在还没回来。',
    },
    {
      speaker: '波波村长',
      speakerId: 'bobo',
      emotion: '递出奖励',
      emote: 'happy',
      text: '这是村里攒的树叶小发卡，戴上它去森林里找找铁匠大叔吧！',
    },
  ],

  blacksmith_rescued: [
    {
      speaker: '铁匠大叔',
      speakerId: 'blacksmith',
      emotion: '抹了一把额头的汗，哈哈大笑',
      emote: 'happy',
      text: '多亏你及时赶到，小家伙！这些壳壳虫和蝙蝠害得我连铁锤都举不起来了。',
    },
    {
      speaker: '铁匠大叔',
      speakerId: 'blacksmith',
      emotion: '敲了敲星糖铁砧',
      text: '我帮你把冲刺的星糖鞋垫改良了一下，现在冲刺冷却更短、步伐更轻快啦！',
    },
    {
      speaker: '铁匠大叔',
      speakerId: 'blacksmith',
      emotion: '指向树洞深处',
      text: '随时找我用星糖升级或用星尘结晶觉醒武器！第二枚碎片就在前面树洞里的巨型松果熊身旁。',
    },
  ],

  bear_boss_intro: [
    {
      speaker: '巨型松果熊',
      speakerId: 'boss_bear',
      emotion: '揉着惺忪的睡眼打了个震天响的呼噜',
      emote: 'zzz',
      text: '呼噜……摇篮曲怎么停了……吵得熊熊睡不着觉……',
    },
    {
      speaker: '小精灵',
      speakerId: 'player',
      emotion: '坚定地点头',
      emote: '!',
      text: '！（轻轻挥舞武器准备安抚大熊）',
    },
  ],

  bear_boss_after: [
    {
      speaker: '巨型松果熊',
      speakerId: 'boss_bear',
      emotion: '蜷成一团，嘴角带着安心的微笑睡着了',
      emote: 'happy',
      text: '呼……原来你也是来帮大家找回摇篮曲的呀……碎片……交给你啦……',
    },
  ],

  bobo_shard2_done: [
    {
      speaker: '波波村长',
      speakerId: 'bobo',
      emotion: '激动地扶正睡帽',
      emote: 'happy',
      text: '第二枚发条碎片也嵌进去啦！听，八音盒的旋律已经连成小段了！',
    },
    {
      speaker: '波波村长',
      speakerId: 'bobo',
      emotion: '望向星光璀璨的云端钟楼',
      text: '原来小怪们都不是坏孩子，它们只是听不到摇篮曲才焦虑失眠。',
    },
    {
      speaker: '波波村长',
      speakerId: 'bobo',
      emotion: '指向北侧闪亮的星光传送门',
      text: '最后一枚核心齿轮一定在糖霜钟楼顶上，裁缝小兔也在那边等你呢，快去吧！',
    },
  ],

  tailor_greet: [
    {
      speaker: '裁缝小兔',
      speakerId: 'tailor',
      emotion: '开心地挥舞着丝带卷轴',
      emote: 'happy',
      text: '欢迎来到糖霜钟楼！我用收集到的星糖丝线做了好多可爱发饰，随时可以找我换装和翻看图鉴哦！',
    },
    {
      speaker: '裁缝小兔',
      speakerId: 'tailor',
      emotion: '小声提醒',
      emote: '!',
      text: '前面的云朵鲸其实特别温柔，它不小心吞掉了核心齿轮。别硬打它，敲响周围的共鸣水晶就能用乐声安抚它哦！',
    },
  ],

  whale_boss_intro: [
    {
      speaker: '失眠云朵鲸',
      speakerId: 'boss_whale',
      emotion: '在云海中焦虑地翻腾，吐出一串发光音符',
      emote: 'sweat',
      text: '呜——肚子里咔哒咔哒响……星星都睡着了，只有我睡不着……',
    },
    {
      speaker: '小精灵',
      speakerId: 'player',
      emotion: '望向台地四周亮起的共鸣水晶',
      emote: '!',
      text: '！（只要敲响共鸣水晶，就能奏出温柔的摇篮曲！）',
    },
  ],

  whale_boss_soothed: [
    {
      speaker: '失眠云朵鲸',
      speakerId: 'boss_whale',
      emotion: '舒服地吐出金灿灿的核心发条碎片，闭上眼睛微笑',
      emote: 'happy',
      text: '呜呼……好温柔的摇篮曲……谢谢你，小精灵……晚安……',
    },
  ],

  bobo_finale: [
    {
      speaker: '波波村长',
      speakerId: 'bobo',
      emotion: '眼眶闪着泪光，高兴地转起圈圈',
      emote: 'happy',
      text: '三枚发条碎片全部归位！许愿八音盒终于重新唱起完整的摇篮曲啦！',
    },
    {
      speaker: '小精灵',
      speakerId: 'player',
      emotion: '开心地举起双手，头顶绽放星芒',
      emote: 'happy',
      text: '♪ ♫ ♪（开心地跟着八音盒旋律轻轻摇摆）',
    },
    {
      speaker: '波波村长',
      speakerId: 'bobo',
      emotion: '郑重地献上星糖小皇冠',
      text: '全镇的小动物和梦境小怪都能做个香甜的好梦了！八音盒旁的「梦境回廊」也为你亮起，去挑战无尽梦境塔吧！',
    },
  ],

  workshop_sprite_intro: [
    {
      speaker: '发条小精灵',
      speakerId: 'clockwork_sprite',
      emotion: '扇动金色小齿轮翅膀转了个圈',
      emote: 'happy',
      text: '叮咚！欢迎来到隐藏在许愿八音盒最深处的秘密工坊——《星糖工坊》！',
    },
    {
      speaker: '发条小精灵',
      speakerId: 'clockwork_sprite',
      emotion: '调皮地眨眨眼',
      emote: '!',
      text: '能爬到梦境塔第 15 层的冒险家可不多见！只要在这里连续通过三位强化老朋友的试炼，就能获得终极【星糖金皇冠】哦！',
    },
    {
      speaker: '发条小精灵',
      speakerId: 'clockwork_sprite',
      emotion: '举起小小指挥棒',
      text: '每轮之间我都会帮你回复 50% 生命值——准备好了吗？星糖 Boss Rush，开幕！',
    },
  ],
};

export function expRequiredForLevel(level: number): number {
  if (level <= 1) return 100;
  return Math.round(100 + (level - 1) * 65 + Math.pow(level - 1, 1.32) * 18);
}

export function computePlayerStats(
  level: number,
  weaponId: string,
  hatId: string,
  awakenedWeapons: string[] = [],
  equippedBadges: BadgeId[] = [],
  hasteStacks = 0
) {
  const w = WEAPONS[weaponId] ?? WEAPONS.none;
  const h = HATS[hatId] ?? HATS.none;
  const isAwakened = awakenedWeapons.includes(weaponId);
  const awakenAtk = isAwakened ? (w.awakenAtkBonus ?? 0) : 0;

  // Passives every 3 levels up to Lv.30
  const passiveAtk = level >= 6 ? Math.floor((level - 3) / 3) * 5 : 0;
  const passiveHp = level >= 9 ? Math.floor((level - 6) / 3) * 22 : 0;
  const maxHp = 100 + (level - 1) * 18 + h.hpBonus + passiveHp;

  let atk = 12 + (level - 1) * 4 + w.atkBonus + awakenAtk + passiveAtk;
  if (equippedBadges.includes('glass_cannon')) {
    atk = Math.round(atk * 1.4);
  }

  const moveSpeed = (7.4 + h.speedBonus + (level >= 6 ? 0.5 : 0)) * (1 + hasteStacks * 0.2);
  const attackRange = 2.6 + w.rangeBonus;
  return { maxHp, atk, moveSpeed, attackRange };
}

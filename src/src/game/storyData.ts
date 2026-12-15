import { BestiaryEntry, ChapterId, DialogueLine, HatDef, QuestNodeId, WeaponDef } from './types';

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
  },
  lollipop: {
    id: 'lollipop',
    name: '草莓棒棒糖锤',
    subtitle: '铁匠大叔锻造的甜蜜重锤，挥击附带糖霜震波',
    atkBonus: 18,
    rangeBonus: 0.45,
    cost: 45,
    accentColor: '#ff7aa8',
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
  crown: {
    id: 'crown',
    name: '星糖小皇冠',
    subtitle: '象征八音盒守护者的迷你金冠，闪耀治愈星芒',
    hpBonus: 65,
    speedBonus: 1.2,
    cost: 80,
    accentColor: '#ffd452',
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
    title: '自由模式 · 星糖小镇的宁静',
    objective: '八音盒已恢复运转！可随时开启「无尽梦境挑战」或收集全图鉴外观',
  },
};

/** Exact Chapter 1 NPC dialogue scripts from the design specification */
export const DIALOGUES: Record<string, DialogueLine[]> = {
  // 1. Opening commission (Q1_01 -> Q1_02)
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

  // 2. Baker Tuantuan optional bridge dialogue + full heal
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

  // 3. Dandelion Clearing encounter (Q1_06)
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

  // 4. Return Shard 1 & unlock Chapter 2 (Q1_07)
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

  // Chapter 2: Blacksmith rescued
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
      text: '随时找我用星糖升级武器！第二枚碎片就在前面树洞里的巨型松果熊身旁。',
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

  // Chapter 3: Tailor & Cloud Whale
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
      text: '全镇的小动物和梦境小怪都能做个香甜的好梦了！这顶星糖小皇冠送给你，也随时欢迎体验无尽梦境派对！',
    },
  ],
};

export function expRequiredForLevel(level: number): number {
  if (level <= 1) return 100; // Q1_05 explicitly triggers Lv.2 at 100 EXP
  return Math.round(100 + (level - 1) * 65 + Math.pow(level - 1, 1.35) * 20);
}

export function computePlayerStats(level: number, weaponId: string, hatId: string) {
  const w = WEAPONS[weaponId] ?? WEAPONS.none;
  const h = HATS[hatId] ?? HATS.none;
  // Passives every 3 levels (Lv 6, 9, 12, 15)
  const passiveAtk = level >= 6 ? Math.floor((level - 3) / 3) * 6 : 0;
  const passiveHp = level >= 9 ? Math.floor((level - 6) / 3) * 25 : 0;
  const maxHp = 100 + (level - 1) * 18 + h.hpBonus + passiveHp;
  const atk = 12 + (level - 1) * 4 + w.atkBonus + passiveAtk;
  const moveSpeed = 7.4 + h.speedBonus + (level >= 6 ? 0.5 : 0);
  const attackRange = 2.6 + w.rangeBonus;
  return { maxHp, atk, moveSpeed, attackRange };
}

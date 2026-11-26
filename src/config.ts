export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
export const SEASON_NAMES = ['春季', '夏季', '秋季', '冬季'];
export const RANKS = ['N', 'R', 'SR', 'SSR'];
export const MULTIPLIERS = [1, 3, 10, 35];
export type SpotId = keyof typeof FISHING_SPOTS;
export type WeatherId = keyof typeof WEATHER;
export type FishSkill = 'shell'|'shock'|'freeze'|'ambush';
type FishRow = [string,string,string,string[],number,number,number,number,string,SpotId[],(WeatherId|'all')[]];
const fishRows: FishRow[] = [
  ['fish_01','小鲫鱼','N',SEASONS,18,15,40,12,'#a9beb7',['lake'],['all']],
  ['fish_02','河鲈','N',SEASONS,25,20,48,15,'#8ea89b',['lake','coral','abyss'],['all']],
  ['fish_03','沼泽鲶鱼','R',SEASONS,65,55,85,25,'#6c7a6b',['lake','coral'],['all']],
  ['fish_04','远古腔棘鱼','SSR',SEASONS,160,450,240,60,'#73a8bb',['abyss'],['all']],
  ['fish_05','春水白条','N',['spring'],15,18,42,13,'#d4e6e2',['lake'],['all']],
  ['fish_06','樱花鳟','R',['spring'],35,45,70,22,'#f68eaa',['lake','abyss'],['all']],
  ['fish_07','青苔龟','R',['spring'],24,50,80,24,'#6fb57d',['lake','coral'],['all']],
  ['fish_08','春溪锦鲤','SR',['spring'],55,120,120,35,'#ff9465',['lake'],['all']],
  ['fish_09','翡翠龙鲤','SSR',['spring'],125,380,210,55,'#4cd98d',['coral'],['rain']],
  ['fish_10','太阳鱼','N',['summer'],16,18,45,14,'#ffd166',['lake','coral'],['all']],
  ['fish_11','西瓜鲀','R',['summer'],28,50,75,25,'#a9dd76',['coral','abyss'],['all']],
  ['fish_12','珊瑚小丑鱼','R',['summer'],14,48,68,21,'#ff7b54',['coral'],['all']],
  ['fish_13','雷鸣电鳗','SR',['summer'],90,140,140,42,'#dfadff',['lake','coral'],['rain']],
  ['fish_14','炽焰剑鱼','SSR',['summer'],175,440,235,62,'#ff595e',['abyss'],['all']],
  ['fish_15','秋刀鱼','N',['autumn'],28,20,46,15,'#9bb7d4',['coral','abyss'],['all']],
  ['fish_16','黄金大闸蟹','R',['autumn'],20,55,80,24,'#ffc25c',['lake'],['all']],
  ['fish_17','银杏比目鱼','R',['autumn'],38,52,78,23,'#e6c27a',['coral','abyss'],['all']],
  ['fish_18','琥珀鲑鱼','SR',['autumn'],70,135,135,38,'#e07a5f',['lake','coral'],['all']],
  ['fish_19','枫叶龙鱼','SSR',['autumn'],130,400,220,58,'#f37449',['coral','abyss'],['rain','moon']],
  ['fish_20','冻土泥鳅','N',['winter'],19,18,44,13,'#8d99ae',['lake'],['all']],
  ['fish_21','冰晶鳕鱼','R',['winter'],45,50,85,26,'#a5e8fb',['coral','abyss'],['all']],
  ['fish_22','雪绒海豹鱼','R',['winter'],40,58,88,27,'#edf2f4',['coral','abyss'],['all']],
  ['fish_23','极光灯笼鱼','SR',['winter'],60,150,150,44,'#72efdd',['abyss'],['moon']],
  ['fish_24','深渊冰龙','SSR',['winter'],180,500,260,65,'#8f9dff',['abyss'],['moon']],
];
const SPECIES_SKILLS: Partial<Record<string,FishSkill>> = {
  fish_04:'ambush',fish_07:'shell',fish_13:'shock',fish_14:'ambush',fish_21:'freeze',fish_24:'freeze'
};
export const FISH = fishRows.map(([id,name,rarity,seasons,baseSizeCm,baseValue,stamina,basePull,color,spots,weathers]) =>
  ({id,name,rarity,seasons,baseSizeCm,baseValue,stamina,basePull,color,spots,weathers,skill:SPECIES_SKILLS[id]}));
export const BOSS_FISH: typeof FISH[number] = {
  id:'fish_25',name:'深渊鱼王',rarity:'SSR',seasons:SEASONS,baseSizeCm:225,baseValue:550,
  stamina:1000,basePull:34,color:'#726de3',spots:['abyss'],weathers:['all'],skill:'ambush'
};
export const BOSS_RULES = {cost:10, attempts:3, time:55, coins:3200, minHp:800, maxHp:1200};
export const SKILLS = {
  shell:{name:'缩壳防御',warning:.65,duration:2,tip:'伤害降低 60%'},
  shock:{name:'高压放电',warning:.8,duration:.45,tip:'松开收线，避免张力 +20'},
  freeze:{name:'极寒冰冻',warning:.75,duration:0,tip:'连续破冰 3 次'},
  ambush:{name:'深海潜行',warning:.65,duration:1.45,tip:'张力隐藏，先松手'}
};
export const ENCHANTS = {
  thunder:{name:'雷电附魔',effect:'每次开始收线有 15% 概率麻痹 1 秒，打断冲刺'},
  armor:{name:'坚甲附魔',effect:'张力断线阈值 +10%'},
  king:{name:'龙王威压',effect:'鱼的初始体力 −15%'}
};
export const ACCESSORY_SLOTS = {hook:'鱼钩',line:'鱼线',float:'浮漂'};
export const ACCESSORIES = {
  treble:{name:'三本钩',slot:'hook',price:1350,elite:true,effect:'甜区伤害 +35%，甜区宽度 −10%'},
  barb:{name:'倒刺钩',slot:'hook',price:620,elite:false,effect:'松手时鱼回血 −50%'},
  carbon:{name:'碳素防咬线',slot:'line',price:1550,elite:true,effect:'张力增长 −15%'},
  sport:{name:'高敏竞技线',slot:'line',price:780,elite:false,effect:'完美刺鱼伤害 +15%'},
  gold:{name:'黄金夜光漂',slot:'float',price:1700,elite:true,effect:'S / SSS 概率 +20%，等待咬钩时间 +25%'},
  feather:{name:'轻羽速攻漂',slot:'float',price:900,elite:false,effect:'等待咬钩时间 −30%'}
} as const;
type RodRow = [string,string,string,number,number,number,string];
const rodRows: RodRow[] = [
  ['rod_01','新手竹竿','N',12,10,0,'无特殊效果'],
  ['rod_02','玻璃钢海竿','R',20,18,5,'收线时张力增长 -10%'],
  ['rod_03','翠竹春风竿','SR',32,28,12,'春季鱼上钩率 +25%，巨物概率 +10%'],
  ['rod_04','碳素暴走竿','SR',38,24,8,'对鱼体力伤害 +20%'],
  ['rod_05','海神三叉戟竿','SSR',55,48,25,'全季节稀有鱼概率 +30%，每次溜鱼护线一次'],
];
export const RODS = rodRows.map(([id,name,rarity,power,toughness,luck,trait]) => ({id,name,rarity,power,toughness,luck,trait}));
export const BAITS = [
  {id:'bait_01',name:'普通蚯蚓',price:10,biteSpeedBonus:0,rareWeightBonus:0},
  {id:'bait_02',name:'亮片拟饵',price:35,biteSpeedBonus:.25,rareWeightBonus:.15},
  {id:'bait_03',name:'秘制鱼王饵',price:100,biteSpeedBonus:.40,rareWeightBonus:.40},
];
export const ROD_DUPLICATE_REFUNDS = {N:20,R:60,SR:200,SSR:600};
export const ROD_DRAW_WEIGHTS = [65,25,8.5,1.5];
export const BED_LEVELS = [{max:100,price:0},{max:120,price:350},{max:150,price:800}];
export const COOLER_LEVELS = [{bonus:0,price:0},{bonus:5,price:250},{bonus:10,price:550},{bonus:15,price:1000}];
export const CABIN_BUFFS = {
  cheerful:{name:'好心情',description:'幸运 +15%'},
  focus:{name:'手感火热',description:'甜区伤害 +25%'},
  magnet:{name:'鱼群引路',description:'稀有鱼权重 +30%'}
};
export const WEATHER = {
  calm:{icon:'◌',name:'平静水面',effect:'常规鱼情'},
  rain:{icon:'ϟ',name:'暴雨雷鸣',effect:'暴雨限定鱼出没 · 电鳗和龙鱼类权重 ×2'},
  moon:{icon:'☾',name:'月圆鱼潮',effect:'月圆限定鱼出没 · 皇冠巨物概率 ×2'},
  sunny:{icon:'☀',name:'微风晴空',effect:'抛竿体力消耗 −1'}
};
export const FIGHT_RULES = {warning:.6,rush:1.15,perfectMs:800,perfectLoss:.15,sweetMin:45,sweetMax:75,critical:1.35};
export const FISHING_SPOTS = {
  lake:{name:'宁静湖畔',price:0,icon:'◆',effect:'淡水鱼与本地季节鱼'},
  coral:{name:'珊瑚浅滩',price:500,icon:'✿',effect:'钓到鱼时，R 或 SR 的合计概率 +20%'},
  abyss:{name:'深海裂隙',price:2000,icon:'✦',effect:'钓到鱼时 SSR 概率 ×2，宝箱概率 ×2'}
};
export const TREASURES = {
  chest:{name:'水下宝箱',stamina:32,basePull:8,rarity:'N',loot:'chest'},
  bottle:{name:'神秘漂流瓶',stamina:23,basePull:6,rarity:'N',loot:'bottle'}
} as const;
export const AQUARIUM_RATES = [6,18,45,100];
export const AQUARIUM_CAPACITY = 4;
export const ROD_ENHANCEMENT = {max:5,power:2,toughness:1};
export const RULES = { maxEnergy:100, castCost:5, failCost:3, seasonDays:7, drawPrice:300, tenPrice:2700, pity:50,crownSaleMultiplier:2.2,
  discoveryReward:100, seasonReward:500, napRecovery:80, mealPrice:30, mealOverflow:20, auctionMs:60000, collectorRate:2.5 };

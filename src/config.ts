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
  ['fish_30','翘嘴鲌','N',['spring','summer'],26,22,46,14,'#b6d1d5',['lake'],['all']],
  ['fish_31','黑鱼（乌鳢）','R',['summer','autumn'],45,55,82,25,'#667956',['lake'],['all']],
  ['fish_32','中华鲟','SSR',['spring','autumn'],200,520,260,64,'#7e9ba4',['lake'],['moon']],
  ['fish_33','巨骨舌鱼','SSR',['summer'],220,550,270,66,'#99885a',['lake'],['sunny','rain']],
  ['fish_34','石斑鱼','R',['spring','summer','autumn'],42,58,80,24,'#8f785a',['coral'],['all']],
  ['fish_35','狮子鱼','SR',['summer','autumn'],32,130,125,36,'#dc8763',['coral'],['all']],
  ['fish_36','刺鲀','R',['spring','summer'],30,52,78,23,'#d9b878',['coral'],['all']],
  ['fish_37','蓝鳍金枪鱼','SSR',['autumn','winter'],190,480,250,63,'#5689bb',['coral'],['sunny','calm']],
  ['fish_38','翻车鱼','SR',['spring','summer'],150,145,155,40,'#a3b3bd',['abyss'],['all']],
  ['fish_39','魔鬼鱼（蝠鲼）','SR',['summer','autumn'],180,160,165,45,'#5b6e91',['abyss'],['all']],
  ['fish_40','皇带鱼','SR',['winter','spring'],240,175,170,46,'#c6b8e1',['abyss'],['moon']],
  ['fish_41','大王乌贼','SSR',['autumn','winter'],260,580,280,68,'#b675a3',['abyss'],['rain','moon']],
  ['fish_42','罗非鱼','N',['spring'],30,20,43,14,'#79b0a0',['lake'],['all']],
  ['fish_43','孔雀鱼','N',['spring'],8,22,46,15,'#ed9e91',['lake'],['all']],
  ['fish_44','胭脂鱼','SR',['spring'],57,144,146,41,'#a7a4e4',['lake'],['all']],
  ['fish_45','六角恐龙','R',['summer'],24,59,87,27,'#e7b97e',['lake'],['all']],
  ['fish_46','银龙鱼','SR',['summer'],92,148,152,39,'#82a6cb',['lake'],['all']],
  ['fish_47','食人鱼','R',['summer'],34,63,78,25,'#b478a9',['lake'],['all']],
  ['fish_48','清道夫','N',['autumn'],28,32,46,16,'#79b0a0',['lake'],['all']],
  ['fish_49','红鳟鱼','R',['autumn'],48,67,84,27,'#ed9e91',['lake'],['all']],
  ['fish_50','白鲟','SSR',['autumn'],210,470,249,58,'#a7a4e4',['lake'],['moon']],
  ['fish_51','哲罗鲑','SSR',['winter'],155,472,252,59,'#e7b97e',['lake'],['rain']],
  ['fish_52','冰纹白鲑','SR',['winter'],74,144,140,41,'#82a6cb',['lake'],['all']],
  ['fish_53','石缝杜父鱼','N',['winter'],21,26,46,17,'#b478a9',['lake'],['all']],
  ['fish_54','海马','R',['spring'],16,61,84,24,'#79b0a0',['coral'],['all']],
  ['fish_55','石首鱼','R',['spring'],52,63,87,25,'#ed9e91',['coral'],['all']],
  ['fish_56','花纹蝶鱼','N',['spring'],19,32,55,16,'#a7a4e4',['coral'],['all']],
  ['fish_57','剑吻鲨','SSR',['summer'],200,484,240,61,'#e7b97e',['coral'],['rain']],
  ['fish_58','黄花鱼','R',['summer'],48,53,81,24,'#82a6cb',['coral'],['all']],
  ['fish_59','珊瑚鹦嘴鱼','SR',['summer'],66,142,146,40,'#b478a9',['coral'],['all']],
  ['fish_60','多宝鱼','R',['autumn'],51,57,87,26,'#79b0a0',['coral'],['all']],
  ['fish_61','波士顿龙虾','SR',['autumn'],63,146,152,42,'#ed9e91',['coral'],['all']],
  ['fish_62','锤头鲨','SSR',['autumn'],230,478,240,58,'#a7a4e4',['coral'],['moon']],
  ['fish_63','翻车鲀','SR',['winter'],87,150,143,40,'#e7b97e',['coral'],['all']],
  ['fish_64','帝王蟹','SSR',['winter'],124,482,246,60,'#82a6cb',['coral'],['moon']],
  ['fish_65','银斑雀鲷','N',['winter'],13,34,52,17,'#b478a9',['coral'],['all']],
  ['fish_66','电鳐','SR',['spring'],100,140,152,39,'#79b0a0',['abyss'],['all']],
  ['fish_67','深海巨口鱼','SSR',['spring'],170,472,240,59,'#ed9e91',['abyss'],['rain']],
  ['fish_68','暮光银鳚','N',['spring'],27,24,46,16,'#a7a4e4',['abyss'],['all']],
  ['fish_69','矛尾鱼','SSR',['summer'],185,476,246,61,'#e7b97e',['abyss'],['rain']],
  ['fish_70','带鱼','R',['summer'],112,61,87,24,'#82a6cb',['abyss'],['all']],
  ['fish_71','翻身鳐','SR',['summer'],128,150,152,40,'#b478a9',['abyss'],['all']],
  ['fish_72','安康鱼','SR',['autumn'],96,152,140,41,'#79b0a0',['abyss'],['all']],
  ['fish_73','水滴鱼','R',['autumn'],29,67,81,27,'#ed9e91',['abyss'],['all']],
  ['fish_74','星纹腔棘龙','SSR',['autumn'],245,470,246,58,'#a7a4e4',['abyss'],['moon']],
  ['fish_75','海天使','N',['winter'],12,22,52,15,'#e7b97e',['abyss'],['all']],
  ['fish_76','裂隙幽灵鲨','SR',['winter'],138,144,152,41,'#82a6cb',['abyss'],['all']],
  ['fish_77','月脊鲸鲛','SSR',['winter'],260,476,240,61,'#b478a9',['abyss'],['rain']],
];
const SPECIES_SKILLS: Partial<Record<string,FishSkill>> = {
  fish_04:'ambush',fish_07:'shell',fish_13:'shock',fish_14:'ambush',fish_21:'freeze',fish_24:'freeze',
  fish_35:'shock',fish_36:'shell',fish_41:'ambush'
};
export const FISH = fishRows.map(([id,name,rarity,seasons,baseSizeCm,baseValue,stamina,basePull,color,spots,weathers]) =>
  ({id,name,rarity,seasons,baseSizeCm,baseValue,stamina,basePull,color,spots,weathers,skill:SPECIES_SKILLS[id]}));
export const BOSS_FISH: typeof FISH[number] = {
  id:'fish_25',name:'深渊鱼王',rarity:'SSR',seasons:SEASONS,baseSizeCm:225,baseValue:550,
  stamina:1000,basePull:34,color:'#726de3',spots:['abyss'],weathers:['all'],skill:'ambush'
};
export const SEASON_BOSSES = [
  {...BOSS_FISH,id:'fish_26',name:'翡翠千岁鲤',color:'#68d7a4',skills:['shell','ambush']},
  {...BOSS_FISH,id:'fish_27',name:'雷暴巨鳗皇',color:'#b299ff',skills:['shock','ambush']},
  {...BOSS_FISH,id:'fish_28',name:'黄金霸王蟹',color:'#f2b65e',skills:['shell','shock']},
  {...BOSS_FISH,id:'fish_29',name:'极地冰龙王',color:'#a9e8ff',skills:['freeze','ambush']},
] as const;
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
  feather:{name:'轻羽速攻漂',slot:'float',price:900,elite:false,effect:'等待咬钩时间 −30%'},
  plainHook:{name:'铁制圆钩',slot:'hook',price:180,elite:false,effect:'甜区伤害 +8%'},
  abyssHook:{name:'裂隙重钩',slot:'hook',price:2900,elite:true,effect:'甜区伤害 +45%'},
  plainLine:{name:'棉纤线',slot:'line',price:180,elite:false,effect:'张力增长 −5%'},
  titanLine:{name:'海渊钛线',slot:'line',price:3000,elite:true,effect:'张力增长 −22%'},
  plainFloat:{name:'软木浮漂',slot:'float',price:180,elite:false,effect:'等待咬钩时间 −10%'},
  sportFloat:{name:'竞技流线漂',slot:'float',price:720,elite:false,effect:'等待咬钩时间 −18%'}
} as const;
export const ACCESSORY_GRADES={treble:'SR',barb:'R',carbon:'SR',sport:'R',gold:'SSR',feather:'SR',plainHook:'N',abyssHook:'SSR',plainLine:'N',titanLine:'SSR',plainFloat:'N',sportFloat:'R'};
export const ACCESSORY_SERIES={treble:'竞技',barb:'深海',carbon:'深海',sport:'竞技',gold:'深海',feather:'竞技',plainHook:'基础',abyssHook:'深海',plainLine:'基础',titanLine:'深海',plainFloat:'基础',sportFloat:'竞技'};
type RodRow = [string,string,string,number,number,number,string,string?];
const rodRows: RodRow[] = [
  ['rod_01','新手竹竿','N',12,10,0,'无特殊效果'],
  ['rod_02','玻璃钢海竿','R',20,18,5,'收线时张力增长 -10%'],
  ['rod_03','翠竹春风竿','SR',32,28,12,'春季限定鱼权重 +25%，巨物概率 +15%','spring'],
  ['rod_04','碳素暴走竿','SR',38,24,8,'伤害 +25%，张力增长 +10%','summer'],
  ['rod_05','炽焰海神戟','SSR',55,48,25,'稀有鱼权重 +25%，护线一次并反击 15%','summer'],
  ['rod_06','青柳竹竿','N',13,11,1,'春季 15% 概率免耗体力','spring'],
  ['rod_07','花瓣玻璃竿','R',21,19,5,'春季限定鱼权重 +15%，张力增长 −10%','spring'],
  ['rod_08','春雨柔韧竿','SR',30,31,9,'甜区宽度 +12%，连击叠层速度 ×2','spring'],
  ['rod_09','翡翠龙王竿','SSR',53,46,24,'20% 一竿双鱼，春季鱼卡售价 +20%','spring'],
  ['rod_10','晒盐木竿','N',14,10,1,'夏季晴天咬钩加快 15%','summer'],
  ['rod_11','珊瑚海竿','R',22,18,6,'珊瑚浅滩伤害 +15%','summer'],
  ['rod_12','雷鸣避雷竿','SR',33,27,10,'免疫放电，暴雨稀有鱼权重 +35%','summer'],
  ['rod_13','芦苇轻竿','N',13,12,1,'松手鱼回血 −20%','autumn'],
  ['rod_14','枫叶长竿','R',22,20,5,'左右拉扯速度 +30%','autumn'],
  ['rod_15','金秋丰收竿','SR',33,28,10,'钓获鱼卡兑换 +25%，鱼拉力 +10%','autumn'],
  ['rod_16','琥珀聚宝竿','SR',32,29,12,'SSS 与皇冠跃迁阈值降至 1.35','autumn'],
  ['rod_17','黄金霸主竿','SSR',54,46,22,'免疫缩壳，钓获 S 或 SSS 额外 +100 金币','autumn'],
  ['rod_18','冻木短竿','N',13,12,1,'冬季抛竿体力消耗 −1','winter'],
  ['rod_19','冰晶碳竿','R',21,21,5,'破冰只需 2 次','winter'],
  ['rod_20','极地破冰竿','SR',34,30,10,'破冰只需 1 次，冬季稀有鱼权重 +25%','winter'],
  ['rod_21','雪绒耐寒竿','SR',31,34,9,'基础断线阈值 115%','winter'],
  ['rod_22','深渊支配者','SSR',54,48,23,'免疫潜行和缩壳，深海裂隙甜区伤害 +30%','winter'],
  ['rod_23','海神三叉戟竿','SSR',55,48,25,'全季节稀有鱼权重 +30%，护线一次'],
  ['rod_24','精钢远投竿','SR',31,29,10,'收线张力增长 −10%'],
];
export const RODS = rodRows.map(([id,name,rarity,power,toughness,luck,trait,season]) => ({id,name,rarity,power,toughness,luck,trait,season}));
export const BAITS = [
  {id:'bait_01',name:'普通蚯蚓',price:10,biteSpeedBonus:0,rareWeightBonus:0},
  {id:'bait_02',name:'亮片拟饵',price:35,biteSpeedBonus:.25,rareWeightBonus:.15},
  {id:'bait_03',name:'秘制鱼王饵',price:60,biteSpeedBonus:.40,rareWeightBonus:.40},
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
  discoveryReward:100, seasonReward:500, mealPrice:50, mealRecovery:40, auctionMs:60000, collectorRate:2.5 };

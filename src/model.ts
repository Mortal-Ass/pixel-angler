import {AQUARIUM_CAPACITY,AQUARIUM_RATES,BAITS,BED_LEVELS,CABIN_BUFFS,COOLER_LEVELS,FISH,FIGHT_RULES,FISHING_SPOTS,MULTIPLIERS,RANKS,RODS,ROD_DRAW_WEIGHTS,ROD_DUPLICATE_REFUNDS,ROD_ENHANCEMENT,RULES,SEASONS,TREASURES,WEATHER} from './config.js';
import type {SpotId,WeatherId} from './config.js';
import {ACCESSORIES,ACCESSORY_GRADES,ACCESSORY_SERIES,ACCESSORY_SLOTS,BOSS_FISH,SEASON_BOSSES,BOSS_RULES,ENCHANTS,SKILLS} from './config.js';
import type {FishSkill} from './config.js';

type Fish = typeof FISH[number];
type Rod = typeof RODS[number];
type Bait = typeof BAITS[number];
type SaleMode = 'fixed' | 'auction';
type Card = {id:string; fishId:string; rarity:string; sizeRatio:number; sizeCm:number; grade:string; saleBonus?:number; crown:boolean; locked?:boolean};
type LootKind = keyof typeof TREASURES;
type Encounter = Fish | typeof TREASURES[LootKind];
type AccessoryId=keyof typeof ACCESSORIES;
type EnchantId=keyof typeof ENCHANTS;
type Slot=keyof typeof ACCESSORY_SLOTS;
type Direction=-1|0|1;
export const RAID_AFFIXES={
  armor:{name:'铜皮铁骨',effect:'非甜区伤害减半',hint:'推荐三本钩或高甜区伤害鱼竿'},
  regen:{name:'嗜血再生',effect:'松手回血翻倍',hint:'推荐倒刺钩'},
  storm:{name:'高压雷场',effect:'放电更频繁，金币和强化石奖励 ×1.5',hint:'推荐雷鸣避雷竿'}
};
type RaidAffix=keyof typeof RAID_AFFIXES;
type BossRaid={bossId?:string;day:number;maxHp:number;hp:number;attempts:number;won:boolean;
  star?:number;baseHp?:number;affix?:RaidAffix;phaseSkill?:FishSkill;enraged?:boolean};
type Fight = {fish:Encounter; card:Card|null; rod:Rod; tension:number; hp:number; maxHp:number; basePull:number; stance:'swim'|'warn'|'rush'; until:number;
  comboTime:number; combo:number; releaseTime:number;
  shield:boolean; sweetBonus:number; critical:boolean; build:ReturnType<typeof fightBuild>;
  position:number; edgeTime:number; direction:Direction; stunned:number; reeling:boolean;
  skills:FishSkill[]; skillIndex:number; skillPhase:'ready'|'warn'|'active'; skillTime:number; ice:number;
  boss:boolean; recoverCap:number; time:number; phaseTwo:boolean; phaseSkill?:FishSkill; affix?:RaidAffix};
type Order = {id:string; card:Card; mode:SaleMode; price:number; buyout:number; created:number; ends:number;
  nextBid:number; bid:number; bidder:string; collectorFloor?:number; status:'active' | 'sold' | 'expired'};
type Daily = {day:number;weather:WeatherId;target:string;collector:string;collectorGrade:'S'|'SSS';
  catches:number;crowns:number;claimed:string[];catchGoal:number};
type GameState = {version:number; coins:number; energy:number; day:number; season:string; cards:Card[];
  dex:Record<string,{best:Card;claimed:boolean;stamp?:boolean;stampSSS?:boolean;stampClaimed?:boolean}>; rods:Record<string,number>; equippedRod:string;
  dexMilestones:Partial<Record<string,boolean>>;
  seasonRewards:Partial<Record<string,boolean>>;
  bedLevel:number; coolerLevel:number; cabinBuff:{id:keyof typeof CABIN_BUFFS;day:number}|null;
  catchLog:{day:number;count:number;best:Card|null};
  daily:Daily|null; tickets:number; title:string;
  spot:SpotId; unlockedSpots:SpotId[]; aquarium:Card[]; loot:Record<LootKind,number>;
  blessing:number; stones:number; enhancements:Partial<Record<string,number>>;
  shards:number; accessoryPity:number;
  accessories:Partial<Record<AccessoryId,number>>; loadouts:Record<string,Partial<Record<Slot,AccessoryId>>>;
  enchants:Partial<Record<string,EnchantId>>;
  bossRaid:BossRaid|null;
  raidWins:number;
  records:{caught:number;snaps:number;perfect:number;crowns:number;bounties:number;shipBuys:number};
  bait:Record<string,number>; equippedBait:string; pity:number; orders:Order[];
  market:{card:Card;price:number;seller:string;sold?:boolean;ship?:boolean}[]; marketDay:number; muted:boolean};
const SAVE_KEY = 'pixel-angler-v1';
const SAVE_VERSION = 2;
const LEGACY_FISH_IDS: Record<string,string> = {
  fish_01:'fish_01',fish_02:'fish_06',fish_03:'fish_08',fish_04:'fish_11',fish_05:'fish_13',
  fish_06:'fish_16',fish_07:'fish_19',fish_08:'fish_21',fish_09:'fish_24',fish_10:'fish_04'
};
export const clamp = (value,min,max) => Math.min(max,Math.max(min,value));
export const uid = () => globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36)+Math.random().toString(36).slice(2);
export const fishById = id => FISH.find(fish => fish.id === id)??[BOSS_FISH,...SEASON_BOSSES].find(fish=>fish.id===id);
export const rodById = id => RODS.find(rod => rod.id === id);
export const baitById = id => BAITS.find(bait => bait.id === id);
export const seasonIndex = day => Math.floor((day-1)/RULES.seasonDays)%SEASONS.length;
export const currentSeason = day => SEASONS[seasonIndex(day)];
export const dayOfSeason = day => (day-1)%RULES.seasonDays+1;

export function freshGame(): GameState {
  return {version:SAVE_VERSION,coins:500,energy:100,day:1,season:'spring',cards:[],dex:{},dexMilestones:{},seasonRewards:{},rods:{rod_01:1},
    equippedRod:'rod_01',bait:{bait_01:5,bait_02:0,bait_03:0},equippedBait:'bait_01',
    pity:0,orders:[],market:[],marketDay:0,muted:false,bedLevel:0,coolerLevel:0,cabinBuff:null,
    catchLog:{day:1,count:0,best:null},daily:null,tickets:0,title:'first',
    spot:'lake',unlockedSpots:['lake'],aquarium:[],loot:{chest:0,bottle:0},blessing:0,stones:0,enhancements:{},
    shards:0,accessoryPity:0,accessories:{},loadouts:{},enchants:{},bossRaid:null,raidWins:0,
    records:{caught:0,snaps:0,perfect:0,crowns:0,bounties:0,shipBuys:0}};
}

function restoreGame(saved): GameState {
    const state: GameState = {...freshGame(), ...saved};
    if (saved && (saved.version ?? 1)<SAVE_VERSION) {
      const migrateCard = (card: Card): Card => ({...card,fishId:LEGACY_FISH_IDS[card.fishId] ?? card.fishId});
      state.cards = state.cards.map(migrateCard);
      state.dex = Object.fromEntries(Object.entries(state.dex).map(([id,entry])=>[
        LEGACY_FISH_IDS[id] ?? id,{...entry,best:migrateCard(entry.best)}
      ]));
      state.orders = state.orders.map(order=>({...order,card:migrateCard(order.card)}));
      state.market = state.market.map(offer=>({...offer,card:migrateCard(offer.card)}));
      state.version = SAVE_VERSION;
    }
    if(saved?.spot==='reef') state.spot='coral';
    if(saved?.unlockedSpots?.includes('reef')){
      state.unlockedSpots=[...new Set<SpotId>(saved.unlockedSpots.map(id=>id==='reef'?'coral':id))];
    }
    if(state.daily){
      if(saved.daily.weather==='storm') state.daily.weather='rain';
      if(saved.daily.weather==='breeze') state.daily.weather='sunny';
    }
    if (state.cabinBuff && !Object.hasOwn(CABIN_BUFFS,state.cabinBuff.id)) state.cabinBuff=null;
    const best=state.catchLog?.best;
    if(best?.grade==='SSS'&&state.dex[best.fishId]) state.dex[best.fishId].stampSSS=true;
    for(const entry of Object.values(state.dex)) entry.stamp=entry.stampSSS===true||isCrownRecord(entry.best);
    state.energy=Math.min(state.energy,energyCap(state));
    return state;
}
export function hasSave(){
  try {return localStorage.getItem(SAVE_KEY)!==null;}
  catch {return false;}
}
export function loadGame(): GameState {
  try {
    return restoreGame(JSON.parse(localStorage.getItem(SAVE_KEY)));
  } catch {
    return freshGame();
  }
}

export async function exportSaveCode() {
  const json=localStorage.getItem(SAVE_KEY);
  if(!json) throw new Error('未找到本地存档');
  let bytes=new TextEncoder().encode(JSON.stringify(JSON.parse(json)));
  if(typeof CompressionStream==='function'){
    try {
      const stream=new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));
      bytes=new Uint8Array(await new Response(stream).arrayBuffer());
    } catch { /* Use compact JSON if compression is unavailable. */ }
  }
  let binary='';
  for(let i=0;i<bytes.length;i+=8192) binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(binary);
}

// Imported data enters the same render and simulation paths as local saves.
// Validate references and strings as well as numeric fields before committing it.
export async function parseSaveCode(code:string) {
  const base64=code.replace(/\s/g,'');
  if(!base64||base64.length>7_000_000) throw new Error('存档码为空或过长');
  let bytes=Uint8Array.from(atob(base64),char=>char.charCodeAt(0));
  if(bytes[0]===31&&bytes[1]===139){
    const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
    const chunks=[];
    let length=0;
    for(let next=await reader.read();!next.done;next=await reader.read()){
      length+=next.value.length;
      if(length>12_000_000){await reader.cancel();throw new Error('存档过长');}
      chunks.push(next.value);
    }
    bytes=new Uint8Array(length);
    let offset=0;
    for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  }
  const raw=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
  const n=(value,max=Number.MAX_SAFE_INTEGER)=>Number.isFinite(value)&&value>=0&&value<=max;
  const count=(value,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(value)&&n(value,max);
  const bool=value=>typeof value==='boolean';
  const id=value=>typeof value==='string'&&/^[\w-]{1,90}$/.test(value);
  const text=value=>typeof value==='string'&&value.length<=80&&!/[<>"'&]/.test(value);
  const map=(value,key,test)=>object(value)&&Object.entries(value).every(([k,v])=>key(k)&&test(v,k));
  const rows=(value,test)=>Array.isArray(value)&&value.every(test);
  const has=(record,key)=>typeof key==='string'&&Object.hasOwn(record,key);
  const check=(ok:boolean)=>{if(!ok) throw new Error('存档结构或数值不合法');};
  check(object(raw)&&count(raw.version??1,SAVE_VERSION)&&count(raw.day)&&raw.day>=1&&count(raw.coins)&&n(raw.energy)
    &&object(raw.rods)&&Array.isArray(raw.cards)&&object(raw.dex));
  const s=restoreGame(raw);
  const card=c=>object(c)&&id(c.id)&&Boolean(fishById(c.fishId))&&RANKS.includes(c.rarity)&&['C','B','A','S','SSS'].includes(c.grade)
    &&n(c.sizeRatio,1.501)&&c.sizeRatio>=.599&&n(c.sizeCm,1000)&&(c.saleBonus===undefined||[.2,.25].includes(c.saleBonus))&&bool(c.crown)&&(c.locked===undefined||bool(c.locked));
  check(count(s.bedLevel,BED_LEVELS.length-1)&&count(s.coolerLevel,COOLER_LEVELS.length-1)
    &&map(s.rods,k=>Boolean(rodById(k)),v=>count(v))&&Boolean(rodById(s.equippedRod))&&s.rods[s.equippedRod]>0
    &&BAITS.every(b=>count(s.bait?.[b.id]))&&(!s.equippedBait||Boolean(baitById(s.equippedBait)))
    &&has(FISHING_SPOTS,s.spot)&&rows(s.unlockedSpots,v=>has(FISHING_SPOTS,v))&&s.unlockedSpots.includes(s.spot));
  check(rows(s.cards,card)&&rows(s.aquarium,card)&&s.aquarium.length<=AQUARIUM_CAPACITY
    &&map(s.dex,k=>Boolean(fishById(k)),(v,k)=>object(v)&&card(v.best)&&v.best.fishId===k&&bool(v.claimed)
      &&(v.stamp===undefined||bool(v.stamp))&&(v.stampSSS===undefined||bool(v.stampSSS))&&(v.stampClaimed===undefined||bool(v.stampClaimed)))
    &&map(s.dexMilestones,k=>DEX_GOALS.some(goal=>goal.id===k),bool)
    &&rows(s.market,v=>object(v)&&card(v.card)&&count(v.price)&&text(v.seller))
    &&rows(s.orders,o=>object(o)&&id(o.id)&&card(o.card)&&['fixed','auction'].includes(o.mode)
      &&['active','sold','expired'].includes(o.status)&&[o.price,o.buyout,o.created,o.ends,o.nextBid,o.bid,o.collectorFloor??0].every(v=>count(v))
      &&o.ends>=o.created&&o.ends-o.created<=RULES.auctionMs&&o.nextBid>=o.created&&text(o.bidder)));
  const held=[...s.cards,...s.aquarium,...s.orders.filter(o=>o.status==='active').map(o=>o.card)];
  check(new Set(held.map(c=>c.id)).size===held.length&&new Set(s.orders.map(o=>o.id)).size===s.orders.length);
  check([s.pity,s.accessoryPity,s.shards,s.tickets,s.stones,s.blessing,s.marketDay,s.loot?.chest,s.loot?.bottle,s.raidWins].every(v=>count(v))&&bool(s.muted)&&text(s.title)
    &&map(s.seasonRewards,k=>SEASONS.includes(k),bool)&&Object.keys(freshGame().records).every(k=>count(s.records?.[k]))
    &&count(s.catchLog?.day)&&count(s.catchLog?.count)&&(s.catchLog.best===null||card(s.catchLog.best)));
  check(map(s.enhancements,k=>Boolean(rodById(k)),v=>count(v,ROD_ENHANCEMENT.max))&&map(s.enchants,k=>Boolean(rodById(k)),v=>has(ENCHANTS,v))
    &&map(s.accessories,k=>has(ACCESSORIES,k),v=>count(v))
    &&map(s.loadouts,k=>Boolean(rodById(k)),v=>map(v,k=>has(ACCESSORY_SLOTS,k),(a,k)=>has(ACCESSORIES,a)&&ACCESSORIES[a].slot===k&&s.accessories[a]>0)));
  const d=s.daily,b=s.bossRaid;
  check(d===null||(object(d)&&count(d.day)&&has(WEATHER,d.weather)&&Boolean(fishById(d.target))&&Boolean(fishById(d.collector))
    &&['S','SSS'].includes(d.collectorGrade)&&[d.catches,d.crowns,d.catchGoal].every(v=>count(v))
    &&rows(d.claimed,v=>['delivery','quality','crown'].includes(v))));
  check(b===null||(object(b)&&count(b.day)&&count(b.maxHp,raidMaxHp(BOSS_RULES.maxHp,5))&&b.maxHp>=BOSS_RULES.minHp
    &&(b.star===undefined||(count(b.star,5)&&b.star>=1))&&(b.baseHp===undefined||(count(b.baseHp,BOSS_RULES.maxHp)&&b.baseHp>=BOSS_RULES.minHp))
    &&(b.affix===undefined||has(RAID_AFFIXES,b.affix))&&(b.phaseSkill===undefined||has(SKILLS,b.phaseSkill))&&(b.enraged===undefined||bool(b.enraged))
    &&(b.bossId===undefined||SEASON_BOSSES.some(f=>f.id===b.bossId))&&n(b.hp,b.maxHp)&&count(b.attempts,BOSS_RULES.attempts)&&bool(b.won)));
  check(s.cabinBuff===null||count(s.cabinBuff.day));
  return s;
}

export const cardLocked = (card:Card) => card.locked===true;
export const lowCardEligible = (card:Card) => !cardLocked(card)&&['C','B'].includes(card.grade);
export function redeemCards(state:GameState,ids:Set<string>) {
  const cards=state.cards.filter(card=>ids.has(card.id)&&!cardLocked(card));
  if(!cards.length) return {count:0,coins:0};
  const coins=cards.reduce((sum,card)=>sum+exchangeValue(state,card),0);
  const spent=new Set(cards.map(card=>card.id));
  state.cards=state.cards.filter(card=>!spent.has(card.id));
  state.coins+=coins;
  return {count:cards.length,coins};
}

export function saveGame(state: GameState) {
  try {
    state.season = currentSeason(state.day);
    localStorage.setItem(SAVE_KEY,JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

function weighted<T>(items: T[], weights: number[], rng: () => number): T {
  let pick = rng()*weights.reduce((sum,weight)=>sum+weight,0);
  return items.find((_,index)=>(pick-=weights[index])<0) ?? items.at(-1);
}

const STORM_FISH = new Set(['fish_09','fish_13','fish_19','fish_24']);
export function fishPool(season: string, spot: SpotId, weather: WeatherId, species=FISH) {
  const local=species.filter(fish=>fish.spots.includes(spot));
  const matches=local.filter(fish=>fish.seasons.includes(season)&&(fish.weathers.includes('all')||fish.weathers.includes(weather)));
  if(matches.length) return matches;
  return local.filter(fish=>fish.weathers.includes('all'));
}

export function chooseFish(season: string, spot: SpotId, weather: WeatherId, rod: Rod, bait: Bait | null, rng=Math.random, state?:GameState, blessed=false) {
  const local=fishPool(season,spot,weather);
  const eligible=blessed?local.filter(fish=>fish.rarity!=='N'):local;
  const pool=eligible.length?eligible:local;
  const weights=pool.map(fish=>{
    const rank = RANKS.indexOf(fish.rarity);
    let weight = [66,27,9,2][rank];
    if (rank>0) weight *= 1+(bait?.rareWeightBonus ?? 0)+(rod.id==='rod_23'?.3:rod.id==='rod_05'?.25:rod.id==='rod_12'&&weather==='rain'?.35:rod.id==='rod_20'&&season==='winter'?.25:0);
    if(season==='spring'&&fish.seasons.length===1) weight*=rod.id==='rod_03'?1.25:rod.id==='rod_07'?1.15:1;
    if (state && activeBuff(state)==='magnet' && rank>0) weight *= 1.3;
    if (weather==='rain' && STORM_FISH.has(fish.id)) weight *= 2;
    return weight;
  });
  if(spot!=='lake'){
    const boosted=pool.map(fish=>spot==='coral'?['R','SR'].includes(fish.rarity):fish.rarity==='SSR');
    const total=weights.reduce((sum,weight)=>sum+weight,0);
    const group=weights.reduce((sum,weight,index)=>sum+(boosted[index]?weight:0),0);
    if(group<=0 || group>=total) return weighted(pool,weights,rng);
    const target=Math.max(group/total,Math.min(.99,group/total*(spot==='coral'?1.2:2)));
    const factor=target*(total-group)/(group*(1-target));
    return weighted(pool,weights.map((weight,index)=>boosted[index]?weight*factor:weight),rng);
  }
  return weighted(pool,weights,rng);
}

export function chooseEncounter(season: string, rod: Rod, bait: Bait | null, state: GameState, blessed: boolean, rng=Math.random): Encounter {
  if(!blessed){
    const roll=rng();
    const chestChance=state.spot==='abyss'?.10:.05;
    if(roll<chestChance) return TREASURES.chest;
    if(roll<(state.spot==='abyss'?.15:.10)) return TREASURES.bottle;
  }
  return chooseFish(season,state.spot,state.daily?.weather??'calm',rod,bait,rng,state,blessed||bait?.id==='bait_03');
}

export function openTreasure(state: GameState, kind: LootKind, rng=Math.random) {
  if(!state.loot[kind]) return null;
  state.loot[kind]--;
  const roll=rng();
  if(kind==='bottle'){
    if(roll<.5){state.coins+=300;return {title:'渔夫的藏宝图',text:'照着瓶中地图找到了 300 金币。'};}
    state.blessing+=3;
    return {title:'神秘祝福',text:'接下来 3 次抛竿必遇到 R 及以上鱼种。已有祝福次数可叠加。'};
  }
  if(roll<.4){
    const coins=550+Math.floor(rng()*451);
    state.coins+=coins;
    return {title:'一匣沉金',text:'获得 '+coins+' 金币。'};
  }
  if(roll<.68){
    state.bait.bait_03+=5;
    return {title:'深水补给',text:'获得秘制鱼王饵 ×5。'};
  }
  if(roll<.84){
    const item=awardAccessory(state,false,rng);
    return {title:'沉没钓具箱',text:'获得配件【'+item.name+'】。'};
  }
  state.stones++;
  return {title:'鱼竿强化石',text:'获得强化石 ×1，可在鱼竿库强化鱼竿。'};
}

export function selectSpot(state: GameState, id: string) {
  if(!Object.hasOwn(FISHING_SPOTS,id)) return false;
  const spot=id as SpotId;
  if(!state.unlockedSpots.includes(spot)){
    if(state.coins<FISHING_SPOTS[spot].price) return false;
    state.coins-=FISHING_SPOTS[spot].price;
    state.unlockedSpots.push(spot);
  }
  state.spot=spot;
  return true;
}

export function reinforceRod(state: GameState, id: string) {
  const level=state.enhancements[id]??0;
  if(!state.rods[id]||state.stones<1||level>=ROD_ENHANCEMENT.max) return false;
  state.stones--;
  state.enhancements[id]=level+1;
  return true;
}

export const tankYield = (card: Card) => Math.floor(AQUARIUM_RATES[RANKS.indexOf(card.rarity)]*(card.crown?1.5:1));
export const aquariumIncome = (state: GameState) => state.aquarium.reduce((total,card)=>total+tankYield(card),0);
export function moveTankFish(state: GameState, id: string, add: boolean) {
  if(add && state.aquarium.length>=AQUARIUM_CAPACITY) return false;
  const from=add?state.cards:state.aquarium;
  const index=from.findIndex(card=>card.id===id);
  if(index<0) return false;
  const [card]=from.splice(index,1);
  (add?state.aquarium:state.cards).push(card);
  return true;
}

function boostSizeRoll(roll:number,cutoff:number,multiplier:number) {
  if(multiplier===1) return roll;
  const target=Math.max(0,1-(1-cutoff)*multiplier);
  return roll<target?roll/target*cutoff:cutoff+(roll-target)/(1-target)*(1-cutoff);
}
export function makeCard(fish: Fish, rod: Rod, rng=Math.random, crownMultiplier=1, largeMultiplier=1): Card {
  const luckBonus = (rod.luck ?? 0) / 100;
  const exponent=1/(1+luckBonus*2);
  const sss=rod.id==='rod_16'?1.35:1.4;
  const roll=boostSizeRoll(rng(),((1.25-.6)/.9)**(1/exponent),largeMultiplier*(rod.id==='rod_03'?1.15:1));
  const applied=RANKS.indexOf(fish.rarity)<2?boostSizeRoll(roll,((sss-.6)/.9)**(1/exponent),crownMultiplier):roll;
  return cardFromSize(fish,.6+.9*Math.pow(applied,exponent),false,sss);
}
function cardFromSize(fish:Fish,sizeRatio:number,forcedCrown=false,sss=1.4):Card {
  const grade = sizeRatio<.85?'C':sizeRatio<1.05?'B':sizeRatio<1.25?'A':sizeRatio<sss?'S':'SSS';
  const promotes = grade==='SSS' && RANKS.indexOf(fish.rarity)<2;
  const crown = forcedCrown||promotes;
  const rarity = promotes?RANKS[RANKS.indexOf(fish.rarity)+1]:fish.rarity;
  return {id:uid(),fishId:fish.id,rarity,sizeRatio,sizeCm:Math.round(fish.baseSizeCm*sizeRatio*10)/10,grade,crown};
}

const fusionRatios:Record<string,number>={C:.95,B:1.15,A:1.33,S:1.45};
export function fusionGroups(state:GameState,includeLocked=false) {
  const groups=new Map<string,Card[]>();
  for(const card of state.cards){
    if((!includeLocked&&cardLocked(card))||!Object.hasOwn(fusionRatios,card.grade)) continue;
    const key=card.fishId+'/'+card.grade;
    const group=groups.get(key)??[];
    group.push(card);groups.set(key,group);
  }
  return [...groups].map(([id,cards])=>({id,cards})).filter(group=>group.cards.length>=3);
}
export function fuseCards(state:GameState,id:string) {
  const group=fusionGroups(state).find(group=>group.id===id);
  if(!group) return null;
  const [first]=group.cards;
  const spent=new Set([...group.cards].sort((a,b)=>a.sizeRatio-b.sizeRatio).slice(0,3).map(card=>card.id));
  const fused=cardFromSize(fishById(first.fishId),fusionRatios[first.grade],first.grade==='S');
  state.cards=state.cards.filter(card=>!spent.has(card.id));
  collect(state,fused,'fusion');
  return fused;
}

export function enchantFor(card:Card):EnchantId|null {
  const fish=fishById(card.fishId);
  if(fish.skill==='shock') return 'thunder';
  if(fish.skill==='shell') return 'armor';
  return fish.rarity==='SSR'?'king':null;
}
export function sacrificeCard(state:GameState,id:string) {
  const index=state.cards.findIndex(card=>card.id===id);
  if(index<0||cardLocked(state.cards[index])) return null;
  const enchant=enchantFor(state.cards[index]);
  if(!enchant || enchant===state.enchants[state.equippedRod]) return null;
  state.cards.splice(index,1);
  state.enchants[state.equippedRod]=enchant;
  return enchant;
}
function awardAccessory(state:GameState,elite:boolean,rng:()=>number){
  const ids=(Object.keys(ACCESSORIES) as AccessoryId[]).filter(id=>!elite||ACCESSORIES[id].elite);
  const unowned=ids.filter(id=>!state.accessories[id]);
  const options=unowned.length?unowned:ids;
  const id=options[Math.floor(rng()*options.length)];
  state.accessories[id]=(state.accessories[id]??0)+1;
  return ACCESSORIES[id];
}
export function buyAccessory(state:GameState,id:AccessoryId) {
  if(!Object.hasOwn(ACCESSORIES,id)) return false;
  const item=ACCESSORIES[id];
  if(!item || state.accessories[id] || state.coins<item.price) return false;
  state.coins-=item.price;state.accessories[id]=1;
  return true;
}
export function equipAccessory(state:GameState,slot:Slot,id:AccessoryId|'') {
  if(!Object.hasOwn(ACCESSORY_SLOTS,slot) || (id && (!state.accessories[id]||ACCESSORIES[id]?.slot!==slot))) return false;
  const gear=state.loadouts[state.equippedRod]??={};
  if(id) gear[slot]=id;
  else delete gear[slot];
  return true;
}
export function fightBuild(state?:GameState,rodId=state?.equippedRod){
  const gear=state?.loadouts[state.equippedRod]??{};
  const enchant=state?.enchants[state.equippedRod];
  const id=rodId;
  const series=gear.hook&&gear.line&&gear.float&&ACCESSORY_SERIES[gear.hook]===ACCESSORY_SERIES[gear.line]&&ACCESSORY_SERIES[gear.line]===ACCESSORY_SERIES[gear.float]?ACCESSORY_SERIES[gear.hook]:null;
  const width=(gear.hook==='treble'?1.5:0)-(id==='rod_08'?1.8:0);
  return {enchant,series,sweetMin:FIGHT_RULES.sweetMin+width,sweetMax:FIGHT_RULES.sweetMax-width,
    sweetDamage:(gear.hook==='treble'?1.35:gear.hook==='abyssHook'?1.45:gear.hook==='plainHook'?1.08:1)*(id==='rod_22'&&state?.spot==='abyss'?1.3:1),
    recovery:(gear.hook==='barb'?.5:1)*(id==='rod_13'?.8:1),
    rise:(gear.line==='carbon'?.85:gear.line==='titanLine'?.78:gear.line==='plainLine'?.95:1)*(series==='深海'?.9:1)*(id==='rod_04'?1.1:1),
    hookDamage:gear.line==='sport'?1.15:1,large:gear.float==='gold'?1.2:1,
    wait:(gear.float==='gold'?1.25:gear.float==='feather'?.7:gear.float==='plainFloat'?.9:gear.float==='sportFloat'?.82:1)
      *(series==='基础'?.9:1)*(id==='rod_10'&&state?.daily?.weather==='sunny'&&currentSeason(state.day)==='summer'?1/1.15:1),
    tensionMax:100+(enchant==='armor'?10:0)+(id==='rod_21'?15:0),
    steer:id==='rod_14'?1.3:1,combo:id==='rod_08'?2:1,extraCrit:series==='竞技'?.15:0,
    damage:id==='rod_04'?1.25:id==='rod_11'&&state?.spot==='coral'?1.15:1,
    ice:id==='rod_20'?1:id==='rod_19'?2:3,
    immune:(id==='rod_12'?['shock']:id==='rod_17'?['shell']:id==='rod_22'?['ambush','shell']:[]) as FishSkill[]};
}

export function value(card: Card) {
  return Math.floor(fishById(card.fishId).baseValue*MULTIPLIERS[RANKS.indexOf(card.rarity)]*card.sizeRatio*(card.crown?RULES.crownSaleMultiplier:1)*(card.saleBonus===.2?1.2:1));
}

export const activeBuff = (state: GameState) => state.cabinBuff?.day===state.day ? state.cabinBuff.id : null;
export const fullDexFactor = (state:GameState) => state.dexMilestones?.complete?1.1:1;
export const energyCap = (state: GameState) => Math.round((BED_LEVELS[state.bedLevel].max+(state.dexMilestones?.energy?15:0))*fullDexFactor(state));
export const castCost = (state: GameState,rng=Math.random) => state.equippedRod==='rod_06'&&currentSeason(state.day)==='spring'&&rng()<.15?0:RULES.castCost-(state.daily?.weather==='sunny'?1:0)-(state.equippedRod==='rod_18'&&currentSeason(state.day)==='winter'?1:0);
export const exchangeValue = (state: GameState, card: Card) => Math.floor(value(card)*(100+(card.saleBonus===.25?25:0)+COOLER_LEVELS[state.coolerLevel].bonus+achievementTotals(state).exchange+(state.dexMilestones?.exchange?15:0))*fullDexFactor(state)/100);

export function restAtCabin(state: GameState, meal: boolean, rng=Math.random) {
  if (meal) {
    if (state.coins<RULES.mealPrice||activeBuff(state)) return false;
    state.coins-=RULES.mealPrice;
    const buffs = ['cheerful','focus'] as const;
    state.cabinBuff={id:buffs[Math.floor(rng()*buffs.length)],day:state.day};
    state.energy=Math.min(energyCap(state),state.energy+RULES.mealRecovery);
  } else {
    state.day++;
    state.coins+=aquariumIncome(state);
    state.cabinBuff=null;
    state.energy=energyCap(state);
    dailyBoss(state,rng);
    refreshDay(state,rng);
  }
  return true;
}

export function upgradeFacility(state: GameState, facility: 'bed' | 'cooler') {
  const key = facility==='bed'?'bedLevel':'coolerLevel';
  const next = (facility==='bed'?BED_LEVELS:COOLER_LEVELS)[state[key]+1];
  if (!next || state.coins<next.price) return false;
  state.coins-=next.price;
  state[key]++;
  return true;
}

export function logCatch(state: GameState, card: Card) {
  const log=state.catchLog;
  if (log.day!==state.day) { log.day=state.day; log.count=0; }
  log.count++;
  if (!log.best || card.sizeCm>log.best.sizeCm) log.best=card;
  state.records.caught++;
  if (card.crown) state.records.crowns++;
  if (state.daily?.day===state.day) {
    if (['A','S','SSS'].includes(card.grade)) state.daily.catches++;
    if (card.crown) state.daily.crowns++;
  }
}

const isCrownRecord = (card:Card) => card.grade==='SSS'||card.crown===true;
export function collect(state: GameState, card: Card, source:'catch'|'fusion'|'market'='market') {
  state.cards.push(card);
  const previous = state.dex[card.fishId];
  const best=!previous||previous.best.sizeCm<card.sizeCm||
    (previous.best.sizeCm===card.sizeCm&&previous.best.sizeRatio<card.sizeRatio)?card:previous.best;
  const stampSSS=Boolean(previous?.stampSSS||(source!=='market'&&card.grade==='SSS'));
  state.dex[card.fishId]={...previous,best,claimed:previous?.claimed??false,stamp:stampSSS||isCrownRecord(best),stampSSS};
}
export const dexFound = (state:GameState) => FISH.filter(fish=>Boolean(state.dex[fish.id])).length;
export const DEX_GOALS=[
  {id:'luck',count:15,effect:'永久幸运 +3%'},
  {id:'energy',count:30,effect:'体力上限永久 +15'},
  {id:'exchange',count:50,effect:'兑换金币永久 +15%'},
  {id:'complete',count:FISH.length,effect:'全知海神 · 全属性永久 +10%'}
];
export function claimDexMilestone(state:GameState,id:string){
  const goal=DEX_GOALS.find(goal=>goal.id===id);
  if(!goal||state.dexMilestones[id]||dexFound(state)<goal.count) return false;
  state.dexMilestones[id]=true;
  return true;
}
export const RESEARCH_REWARD=150;
export function claimResearch(state:GameState,id:string){
  const entry=state.dex[id];
  if(!entry?.stamp||entry.stampClaimed) return false;
  entry.stampClaimed=true;state.coins+=RESEARCH_REWARD;
  return true;
}
export function spotProgress(state:GameState,spot:SpotId){
  const species=FISH.filter(fish=>fish.spots.includes(spot));
  return {found:species.filter(fish=>Boolean(state.dex[fish.id])).length,total:species.length};
}

export function seasonProgress(state: GameState, season: string) {
  const exclusive = FISH.filter(fish=>fish.seasons.length===1 && fish.seasons[0]===season);
  const found = exclusive.filter(fish=>Boolean(state.dex[fish.id])).length;
  const total = exclusive.length;
  return {found,total,claimable:total>0 && found===total && !state.seasonRewards[season]};
}

export const highGrade = (card: Card) => card.grade==='S'||card.grade==='SSS';
export const highGradeCount = (state: GameState) => FISH.filter(fish=>state.dex[fish.id]&&highGrade(state.dex[fish.id].best)).length;
export const dexLuck = (state: GameState) => Math.floor(highGradeCount(state)/5)*2+(state.dexMilestones?.luck?3:0);

const ACHIEVEMENTS: {id:string;name:string;goal:string;perk:'luck'|'exchange'|'toughness'|'large'|'baitSave'|'raidDamage';amount:number;effect?:string;test:(state:GameState)=>boolean}[] = [
  {id:'first',name:'湖畔新手',goal:'初始称号',perk:'luck',amount:0,effect:'抛竿体力消耗 −0',test:()=>true},
  {id:'omniscient',name:'全知海神',goal:'领取全图鉴里程碑奖励',perk:'luck',amount:0,effect:'全图鉴加成永久生效',test:s=>Boolean(s.dexMilestones?.complete)},
  {id:'crown',name:'皇冠猎手',goal:'钓获一条皇冠巨物',perk:'large',amount:8,effect:'巨物 / 皇冠跃迁概率 +8%',test:s=>s.records.crowns>0||Boolean(s.catchLog.best?.crown)},
  {id:'snaps',name:'空军大师',goal:'累计断线 3 次',perk:'baitSave',amount:25,effect:'断线时有 25% 概率保住鱼饵',test:s=>s.records.snaps>=3},
  {id:'season',name:'季节主宰',goal:'集齐任意一季的限定图鉴',perk:'exchange',amount:10,test:s=>SEASONS.some(season=>{const p=seasonProgress(s,season);return s.seasonRewards[season]||p.found===p.total;})},
  {id:'raid',name:'鱼王克星',goal:'击败任意每日鱼王',perk:'raidDamage',amount:15,effect:'每日鱼王溜鱼伤害 +15%',test:s=>s.raidWins>0||Boolean(s.bossRaid?.won)||[BOSS_FISH,...SEASON_BOSSES].some(fish=>s.dex[fish.id])},
  {id:'giant',name:'百斤巨物',goal:'钓获一条至少 150 cm 的巨物',perk:'toughness',amount:1,test:s=>(s.catchLog.best?.sizeCm??0)>=150},
  {id:'perfect',name:'电光刺鱼',goal:'累计完美刺鱼 10 次',perk:'toughness',amount:1,test:s=>s.records.perfect>=10},
  {id:'angler',name:'鱼篓满盈',goal:'累计钓获 30 条鱼',perk:'exchange',amount:1,test:s=>s.records.caught>=30},
  {id:'rank',name:'鉴赏行家',goal:'解锁 10 种 S 或 SSS 图鉴',perk:'luck',amount:1,test:s=>highGradeCount(s)>=10},
  {id:'bounty',name:'悬赏常客',goal:'领取 5 次悬赏奖励',perk:'exchange',amount:1,test:s=>s.records.bounties>=5},
  {id:'ship',name:'远洋熟客',goal:'购买 3 次跨季商船鱼卡',perk:'exchange',amount:1,test:s=>s.records.shipBuys>=3},
  {id:'gear',name:'竿库馆长',goal:'拥有初版 5 种鱼竿',perk:'toughness',amount:1,test:s=>RODS.slice(0,5).every(rod=>s.rods[rod.id]>0)},
  {id:'dex',name:'图鉴传奇',goal:'完成初版 24 种鱼图鉴',perk:'luck',amount:2,test:s=>FISH.slice(0,24).every(fish=>s.dex[fish.id])},
];
const titleEffects={luck:'幸运',exchange:'鱼卡兑换金币',toughness:'鱼竿韧性'};
export const achievementList = (state: GameState) => ACHIEVEMENTS.map(item=>({...item,unlocked:item.test(state),
  effect:item.effect??titleEffects[item.perk]+' +'+item.amount+(item.perk==='toughness'?'':'%')}));
export const equippedTitle = (state:GameState) => achievementList(state).find(item=>item.id===state.title&&item.unlocked)??achievementList(state)[0];
export function achievementTotals(state: GameState) {
  const totals={luck:0,exchange:0,toughness:0,large:0,baitSave:0,raidDamage:0};
  const item=equippedTitle(state);
  totals[item.perk]=item.amount;
  return totals;
}

const activityRate=1.2;
const swimTime = (fish: Encounter) => (3.2-RANKS.indexOf(fish.rarity)*.25)/('loot' in fish?1:activityRate);
export function startFight(fish: Encounter, rod: Rod, perfect: boolean, sweetBonus=0, crownMultiplier=1, rng=Math.random, build=fightBuild(undefined,rod.id), raid:GameState['bossRaid']=null, largeMultiplier=1): Fight {
  const card=raid||'loot' in fish?null:makeCard(fish,rod,rng,crownMultiplier,build.large*largeMultiplier);
  const maxHp=raid?.maxHp??(card?fish.stamina*(.8+card.sizeRatio*.4):fish.stamina);
  const basePull=(card?fish.basePull*(.85+card.sizeRatio*.3):fish.basePull)*(rod.id==='rod_15'?1.1:1);
  const skills:FishSkill[]=raid?raidSkills(raid):('skill' in fish&&fish.skill?[fish.skill]:[]);
  const available=raid?.hp??maxHp;
  const hp=available*(perfect?1-FIGHT_RULES.perfectLoss*build.hookDamage:1)*(build.enchant==='king'&&(card||raid)?.85:1);
  const fight:Fight={fish,card,rod,tension:32,hp,maxHp,basePull,stance:'swim',until:swimTime(fish),
    shield:rod.id==='rod_05'||rod.id==='rod_23',sweetBonus,critical:false,build,comboTime:0,combo:0,releaseTime:0,
    position:0,edgeTime:0,direction:0,stunned:0,reeling:false,
    skills:skills.filter(skill=>!build.immune.includes(skill)),
    skillIndex:0,skillPhase:'ready',skillTime:(raid?.affix==='storm'?.9:raid?2.2:2.4)/activityRate,ice:0,
    boss:Boolean(raid),recoverCap:raid?hp:maxHp,time:raid?BOSS_RULES.time:Infinity,
    phaseTwo:false,phaseSkill:raid?.phaseSkill,affix:raid?.affix};
  advanceRaidPhase(fight,raid?.enraged);
  return fight;
}
function advanceRaidPhase(fight:Fight,alreadyEnraged=false){
  if(!fight.boss||fight.phaseTwo||fight.hp<=0||(!alreadyEnraged&&fight.hp>=fight.maxHp*.5)) return;
  fight.phaseTwo=true;
  if(fight.phaseSkill&&!fight.build.immune.includes(fight.phaseSkill)) fight.skills.push(fight.phaseSkill);
}
export const activeSkill = (fight:Fight) => fight.skills[fight.skillIndex];
function endSkill(fight:Fight) {
  fight.skillIndex=(fight.skillIndex+1)%fight.skills.length;
  fight.skillPhase='ready';fight.skillTime=(fight.affix==='storm'?1.1:fight.boss?3.1:5)/activityRate;
}
export function breakIce(fight:Fight) {
  if(!fight.ice) return false;
  if(--fight.ice===0) endSkill(fight);
  return true;
}
function advanceSkill(fight:Fight,holding:boolean,dt:number) {
  const id=activeSkill(fight);
  if(!id||fight.ice||fight.stunned>0) return;
  fight.skillTime-=dt;
  if(fight.skillTime>1e-8) return;
  if(fight.skillPhase==='ready'){
    fight.skillPhase='warn';fight.skillTime+=SKILLS[id].warning;
  } else if(fight.skillPhase==='warn'){
    fight.skillPhase='active';fight.skillTime+=SKILLS[id].duration;
    if(id==='shock'&&holding){fight.tension+=20;return true;}
    if(id==='freeze') fight.ice=fight.build.ice;
  } else endSkill(fight);
}
export function steerFish(fight:Fight,direction:number,distance:number) {
  if('loot' in fight.fish) return;
  fight.position=clamp(fight.position+direction*distance,-1,1);
}
function clearCombo(fight:Fight){
  fight.comboTime=0;fight.combo=0;
}
export function stepFight(fight: Fight, holding: boolean, dt: number, rng=Math.random, steering=0) {
  const {fish,rod} = fight;
  const {build}=fight;
  fight.time-=dt;
  holding=holding&&fight.ice===0;
  if(holding&&!fight.reeling&&build.enchant==='thunder'&&fight.stunned<=0&&rng()<.15){
    fight.stunned=1;fight.stance='swim';fight.until=swimTime(fish);fight.direction=0;
  }
  fight.reeling=holding;
  fight.stunned=Math.max(0,fight.stunned-dt);
  const shocked=advanceSkill(fight,holding,dt);
  holding=holding&&fight.ice===0;
  const rush=fight.stance==='rush';
  const fishPull=fight.basePull*(.94+rng()*.12);
  if(!('loot' in fish)){
    if(rush&&fight.stunned===0) steerFish(fight,fight.direction,.96*dt);
    else fight.position*=Math.max(0,1-.25*dt);
    steerFish(fight,steering,1.38*dt*build.steer);
    fight.edgeTime=Math.abs(fight.position)>=.73?fight.edgeTime+dt:0;
  }
  const skill=fight.skillPhase==='active'?activeSkill(fight):null;
  const belowSweet=fight.tension<build.sweetMin;
  const inSweet=!belowSweet && fight.tension<=build.sweetMax;
  if(!inSweet||rush||shocked) clearCombo(fight);
  else {
    fight.comboTime=Math.min(6,fight.comboTime+dt*build.combo);
    fight.combo=Math.min(3,Math.floor((fight.comboTime+1e-8)/2));
  }
  fight.critical=holding && inSweet;
  if (holding) {
    fight.releaseTime=0;
    const rise=(22+Math.max(0,fishPull-rod.toughness*.5))*(rush?2.5:skill==='ambush'?1.8:1)*(Math.abs(fight.position)>=.73?1.8:1)*(['rod_02','rod_07','rod_24'].includes(rod.id)?.9:1)*build.rise;
    fight.tension += rise*dt;
    const critical=fight.critical?FIGHT_RULES.critical*(1+fight.sweetBonus)*build.sweetDamage:1;
    const damage=rod.power*1.2*build.damage*critical*(fight.critical&&build.extraCrit&&rng()<build.extraCrit?1.5:1)*(1+fight.combo*.2);
    fight.hp -= damage*(belowSweet?.65:1)*(fight.affix==='armor'&&!inSweet?.5:1)*(skill==='shell'?.4:1)*dt;
  } else {
    fight.tension -= (rush?38+rod.toughness*.31:16+rod.toughness*.25)*dt;
    const delay=.3;
    const healingTime='loot' in fish?dt:Math.max(0,dt-Math.max(0,delay-fight.releaseTime));
    fight.releaseTime=Math.min(delay,fight.releaseTime+dt);
    const recovery='loot' in fish?(rush?0:2):RANKS.indexOf(fish.rarity)>=2?7.5:4.5;
    fight.hp += recovery*healingTime*build.recovery*(fight.affix==='regen'?2:1);
  }
  if(fight.edgeTime>=1.5) fight.tension+=44*dt;
  fight.tension = clamp(fight.tension,0,build.tensionMax);
  if(fight.tension<build.sweetMin||fight.tension>build.sweetMax) clearCombo(fight);
  fight.hp = clamp(fight.hp,0,fight.recoverCap);
  advanceRaidPhase(fight);
  if(fight.boss&&fight.hp<=0) return 'win';
  if (fight.tension>=build.tensionMax) {
    if (!fight.shield) return 'fail';
    fight.shield = false;
    if(rod.id==='rod_05') fight.hp=Math.max(0,fight.hp-fight.maxHp*.15);
    advanceRaidPhase(fight);
    clearCombo(fight);
    fight.stance='swim';
    fight.until=swimTime(fish);
    fight.tension = 48;
    fight.position=0;fight.edgeTime=0;fight.direction=0;
    return fight.hp<=0?'win':'shield';
  }
  if(fight.stunned===0) fight.until-=dt;
  if(fight.until<=1e-8){
    const next=fight.stance==='swim'?'warn':fight.stance==='warn'?'rush':'swim';
    fight.stance=next;
    if(next==='rush') clearCombo(fight);
    fight.direction=next==='rush'?(rng()<.5?-1:1):0;
    fight.until+=next==='warn'?FIGHT_RULES.warning:next==='rush'?FIGHT_RULES.rush:swimTime(fish);
  }
  return fight.hp<=0?'win':fight.time<=0?'timeout':null;
}

export function dailyBoss(state:GameState,rng=Math.random){
  if(state.bossRaid?.day!==state.day){
    const theme=SEASON_BOSSES[seasonIndex(state.day)].id;
    const pool=SEASON_BOSSES.filter(fish=>fish.id!==state.bossRaid?.bossId);
    const boss=weighted(pool,pool.map(fish=>fish.id===theme?1.5:1),rng);
    const hp=BOSS_RULES.minHp+Math.floor(rng()*(BOSS_RULES.maxHp-BOSS_RULES.minHp+1));
    state.bossRaid={bossId:boss.id,day:state.day,baseHp:hp,maxHp:hp,hp,attempts:0,won:false,star:1,enraged:false};
  }
  const raid=state.bossRaid;
  raid.star??=1;
  raid.baseHp??=raid.maxHp;
  const affixes=Object.keys(RAID_AFFIXES) as RaidAffix[];
  raid.affix??=affixes[Math.floor(rng()*affixes.length)];
  const skills=(Object.keys(SKILLS) as FishSkill[]).filter(id=>!raidSkills(raid).includes(id));
  raid.phaseSkill??=skills[Math.floor(rng()*skills.length)];
  return raid;
}
export const raidFish = raid => fishById(raid.bossId)??BOSS_FISH;
export function raidSkills(raid:BossRaid):FishSkill[]{
  const primary=SEASON_BOSSES.find(fish=>fish.id===raid.bossId)?.skills[0]??'ambush';
  return raid.affix==='storm'&&primary!=='shock'?['shock',primary,'shock']:[primary];
}
export const raidMaxHp = (base:number,star:number) => Math.round(base*(1+(star-1)*.2));
export function recordRaidFight(state:GameState,fight:Fight){
  if(!state.bossRaid||!fight.boss) return;
  state.bossRaid.hp=fight.hp;
  state.bossRaid.enraged=fight.phaseTwo;
}
export function nextRaidStar(state:GameState){
  const raid=dailyBoss(state);
  if(!raid.won||raid.star>=5) return false;
  raid.star++;raid.maxHp=raidMaxHp(raid.baseHp,raid.star);raid.hp=raid.maxHp;
  raid.attempts=0;raid.won=false;raid.enraged=false;
  return true;
}
export function raidRewards(raid:BossRaid){
  const star=raid.star??1;
  const multiplier=raid.affix==='storm'?1.5:1;
  return {coins:Math.floor(BOSS_RULES.coins*(1+(star-1)*.3)*multiplier),
    stones:Math.floor((2+(star-1)*2)*multiplier),tickets:star>=3?star-2:0,
    cardChance:[.5,.65,.8,.9,1][star-1]};
}
export function reserveBossAttempt(state:GameState){
  const raid=dailyBoss(state);
  if(raid.won||raid.attempts>=BOSS_RULES.attempts||state.energy<BOSS_RULES.cost) return null;
  state.energy-=BOSS_RULES.cost;raid.attempts++;
  return raid;
}
export function finishBoss(state:GameState,rng=Math.random){
  const raid=state.bossRaid;
  if(!raid||raid.day!==state.day||raid.won||raid.attempts===0||raid.hp>0) return null;
  raid.won=true;
  state.raidWins++;
  const rewards=raidRewards(raid);
  const card=rng()<rewards.cardChance?cardFromSize(raidFish(raid),1.45):null;
  if(card) collect(state,card,'catch');
  state.coins+=rewards.coins;state.stones+=rewards.stones;state.tickets+=rewards.tickets;
  return {card,accessory:awardAccessory(state,true,rng),...rewards};
}

type DrawPool='permanent'|'seasonal'|'accessory';
type DrawResult={id:string;name:string;rarity:string;refund:number;accessory?:boolean;up?:boolean};
const gearKeys=Object.keys(ACCESSORIES) as AccessoryId[];
export function accessoryFragments(id:AccessoryId) {return [5,12,30,80][RANKS.indexOf(ACCESSORY_GRADES[id])];}
export function dismantleAccessory(state:GameState,id:AccessoryId){
  if(!Object.hasOwn(ACCESSORIES,id)||!state.accessories[id]) return false;
  if(state.accessories[id]===1&&Object.values(state.loadouts).some(gear=>Object.values(gear).includes(id))) return false;
  state.accessories[id]--;state.shards+=accessoryFragments(id);return true;
}
export function forgeAccessory(state:GameState,rank:string,rng=Math.random){
  const cost=[0,20,48,120][RANKS.indexOf(rank)];
  if(!cost||state.shards<cost) return null;
  const options=gearKeys.filter(id=>ACCESSORY_GRADES[id]===rank);
  const id=options[Math.floor(rng()*options.length)];
  state.shards-=cost;state.accessories[id]=(state.accessories[id]??0)+1;return ACCESSORIES[id];
}
export function rodPoolRoster(pool:'permanent'|'seasonal',season:string){
  return RODS.filter(rod=>pool==='permanent'?!rod.season:rod.season===season);
}
export function drawRods(state:GameState,count:number,rng=Math.random,useTicket=false,pool:DrawPool='permanent'){
  if(!['permanent','seasonal','accessory'].includes(pool)||(count!==1&&count!==10)||(useTicket&&(count!==1||!state.tickets||pool==='accessory'))) return null;
  const cost=useTicket?0:count===10?RULES.tenPrice:RULES.drawPrice;
  if(state.coins<cost) return null;
  if(useTicket) state.tickets--;
  state.coins-=cost;
  const results:DrawResult[]=[];
  const pity=pool==='accessory'?'accessoryPity':'pity';
  const season=currentSeason(state.day);
  for(let i=0;i<count;i++){
    const guaranteed=count===10&&i===9&&results.every(item=>item.rarity==='N');
    const rank=state[pity]+1>=RULES.pity?'SSR':weighted(RANKS,guaranteed?[0,...ROD_DRAW_WEIGHTS.slice(1)]:ROD_DRAW_WEIGHTS,rng);
    state[pity]=rank==='SSR'?0:state[pity]+1;
    if(pool==='accessory'||(pool==='permanent'&&['N','R'].includes(rank)&&rng()<.25)){
      const options=gearKeys.filter(id=>ACCESSORY_GRADES[id]===rank);
      const id=options[Math.floor(rng()*options.length)];state.accessories[id]=(state.accessories[id]??0)+1;
      results.push({id,name:ACCESSORIES[id].name,rarity:rank,refund:0,accessory:true});
    }else{
      const options=rodPoolRoster(pool,season).filter(rod=>rod.rarity===rank);
      const rod=options[Math.floor(rng()*options.length)];
      const refund=state.rods[rod.id]?ROD_DUPLICATE_REFUNDS[rank]:0;
      state.rods[rod.id]=(state.rods[rod.id]??0)+1;state.coins+=refund;
      results.push({...rod,refund,up:pool==='seasonal'&&rod.season===season});
    }
  }
  return results;
}

export function refreshDay(state: GameState, rng=Math.random) {
  if(state.daily?.day===state.day) return;
  const season=currentSeason(state.day);
  const local=FISH.filter(fish=>fish.seasons.includes(season));
  const targets=local.filter(fish=>fish.seasons.length===1 && ['R','SR'].includes(fish.rarity));
  const requests=local.filter(fish=>fish.rarity!=='N');
  const weather=weighted(['calm','rain','moon','sunny'] as WeatherId[],[40,20,20,20],rng);
  state.daily={day:state.day,weather,target:weighted(targets,targets.map(fish=>fish.rarity==='SR'?3:2),rng).id,
    collector:requests[Math.floor(rng()*requests.length)].id,collectorGrade:rng()<.15?'SSS':'S',
    catches:0,crowns:0,claimed:[],catchGoal:rng()<.55?1:2};
  refreshMarket(state,rng);
}

export function bounties(state: GameState) {
  const daily=state.daily;
  const target=fishById(daily.target);
  const owned=state.cards.filter(card=>card.fishId===target.id&&!cardLocked(card));
  const turnIn=owned.reduce((lowest,card)=>!lowest||card.sizeRatio<lowest.sizeRatio?card:lowest,null as Card|null);
  return [
    {id:'delivery',label:'上交 1 条'+target.name,hint:'交付背包中最小的一条',current:turnIn?1:0,goal:1,
      coins:Math.max(420,target.baseValue*6),bait:2,tickets:1,card:turnIn},
    {id:'quality',label:'钓起 '+daily.catchGoal+' 条 A 级以上的鱼',hint:'A、S、SSS 均计入',current:daily.catches,goal:daily.catchGoal,
      coins:340*daily.catchGoal,bait:2,tickets:1,card:null},
    {id:'crown',label:'钓出 1 次皇冠品质跃迁',hint:'独立计入当天钓获',current:daily.crowns,goal:1,
      coins:760,bait:3,tickets:1,card:null},
  ];
}

export function claimBounty(state: GameState,id: string) {
  const task=bounties(state).find(item=>item.id===id);
  if(!task||task.current<task.goal||state.daily.claimed.includes(id)) return false;
  if(task.card) state.cards.splice(state.cards.indexOf(task.card),1);
  state.daily.claimed.push(id);
  state.coins+=task.coins;state.bait.bait_03+=task.bait;state.tickets+=task.tickets;state.records.bounties++;
  return true;
}

export function refreshMarket(state: GameState, rng=Math.random) {
  if (state.marketDay!==state.day) {
    state.marketDay = state.day;
    const pool = FISH.filter(fish=>fish.seasons.includes(currentSeason(state.day)));
    state.market = pool.filter(fish=>fish.rarity!=='SSR').map((fish,index)=>{
      const card = makeCard(fish,RODS[0],()=>Math.min(.94,.38+index*.08));
      return {card,price:Math.ceil(value(card)*1.3),seller:['苔木','阿澄','小满'][index%3]};
    });
  }
  if(state.market.some(offer=>offer.ship)) return;
  const foreign=FISH.filter(fish=>!fish.seasons.includes(currentSeason(state.day)) && fish.rarity!=='N');
  const count=1+Math.floor(rng()*2);
  for(let i=0;i<count;i++){
    const [fish]=foreign.splice(Math.floor(rng()*foreign.length),1);
    const card=makeCard(fish,RODS[0],()=>.42+rng()*.5);
    state.market.push({card,price:Math.ceil(value(card)*2.1),seller:'跨季商船',ship:true});
  }
}

export const canAuction = (card: Card) => card.crown || RANKS.indexOf(card.rarity)>=2;
export const requestedByCollector = (state: GameState, card: Card) => card.fishId===state.daily?.collector &&
  (card.grade==='SSS'||(state.daily.collectorGrade==='S'&&card.grade==='S'));
export const collectorFloor = (card: Card) => Math.ceil(value(card)*RULES.collectorRate);

export function listCard(state: GameState, card: Card, mode: SaleMode, price: number, buyout: number, now=Date.now()) {
  if (!Number.isSafeInteger(price) || price<1 || price>9999999) return false;
  const collector=mode==='auction' && requestedByCollector(state,card);
  if (mode==='auction' && ((!canAuction(card)&&!collector) || !Number.isSafeInteger(buyout) || buyout<price || buyout>9999999)) return false;
  const index = state.cards.findIndex(item=>item.id===card.id);
  if (index<0 || cardLocked(state.cards[index])) return false;
  state.cards.splice(index,1);
  state.orders.push({id:uid(),card,mode,price,buyout,created:now,ends:now+RULES.auctionMs,
    nextBid:now+(mode==='auction'?8000:20000),bid:0,bidder:'',collectorFloor:collector?collectorFloor(card):0,status:'active'});
  return true;
}

export function tickMarket(state: GameState, now=Date.now()) {
  let changed = false;
  const sold = [];
  for (const order of state.orders.filter(order=>order.status==='active')) {
    const base = value(order.card);
    if (order.mode==='fixed' && now>=order.nextBid) {
      order.status = order.price<=base*2?'sold':'expired';
      order.bid = order.status==='sold'?order.price:0;
      changed = true;
    }
    if (order.mode==='auction') {
      while (order.nextBid<=now && order.nextBid<order.ends && order.status==='active') {
        const round = Math.floor((order.nextBid-order.created)/8000);
        const nextOffer = order.bid?order.bid+Math.max(1,Math.ceil(order.bid*.14)):order.price;
        const candidate = Math.min(nextOffer,order.buyout);
        const ceiling = Math.floor(base*(1.05+round*.16));
        if (candidate<=ceiling) {
          order.bid = candidate;
          order.bidder = ['苔木','阿澄','小满'][round%3];
          if (order.bid===order.buyout) order.status = 'sold';
        }
        order.nextBid += 8000;
        changed = true;
      }
      if (order.status==='active' && now>=order.ends) {
        if(!order.bid && order.collectorFloor>=order.price) {
          order.bid=Math.min(order.collectorFloor,order.buyout);
          order.bidder='收藏家';
        }
        order.status = order.bid?'sold':'expired';
        changed = true;
      }
    }
    if (order.status==='sold') {
      order.bid=Math.max(order.bid,order.collectorFloor??0);
      state.coins += order.bid;
      sold.push(order);
    }
    if (order.status==='expired') state.cards.push(order.card);
  }
  return {changed,sold};
}

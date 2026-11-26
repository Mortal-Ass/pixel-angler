import {AQUARIUM_CAPACITY,AQUARIUM_RATES,BAITS,BED_LEVELS,CABIN_BUFFS,COOLER_LEVELS,FISH,FIGHT_RULES,FISHING_SPOTS,MULTIPLIERS,RANKS,RODS,ROD_DRAW_WEIGHTS,ROD_DUPLICATE_REFUNDS,ROD_ENHANCEMENT,RULES,SEASONS,TREASURES,WEATHER} from './config.js';
import type {SpotId,WeatherId} from './config.js';
import {ACCESSORIES,ACCESSORY_SLOTS,BOSS_FISH,BOSS_RULES,ENCHANTS,SKILLS} from './config.js';
import type {FishSkill} from './config.js';

type Fish = typeof FISH[number];
type Rod = typeof RODS[number];
type Bait = typeof BAITS[number];
type SaleMode = 'fixed' | 'auction';
type Card = {id:string; fishId:string; rarity:string; sizeRatio:number; sizeCm:number; grade:string; crown:boolean; locked?:boolean};
type LootKind = keyof typeof TREASURES;
type Encounter = Fish | typeof TREASURES[LootKind];
type AccessoryId=keyof typeof ACCESSORIES;
type EnchantId=keyof typeof ENCHANTS;
type Slot=keyof typeof ACCESSORY_SLOTS;
type Direction=-1|0|1;
type Fight = {fish:Encounter; card:Card|null; rod:Rod; tension:number; hp:number; maxHp:number; basePull:number; stance:'swim'|'warn'|'rush'; until:number;
  shield:boolean; sweetBonus:number; critical:boolean; build:ReturnType<typeof fightBuild>;
  position:number; edgeTime:number; direction:Direction; stunned:number; reeling:boolean;
  skills:FishSkill[]; skillIndex:number; skillPhase:'ready'|'warn'|'active'; skillTime:number; ice:number;
  boss:boolean; recoverCap:number; time:number};
type Order = {id:string; card:Card; mode:SaleMode; price:number; buyout:number; created:number; ends:number;
  nextBid:number; bid:number; bidder:string; collectorFloor?:number; status:'active' | 'sold' | 'expired'};
type Daily = {day:number;weather:WeatherId;target:string;collector:string;collectorGrade:'S'|'SSS';
  catches:number;crowns:number;claimed:string[];catchGoal:number};
type GameState = {version:number; coins:number; energy:number; day:number; season:string; cards:Card[];
  dex:Record<string,{best:Card;claimed:boolean}>; rods:Record<string,number>; equippedRod:string;
  seasonRewards:Partial<Record<string,boolean>>;
  bedLevel:number; coolerLevel:number; cabinBuff:{id:keyof typeof CABIN_BUFFS;day:number}|null;
  catchLog:{day:number;count:number;best:Card|null};
  daily:Daily|null; tickets:number; title:string;
  spot:SpotId; unlockedSpots:SpotId[]; aquarium:Card[]; loot:Record<LootKind,number>;
  blessing:number; stones:number; enhancements:Partial<Record<string,number>>;
  accessories:Partial<Record<AccessoryId,number>>; loadouts:Record<string,Partial<Record<Slot,AccessoryId>>>;
  enchants:Partial<Record<string,EnchantId>>;
  bossRaid:{day:number;maxHp:number;hp:number;attempts:number;won:boolean}|null;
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
export const fishById = id => id===BOSS_FISH.id?BOSS_FISH:FISH.find(fish => fish.id === id);
export const rodById = id => RODS.find(rod => rod.id === id);
export const baitById = id => BAITS.find(bait => bait.id === id);
export const seasonIndex = day => Math.floor((day-1)/RULES.seasonDays)%SEASONS.length;
export const currentSeason = day => SEASONS[seasonIndex(day)];
export const dayOfSeason = day => (day-1)%RULES.seasonDays+1;

export function freshGame(): GameState {
  return {version:SAVE_VERSION,coins:500,energy:100,day:1,season:'spring',cards:[],dex:{},seasonRewards:{},rods:{rod_01:1},
    equippedRod:'rod_01',bait:{bait_01:5,bait_02:0,bait_03:0},equippedBait:'bait_01',
    pity:0,orders:[],market:[],marketDay:0,muted:false,bedLevel:0,coolerLevel:0,cabinBuff:null,
    catchLog:{day:1,count:0,best:null},daily:null,tickets:0,title:'',
    spot:'lake',unlockedSpots:['lake'],aquarium:[],loot:{chest:0,bottle:0},blessing:0,stones:0,enhancements:{},
    accessories:{},loadouts:{},enchants:{},bossRaid:null,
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
    state.energy=Math.min(state.energy,energyCap(state));
    return state;
}
export function loadGame(): GameState {
  try {
    return restoreGame(JSON.parse(localStorage.getItem(SAVE_KEY)));
  } catch {
    return freshGame();
  }
}

export function exportSaveCode() {
  const json=localStorage.getItem(SAVE_KEY);
  if(!json) throw new Error('未找到本地存档');
  const bytes=new TextEncoder().encode(json);
  let binary='';
  for(let i=0;i<bytes.length;i+=8192) binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(binary);
}

// Imported data enters the same render and simulation paths as local saves.
// Validate references and strings as well as numeric fields before committing it.
export function parseSaveCode(code:string) {
  const base64=code.replace(/\s/g,'');
  if(!base64||base64.length>7_000_000) throw new Error('存档码为空或过长');
  const raw=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(base64),char=>char.charCodeAt(0))));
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
    &&n(c.sizeRatio,1.501)&&c.sizeRatio>=.599&&n(c.sizeCm,1000)&&bool(c.crown)&&(c.locked===undefined||bool(c.locked));
  check(count(s.bedLevel,BED_LEVELS.length-1)&&count(s.coolerLevel,COOLER_LEVELS.length-1)
    &&map(s.rods,k=>Boolean(rodById(k)),v=>count(v))&&Boolean(rodById(s.equippedRod))&&s.rods[s.equippedRod]>0
    &&BAITS.every(b=>count(s.bait?.[b.id]))&&(!s.equippedBait||Boolean(baitById(s.equippedBait)))
    &&has(FISHING_SPOTS,s.spot)&&rows(s.unlockedSpots,v=>has(FISHING_SPOTS,v))&&s.unlockedSpots.includes(s.spot));
  check(rows(s.cards,card)&&rows(s.aquarium,card)&&s.aquarium.length<=AQUARIUM_CAPACITY
    &&map(s.dex,k=>Boolean(fishById(k)),(v,k)=>object(v)&&card(v.best)&&v.best.fishId===k&&bool(v.claimed))
    &&rows(s.market,v=>object(v)&&card(v.card)&&count(v.price)&&text(v.seller))
    &&rows(s.orders,o=>object(o)&&id(o.id)&&card(o.card)&&['fixed','auction'].includes(o.mode)
      &&['active','sold','expired'].includes(o.status)&&[o.price,o.buyout,o.created,o.ends,o.nextBid,o.bid,o.collectorFloor??0].every(v=>count(v))
      &&o.ends>=o.created&&o.ends-o.created<=RULES.auctionMs&&o.nextBid>=o.created&&text(o.bidder)));
  const held=[...s.cards,...s.aquarium,...s.orders.filter(o=>o.status==='active').map(o=>o.card)];
  check(new Set(held.map(c=>c.id)).size===held.length&&new Set(s.orders.map(o=>o.id)).size===s.orders.length);
  check([s.pity,s.tickets,s.stones,s.blessing,s.marketDay,s.loot?.chest,s.loot?.bottle].every(v=>count(v))&&bool(s.muted)&&text(s.title)
    &&map(s.seasonRewards,k=>SEASONS.includes(k),bool)&&Object.keys(freshGame().records).every(k=>count(s.records?.[k]))
    &&count(s.catchLog?.day)&&count(s.catchLog?.count)&&(s.catchLog.best===null||card(s.catchLog.best)));
  check(map(s.enhancements,k=>Boolean(rodById(k)),v=>count(v,ROD_ENHANCEMENT.max))&&map(s.enchants,k=>Boolean(rodById(k)),v=>has(ENCHANTS,v))
    &&map(s.accessories,k=>has(ACCESSORIES,k),v=>count(v))
    &&map(s.loadouts,k=>Boolean(rodById(k)),v=>map(v,k=>has(ACCESSORY_SLOTS,k),(a,k)=>has(ACCESSORIES,a)&&ACCESSORIES[a].slot===k&&s.accessories[a]>0)));
  const d=s.daily,b=s.bossRaid;
  check(d===null||(object(d)&&count(d.day)&&has(WEATHER,d.weather)&&Boolean(fishById(d.target))&&Boolean(fishById(d.collector))
    &&['S','SSS'].includes(d.collectorGrade)&&[d.catches,d.crowns,d.catchGoal].every(v=>count(v))
    &&rows(d.claimed,v=>['delivery','quality','crown'].includes(v))));
  check(b===null||(object(b)&&count(b.day)&&count(b.maxHp,BOSS_RULES.maxHp)&&b.maxHp>=BOSS_RULES.minHp
    &&n(b.hp,b.maxHp)&&count(b.attempts,BOSS_RULES.attempts)&&bool(b.won)));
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
    if (rank>0) weight *= 1+(bait?.rareWeightBonus ?? 0)+(rod.id==='rod_05'?.3:0);
    if (season==='spring' && rod.id==='rod_03' && fish.seasons.length===1) weight *= 1.25;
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
  return chooseFish(season,state.spot,state.daily?.weather??'calm',rod,bait,rng,state,blessed);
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
  const luckBonus = (rod.luck ?? 0) / 100 + (rod.id === 'rod_03' ? 0.1 : 0);
  const exponent=1/(1+luckBonus*2);
  const roll=boostSizeRoll(rng(),((1.25-.6)/.9)**(1/exponent),largeMultiplier);
  const applied=RANKS.indexOf(fish.rarity)<2?boostSizeRoll(roll,((1.4-.6)/.9)**(1/exponent),crownMultiplier):roll;
  return cardFromSize(fish,.6+.9*Math.pow(applied,exponent));
}
function cardFromSize(fish:Fish,sizeRatio:number,forcedCrown=false):Card {
  const grade = sizeRatio<.85?'C':sizeRatio<1.05?'B':sizeRatio<1.25?'A':sizeRatio<1.4?'S':'SSS';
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
  collect(state,fused);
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
export function fightBuild(state?:GameState){
  const gear=state?.loadouts[state.equippedRod]??{};
  const enchant=state?.enchants[state.equippedRod];
  return {enchant,sweetMin:FIGHT_RULES.sweetMin+(gear.hook==='treble'?1.5:0),
    sweetMax:FIGHT_RULES.sweetMax-(gear.hook==='treble'?1.5:0),sweetDamage:gear.hook==='treble'?1.35:1,
    recovery:gear.hook==='barb'?.5:1,rise:gear.line==='carbon'?.85:1,hookDamage:gear.line==='sport'?1.15:1,
    large:gear.float==='gold'?1.2:1,wait:gear.float==='gold'?1.25:gear.float==='feather'?.7:1,
    tensionMax:enchant==='armor'?110:100};
}

export function value(card: Card) {
  return Math.floor(fishById(card.fishId).baseValue*MULTIPLIERS[RANKS.indexOf(card.rarity)]*card.sizeRatio*(card.crown?RULES.crownSaleMultiplier:1));
}

export const activeBuff = (state: GameState) => state.cabinBuff?.day===state.day ? state.cabinBuff.id : null;
export const energyCap = (state: GameState) => BED_LEVELS[state.bedLevel].max+(activeBuff(state)?RULES.mealOverflow:0);
export const castCost = (state: GameState) => RULES.castCost-(state.daily?.weather==='sunny'?1:0);
export const exchangeValue = (state: GameState, card: Card) => Math.floor(value(card)*(100+COOLER_LEVELS[state.coolerLevel].bonus+achievementTotals(state).exchange)/100);

export function restAtCabin(state: GameState, meal: boolean, rng=Math.random) {
  if (meal) {
    if (state.coins<RULES.mealPrice) return false;
    state.coins-=RULES.mealPrice;
    const buffs = Object.keys(CABIN_BUFFS) as (keyof typeof CABIN_BUFFS)[];
    state.cabinBuff={id:buffs[Math.floor(rng()*buffs.length)],day:state.day};
    state.energy=energyCap(state);
  } else {
    state.day++;
    state.coins+=aquariumIncome(state);
    state.cabinBuff=null;
    state.energy=Math.min(state.energy+RULES.napRecovery,energyCap(state));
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

export function collect(state: GameState, card: Card) {
  state.cards.push(card);
  const previous = state.dex[card.fishId];
  if (!previous || previous.best.sizeRatio<card.sizeRatio) {
    state.dex[card.fishId] = {best:card,claimed:previous?.claimed ?? false};
  }
}

export function seasonProgress(state: GameState, season: string) {
  const exclusive = FISH.filter(fish=>fish.seasons.length===1 && fish.seasons[0]===season);
  const found = exclusive.filter(fish=>Boolean(state.dex[fish.id])).length;
  const total = exclusive.length;
  return {found,total,claimable:total>0 && found===total && !state.seasonRewards[season]};
}

export const highGrade = (card: Card) => card.grade==='S'||card.grade==='SSS';
export const highGradeCount = (state: GameState) => FISH.filter(fish=>state.dex[fish.id]&&highGrade(state.dex[fish.id].best)).length;
export const dexLuck = (state: GameState) => Math.floor(highGradeCount(state)/5)*2;

const ACHIEVEMENTS: {id:string;name:string;goal:string;perk:'luck'|'exchange'|'toughness';amount:number;test:(state:GameState)=>boolean}[] = [
  {id:'first',name:'湖畔新手',goal:'钓获第一条鱼',perk:'luck',amount:1,test:s=>Boolean(s.catchLog.best)},
  {id:'crown',name:'初次跃迁',goal:'钓获一条皇冠巨物',perk:'luck',amount:1,test:s=>s.records.crowns>0||Boolean(s.catchLog.best?.crown)},
  {id:'snaps',name:'空军大师',goal:'累计断线 3 次',perk:'toughness',amount:1,test:s=>s.records.snaps>=3},
  {id:'season',name:'季节主宰',goal:'集齐任意一季的限定图鉴',perk:'luck',amount:1,test:s=>SEASONS.some(season=>{const p=seasonProgress(s,season);return p.found===p.total;})},
  {id:'giant',name:'百斤巨物',goal:'钓获一条至少 150 cm 的巨物',perk:'toughness',amount:1,test:s=>(s.catchLog.best?.sizeCm??0)>=150},
  {id:'perfect',name:'电光刺鱼',goal:'累计完美刺鱼 10 次',perk:'toughness',amount:1,test:s=>s.records.perfect>=10},
  {id:'angler',name:'鱼篓满盈',goal:'累计钓获 30 条鱼',perk:'exchange',amount:1,test:s=>s.records.caught>=30},
  {id:'rank',name:'鉴赏行家',goal:'解锁 10 种 S 或 SSS 图鉴',perk:'luck',amount:1,test:s=>highGradeCount(s)>=10},
  {id:'bounty',name:'悬赏常客',goal:'领取 5 次悬赏奖励',perk:'exchange',amount:1,test:s=>s.records.bounties>=5},
  {id:'ship',name:'远洋熟客',goal:'购买 3 次跨季商船鱼卡',perk:'exchange',amount:1,test:s=>s.records.shipBuys>=3},
  {id:'gear',name:'竿库馆长',goal:'拥有全部 5 种鱼竿',perk:'toughness',amount:1,test:s=>RODS.every(rod=>s.rods[rod.id]>0)},
  {id:'dex',name:'图鉴传奇',goal:'发现全部 24 种鱼',perk:'luck',amount:2,test:s=>FISH.every(fish=>s.dex[fish.id])},
];
export const achievementList = (state: GameState) => ACHIEVEMENTS.map(item=>({...item,unlocked:item.test(state)}));
export function achievementTotals(state: GameState) {
  const totals={luck:0,exchange:0,toughness:0};
  for(const item of ACHIEVEMENTS) if(item.test(state)) totals[item.perk]+=item.amount;
  return totals;
}

const swimTime = (fish: Encounter) => 3.2-RANKS.indexOf(fish.rarity)*.25;
export function startFight(fish: Encounter, rod: Rod, perfect: boolean, sweetBonus=0, crownMultiplier=1, rng=Math.random, build=fightBuild(), raid:GameState['bossRaid']=null): Fight {
  const card=raid||'loot' in fish?null:makeCard(fish,rod,rng,crownMultiplier,build.large);
  const maxHp=raid?.maxHp??(card?fish.stamina*(.8+card.sizeRatio*.4):fish.stamina);
  const basePull=card?fish.basePull*(.85+card.sizeRatio*.3):fish.basePull;
  const available=raid?.hp??maxHp;
  const hp=available*(perfect?1-FIGHT_RULES.perfectLoss*build.hookDamage:1)*(build.enchant==='king'&&(card||raid)?.85:1);
  return {fish,card,rod,tension:32,hp,maxHp,basePull,stance:'swim',until:swimTime(fish),
    shield:rod.id==='rod_05',sweetBonus,critical:false,build,
    position:0,edgeTime:0,direction:0,stunned:0,reeling:false,
    skills:raid?['ambush','shock','freeze','shell']:('skill' in fish&&fish.skill?[fish.skill]:[]),
    skillIndex:0,skillPhase:'ready',skillTime:raid?2.2:2.4,ice:0,
    boss:Boolean(raid),recoverCap:raid?hp:maxHp,time:raid?BOSS_RULES.time:Infinity};
}
export const activeSkill = (fight:Fight) => fight.skills[fight.skillIndex];
function endSkill(fight:Fight) {
  fight.skillIndex=(fight.skillIndex+1)%fight.skills.length;
  fight.skillPhase='ready';fight.skillTime=fight.boss?3.1:5;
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
    if(id==='shock'&&holding) fight.tension+=20;
    if(id==='freeze') fight.ice=3;
  } else endSkill(fight);
}
export function steerFish(fight:Fight,direction:number,distance:number) {
  if('loot' in fight.fish) return;
  fight.position=clamp(fight.position+direction*distance,-1,1);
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
  advanceSkill(fight,holding,dt);
  holding=holding&&fight.ice===0;
  const rush=fight.stance==='rush';
  const fishPull=fight.basePull*(.94+rng()*.12);
  if(!('loot' in fish)){
    if(rush&&fight.stunned===0) steerFish(fight,fight.direction,.96*dt);
    else fight.position*=Math.max(0,1-.25*dt);
    steerFish(fight,steering,1.38*dt);
    fight.edgeTime=Math.abs(fight.position)>=.73?fight.edgeTime+dt:0;
  }
  const skill=fight.skillPhase==='active'?activeSkill(fight):null;
  fight.critical=holding && fight.tension>=build.sweetMin && fight.tension<=build.sweetMax;
  if (holding) {
    const rise=(22+Math.max(0,fishPull-rod.toughness*.5))*(rush||skill==='ambush'?1.8:1)*(rod.id==='rod_02'?.9:1)*build.rise;
    fight.tension += rise*dt;
    const critical=fight.critical?FIGHT_RULES.critical*(1+fight.sweetBonus)*build.sweetDamage:1;
    const damage=rod.power*1.2*(rod.id==='rod_04'?1.2:1)*critical;
    // Leave enough time for high-power rods to reach the sweet zone on small catches.
    fight.hp -= (fight.tension<build.sweetMin?Math.min(damage,fight.maxHp*.85):damage)*(skill==='shell'?.4:1)*dt;
  } else {
    fight.tension -= (rush?38+rod.toughness*.31:16+rod.toughness*.25)*dt;
    fight.hp += (rush?0:2)*dt*build.recovery;
  }
  if(fight.edgeTime>=1.5) fight.tension+=44*dt;
  fight.tension = clamp(fight.tension,0,build.tensionMax);
  fight.hp = clamp(fight.hp,0,fight.recoverCap);
  if(fight.boss&&fight.hp<=0) return 'win';
  if (fight.tension>=build.tensionMax) {
    if (!fight.shield) return 'fail';
    fight.shield = false;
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
    fight.direction=next==='rush'?(rng()<.5?-1:1):0;
    fight.until+=next==='warn'?FIGHT_RULES.warning:next==='rush'?FIGHT_RULES.rush:swimTime(fish);
  }
  return fight.hp<=0?'win':fight.time<=0?'timeout':null;
}

export function dailyBoss(state:GameState,rng=Math.random){
  if(state.bossRaid?.day!==state.day){
    const hp=BOSS_RULES.minHp+Math.floor(rng()*(BOSS_RULES.maxHp-BOSS_RULES.minHp+1));
    state.bossRaid={day:state.day,maxHp:hp,hp,attempts:0,won:false};
  }
  return state.bossRaid;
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
  const card=cardFromSize(BOSS_FISH,1.45);
  collect(state,card);
  state.coins+=BOSS_RULES.coins;
  return {card,accessory:awardAccessory(state,true,rng)};
}

export function drawRods(state: GameState, count: number, rng=Math.random, useTicket=false) {
  if ((count!==1 && count!==10) || (useTicket && (count!==1||state.tickets<1))) return null;
  const cost = useTicket?0:count===10?RULES.tenPrice:RULES.drawPrice;
  if (state.coins<cost) return null;
  if(useTicket) state.tickets--;
  state.coins -= cost;
  const results: (Rod & {refund:number})[] = [];
  for (let i=0;i<count;i++) {
    const guaranteed = count===10 && i===9 && results.every(rod=>rod.rarity==='N');
    const weights=guaranteed?[0,...ROD_DRAW_WEIGHTS.slice(1)]:ROD_DRAW_WEIGHTS;
    const rank = state.pity+1>=RULES.pity?'SSR':weighted(RANKS,weights,rng);
    const options = RODS.filter(rod=>rod.rarity===rank);
    const rod = options[Math.floor(rng()*options.length)];
    const owned = state.rods[rod.id] ?? 0;
    const refund = owned>=1 ? ROD_DUPLICATE_REFUNDS[rank] : 0;
    state.coins += refund;
    state.rods[rod.id] = owned+1;
    state.pity = rank==='SSR'?0:state.pity+1;
    results.push({...rod,refund});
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
      const card = makeCard(fish,RODS[0],()=>.38+index*.08);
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

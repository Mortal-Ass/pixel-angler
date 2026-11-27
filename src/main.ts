import {AQUARIUM_CAPACITY,BAITS,BED_LEVELS,CABIN_BUFFS,COOLER_LEVELS,FISH,FIGHT_RULES,FISHING_SPOTS,RANKS,RODS,ROD_ENHANCEMENT,RULES,SEASON_NAMES,SEASONS,TREASURES,WEATHER} from './config.js';
import type {SpotId} from './config.js';
import {ACCESSORIES,ACCESSORY_GRADES,ACCESSORY_SERIES,ACCESSORY_SLOTS,BOSS_FISH,SEASON_BOSSES,BOSS_RULES,ENCHANTS,SKILLS} from './config.js';
import {cardLocked,exportSaveCode,lowCardEligible,parseSaveCode,redeemCards} from './model.js';
import {accessoryFragments,dismantleAccessory,forgeAccessory,highGrade,makeCard} from './model.js';
import {nextRaidStar,raidRewards,raidSkills,RAID_AFFIXES,recordRaidFight} from './model.js';
import {equippedTitle,rodPoolRoster} from './model.js';
import {ROD_DRAW_WEIGHTS} from './config.js';
import {claimDexMilestone,claimResearch,DEX_GOALS,dexFound,fullDexFactor,RESEARCH_REWARD,spotProgress} from './model.js';
import {activeSkill,breakIce,buyAccessory,dailyBoss,enchantFor,equipAccessory,fightBuild,finishBoss,fuseCards,fusionGroups,reserveBossAttempt,raidFish,sacrificeCard,steerFish} from './model.js';
import {achievementList,achievementTotals,activeBuff,aquariumIncome,baitById,bounties,canAuction,castCost,chooseEncounter,claimBounty,clamp,collect,collectorFloor,currentSeason,dayOfSeason,dexLuck,drawRods,energyCap,exchangeValue,fishById,fishPool,highGradeCount,listCard,loadGame,hasSave,logCatch,moveTankFish,openTreasure,refreshDay,reinforceRod,requestedByCollector,restAtCabin,rodById,saveGame,seasonIndex,seasonProgress,selectSpot,startFight,stepFight,tankYield,tickMarket,upgradeFacility,value} from './model.js';
import {createScene,FISH_NOTES,fishPortrait,rodPortrait,treasurePortrait} from './scene.js';

const $ = id => document.getElementById(id);
const state = loadGame();
const toast = document.getElementById('toast');
const panel = $('panel');
const detail = $('detail');
const paintScene = createScene($('lake'));
const portraits = Object.fromEntries([...FISH,BOSS_FISH,...SEASON_BOSSES].map(fish=>[fish.id,fishPortrait(fish)]));
const rodPortraits = Object.fromEntries(RODS.map(rod=>[rod.id,rodPortrait(rod)]));
const treasurePortraits = Object.fromEntries(Object.keys(TREASURES).map(id=>[id,treasurePortrait(id)]));
const tabs = [
  ['fish','钓鱼','⌁'],['dex','卡册','▤'],['bag','背包 / 兑换','▣'],
  ['draw','抽竿','✦'],['market','拍卖行','⚖'],['cabin','小屋','⌂'],['board','悬赏 / 成就','⚑'],['raid','鱼王讨伐','♛']
];
const seasons = ['❀','☀','◆','❄'];
let page = 'fish';
let dexSeason = 'all';
let dexSpot = 'all';
let dexView = 'season';
let dexRank = 'all';
let marketTab = 'listings';
const DRAW_POOLS={permanent:'常驻渔具池',seasonal:'季节限定 UP 池',accessory:'配件精铸池'};
let drawPool:keyof typeof DRAW_POOLS='permanent';
let openingDraw=false;
let drawResults: NonNullable<ReturnType<typeof drawRods>> = [];
const revealed = new Set<number>();
let revealWave = false;
let ceremonyDone = false;
let chosenCard = null;
let detailCard = null;
let phase: 'idle' | 'charge' | 'wait' | 'bite' | 'fight' | 'jump' | 'result' = 'idle';
let deadline = 0;
let started = 0;
let power = .25;
let holding = false;
let owner: number | string | null = null;
let rod = null;
let bait = null;
let biteTarget: ReturnType<typeof chooseEncounter>|null = null;
let blessedCast = false;
let fight = null;
let caught = null;
let lastFrame = 0;
let alertedSide=0;
let tutorialStep=0;
const firstVisit=!hasSave();
let splashAt = 0;
let castAt = 0;
let reelAt = 0;
let biteAt = 0;
let nextCritical = 0;
let bossCheckpoint = 0;
const steering = new Map<number|string,number>();
let boardTab = 'jobs';
let fusionPage = 'bag';
let audio;
let audioOutput;
let toastTimer;

type Tone = [number,number,number,OscillatorType?,number?];
const CUES: Record<string,Tone[]> = {
  cast:[[240,1240,.14,'triangle']],
  splash:[[230,63,.21,'sine']],
  bite:[[988,988,.11,'square'],[659,659,.18,'triangle',.12]],
  reel:[[156,80,.05,'square'],[210,110,.04,'square',.055]],
  snap:[[210,80,.28,'sawtooth']],
  ssr:[[392,392,.38,'triangle'],[494,494,.34,'triangle',.025],[587,587,.33,'triangle',.05],[784,1047,.34,'square',.11]],
};
function sound(input: number[] | keyof typeof CUES) {
  if(state.muted || !window.AudioContext) return;
  try {
    if(!audio){
      audio=new AudioContext();
      audioOutput=audio.createGain();
      audioOutput.connect(audio.destination);
    }
    if(audio.state==='suspended') audio.resume().catch(()=>{});
    const tones: Tone[] = typeof input==='string'?CUES[input]:input.map((note,index)=>[note,note,.14,'square',index*.095]);
    tones.forEach(([from,to,length,wave='square',delay=0])=>{
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const start = audio.currentTime+delay;
      oscillator.type=wave;
      oscillator.frequency.setValueAtTime(from,start);
      oscillator.frequency.exponentialRampToValueAtTime(to,start+length);
      gain.gain.setValueAtTime(.001,start);
      gain.gain.exponentialRampToValueAtTime(input==='reel'?.009:.026,start+.009);
      gain.gain.exponentialRampToValueAtTime(.001,start+length);
      oscillator.connect(gain).connect(audioOutput);
      oscillator.start(start);
      oscillator.stop(start+length+.01);
    });
  } catch { /* Audio is optional. */ }
}

function persist() {
  $('save-state').textContent = saveGame(state)?'● 本地存档已同步':'本地存档不可用';
}
function notify(message: string) {
  (panel.open?panel:document.body).append(toast);
  $('toast').textContent=message;
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2700);
}
function renderStats() {
  const season = seasonIndex(state.day);
  const equipped = rodById(state.equippedRod);
  const max=energyCap(state);
  const buff=activeBuff(state);
  const weather=WEATHER[state.daily.weather];
  const title=equippedTitle(state);
  $('weather').innerHTML=`<span aria-hidden="true">${weather.icon}</span><strong>${weather.name}</strong><small>${weather.effect}</small>
    <button type="button" class="title-badge" data-act="open-titles" title="${title.effect}" aria-label="切换称号：${title.name}，${title.effect}">${title.name}</button>`;
  $('stats').innerHTML = `
    <div class="stat date"><span class="stat-icon season-${season}">${seasons[season]}</span><div><small>季节</small><strong>${SEASON_NAMES[season]} · 第 ${dayOfSeason(state.day)} 天</strong></div></div>
    <div class="stat energy"><span class="stat-icon mint">ϟ</span><div><small>体力 <b>${state.energy}/${max}</b></small><div class="meter"><i style="width:${state.energy/max*100}%"></i></div></div></div>
    <div class="stat balance"><span class="stat-icon gold">◈</span><div><small>金币</small><strong>${state.coins.toLocaleString('zh-CN')}</strong></div></div>
    <div class="stat equipped">${rodBadge(equipped)}<div><small>当前鱼竿</small><strong>${equipped.name}</strong></div></div>
    <div class="top-controls"><button class="sound" data-act="mute" aria-pressed="${state.muted}" aria-label="${state.muted?'开启音效':'关闭音效'}" title="${state.muted?'开启音效':'关闭音效'}">${state.muted?'♩':'♫'}</button>
    <button class="sound help-key" type="button" data-page="guide" aria-label="渔夫手册" title="渔夫手册">?</button>
    <button class="sound" type="button" data-page="settings" aria-label="设置" title="设置">⚙</button></div>`;
  $('season-label').textContent = SEASON_NAMES[season]+'垂钓水域';
  $('location-name').textContent=FISHING_SPOTS[state.spot].name;
  $('location-icon').textContent=FISHING_SPOTS[state.spot].icon;
  $('location-button').disabled=!['idle','result'].includes(phase);
  $('day-label').innerHTML = `<span>${seasons[season]}</span> ${SEASON_NAMES[season]} / 第 ${dayOfSeason(state.day)} 天${buff?' · '+CABIN_BUFFS[buff].name:''}`;
}
function renderNav() {
  $('nav').innerHTML=tabs.map(([id,name,icon])=>`<button data-page="${id}" class="${page===id?'current':''}" ${page===id?'aria-current="page"':''}><span aria-hidden="true">${icon}</span>${name}</button>`).join('');
}
function switchToWorms() {
  const equipped=state.equippedBait;
  if(equipped && !state.bait[equipped] && state.bait.bait_01>0){
    state.equippedBait='bait_01';
    return true;
  }
  return false;
}
function renderFishing() {
  const selected=baitById(state.equippedBait);
  const count=selected?state.bait[selected.id]:0;
  const actions={
    idle:['抛竿','轻点抛竿，长按蓄力','⌁',false],
    charge:['松开抛竿','蓄力中','⌁',false],
    wait:['等待咬钩','浮漂出现感叹号时立刻收杆','···',true],
    bite:['立即收杆','鱼咬钩了 · 0.8 秒内收杆可完美刺鱼','!',false],
    fight:['按住收线','张力过高时松开','⌁',false],
    jump:['成功上钩','鱼跃出水面！','✦',true],
    result:['查看收获','本次收获已收入背包','✦',false]
  };
  const [label,hint,icon,disabled]=actions[phase];
  $('location-button').disabled=!['idle','result'].includes(phase);
  const action=$('fish-action');
  if(!action){
    $('fishing-ui').innerHTML=`
      <div class="bait-chip"><span class="bait-icon">◈</span><div><small>当前鱼饵</small><strong id="bait-text"></strong></div></div>
      <div class="cast-controls"><div class="cast-row">${button('steer','向左拉','-1','id="touch-left" hidden')}<button id="fish-action" class="cast" type="button"></button>${button('steer','向右拉','1','id="touch-right" hidden')}</div><div id="cast-hint" class="cast-hint"></div></div>
      <div class="cast-key"><kbd>SPACE</kbd><span>键盘操作</span></div>`;
  }
  const outOfBait=BAITS.every(item=>!state.bait[item.id]);
  $('bait-text').textContent=count>0?`${selected.name} ×${count}`:outOfBait?'无饵 · 小屋可购买':'无饵垂钓';
  $('fish-action').innerHTML=`<span aria-hidden="true">${icon}</span>${label}`;
  $('fish-action').disabled=disabled;
  $('fish-action').classList.toggle('urgent',phase==='bite');
  const hasSteering=phase==='fight'&&!fight.fish.loot;
  $('touch-left').hidden=$('touch-right').hidden=!hasSteering;
  const blessing=phase==='idle'&&state.blessing?' · 祝福 '+state.blessing+' 竿':phase==='wait'&&blessedCast?' · 祝福生效':'';
  $('cast-hint').textContent=hint+blessing;
  $('fight').hidden=phase!=='fight';
  $('stage').classList.toggle('in-fight',phase==='fight');
  if(phase!=='fight'){
    $('stage').dataset.edge='0';$('fight-alert').textContent='';
    steering.clear();
    $('stage').classList.remove('line-danger','critical-hit');
  }
  if(phase==='fight'){
    $('fight').innerHTML=`<div class="fight-top"><strong>${fight.fish.name}</strong><span id="rage"></span></div>
      <div class="skill-banner" id="phase-two" role="status" hidden>二阶段·深渊狂暴</div><div class="skill-banner" id="skill-banner" role="status" hidden></div>
      <div id="tension-readout"><div class="fight-line"><span>鱼线张力</span><div class="meter tension"><i id="tension-fill"></i><span class="sweet-band" style="left:${fight.build.sweetMin/fight.build.tensionMax*100}%;width:${(fight.build.sweetMax-fight.build.sweetMin)/fight.build.tensionMax*100}%"></span></div><b id="tension-num"></b></div>
      <span id="sweet-label" class="sweet-label">甜区 ${fight.build.sweetMin}–${fight.build.sweetMax}% · 暴击 ×${Number((FIGHT_RULES.critical*(1+fight.sweetBonus)*fight.build.sweetDamage).toFixed(2))}</span></div>
      <div id="hidden-tension" class="sweet-label" hidden>张力读数隐藏 · 松开收线</div>
      <div class="fight-line"><span>${fight.fish.loot?'剩余阻力':'鱼的体力'}</span><div class="meter fish-hp"><i id="hp-fill"></i></div><b id="hp-num"></b></div>
      ${fight.fish.loot?'':`<div class="fish-lane"><div class="lane-track" id="lane-track"><i id="fish-position"></i><span>左</span><span>中</span><span>右</span></div><div class="steering-row">
        ${button('steer','向左拉 (A)','-1')}<button type="button" class="pixel-button ice-button" id="ice-button" data-act="break-ice" hidden>破冰</button>${button('steer','向右拉 (D)','1')}</div></div>`}
      <div class="boss-fight-foot"><span id="combo-status" class="combo-status" hidden></span>${fight.boss?'<span id="boss-time"></span>':''}${button('retreat','剪线放弃')}</div>`;
    renderFight();
  }
}
function renderFight() {
  $('phase-two').hidden=!fight.phaseTwo;
  const tension=Math.round(fight.tension);
  const hp=Math.ceil(fight.hp/fight.maxHp*100);
  $('tension-fill').style.width=tension/fight.build.tensionMax*100+'%';
  const side=Math.abs(fight.position)>=.73?Math.sign(fight.position):0;
  const stage=$('stage');
  stage.dataset.edge=String(side);
  const alert=$('fight-alert');
  alert.textContent=side<0?'◀ 鱼往左跑了！按 D / 向右拉！':side>0?'鱼往右跑了！按 A / 向左拉！ ▶':fight.stance==='rush'?'⚠ 狂暴中！快松手！':'';
  if(side) alertedSide=side;
  if(alertedSide&&Math.abs(fight.position)<.22){alertedSide=0;fightFeedback('归位！');}
  const danger=fight.tension>80;
  const skill=activeSkill(fight);
  const submerged=skill==='ambush'&&fight.skillPhase==='active';
  $('stage').classList.toggle('line-danger',danger&&!submerged);
  $('tension-readout').hidden=submerged;
  $('hidden-tension').hidden=!submerged;
  $('tension-fill').style.background=danger?'#ff756b':tension>=48?'#ffc56d':'#9ed3a8';
  $('hp-fill').style.width=hp+'%';
  $('tension-num').textContent=tension+'%';
  $('hp-num').textContent=hp+'%';
  $('fight').dataset.stance=fight.stance;
  $('rage').textContent={swim:danger&&!submerged?'游弋 · 张力过高':'游弋 · 可收线',warn:'！蓄力预警 · 准备松手',rush:'⚠ 狂暴中！快松手！'}[fight.stance];
  $('sweet-label').classList.toggle('sweet-active',fight.critical);
  const combo=$('combo-status');
  combo.hidden=fight.combo===0;
  combo.textContent=fight.combo?'节奏连击 '+fight.combo+' · ×'+(1+.2*fight.combo).toFixed(1):'';
  const warning=$('skill-banner');
  const cue=fight.stunned>0?'鱼已麻痹 · 可收线':skill&&fight.skillPhase!=='ready'?
    (fight.skillPhase==='warn'?'！':'')+SKILLS[skill].name+' · '+SKILLS[skill].tip:'';
  warning.hidden=!cue;
  if(warning.textContent!==cue) warning.textContent=cue;
  warning.dataset.phase=fight.skillPhase;
  $('fish-action').disabled=fight.ice>0;
  if(!fight.fish.loot){
    $('fish-position').style.left=(fight.position+1)*50+'%';
    $('lane-track').classList.toggle('edge',Math.abs(fight.position)>=.73);
    const ice=$('ice-button');
    ice.hidden=!fight.ice;
    ice.textContent='破冰 '+fight.ice+'/'+fight.build.ice;
    $('cast-hint').textContent=fight.ice?'收线已冻结 · 点击破冰':Math.abs(fight.position)>=.73?'反方向拉回中心，避免张力飙升':'按住收线 · 反方向控制鱼位';
  }
  if(fight.boss) $('boss-time').textContent=`本竿剩余 ${Math.max(0,Math.ceil(fight.time))} 秒 · 第 ${state.bossRaid.attempts}/${BOSS_RULES.attempts} 竿`;
}
function fightFeedback(label) {
  const effect=$('fight-feedback');
  effect.textContent=label;
  effect.classList.toggle('centered',label==='归位！');
  effect.classList.remove('pop');
  const stage=$('stage');
  stage.classList.remove('critical-hit');
  void effect.offsetWidth;
  effect.classList.add('pop');
  if(label==='暴击') stage.classList.add('critical-hit');
}

function fail(message, cut=false) {
  const raid=fight?.boss;
  const snapped=message==='鱼线断了';
  const savedBait=!raid&&!cut&&snapped&&bait&&Math.random()<achievementTotals(state).baitSave/100;
  if(raid) recordRaidFight(state,fight);
  if(message==='鱼线断了') state.records.snaps++;
  if(!raid&&!cut) state.energy=Math.max(0,state.energy-RULES.failCost);
  if((cut&&!raid&&bait)||savedBait){state.bait[bait.id]++;switchToWorms();}
  holding=false;
  owner=null;
  phase='idle';
  fight=null;
  persist();
  renderStats();
  renderFishing();
  sound(message==='鱼线断了'?'snap':[220,155]);
  notify(message+(raid?' · 鱼王剩余体力已保存':cut?(bait?' · 已退回本竿鱼饵':''):' · 额外消耗 3 体力')+(savedBait?' · 空军大师保住了鱼饵':''));
}
function effectiveRod(){
  const equipped=rodById(state.equippedRod);
  const buff=activeBuff(state);
  const perks=achievementTotals(state);
  const level=state.enhancements[equipped.id]??0;
  const factor=fullDexFactor(state);
  return {...equipped,power:(equipped.power+level*ROD_ENHANCEMENT.power)*factor,
    luck:(equipped.luck+(buff==='cheerful'?15:0)+dexLuck(state)+perks.luck)*factor,
    toughness:(equipped.toughness+perks.toughness+level*ROD_ENHANCEMENT.toughness)*factor};
}
function cast(now) {
  const cost=castCost(state);
  if(state.energy<cost){
    phase='idle';renderFishing();
    notify('体力不足，到小屋休息');
    return;
  }
  power=clamp((now-started)/1000,.24,1);
  state.energy-=cost;
  rod=effectiveRod();
  blessedCast=state.blessing>0;
  if(blessedCast) state.blessing--;
  const switchedBeforeCast=switchToWorms();
  bait=state.bait[state.equippedBait]>0?baitById(state.equippedBait):null;
  if(bait) state.bait[bait.id]--;
  const switchedAfterCast=switchToWorms();
  phase='wait';
  castAt=now;
  splashAt=now+170;
  deadline=now+(1+Math.random()*3)*(1-(bait?.biteSpeedBonus ?? 0))*fightBuild(state).wait*1000;
  persist();
  renderStats();
  renderFishing();
  sound('cast');
  if(BAITS.every(item=>!state.bait[item.id])){
    notify('鱼饵已用尽，可去小屋购买，仍可无饵抛竿');
  } else if(switchedBeforeCast || switchedAfterCast){
    notify('已自动切换为普通蚯蚓');
  }
}
function press(source,now=performance.now()) {
  if(panel.open || owner!==null) return;
  if(phase==='idle'){
    owner=source;
    started=now;
    phase='charge';
    renderFishing();
  } else if(phase==='bite') {
    if(now>=deadline){fail('错过咬钩');return;}
    const fish=biteTarget;
    const perfect=now-biteAt<=FIGHT_RULES.perfectMs;
    const large=(bait?.id==='bait_03'?2:1)*(1+achievementTotals(state).large/100);
    fight=startFight(fish,rod,perfect,activeBuff(state)==='focus'?.25:0,state.daily.weather==='moon'?2:1,Math.random,fightBuild(state),null,large);
    phase='fight';
    alertedSide=0;
    nextCritical=now;
    renderFishing();
    if(perfect){
      if(!('loot' in fish)){state.records.perfect++;persist();}
      fightFeedback('loot' in fish?'精准起钩':'完美刺鱼');sound([550,830,1047]);
    }
    else sound([550,700]);
  } else if(phase==='fight'&&!fight.ice){
    owner=source;
    holding=true;
    reelAt=now+165;
    sound('reel');
  } else if(phase==='result'){
    openPanel('result');
  }
}
function release(source,cancel=false) {
  if(owner!==source) return;
  owner=null;
  holding=false;
  if(phase!=='charge') return;
  if(cancel){phase='idle';renderFishing();return;}
  cast(performance.now());
}

function landCatch(now) {
  const {fish,card}=fight;
  if(fight.boss){
    state.bossRaid.hp=0;
    const reward=finishBoss(state);
    caught={fish,card:reward.card,start:now/1000,bossReward:reward};
    sound('ssr');
  } else if(fish.loot){
    state.loot[fish.loot]++;
    caught={kind:fish.loot,start:now/1000,reward:null};
    sound([392,587,784,988]);
  } else {
    const season=currentSeason(state.day);
    const bonus=rod.id==='rod_15'?.25:rod.id==='rod_09'&&season==='spring'?.2:undefined;
    const extra=rod.id==='rod_09'&&Math.random()<.2
      ?makeCard(fish,rod,Math.random,state.daily.weather==='moon'?2:1,fight.build.large*(bait?.id==='bait_03'?2:1)*(1+achievementTotals(state).large/100)):null;
    for(const landed of extra?[card,extra]:[card]){
      if(bonus) landed.saleBonus=bonus;
      collect(state,landed,'catch');logCatch(state,landed);
    }
    const goldBonus=rod.id==='rod_17'&&highGrade(card)?100:0;
    state.coins+=goldBonus;
    caught={fish,card,extra,goldBonus,start:now/1000};
    sound(card.crown?[440,554,659,880,1047]:[440,660,880]);
  }
  phase='jump';
  holding=false;
  owner=null;
  deadline=now+850;
  persist();
  renderFishing();
}
function frame(now) {
  const dt=Math.min(50,now-lastFrame);
  lastFrame=now;
  if(splashAt && now>=splashAt){splashAt=0;sound('splash');}
  if(phase==='wait' && now>=deadline){
    biteTarget=chooseEncounter(currentSeason(state.day),rod,bait,state,blessedCast);
    phase='bite';biteAt=now;
    deadline=now+(['SR','SSR'].includes(biteTarget.rarity)?1000:1700+power*300);
    renderFishing();sound('bite');
  } else if(phase==='bite' && now>=deadline){
    fail('错过咬钩');
  } else if(phase==='bite' && now-biteAt>FIGHT_RULES.perfectMs){
    $('cast-hint').textContent='仍可收杆 · 完美刺鱼窗口已过';
  } else if(phase==='fight'){
    if(holding && now>=reelAt){reelAt=now+165;sound('reel');}
    if(dt>0){
      const previous=fight.stance;
      const beforeSkill=fight.skillPhase;
      const wasEnraged=fight.phaseTwo;
      const wasFrozen=fight.ice;
      const result=stepFight(fight,holding,dt/1000,Math.random,Math.sign([...steering.values()].reduce((sum,direction)=>sum+direction,0)));
      if(!wasEnraged&&fight.phaseTwo){fightFeedback('二阶段·深渊狂暴');sound([260,330,440]);}
      if(fight.skillPhase==='warn'&&beforeSkill!=='warn') sound([494,587]);
      if(!wasFrozen&&fight.ice){holding=false;owner=null;}
      if(fight.stance==='warn'&&previous!=='warn') sound([440,440]);
      if(fight.critical && now>=nextCritical && !result){
        nextCritical=now+520;
        fightFeedback('暴击');sound([740,980]);
      }
      if(result==='fail') fail('鱼线断了');
      if(result==='timeout') fail('本竿挑战时间结束');
      if(result==='win') landCatch(now);
      if(result==='shield'){
        sound([320,640]);notify('海神护线已触发 · 暴走解除');
      }
    }
    if(phase==='fight'){
      if(fight.boss&&(now>=bossCheckpoint||(fight.phaseTwo&&!state.bossRaid.enraged))){recordRaidFight(state,fight);persist();bossCheckpoint=now+600;}
      renderFight();
    }
  } else if(phase==='jump' && now>=deadline){
    phase='result';renderFishing();openPanel('result');
  } else if(phase==='charge'){
    $('cast-hint').textContent='蓄力 '+Math.round(clamp((now-started)/10,0,100))+'% · 松开抛竿';
  }
  const flight=phase==='wait'?clamp((now-castAt)/170,0,1):1;
  const spot=(phase==='fight'&&fight.boss)||(phase==='jump'&&caught?.bossReward)?'abyss':state.spot;
  paintScene(now/1000,seasonIndex(state.day),phase,power,caught,phase==='fight'?fight.tension:0,holding,flight,phase==='fight'?fight:null,spot,state.daily.weather,rodById(state.equippedRod));
  requestAnimationFrame(frame);
}

function cardView(card, source='') {
  const fish=fishById(card.fishId);
  const quality=card.crown?`${fish.rarity} → ${card.rarity}`:card.rarity;
  const tag=source?'button':'article';
  const interaction=source?`type="button" data-act="detail-${source}" data-id="${card.id}" aria-label="查看${fish.name}详情"`:'';
  return `<${tag} ${interaction} class="fish-card rank-${card.rarity} ${card.crown?'crown':''}">
    <div class="card-top"><b>${quality}</b><span>${card.grade}</span></div>
    ${fishArt(fish,card)}
    <strong class="fish-name">${fish.name}</strong><span class="fish-meta">${card.sizeCm.toFixed(1)} cm · ◈ ${(source==='bag'?exchangeValue(state,card):value(card)).toLocaleString('zh-CN')}</span>
    ${card.crown&&source!=='dex'?'<strong class="crown-tag">♛ 皇冠巨物</strong>':''}
    </${tag}>`;
}
function fishArt(fish,card,alt=''){
  return `<span class="fish-swim ${card.rarity==='SSR'||card.crown?'sparkling':''}"><img src="${portraits[fish.id]}" alt="${alt}"></span>`;
}
function fishHabitat(fish: typeof FISH[number]) {
  const season=fish.seasons.length===SEASONS.length?'全年':fish.seasons.map(id=>SEASON_NAMES[SEASONS.indexOf(id)]).join(' / ');
  const spots=fish.spots.map(id=>FISHING_SPOTS[id].name).join(' / ');
  const weathers=fish.weathers.includes('all')?'全天气':fish.weathers.filter(id=>id!=='all').map(id=>WEATHER[id].name).join(' 或 ')+'限定';
  return `<dl class="fish-habitat"><div><dt>季节</dt><dd>${season}</dd></div>
    <div><dt>钓点</dt><dd>${spots}</dd></div><div><dt>天气</dt><dd>${weathers}</dd></div></dl>`;
}
function heldCard(id) {
  return state.cards.find(card=>card.id===id)??state.aquarium.find(card=>card.id===id);
}
function lockButton(card,id=''){
  const locked=cardLocked(card);
  const label=locked?'解锁鱼卡 · 已锁定':'锁定鱼卡';
  return `<button type="button" class="card-lock ${locked?'is-locked':''}" data-act="lock-card" data-id="${card.id}" ${id?'id="'+id+'"':''}
    aria-label="${label}" aria-pressed="${locked}" title="${label}">${locked?'🔒':'🔓'}</button>`;
}
function protectedAction(action,label,card) {
  return button(action,cardLocked(card)?label+' · 已锁定':label,card.id,cardLocked(card)?'disabled title="已锁定"':'');
}
function renderFishDetail(card) {
  const owned=heldCard(card.id);
  if(owned) card=owned;
  const fish=fishById(card.fishId);
  $('detail-title').textContent=fish.name;
  $('detail-body').innerHTML=`<div class="detail-art rank-${card.rarity} ${card.crown?'crown':''}">
    ${fishArt(fish,card,fish.name+'像素图')}<strong class="detail-grade">${card.grade}</strong>${owned?lockButton(card,'detail-lock'):''}</div>
    <dl class="detail-facts"><div><dt>实际尺寸</dt><dd>${card.sizeCm.toFixed(1)} cm</dd></div><div><dt>卡牌品质</dt><dd>${card.crown?fish.rarity+' → ':''}${card.rarity}</dd></div>
    <div><dt>皇冠跃迁</dt><dd>${card.crown?'♛ 皇冠巨物':'无'}</dd></div></dl>
    <h3 class="subhead">出没条件</h3>${!FISH.includes(fish)?'<p class="minor">每日鱼王讨伐限定</p>':fishHabitat(fish)}
    <p class="fish-note">${FISH_NOTES[Number(fish.id.slice(-2))-1]??(FISH.includes(fish)?FISHING_SPOTS[fish.spots[0]].name+'的图鉴鱼种。':'每日讨伐限定的传说鱼。')}</p>`;
}
function openFishDetail(card) {
  if(!card || detail.open) return;
  detailCard=card;
  renderFishDetail(card);
  detail.showModal();
}
function empty(text){return `<p class="empty">${text}</p>`;}
function button(action,label,id='',extra=''){
  return `<button class="pixel-button" data-act="${action}" data-id="${id}" ${extra}>${label}</button>`;
}
function dexSeasonBucket(fish){return fish.seasons.length===SEASONS.length?'year':fish.seasons[0];}
function dexProgressButton(action,id,label,selected){
  return `<button type="button" class="dex-progress-hit" data-act="${action}" data-id="${id}" aria-label="${label}，${selected?'清除筛选':'筛选鱼卡'}" aria-pressed="${selected}"></button>`;
}
function renderDex() {
  const foundCount=dexFound(state);
  const list=[...FISH,...[BOSS_FISH,...SEASON_BOSSES].filter(fish=>state.dex[fish.id])].filter(fish=>
    (dexView==='season'?(dexSeason==='all'||dexSeasonBucket(fish)===dexSeason):(dexSpot==='all'||fish.spots.includes(dexSpot)))&&(dexRank==='all'||fish.rarity===dexRank));
  const progress=dexView==='spot'?Object.entries(FISHING_SPOTS).map(([id,spot])=>{
    const {found,total}=spotProgress(state,id as SpotId);
    return `<div class="season-progress dex-progress-filter"><strong>${spot.name} ${found}/${total}</strong><progress value="${found}" max="${total}" aria-label="${spot.name}收集进度"></progress>
      ${dexProgressButton('dex-spot',id,spot.name,dexSpot===id)}</div>`;
  }).join(''):[...SEASONS,'year'].map((season,index)=>{
    const group=FISH.filter(fish=>dexSeasonBucket(fish)===season);
    const found=group.filter(fish=>state.dex[fish.id]).length,total=group.length;
    const {claimable}=seasonProgress(state,season);
    const label=SEASON_NAMES[index]??'全季节';
    const reward=season==='year'?'全年出没鱼种':state.seasonRewards[season]?'季节专属奖励已领取':`季节专属集齐 ◈ ${RULES.seasonReward}`;
    return `<div class="season-progress dex-progress-filter"><strong>${label}图鉴 ${found}/${total}</strong>
      <progress max="${total}" value="${found}" aria-label="${label}鱼种收集进度"></progress>
      ${dexProgressButton('dex-season-filter',season,label,dexSeason===season)}
      ${claimable?button('claim-season','领取 '+RULES.seasonReward+' 金币',season):`<span class="minor">${reward}</span>`}</div>`;
  }).join('');
  const crowns=FISH.filter(fish=>state.dex[fish.id]?.best.grade==='SSS').length;
  const stamps=FISH.filter(fish=>state.dex[fish.id]?.stamp).length;
  return `<div class="dex-overview"><strong>已发现 ${foundCount} / ${FISH.length}</strong><progress value="${foundCount}" max="${FISH.length}" aria-label="图鉴里程碑进度"></progress>
    <div class="season-progress-grid">${DEX_GOALS.map(goal=>{
      const claimed=state.dexMilestones[goal.id];
      return `<div class="season-progress"><strong>${goal.count} 种 · ${goal.effect}</strong>${button('claim-dex',claimed?'已领取':'领取奖励',goal.id,claimed||foundCount<goal.count?'disabled':'')}</div>`;
    }).join('')}</div></div>
   <div class="collection-milestones"><span>巨物皇冠印章 <b>${stamps} / ${FISH.length}</b></span><span>S / SSS <b>${highGradeCount(state)} / ${FISH.length}</b></span><span>SSS <b>${crowns} / ${FISH.length}</b></span><span>收集幸运 <b>+${dexLuck(state)}%</b></span></div>
   <div class="section-head"><div class="button-row">${button('dex-view','按季节查看','season',`aria-pressed="${dexView==='season'}"`)}${button('dex-view','按水域查看','spot',`aria-pressed="${dexView==='spot'}"`)}${button('workshop','融合','dex')}</div><div class="filters">
   <label>基础品质 <select id="dex-rank">${['all','N','R','SR','SSR'].map(id=>`<option value="${id}" ${dexRank===id?'selected':''}>${id==='all'?'全部':id}</option>`).join('')}</select></label>
   </div></div>${dexView==='season'?'<p class="minor">跨季鱼按出没表的首个季节归档，全年通用鱼单独统计。</p>':''}<div class="season-progress-grid ${dexView==='season'?'dex-season-five':''}">${progress}</div><div class="card-grid">${list.map(fish=>{
     const entry=state.dex[fish.id];
     const hint=entry?.stamp?'巨物皇冠印章已点亮':'图鉴最大个体达到 SSS 或皇冠巨物时点亮';
     const stamp=`<span class="dex-crown ${entry?.stamp?'stamp-lit':''}" role="img" aria-label="${hint}" title="${hint}"></span>`;
     const research=entry?.stamp&&!entry.stampClaimed?button('claim-research','领取研究奖金 · ◈ '+RESEARCH_REWARD,fish.id):'';
     return `<div class="card-slot"><div class="dex-card-wrap">${entry?cardView(entry.best,'dex'):`<article class="fish-card locked"><div class="card-top"><b>${fish.rarity}</b></div><span class="question">?</span><h3>未发现鱼种</h3>${fishHabitat(fish)}</article>`}${stamp}</div>
        ${entry&&!entry.claimed?button('claim','领取 '+RULES.discoveryReward+' 金币',fish.id):''}${research}</div>`;
   }).join('')}</div>${list.length?'':empty('没有符合条件的鱼种')}`;
}
function renderBag() {
  const unopened=Object.entries(TREASURES).filter(([id])=>state.loot[id]>0);
  const low=state.cards.filter(lowCardEligible);
  return `<div class="section-head"><strong>鱼卡 · ${state.cards.length} 张</strong><div class="button-row">
    ${button('exchange-low','一键兑换未锁定 C/B 级卡'+(low.length?'（'+low.length+' 张）':''),'',low.length?'':'disabled')}${button('workshop','融合','bag')}</div></div>
    ${unopened.length?`<div class="loot-pouch">${unopened.map(([id,item])=>`<div><img src="${treasurePortraits[id]}" alt=""><strong>${item.name} ×${state.loot[id]}</strong>${button('open-loot','打开',id)}</div>`).join('')}</div>`:''}`+
    (state.cards.length?`<div class="card-grid">${[...state.cards].reverse().map(card=>`<div class="card-slot"><div class="lockable-card">${cardView(card,'bag')}${lockButton(card)}</div>
    <div class="button-row">${protectedAction('exchange','兑换',card)}${protectedAction('sell','上架',card)}</div></div>`).join('')}</div>`:empty('背包里还没有鱼卡，去湖畔抛一竿吧。'));
}
function rodBadge(rod) {
  return `<span class="rod-badge rank-${rod.rarity}"><img src="${rodPortraits[rod.id]}" alt=""></span>`;
}
function rodView(rod) {
  const equipped=state.equippedRod===rod.id;
  if(!state.rods[rod.id]) return `<div class="item">${rodBadge(rod)}<div class="item-info"><h3>${rod.name} <span class="rank-label rank-${rod.rarity}">${rod.rarity}</span></h3><p>${rod.trait}</p></div><span class="minor">未获得</span></div>`;
  const level=state.enhancements[rod.id]??0;
  return `<div class="item">${rodBadge(rod)}<div class="item-info"><h3>${rod.name} ${level?'+'+level:''} <span class="rank-label rank-${rod.rarity}">${rod.rarity}</span></h3><p>拉力 ${rod.power+level*ROD_ENHANCEMENT.power} · 韧性 ${rod.toughness+level*ROD_ENHANCEMENT.toughness} · 幸运 ${rod.luck} · 持有 ${state.rods[rod.id]}</p><p>${rod.trait}</p></div><div class="button-row">${button('equip-rod',equipped?'已装备':'装备',rod.id,equipped?'disabled':'')}
    ${button('reinforce',level>=ROD_ENHANCEMENT.max?'已强化至上限':'强化 · 1 石',rod.id,level>=ROD_ENHANCEMENT.max||!state.stones?'disabled':'')}</div></div>`;
}
function renderFusion(){
  const groups=fusionGroups(state,true);
  return `<div class="section-head"><p class="minor">同鱼种同品相的最小 3 张未锁定鱼卡将融合为更高品相卡。3 张 S 级可制成 SSS 皇冠异色卡。</p>${button('return-fusion','返回')}</div>
    ${groups.length?`<div class="items">${groups.map(group=>{
      const card=group.cards[0];
      const available=group.cards.filter(card=>!cardLocked(card)).length;
      const locked=group.cards.length-available;
      return `<div class="item"><div class="item-info"><h3>${fishById(card.fishId).name} · ${card.grade}</h3><p>可用 ${available} 张${locked?' · 已锁定 '+locked+' 张':''}</p></div>
      ${button('fuse',available>=3?'融合 3 张':'已锁定 · 可用卡不足',group.id,available>=3?'':'disabled')}</div>`;
    }).join('')}</div>`:empty('背包里没有可融合的组合。')}`;
}
function accessoryInventory(){
  return `<h3 class="subhead">配件库存 · 精铸碎片 ${state.shards}</h3>
    <div class="button-row">${[['R',20],['SR',48],['SSR',120]].map(([rank,cost])=>button('forge-accessory','精铸 '+rank+' · '+cost+' 碎片',rank,state.shards<cost?'disabled':'')).join('')}</div>
    <div class="items accessory-inventory">${Object.entries(ACCESSORIES).filter(([id])=>state.accessories[id]>0).map(([id,item])=>{
      const blocked=state.accessories[id]===1&&Object.values(state.loadouts).some(gear=>Object.values(gear).includes(id));
      return `<div class="item accessory-item rank-${ACCESSORY_GRADES[id]}"><span class="rank-label rank-${ACCESSORY_GRADES[id]}">${ACCESSORY_GRADES[id]}</span><div class="item-info"><h3>${item.name} ×${state.accessories[id]}</h3>
      <p>${ACCESSORY_SLOTS[item.slot]} · ${ACCESSORY_SERIES[id]}系列 · ${item.effect}</p></div>${button('dismantle',blocked?'最后一件已装备':'分解 · +'+accessoryFragments(id)+' 碎片',id,blocked?'disabled':'')}</div>`;
    }).join('')}</div>`;
}
function renderGear(){
  const current=effectiveRod();
  const build=fightBuild(state);
  const gear=state.loadouts[current.id]??{};
  const offering=state.cards.filter(card=>enchantFor(card)&&enchantFor(card)!==build.enchant);
  const canOffer=offering.some(card=>!cardLocked(card));
  return `<div class="section-head"><strong>${current.name} · 装备构筑</strong>${button('gear-draw','返回鱼竿库')}</div>
    <div class="gear-summary"><span>拉力 ${current.power}</span><span>韧性 ${current.toughness}</span><span>幸运 +${current.luck}%</span>
    <span>断线阈值 ${build.tensionMax}%</span><span>甜区 ${build.sweetMin}–${build.sweetMax}% · ×${Number((FIGHT_RULES.critical*build.sweetDamage*(activeBuff(state)==='focus'?1.25:1)).toFixed(2))}</span>
    <span>张力增长 ×${build.rise*(['rod_02','rod_07','rod_24'].includes(current.id)?.9:1)}</span><span>松手回血 ×${build.recovery}</span>
    <span>完美刺鱼 ×${build.hookDamage}</span><span>S / SSS 概率 ×${build.large}</span><span>咬钩等待 ×${build.wait}</span></div>
    <p class="minor">套装共鸣：${build.series??'未激活'} · 三件同系列激活。竞技：甜区额外暴击率 +15%；深海：张力增长 −10%；基础：咬钩等待 −10%。</p>
    <div class="gear-slots">${Object.entries(ACCESSORY_SLOTS).map(([id,name])=>{
      const installed=gear[id];
      const options=Object.entries(ACCESSORIES).filter(([key,item])=>item.slot===id&&state.accessories[key]);
      return `<label>${name}<select data-slot="${id}"><option value="">空槽</option>${options.map(([key,item])=>`<option value="${key}" ${installed===key?'selected':''}>${ACCESSORY_GRADES[key]} · ${item.name}</option>`).join('')}</select>
        <small>${installed?ACCESSORIES[installed].effect:'可在小屋购买或开箱获得'}</small></label>`;
    }).join('')}</div>
    <h3 class="subhead">附魔槽</h3><p>${build.enchant?ENCHANTS[build.enchant].name+' · '+ENCHANTS[build.enchant].effect:'未附魔'}</p>
    ${offering.length?`<div class="tank-controls"><label for="enchant-choice">献祭鱼卡</label><select id="enchant-choice">${offering.map(card=>`<option value="${card.id}" ${cardLocked(card)?'disabled':''}>${fishById(card.fishId).name} · ${card.grade} · ${card.sizeCm.toFixed(1)} cm · ${ENCHANTS[enchantFor(card)].name}${cardLocked(card)?' · 已锁定':''}</option>`).join('')}</select>
      ${button('sacrifice',canOffer?'确认献祭并覆盖':'已锁定','',canOffer?'':'disabled')}</div>`:'<p class="minor">雷鸣电鳗、青苔龟或 SSR 传说鱼可用于附魔。</p>'}${accessoryInventory()}`;
}
function drawActions() {
  if(ceremonyDone) return button('accept-draw','收下')+(drawResults.length===10?button('draw','再来十连 · ◈ '+RULES.tenPrice,'10'):'');
  return button('reveal-all','全部翻开','','aria-disabled="'+(revealWave||revealed.size===drawResults.length)+'"');
}
function poolBanner(season){
  const rankOdds=ROD_DRAW_WEIGHTS.map((weight,i)=>RANKS[i]+' '+weight+'%').join(' · ');
  const theme=drawPool==='seasonal'?season:drawPool;
  const roster=rodPoolRoster(drawPool==='seasonal'?'seasonal':'permanent',season);
  const rods=roster.filter(rod=>drawPool==='seasonal'?['SR','SSR'].includes(rod.rarity):rod.rarity==='SSR');
  const items=drawPool==='accessory'?['abyssHook','titanLine','gold'].map((id,i)=>({name:ACCESSORIES[id].name,icon:`<span class="banner-accessory icon-${i}"></span>`,chance:ROD_DRAW_WEIGHTS[3]/3})):
    rods.map(rod=>({name:rod.name,icon:rodBadge(rod),chance:ROD_DRAW_WEIGHTS[RANKS.indexOf(rod.rarity)]*
      (1/roster.filter(item=>item.rarity===rod.rarity).length)}));
  return `<section class="pool-banner pool-${theme}"><div><h3>${drawPool==='seasonal'?SEASON_NAMES[SEASONS.indexOf(season)]+' UP':DRAW_POOLS[drawPool]}</h3>
    <p>基础单抽 · ${rankOdds}</p>${drawPool==='seasonal'?'<p>仅产出当季 5 把限定鱼竿</p>':''}</div>
    <div class="pool-featured">${items.map(item=>`<div>${item.icon}<strong>${item.name}</strong><small>基础单抽 ${Number(item.chance.toFixed(2))}%</small></div>`).join('')}</div></section>`;
}
function renderDraw() {
  const season=currentSeason(state.day);
  const tabs=`<div class="button-row pool-tabs">${Object.entries(DRAW_POOLS).map(([id,label])=>button('draw-pool',label,id,
    `aria-pressed="${drawPool===id}"`+(drawResults.length?' disabled':''))).join('')}</div>`;
  if(openingDraw){
    const max=Math.max(...drawResults.map(item=>RANKS.indexOf(item.rarity)));
    return tabs+`<div class="crate-stage beam-${max>=3?'gold':max===2?'purple':'blue'}" role="status" aria-label="正在开启宝箱">
      <i class="crate-beam"></i><div class="pixel-crate" aria-hidden="true"><i></i><b></b></div></div>`;
  }
  if(drawResults.length) return tabs+`<div class="draw-heading"><div><strong>${drawResults.length===10?'十连补给':'单次补给'}</strong>
    <span id="draw-progress">已翻开 ${revealed.size} / ${drawResults.length}</span></div><span>◈ ${state.coins.toLocaleString('zh-CN')}</span></div>
    <div class="rod-reveal-grid ${drawResults.length===1?'single':''}">${drawResults.map((rod,index)=>{
      const shown=revealed.has(index);
      const result=rod.name+' · '+rod.rarity+(rod.refund?' · 重复分解 +'+rod.refund+' 金币':'');
      return `<button type="button" id="draw-slot-${index}" class="rod-flip rank-${rod.rarity} ${shown?'revealed':''}" data-act="reveal-one" data-id="${index}" data-result="${result}" aria-label="${shown?result:'翻开第 '+(index+1)+' 张鱼竿卡'}" aria-disabled="${shown||revealWave}">
        <span class="rod-flip-body" aria-hidden="true"><span class="rod-face rod-back"><span>✦</span></span>
        <span class="rod-face rod-front">${rod.accessory?`<span class="item-icon rank-${rod.rarity}">${ACCESSORY_SLOTS[ACCESSORIES[rod.id].slot]}</span>`:rodBadge(rod)}<b>${rod.rarity}${rod.up?' · UP':''}</b><strong>${rod.name}</strong>${rod.refund?`<small>重复分解 +${rod.refund} 金币</small>`:''}</span></span>
      </button>`;
    }).join('')}</div><div id="draw-actions" class="button-row draw-actions">${drawActions()}</div>
    <span id="draw-announcement" class="sr-only" role="status"></span>`;
  return tabs+poolBanner(season)+`<div class="section-head"><strong>${DRAW_POOLS[drawPool]}</strong><span>◈ ${state.coins.toLocaleString('zh-CN')}</span></div>
    <p class="minor">SSR 保底 ${drawPool==='accessory'?state.accessoryPity:state.pity} / ${RULES.pity} · 十连至少获得 R 品质</p>
    ${drawPool==='seasonal'?`<p class="minor">${SEASON_NAMES[SEASONS.indexOf(season)]} UP：${rodPoolRoster('seasonal',season).map(rod=>rod.name).join('、')}。</p>`:''}
    <div class="button-row">${button('draw','单抽 · ◈ '+RULES.drawPrice,'1')}${button('draw','十连 · ◈ '+RULES.tenPrice,'10')}${button('draw-ticket','用抽竿券 · '+state.tickets+' 张','',state.tickets&&drawPool!=='accessory'?'':'disabled')}</div>
    <h3 class="subhead">鱼竿库 · 强化石 ${state.stones} 枚</h3><div class="button-row gear-entry">${button('open-gear','配件 / 附魔')}</div>
    ${[undefined,...SEASONS].map((key,index)=>`<h4 class="subhead">${index?SEASON_NAMES[index-1]+'系列':'经典鱼竿'}</h4><div class="items">${RODS.filter(rod=>rod.season===key).map(rodView).join('')}</div>`).join('')}`;
}
function revealRod(index: number) {
  const result=drawResults[index];
  if(!result || revealed.has(index)) return;
  revealed.add(index);
  const slot=$('draw-slot-'+index);
  if(slot){
    slot.classList.add('revealed');
    slot.setAttribute('aria-label',slot.dataset.result);
    slot.setAttribute('aria-disabled','true');
    $('draw-progress').textContent=`已翻开 ${revealed.size} / ${drawResults.length}`;
    $('draw-announcement').textContent=slot.dataset.result;
    sound(result.rarity==='SSR'?'ssr':[330+index*24]);
  }
  if(revealed.size===drawResults.length){
    $('draw-actions')?.querySelector('button')?.setAttribute('aria-disabled','true');
    const batch=drawResults;
    setTimeout(()=>{
      if(drawResults!==batch) return;
      ceremonyDone=true;
      revealWave=false;
      const actions=$('draw-actions');
      if(actions){
        actions.innerHTML=drawActions();
        actions.querySelector('button')?.focus({preventScroll:true});
      }
    },480);
  }
}
function revealRemaining() {
  if(revealWave || revealed.size===drawResults.length) return;
  revealWave=true;
  const batch=drawResults;
  $('draw-actions').querySelector('button').setAttribute('aria-disabled','true');
  const pending=batch.map((_,index)=>index).filter(index=>!revealed.has(index));
  pending.forEach((index,step)=>{
    $('draw-slot-'+index)?.setAttribute('aria-disabled','true');
    setTimeout(()=>{if(drawResults===batch) revealRod(index);},step*80);
  });
}
function orderRow(order) {
  const name=fishById(order.card.fishId).name;
  const remaining=Math.max(0,Math.ceil(((order.mode==='fixed'?order.nextBid:order.ends)-Date.now())/1000));
  const description=order.mode==='auction'?`起拍 ◈ ${order.price} · 一口价 ◈ ${order.buyout}`:`标价 ◈ ${order.price}`;
  const status=order.status==='sold'?`已成交 · ◈ ${order.bid}`:order.status==='expired'?'已流拍 · 鱼卡已退回':`${remaining} 秒`;
  return `<div class="item"><div class="item-icon rank-${order.card.rarity}">${order.card.rarity}</div><div class="item-info"><h3>${name} · ${order.mode==='auction'?'竞价拍卖':'定价出售'}</h3><p>${description}${order.collectorFloor?' · 收藏家保底 ◈ '+order.collectorFloor:''}${order.bidder&&order.status==='active'?` · ${order.bidder} 出价 ◈ ${order.bid}`:''}</p></div><strong data-order="${order.id}">${status}</strong></div>`;
}
function renderMarket() {
  const offers=state.market.filter(offer=>!offer.sold);
  const request=state.daily;
  const stall=(ship:boolean)=>{
    const cards=offers.filter(offer=>Boolean(offer.ship)===ship);
    return cards.length?`<div class="card-grid">${cards.map(offer=>`<div class="card-slot">${cardView(offer.card)}
      <span class="minor">${ship?'产地 · '+SEASON_NAMES[SEASONS.indexOf(fishById(offer.card.fishId).seasons[0])]:'卖家 · '+offer.seller}</span>
      ${button('buy-card','购买 · ◈ '+offer.price,offer.card.id)}</div>`).join('')}</div>`:empty('今日已售完');
  };
  return `<div class="collector-banner"><small>今日收藏家求购</small><strong>${request.collectorGrade} 级以上 · ${fishById(request.collector).name}</strong>
    <span>竞拍结算保底为基础兑换价的 ${RULES.collectorRate} 倍。起拍价在保底内，流标时由收藏家买入。</span>
    ${button('market-tab','查看可上架鱼卡','sell')}</div>
    <div class="section-head"><div class="button-row">${button('market-tab','NPC 集市','listings',marketTab==='listings'?'aria-pressed="true"':'')}${button('market-tab','我的订单','orders',marketTab==='orders'?'aria-pressed="true"':'')}${button('market-tab','上架鱼卡','sell',marketTab==='sell'?'aria-pressed="true"':'')}</div><span>◈ ${state.coins.toLocaleString('zh-CN')}</span></div>
  ${marketTab==='listings'?`<h3 class="subhead">跨季商船</h3>${stall(true)}<h3 class="subhead">本季鱼摊</h3>${stall(false)}`:
  marketTab==='orders'?(state.orders.length?`<div class="items">${[...state.orders].reverse().map(orderRow).join('')}</div>`:empty('还没有订单。')):
  (state.cards.length?`<div class="card-grid">${state.cards.map(card=>`<div class="card-slot">${cardView(card)}
    ${requestedByCollector(state,card)?'<span class="collector-match">符合今日求购</span>':''}${protectedAction('sell','上架',card)}</div>`).join('')}</div>`:empty('背包里还没有可上架的鱼卡。'))}`;
}
function renderBoard(){
  const achievements=achievementList(state);
  const title=equippedTitle(state);
  return `<div class="section-head"><div class="button-row">
    ${button('board-tab','每日悬赏','jobs',boardTab==='jobs'?'aria-pressed="true"':'')}
    ${button('board-tab','成就与称号','titles',boardTab==='titles'?'aria-pressed="true"':'')}</div>
    <strong>抽竿券 ${state.tickets} 张</strong></div>
    ${boardTab==='jobs'?`<p class="minor">推进一天后换新悬赏。已达成的任务可在这里领取。</p><div class="journal-grid">${bounties(state).map(task=>{
      const claimed=state.daily.claimed.includes(task.id);
      const ready=task.current>=task.goal;
      return `<article class="journal-card"><h3>${task.label}</h3><p>${task.hint}</p>
      <progress max="${task.goal}" value="${Math.min(task.current,task.goal)}" aria-label="${task.label}进度"></progress>
      <strong>${claimed?'已领取':Math.min(task.current,task.goal)+' / '+task.goal}</strong>
      <p class="journal-rewards">◈ ${task.coins} · 秘制鱼王饵 ×${task.bait} · 抽竿券 ×${task.tickets}</p>
      ${button('claim-bounty',claimed?'已领取':task.card?'交付并领取':'领取奖励',task.id,claimed||!ready?'disabled':'')}</article>`;
    }).join('')}</div>`:`<p class="minor">已解锁 ${achievements.filter(a=>a.unlocked).length} / ${achievements.length} · 仅当前佩戴的称号生效 · ${title.name}：${title.effect}</p>
      <div class="journal-grid">${achievements.map(item=>`<article class="journal-card ${item.unlocked?'':'journal-locked'}"><h3>${item.name}</h3>
      <p>${item.goal}</p><p class="journal-rewards">${item.effect}</p>
      ${button('equip-title',title.id===item.id?'已佩戴':item.unlocked?'佩戴称号':'未解锁',item.id,!item.unlocked||title.id===item.id?'disabled':'')}</article>`).join('')}</div>`}`;
}
function renderAquarium(){
  const hasRoom=state.aquarium.length<AQUARIUM_CAPACITY;
  const choices=state.cards.map(card=>`<option value="${card.id}">${fishById(card.fishId).name} · ${card.rarity}${card.crown?' ♛':''} · ${card.sizeCm.toFixed(1)} cm · ${tankYield(card)} 金/天</option>`).join('');
  return `<section class="cabin-area aquarium-section"><div class="aquarium-heading"><h3>像素水族箱</h3><span>${state.aquarium.length} / ${AQUARIUM_CAPACITY} 条 · 每天 ◈ ${aquariumIncome(state)}</span></div>
    <div class="aquarium-water" aria-hidden="true"><span class="aquarium-bubbles"></span><span class="aquarium-reeds"></span>
    ${state.aquarium.map((card,index)=>`<div class="tank-swimmer" style="--lane:${index};--pace:${7+index*1.3}s">${fishArt(fishById(card.fishId),card)}</div>`).join('')}
    ${state.aquarium.length?'':'<span class="empty-tank">从背包放入鱼卡</span>'}</div>
    <p class="minor">小憩推进一天时自动收取收益。鱼移回背包后可兑换、上架或交付悬赏。</p>
    ${state.aquarium.length?`<ul class="tank-list">${state.aquarium.map(card=>`<li><span>${fishById(card.fishId).name} · ${card.rarity}${card.crown?' ♛':''} · ${card.sizeCm.toFixed(1)} cm · ◈ ${tankYield(card)}/天</span>${button('tank-remove','移回背包',card.id)}</li>`).join('')}</ul>`:''}
    ${hasRoom&&choices?`<div class="tank-controls"><label for="tank-choice">背包鱼卡</label><select id="tank-choice">${choices}</select>${button('tank-add','放入水族箱')}</div>`:''}
    </section>`;
}
let accessoryShopFilter='all';
const ACCESSORY_PIXELS={
  hook:'M7 1h2v2H7z M8 3h2v8H8z M7 11h3v2H7z M3 13h5v2H3z M2 9h2v5H2z M3 8h3v2H3z',
  line:'M3 2h10v2H3z M5 4h6v8H5z M3 12h10v2H3z M11 8h2v2h-2z M13 9h2v4h-2z',
  float:'M7 1h2v3H7z M6 4h4v2H6z M5 6h6v5H5z M6 11h4v2H6z M7 13h2v2H7z'
};
function accessoryIcon(slot,rank){
  return `<span class="shop-accessory-icon rank-${rank}"><svg viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges">
    <path fill="currentColor" d="${ACCESSORY_PIXELS[slot]}"/>
    ${slot==='float'?'<path fill="#fff4df" d="M5 8h6v2H5z"/><path fill="#ef6963" d="M6 10h4v2H6z"/>':slot==='line'?'<path fill="#fff4df" opacity=".65" d="M6 5h4v1H6z M6 8h4v1H6z M6 10h4v1H6z"/>':'<path fill="#fff4df" opacity=".65" d="M8 4h1v5H8z"/>'}
  </svg></span>`;
}
function renderAccessoryShop(){
  const slots=Object.entries(ACCESSORY_SLOTS);
  const tabs=[['all','全部'],...slots].map(([id,label])=>button('accessory-filter',label,id,`aria-pressed="${accessoryShopFilter===id}"`)).join('');
  const groups=slots.filter(([slot])=>accessoryShopFilter==='all'||accessoryShopFilter===slot).map(([slot,name])=>{
    const items=Object.entries(ACCESSORIES).filter(([,item])=>item.slot===slot)
      .sort(([a],[b])=>RANKS.indexOf(ACCESSORY_GRADES[a])-RANKS.indexOf(ACCESSORY_GRADES[b]));
    return `<section class="accessory-shop-group"><h4>${name}</h4><div class="accessory-shop-grid">${items.map(([id,item])=>{
      const rank=ACCESSORY_GRADES[id];
      return `<article class="cabin-card accessory-item shop-accessory rank-${rank}">${accessoryIcon(slot,rank)}
        <div><h5>${item.name} <span class="rank-label rank-${rank}">${rank}</span></h5><p>${ACCESSORY_SERIES[id]}系列 · ${item.effect}</p>
        ${button('buy-accessory',state.accessories[id]?'已拥有':'购买 · ◈ '+item.price,id,state.accessories[id]?'disabled':'')}</div></article>`;
    }).join('')}</div></section>`;
  }).join('');
  return `<section class="cabin-area"><h3 class="subhead">配件商店</h3><div class="button-row" role="group" aria-label="配件分类">${tabs}</div>${groups}</section>`;
}
function renderCabin(){
  const buff=activeBuff(state);
  const log=state.catchLog;
  const best=log.best?`${fishById(log.best.fishId).name} · ${log.best.sizeCm.toFixed(1)} cm`:'暂无记录';
  const bed=BED_LEVELS[state.bedLevel+1];
  const cooler=COOLER_LEVELS[state.coolerLevel+1];
  return `<div class="cabin-ledger"><span>今日已钓 <strong>${log.day===state.day?log.count:0}</strong> 条</span><span>历史最大鱼 <strong>${best}</strong></span></div>
    <section class="cabin-area"><h3 class="subhead">休息与补给</h3>
    <div class="cabin-grid two"><article class="cabin-card"><span class="cabin-symbol">☾</span><h4>免费睡觉</h4><p>回满基础体力，推进一天并刷新每日内容。</p>${button('nap','免费睡觉')}</article>
    <article class="cabin-card"><span class="cabin-symbol">✦</span><h4>渔夫大餐</h4><p>恢复 ${RULES.mealRecovery} 点体力，随机获得当日增益。每天一次，日期不变。</p>${button('meal',buff?'今日已用餐':'用餐 · ◈ '+RULES.mealPrice,'',buff?'disabled':'')}</article></div>
    <p class="buff-status">${buff?`当前增益 · <strong>${CABIN_BUFFS[buff].name}</strong> · ${CABIN_BUFFS[buff].description}`:'当前无小屋增益'}</p></section>
    <section class="cabin-area"><h3 class="subhead">小屋设施</h3><div class="cabin-grid two">
    <article class="cabin-card facility"><h4>舒适床铺 <span>Lv. ${state.bedLevel+1}</span></h4><p>基础体力上限 ${BED_LEVELS[state.bedLevel].max}${bed?' → '+bed.max:''}</p>${bed?button('upgrade','升级 · ◈ '+bed.price,'bed'):'<strong class="minor">已升满</strong>'}</article>
    <article class="cabin-card facility"><h4>保鲜鱼箱 <span>Lv. ${state.coolerLevel+1}</span></h4><p>兑换鱼卡金币 +${COOLER_LEVELS[state.coolerLevel].bonus}%${cooler?' → +'+cooler.bonus+'%':''}</p>${cooler?button('upgrade','升级 · ◈ '+cooler.price,'cooler'):'<strong class="minor">已升满</strong>'}</article>
    </div></section>${renderAquarium()}<section class="cabin-area"><h3 class="subhead">鱼饵商店</h3><div class="cabin-grid three">${BAITS.map((bait,index)=>{
      const equipped=state.equippedBait===bait.id;
      return `<article class="cabin-card bait-card"><div class="bait-card-top"><span aria-hidden="true">${['∿','◈','✦'][index]}</span><strong>库存 ${state.bait[bait.id]}</strong></div>
        <h4>${bait.name}</h4><p>咬钩时间 −${Math.round(bait.biteSpeedBonus*100)}%<br>稀有鱼权重 +${Math.round(bait.rareWeightBonus*100)}%${bait.id==='bait_03'?'<br>钓到鱼必为 R+ · S/SSS 概率 ×2':''}</p>
        <div class="button-row">${button('buy-bait','1 个 · ◈ '+bait.price,bait.id)}${button('buy-bait-10','10 个 · ◈ '+bait.price*10,bait.id)}</div>
        ${button('equip-bait',equipped?'已装备':'装备',bait.id,equipped||!state.bait[bait.id]?'disabled':'')}</article>`;
    }).join('')}</div><div class="button-row bait-off">${button('equip-bait','使用无饵模式','',state.equippedBait?'':'disabled')}</div></section>
    ${renderAccessoryShop()}`;
}
function renderSell(){
  const wanted=requestedByCollector(state,chosenCard);
  const auction=canAuction(chosenCard)||wanted;
  const floor=wanted?collectorFloor(chosenCard):0;
  return `<div class="sale-layout">${cardView(chosenCard)}<form id="sale-form" class="sale-form">
    <label>出售方式<select name="mode"><option value="fixed">定价出售</option>${auction?`<option value="auction" ${wanted?'selected':''}>竞价拍卖</option>`:''}</select></label>
    <label><span id="price-label">${wanted?'起拍价':'出售价格'}</span><input name="price" type="number" min="1" max="9999999" required value="${value(chosenCard)}"></label>
    <label id="buyout-field" ${wanted?'':'hidden'}>一口价<input name="buyout" type="number" min="1" max="9999999" ${wanted?'required':''} value="${Math.max(floor,Math.ceil(value(chosenCard)*1.8))}"></label>
    <p class="minor">${wanted?`收藏家拍卖保底 ◈ ${floor}。`:auction?'竞价拍卖持续 60 秒。':'竞价拍卖限 SR 及以上、皇冠巨物或收藏家求购鱼卡。'}</p>
    <button class="pixel-button" type="submit">确认上架</button>
    </form></div>`;
}
function renderSpots(){
  const season=currentSeason(state.day);
  const weather=state.daily.weather;
  return `<p class="spot-conditions">当前鱼情 · <strong>${SEASON_NAMES[SEASONS.indexOf(season)]} · ${WEATHER[weather].name}</strong></p>
    <div class="spot-grid">${(Object.keys(FISHING_SPOTS) as SpotId[]).map(id=>{
    const spot=FISHING_SPOTS[id];
    const current=state.spot===id;
    const unlocked=state.unlockedSpots.includes(id);
    const available=fishPool(season,id,weather);
    const ranks=RANKS.map(rank=>`<li class="rank-${rank}"><b>${rank}</b> ${available.filter(fish=>fish.rarity===rank).length} 种</li>`).join('');
    return `<article class="spot-card spot-${id}"><div class="spot-art" aria-hidden="true"><span>${spot.icon}</span></div>
      <h3>${spot.name}</h3><p>${spot.effect}</p>
      <div class="spot-pool"><strong>可钓 ${available.length} 种</strong><ul aria-label="可钓鱼种品质分布">${ranks}</ul></div>
      ${button('spot',current?'当前钓点':unlocked?'前往':'解锁并前往 · ◈ '+spot.price,id,current?'disabled':'')}</article>`;
  }).join('')}</div>`;
}
function renderCatch(){
  if(caught.bossReward) return `<div class="catch-result"><div class="upgrade-label">♛ 鱼王讨伐成功</div>
    ${caught.card?cardView(caught.card):''}<p>奖励 ${caught.bossReward.coins} 金币 · 强化石 ×${caught.bossReward.stones} · ${caught.bossReward.accessory.name}${caught.bossReward.tickets?' · 抽竿券 ×'+caught.bossReward.tickets:''}</p>${button('continue','收下')}</div>`;
  if(caught.kind){
    const item=TREASURES[caught.kind];
    return `<div class="catch-result loot-result"><img src="${treasurePortraits[caught.kind]}" alt=""><h3>${item.name}</h3>
      ${caught.reward?`<strong>${caught.reward.title}</strong><p>${caught.reward.text}</p>`:`<div class="button-row">${button('open-loot','打开'+item.name,caught.kind)}${button('continue','留在背包')}</div>`}
      ${caught.reward?button('continue','继续钓鱼'):''}</div>`;
  }
  return `<div class="catch-result ${caught.card.crown?'upgrade':''}">${caught.card.crown?'<div class="upgrade-label">♛ UPGRADE!</div>':''}${cardView(caught.card)}${caught.extra?`<strong>一竿双鱼</strong>${cardView(caught.extra)}`:''}${caught.goldBonus?`<strong>黄金霸主奖励 · ◈ ${caught.goldBonus}</strong>`:''}${button('continue','继续钓鱼')}</div>`;
}
function renderRaid(){
  const raid=dailyBoss(state);
  const boss=raidFish(raid);
  const affix=RAID_AFFIXES[raid.affix];
  const reward=raidRewards(raid);
  return `<div class="raid-card"><div class="raid-art">${fishArt(boss,{rarity:'SSR'})}</div><h3>${boss.name} · ${raid.star}★ / 5★</h3><div class="raid-affix"><strong>【${affix.name}】</strong><p>${affix.effect} · ${affix.hint}</p></div>
    <progress value="${raid.hp}" max="${raid.maxHp}" aria-label="鱼王剩余体力"></progress><strong>${Math.ceil(raid.hp)} / ${raid.maxHp} 体力</strong>
    <p>剩余 ${BOSS_RULES.attempts-raid.attempts} 竿 · 每竿 ${BOSS_RULES.cost} 体力 · ${BOSS_RULES.time} 秒</p>
    <p>一阶段：${[...new Set(raidSkills(raid))].map(id=>SKILLS[id].name).join('、')} · 低于 50% 体力追加随机技能</p>
    <p>断线、超时或主动结束时保存剩余体力。推进一天后刷新。</p>
    <p>奖励：${reward.coins} 金币 · 强化石 ×${reward.stones} · 随机高级配件${reward.tickets?' · 抽竿券 ×'+reward.tickets:''} · SSR 鱼王卡 ${Math.round(reward.cardChance*100)}%</p>
    ${raid.won&&raid.star<5?button('raid-next','解锁 '+(raid.star+1)+'★ 挑战'):button('start-raid',raid.won?'今日 5★ 已完成':raid.attempts>=BOSS_RULES.attempts?'本星次数已耗尽':'开始讨伐','',raid.won||raid.attempts>=BOSS_RULES.attempts?'disabled':'')}</div>`;
}
function beginRaid(){
  if(phase!=='idle'&&phase!=='result') return;
  const raid=reserveBossAttempt(state);
  if(!raid){notify('体力或剩余挑战次数不足');return;}
  const gear=effectiveRod();
  gear.power*=1+achievementTotals(state).raidDamage/100;
  fight=startFight(raidFish(raid),gear,false,activeBuff(state)==='focus'?.25:0,1,Math.random,fightBuild(state),raid);
  recordRaidFight(state,fight);
  phase='fight';alertedSide=0;nextCritical=0;bossCheckpoint=0;power=.53;
  persist();panel.close();renderStats();renderFishing();sound([220,330,440]);
}

function renderTutorial(){
  const steps=[
    ['🎣','抛竿与收杆','长按水面或空格蓄力，松手抛竿。看到 ! 立即点击水面或按空格收杆。'],
    ['⚡','控住甜区','按住收线让张力进入金色甜区打暴击。鱼狂暴时松手。'],
    ['↔','反向拉鱼','鱼往哪边游就向反方向拉（A/D）。每天可去小屋睡觉、查看悬赏。']
  ];
  const [icon,title,description]=steps[tutorialStep];
  return `<div class="tutorial"><span aria-hidden="true">${icon}</span><small>${tutorialStep+1} / 3</small><h3>${title}</h3><p>${description}</p><div class="button-row">${button('continue','跳过')}${button('tutorial-next',tutorialStep===2?'开始钓鱼':'下一步')}</div></div>`;
}
function renderGuide() {
  const chapters=[
    ['溜鱼技巧','空格抛竿、咬钩时收杆，溜鱼时按住收线。张力在 45–75% 时可打出甜区暴击。用 A/D 或左右方向键反向拉鱼。暴走、放电或潜行时松手，冻结时连点三次破冰。'],
    ['生态与皇冠跃迁','季节、钓点和天气共同决定鱼种。切换钓点时可预览当日鱼池。N/R 鱼达到 SSS 会自动升一档，并获得皇冠标记。'],
    ['以卡养竿','三张同鱼种同品相的未锁定鱼卡可融合升阶。献祭特定鱼可给当前鱼竿附魔。鱼钩、鱼线、浮漂可在鱼竿库自由更换。'],
    ['每日鱼王与水族箱','每天最多三竿讨伐鱼王，失败也会保留剩余鱼王体力。小屋的水族箱可养四条鱼，每次小憩推进一天时自动收取金币。']
  ];
  return `<div class="journal-grid guide-grid">${chapters.map(([title,body])=>`<article class="journal-card"><h3>${title}</h3><p>${body}</p></article>`).join('')}</div>
    <p class="minor">Esc 关闭当前弹窗。触屏可同时按住收线和方向按钮。</p>`;
}
function renderSettings() {
  return `<div class="save-tools"><section><h3>导出存档</h3><p>将当前进度复制为存档码。换设备前可把它另存一份。</p>
    ${button('export-save','导出存档码并复制')}<textarea id="save-export" aria-label="导出的存档码" rows="3" readonly hidden></textarea></section>
    <form id="save-import"><h3>导入存档</h3><label for="save-code">粘贴存档码</label><textarea id="save-code" rows="4" required spellcheck="false" autocapitalize="off"></textarea>
    <label class="save-confirm"><input type="checkbox" required> 确认覆盖当前存档</label><button type="submit" class="pixel-button">导入存档码</button></form></div>`;
}
async function copySave() {
  try {
    if(!saveGame(state)) throw new Error('无法写入存档');
    const code=await exportSaveCode();
    if(page!=='settings') return;
    const output=$('save-export');
    output.value=code;output.hidden=false;
    try {
      await navigator.clipboard.writeText(code);
      notify('存档码已复制');
    } catch {
      if(!output.isConnected) return;
      output.select();
      const copied=document.execCommand?.('copy');
      notify(copied?'存档码已复制':'存档码已选中，请手动复制');
    }
  } catch {
    notify('未能导出本地存档');
  }
}
function renderPanel() {
  const titles={dex:'季节鱼卡图鉴',bag:'背包 / 兑换',draw:'鱼竿抽卡',market:'交易与拍卖行',cabin:'钓鱼小屋',board:'湖畔悬赏板',sell:'上架鱼卡',result:'本次收获',spots:'选择钓点',raid:'每日鱼王讨伐',fusion:'鱼卡融合',gear:'鱼竿配件与附魔',guide:'渔夫手册',settings:'设置',tutorial:'初到渔场'};
  const views={dex:renderDex,bag:renderBag,draw:renderDraw,market:renderMarket,cabin:renderCabin,board:renderBoard,sell:renderSell,
    spots:renderSpots,result:renderCatch,raid:renderRaid,fusion:renderFusion,gear:renderGear,guide:renderGuide,settings:renderSettings,tutorial:renderTutorial};
  $('panel-title').textContent=titles[page];
  $('panel-body').innerHTML=views[page]();
}
function cancelCharge(){
  if(phase==='charge'){owner=null;phase='idle';renderFishing();}
}
function openPanel(target) {
  cancelCharge();
  if(phase!=='idle' && phase!=='result'){
    notify('本次垂钓结束后可开启菜单');
    return;
  }
  page=target;
  if(target==='raid'){dailyBoss(state);persist();}
  renderNav();
  renderPanel();
  if(!panel.open) panel.showModal();
  else $('panel-body').scrollTop=0;
}
function update() {
  switchToWorms();
  persist();renderStats();renderFishing();
  if(panel.open) renderPanel();
}
function buy(price){
  if(state.coins<price){notify('金币不足');return false;}
  state.coins-=price;
  return true;
}

panel.addEventListener('close',()=>{
  document.body.append(toast);
  page='fish';
  if(phase==='result') phase='idle';
  renderNav();renderFishing();
});
detail.addEventListener('close',()=>{
  if(detailCard) panel.querySelector(`[data-act="detail-${page}"][data-id="${detailCard.id}"]`)?.focus();
  detailCard=null;
});
document.addEventListener('click',event=>{
  const nav=event.target.closest('[data-page]');
  if(nav){
    cancelCharge();
    const target=nav.dataset.page;
    if(target!=='fish') openPanel(target);
    return;
  }
  const control=event.target.closest('[data-act]');
  if(!control) return;
  const {act,id}=control.dataset;
  switch(act){
    case 'open-titles': boardTab='titles';openPanel('board');break;
    case 'export-save': void copySave();break;
    case 'lock-card': {
      const card=heldCard(id);
      if(!card) break;
      card.locked=!cardLocked(card);
      persist();
      if(panel.open) renderPanel();
      if(detail.open && detailCard){
        renderFishDetail(detailCard);$('detail-lock')?.focus({preventScroll:true});
      } else panel.querySelector(`[data-act="lock-card"][data-id="${id}"]`)?.focus({preventScroll:true});
      break;
    }
    case 'mute':
      state.muted=!state.muted;
      if(audioOutput) audioOutput.gain.setValueAtTime(state.muted?0:1,audio.currentTime);
      update();$('stats').querySelector('.sound')?.focus({preventScroll:true});break;
    case 'continue': panel.close();break;
    case 'tutorial-next': if(tutorialStep===2) panel.close(); else {tutorialStep++;renderPanel();} break;
    case 'start-raid': beginRaid();break;
    case 'raid-next': if(nextRaidStar(state)) update();break;
    case 'retreat':
      if(phase==='fight') fail('已剪线放弃',true);
      break;
    case 'break-ice':
      if(phase==='fight'&&breakIce(fight)){
        renderFight();sound([660,880]);
        if(!fight.ice) $('fish-action').focus({preventScroll:true});
      }
      break;
    case 'steer':
      if(event.detail===0&&phase==='fight') steerFish(fight,Number(id),.22*fight.build.steer);
      break;
    case 'workshop': fusionPage=id;openPanel('fusion');break;
    case 'return-fusion': openPanel(fusionPage);break;
    case 'fuse': {
      const fused=fuseCards(state,id);
      if(fused){update();sound([440,660,880]);notify(`融合成功 · ${fishById(fused.fishId).name} · ${fused.grade}${fused.crown?' 皇冠异色':''}`);}
      break;
    }
    case 'open-gear': openPanel('gear');break;
    case 'gear-draw': openPanel('draw');break;
    case 'sacrifice': {
      const enchant=sacrificeCard(state,$('enchant-choice')?.value);
      if(enchant){update();notify('附魔成功 · '+ENCHANTS[enchant].name);}
      break;
    }
    case 'accessory-filter':
      if(id==='all'||Object.hasOwn(ACCESSORY_SLOTS,id)){
        accessoryShopFilter=id;renderPanel();
        panel.querySelector(`[data-act="accessory-filter"][data-id="${id}"]`)?.focus({preventScroll:true});
      }
      break;
    case 'buy-accessory':
      if(buyAccessory(state,id)){update();notify('已购买 '+ACCESSORIES[id].name);}
      else notify('金币不足或已拥有该配件');
      break;
    case 'spot':
      if(!selectSpot(state,id)){notify('金币不足，暂未解锁这个钓点');break;}
      update();panel.close();notify('已前往'+FISHING_SPOTS[id].name);break;
    case 'open-loot': {
      if(id!=='chest'&&id!=='bottle') break;
      const reward=openTreasure(state,id);
      if(!reward) break;
      if(page==='result'&&caught?.kind===id) caught.reward=reward;
      update();sound([392,523,659,880]);
      if(page==='bag') notify(reward.title+' · '+reward.text);
      break;
    }
    case 'tank-add':
      if(moveTankFish(state,$('tank-choice')?.value,true)){update();notify('鱼已放入水族箱');}
      break;
    case 'tank-remove':
      if(moveTankFish(state,id,false)){update();notify('鱼已移回背包');}
      break;
    case 'claim':
      if(!state.dex[id]||state.dex[id].claimed) break;
      state.dex[id].claimed=true;state.coins+=RULES.discoveryReward;update();sound([550,770]);notify('已领取首见奖励');break;
    case 'claim-season':
      if(!seasonProgress(state,id).claimable) break;
      state.seasonRewards[id]=true;
      state.coins+=RULES.seasonReward;update();sound([550,770,990]);
      notify(`已领取${SEASON_NAMES[SEASONS.indexOf(id)]}集齐奖励 · +${RULES.seasonReward} 金币`);break;
    case 'dex-view': dexView=id;renderPanel();break;
    case 'dex-season-filter':
    case 'dex-spot':
      if(act==='dex-spot') dexSpot=dexSpot===id?'all':id;
      else dexSeason=dexSeason===id?'all':id;
      renderPanel();
      panel.querySelector(`[data-act="${act}"][data-id="${id}"]`)?.focus({preventScroll:true});
      break;
    case 'claim-dex':
      if(claimDexMilestone(state,id)){update();notify('已领取图鉴里程碑奖励');}
      break;
    case 'claim-research':
      if(claimResearch(state,id)){update();notify('已领取巨物研究奖金 · +'+RESEARCH_REWARD+' 金币');}
      break;
    case 'exchange':
    case 'exchange-low': {
      const ids=act==='exchange'?new Set([id]):new Set(state.cards.filter(lowCardEligible).map(card=>card.id));
      const result=redeemCards(state,ids);
      if(result.count){update();sound([550,700]);notify(`已兑换 ${result.count} 张鱼卡 · +${result.coins} 金币`);}
      break;
    }
    case 'sell':
      chosenCard=state.cards.find(card=>card.id===id);
      if(chosenCard&&!cardLocked(chosenCard)) openPanel('sell');
      break;
    case 'detail-bag': openFishDetail(state.cards.find(card=>card.id===id));break;
    case 'detail-dex': openFishDetail(Object.values(state.dex).find(entry=>entry.best.id===id)?.best);break;
    case 'draw-pool':
      if(!drawResults.length&&Object.hasOwn(DRAW_POOLS,id)){drawPool=id;renderPanel();}
      break;
    case 'dismantle':
      if(dismantleAccessory(state,id)){update();notify('获得 '+accessoryFragments(id)+' 精铸碎片');}
      break;
    case 'forge-accessory': {
      const item=forgeAccessory(state,id);
      if(item){update();notify('精铸获得 '+item.name);}
      break;
    }
    case 'draw-ticket':
    case 'draw': {
      if(drawResults.length && !ceremonyDone) break;
      const ticket=act==='draw-ticket';
      const results=drawRods(state,ticket?1:Number(id),Math.random,ticket,drawPool);
      if(!results){notify(ticket?'没有可用的抽竿券':'金币不足');break;}
      drawResults=results;revealed.clear();ceremonyDone=false;revealWave=false;openingDraw=true;update();
      setTimeout(()=>{
        if(drawResults!==results) return;
        openingDraw=false;
        if(page==='draw'&&panel.open){renderPanel();$('draw-slot-0')?.focus();}
        if(results.length===1) requestAnimationFrame(()=>requestAnimationFrame(()=>{if(drawResults===results) revealRod(0);}));
      },700);
      break;
    }
    case 'reveal-one': if(!revealWave) revealRod(Number(id));break;
    case 'reveal-all': revealRemaining();break;
    case 'accept-draw':
      if(!ceremonyDone) break;
      drawResults=[];revealed.clear();ceremonyDone=false;renderPanel();
      $('panel-body').querySelector('button')?.focus();break;
    case 'equip-rod':
      if(state.rods[id]) {state.equippedRod=id;update();notify('已装备 '+rodById(id).name);}
      break;
    case 'reinforce':
      if(reinforceRod(state,id)){update();sound([392,587,784]);notify('强化成功 · 拉力 +2 · 韧性 +1');}
      break;
    case 'market-tab': marketTab=id;renderPanel();break;
    case 'board-tab':
      boardTab=id;renderPanel();break;
    case 'claim-bounty':
      if(claimBounty(state,id)){update();sound([520,740,990]);notify('悬赏已结算 · 金币、鱼王饵与抽竿券已入账');}
      break;
    case 'equip-title':
      if(achievementList(state).some(item=>item.id===id&&item.unlocked)){state.title=id;update();}
      break;
    case 'buy-card': {
      const offer=state.market.find(item=>item.card.id===id&&!item.sold);
      if(!offer||!buy(offer.price)) break;
      if(offer.ship) state.records.shipBuys++;
      offer.sold=true;collect(state,offer.card);update();notify('已收入鱼卡背包');break;
    }
    case 'nap': {
      const energy=state.energy;
      const income=aquariumIncome(state);
      restAtCabin(state,false);update();sound([350,440,550]);
      notify(`推进至第 ${state.day} 天 · 体力 +${state.energy-energy}${income?' · 水族箱 +'+income+' 金币':''}`);break;
    }
    case 'meal':
      if(!restAtCabin(state,true)){notify(activeBuff(state)?'今日已用餐':'金币不足');break;}
      update();sound([350,440,550]);
      notify(`体力已恢复 · 获得${CABIN_BUFFS[activeBuff(state)].name}`);break;
    case 'upgrade':
      if((id==='bed'||id==='cooler') && upgradeFacility(state,id)){update();sound([440,550,660]);notify('小屋设施已升级');}
      else notify('金币不足或设施已升满');
      break;
    case 'buy-bait':
    case 'buy-bait-10': {
      const item=baitById(id);
      const count=act==='buy-bait-10'?10:1;
      if(item&&buy(item.price*count)){state.bait[id]+=count;update();notify(`已购买 ${item.name} ×${count}`);}
      break;
    }
    case 'equip-bait':
      if(!id||baitById(id)){state.equippedBait=id;update();}
      break;
  }
});
panel.addEventListener('change',event=>{
  if(event.target.dataset.slot){
    const slot=event.target.dataset.slot;
    if(equipAccessory(state,slot,event.target.value)){
      update();panel.querySelector(`[data-slot="${slot}"]`)?.focus();
    }
  }
  if(event.target.id==='dex-rank'){dexRank=event.target.value;renderPanel();$('dex-rank').focus();}
  if(event.target.name==='mode'){
    const auction=event.target.value==='auction';
    $('buyout-field').hidden=!auction;
    $('buyout-field').querySelector('input').required=auction;
    $('price-label').textContent=auction?'起拍价':'出售价格';
  }
});
panel.addEventListener('submit',async event=>{
  if(event.target.id==='save-import'){
    event.preventDefault();
    try {
      const form=event.target;
      const submit=form.querySelector('[type=submit]');
      if(submit.disabled) return;
      submit.disabled=true;
      let imported;
      try { imported=await parseSaveCode($('save-code').value); } finally { submit.disabled=false; }
      if(!form.isConnected) return;
      if(!saveGame(imported)){notify('无法写入存档，当前进度已保留');return;}
      location.reload();
    } catch {
      notify('存档码无效或不兼容，当前进度已保留');
    }
    return;
  }
  if(event.target.id!=='sale-form') return;
  event.preventDefault();
  const data=new FormData(event.target);
  if(!listCard(state,chosenCard,data.get('mode'),Number(data.get('price')),Number(data.get('buyout')))){
    notify('请检查价格，一口价须大于或等于起拍价。');
    return;
  }
  chosenCard=null;marketTab='orders';page='market';renderNav();update();notify('上架成功');
});

refreshDay(state);
switchToWorms();
persist();
renderStats();
renderNav();
renderFishing();
const action=$('fish-action');
action.addEventListener('pointerdown',event=>{
  if(event.button!==0||event.pointerType==='touch') return;
  event.preventDefault();
  action.setPointerCapture(event.pointerId);
  press(event.pointerId);
});
action.addEventListener('pointerup',event=>release(event.pointerId));
action.addEventListener('pointercancel',event=>release(event.pointerId,true));
action.addEventListener('lostpointercapture',event=>release(event.pointerId,true));
action.addEventListener('click',event=>{
  if(event.detail!==0 || panel.open) return;
  press('assist');release('assist');
});
document.addEventListener('pointerdown',event=>{
  if(event.target.closest('[data-page]')) cancelCharge();
  const target=event.target.closest('[data-act="steer"]');
  if(!target||phase!=='fight'||event.button!==0||event.pointerType==='touch') return;
  event.preventDefault();
  target.setPointerCapture(event.pointerId);
  const direction=Number(target.dataset.id);
  steering.set(event.pointerId,direction);
  steerFish(fight,direction,.18*fight.build.steer);
});
for(const name of ['pointerup','pointercancel','lostpointercapture']){
  document.addEventListener(name,event=>steering.delete(event.pointerId));
}
const water=$('lake');
water.addEventListener('pointerdown',event=>{
  if(event.pointerType==='touch'||event.button!==0) return;
  event.preventDefault();water.setPointerCapture(event.pointerId);press(event.pointerId);
});
for(const type of ['pointerup','pointercancel','lostpointercapture']){
  water.addEventListener(type,event=>release(event.pointerId,type!=='pointerup'));
}
const touchControls='#lake,#fish-action,[data-act="steer"]';
document.addEventListener('touchstart',event=>{
  const control=event.target.closest(touchControls);
  if(!control||control.disabled||panel.open||detail.open) return;
  event.preventDefault();
  for(const finger of event.changedTouches){
    const key='touch-'+finger.identifier;
    if(control===action||control.id==='lake') press(key);
    else if(phase==='fight'){
      const direction=Number(control.dataset.id);
      steering.set(key,direction);
      steerFish(fight,direction,.18*fight.build.steer);
    }
  }
},{passive:false});
for(const name of ['touchend','touchcancel']){
  document.addEventListener(name,event=>{
    for(const finger of event.changedTouches){
      const key='touch-'+finger.identifier;
      if((key===owner||steering.has(key))&&event.cancelable) event.preventDefault();
      release(key,name==='touchcancel');
      steering.delete(key);
    }
  },{passive:false});
}
document.addEventListener('contextmenu',event=>{
  if(event.target.closest(touchControls)) event.preventDefault();
});
const directionKeys:Record<string,number>={KeyA:-1,ArrowLeft:-1,KeyD:1,ArrowRight:1};
document.addEventListener('keydown',event=>{
  // Modal dialogs natively close the topmost dialog on Escape.
  if(panel.open||detail.open) return;
  if(phase==='fight'&&!panel.open&&directionKeys[event.code]){
    event.preventDefault();
    if(!event.repeat){
      steering.set(event.code,directionKeys[event.code]);
      steerFish(fight,directionKeys[event.code],.18*fight.build.steer);
    }
    return;
  }
  if(panel.open || (event.code!=='Space' && !(event.code==='Enter' && event.target===action))) return;
  if(event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable=true]')) return;
  event.preventDefault();
  if(!event.repeat) press('keyboard');
});
document.addEventListener('keyup',event=>{
  steering.delete(event.code);
  if(event.code==='Space'||event.code==='Enter') release('keyboard');
});
function suspendInput(){
  release(owner,true);
  steering.clear();
  if(phase==='fight'&&fight.boss){recordRaidFight(state,fight);persist();}
}
window.addEventListener('blur',suspendInput);
window.addEventListener('pagehide',suspendInput);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) suspendInput();
});
function updateOrders() {
  const {changed,sold}=tickMarket(state);
  if(changed){
    persist();renderStats();
    if(page==='bag' || (page==='market' && marketTab==='orders')) renderPanel();
  } else if(page==='market' && marketTab==='orders') {
    state.orders.filter(order=>order.status==='active').forEach(order=>{
      const time=document.querySelector(`[data-order="${order.id}"]`);
      if(time) time.textContent=Math.max(0,Math.ceil(((order.mode==='fixed'?order.nextBid:order.ends)-Date.now())/1000))+' 秒';
    });
  }
  if(sold.length) notify('鱼卡成交 · +'+sold.reduce((sum,order)=>sum+order.bid,0)+' 金币');
}
updateOrders();
setInterval(updateOrders,500);
requestAnimationFrame(frame);

if(firstVisit) openPanel('tutorial');

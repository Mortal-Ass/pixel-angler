const PALETTES = [
  {sky:['#292643','#634569','#ae6f82','#edab93'],mount:['#624966','#483c5c','#29394f'],tree:['#142b39','#254651','#436058','#cf8291'],water:['#55465e','#293d59','#172d47'],fx:'#ffc1cf'},
  {sky:['#252454','#414879','#7c7a9b','#e5a887'],mount:['#555581','#3a456e','#243d57'],tree:['#122d34','#214941','#4d704e','#87a758'],water:['#525575','#274862','#173747'],fx:'#fbe481'},
  {sky:['#3a294c','#725068','#bd755f','#ffbd8c'],mount:['#795064','#594455','#422f46'],tree:['#342735','#624039','#a45f47','#e99850'],water:['#755067','#463e5b','#282f4b'],fx:'#ffad65'},
  {sky:['#262d54','#535d8d','#8d90ad','#dfbbba'],mount:['#666990','#4e577d','#34476a'],tree:['#25384e','#425670','#8eabc1','#d1e3e5'],water:['#5f6c91','#3c5478','#273d60'],fx:'#e4f4ff'}
];
const SPOT_PALETTES = {
  coral:{sky:['#296077','#559c9b','#a6cdb1','#f8d9a0'],mount:['#719d90','#457c78','#245c61'],tree:['#134e50','#286661','#59a085','#ebaa96'],water:['#5aafa3','#328f88','#166062'],fx:'#c4f5c3'},
  abyss:{sky:['#0b1239','#181f52','#313969','#52548b'],mount:['#263164','#192851','#101d3e'],tree:['#101632','#172853','#284e76','#3d7397'],water:['#29416b','#172e65','#0e1844'],fx:'#8bdaf4'}
};
const W=480,H=225, horizon=111;
function random(seed: number) {
  return () => { seed = (Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; };
}
function mix(a: string, b: string, t: number) {
  const left=parseInt(a.slice(1),16),right=parseInt(b.slice(1),16);
  return 'rgb('+[16,8,0].map(shift=>Math.round(((left>>shift)&255)*(1-t)+((right>>shift)&255)*t)).join(',')+')';
}
function rect(c,color,x,y,w,h) {
  c.fillStyle=color;
  c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h));
}
function polygon(c,color,points) {
  c.fillStyle=color;
  c.beginPath();
  points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.closePath();
  c.fill();
}
function tree(ctx,x,y,h,colors,rng,pink=false) {
  const w=Math.floor(h*.45);
  rect(ctx,colors[0],x-1,y-h*.82,3,y-(y-h*.82));
  if (pink) {
    for(let i=0;i<105;i++){
      const dx=(rng()-.5)*w*2.7,dy=(rng()-.5)*h*.66;
      if((dx/w)**2+(dy/(h*.42))**2>1.18) continue;
      rect(ctx,colors[1+Math.floor(rng()*3)],x+dx,y-h*.64+dy,3+rng()*8,2+rng()*4);
    }
    return;
  }
  for(let i=0;i<h*.82;i+=2){
    const edge=(i/h)*(w*.86)*(1-(i%10)*.045)+1;
    rect(ctx,colors[0],x-edge,y-h+i,edge*2,2);
    rect(ctx,colors[1],x-edge+1,y-h+i,edge*.92,1);
    if(rng()<.68) rect(ctx,colors[2],x-edge+rng()*edge,y-h+i,edge*.59,1);
  }
}

function landscape(ctx,p) {
  const rng=random(8649);
  const [a,b,c,d]=p.sky;
  for(let y=0;y<horizon;y++){
    const pos=y/37, pair=Math.min(2,Math.floor(pos));
    rect(ctx,mix([a,b,c][pair],[b,c,d][pair],(pos-pair)),0,y,W,1);
  }
  for (let i=0;i<100;i++){
    const x=rng()*W,y=rng()*83;
    rect(ctx,i%4===0?'#ffc4a1':'#95748f',x,y,i%6===0?2:1,1);
  }
  const sunX=315,sunY=67;
  for(let y=-22;y<=22;y++){
    const half=Math.sqrt(23**2-y*y);
    rect(ctx,mix('#fff1ba','#e78d7c',(y+22)/49),sunX-half,sunY+y,half*2,1);
  }
  for(let i=0;i<29;i++){
    const y=28+rng()*69,x=rng()*W;
    rect(ctx,mix(c,d,rng()),x,y,8+rng()*56,1+rng()*1.5);
    if(i%2===0) rect(ctx,b,x+8,y+2,7+rng()*25,1);
  }
  for(let layer=0;layer<3;layer++){
    const heights=Array.from({length:16},(_,i)=> 30+rng()*30+(layer*13)+(i>7&&i<12?19:0));
    for(let x=0;x<W;x+=2){
      const position=x/32, t=position%1;
      const y=Math.round(heights[Math.floor(position)]*(1-t)+heights[Math.floor(position)+1]*t+rng()*3);
      rect(ctx,p.mount[layer],x,y,2,horizon-y+1);
      if(rng()<.55) rect(ctx,mix(p.mount[layer],c,.2),x,y+2+rng()*11,2,2);
    }
  }
  for(let x=0;x<W;x+=4){
    const h=4+rng()*12;
    tree(ctx,x,112+rng()*3,h,[p.mount[2],p.tree[1],p.tree[1]],rng);
  }
  for(let y=horizon;y<H;y++){
    const t=(y-horizon)/(H-horizon);
    rect(ctx,t<.45?mix(p.water[0],p.water[1],t/.45):mix(p.water[1],p.water[2],(t-.45)/.55),0,y,W,1);
  }
  for(let i=0;i<1100;i++){
    const y=horizon+rng()*(H-horizon),x=rng()*W;
    const sun=Math.max(0,1-Math.abs(x-sunX)/(31+(y-horizon)*.57));
    const light=sun*rng()*.42;
    const width=1+rng()*(5+(y-horizon)*.14);
    rect(ctx,mix(i%2?p.water[1]:p.water[2],i%3===0?d:c,light+.05+rng()*.12),x,y,width,1);
  }
  polygon(ctx,p.tree[0],[[0,116],[25,116],[43,122],[65,138],[61,158],[76,183],[90,225],[0,225]]);
  polygon(ctx,p.tree[1],[[0,128],[32,126],[58,141],[46,154],[52,178],[0,188]]);
  polygon(ctx,p.tree[0],[[480,107],[452,109],[436,120],[417,131],[429,147],[449,153],[480,167]]);
  for(let i=0;i<600;i++){
    const x=rng()*W,y=127+rng()*98;
    if(x<Math.min(54,(y-115)*1.7) || (x>443 && y<145)) {
      rect(ctx,p.tree[1+Math.floor(rng()*2)],x,y,1+rng()*5,1+rng());
    }
  }
  const trees=[[3,146,93],[19,126,51],[31,141,63],[0,160,68],[54,145,31],[468,132,68],[450,128,37],[478,132,86],[432,131,27]];
  trees.forEach(([x,y,h],i)=>tree(ctx,x,y,h,p.tree,rng,i===2||i===5));
  for(let i=0;i<100;i++){
    const x=rng()<.72?rng()*56:441+rng()*39;
    const y=x<56?144+rng()*75:115+rng()*25;
    rect(ctx,i%3?p.tree[2]:p.fx,x,y,1+rng()*3,1);
  }
}

function fisherman(ctx,time,active,tension){
  const x=377,y=171;
  rect(ctx,'#222b3b',x-28,y+17,124,5);
  for(let i=0;i<12;i++){
    const px=x-27+i*10;
    rect(ctx,i%2?'#9b6651':'#ae7858',px,y+11,9,5);
    rect(ctx,'#d6996b',px,y+11,9,1);
  }
  for(const px of [x-24,x+14,x+53,x+86]){
    rect(ctx,'#44303a',px,y+14,4,14);
    rect(ctx,'#bd8560',px,y+10,4,3);
  }
  rect(ctx,'#352f40',x-5,y+5,9,7);
  rect(ctx,'#775160',x-1,y+4,4,5);
  rect(ctx,'#ae644d',x-6,y-6,11,12);
  rect(ctx,'#e19859',x-5,y-5,6,8);
  rect(ctx,'#f7b47b',x-7,y-13,8,8);
  rect(ctx,'#b57556',x-1,y-12,4,8);
  rect(ctx,'#2c283b',x-7,y-10,2,2);
  rect(ctx,'#733f44',x-11,y-15,18,3);
  rect(ctx,'#dc995b',x-7,y-20,11,5);
  rect(ctx,'#f6be76',x-6,y-20,8,2);
  rect(ctx,'#e49b67',x-10,y-3,8,3);
  const bend=tension/100;
  const tipX=(active?x-38:x-28)-bend*4;
  const tipY=(active?y-22:y-30)+bend*15+Math.sin(time*(bend>.8?24:5))*1.5;
  for(let i=0;i<=36;i++){
    const t=i/36;
    const px=x-9+(tipX-x+9)*t;
    const py=y-2+(tipY-y+2)*t-bend*26*t*(1-t);
    rect(ctx,i<10?'#c78958':'#e7b67f',px,py,1,1);
  }
  return [tipX,tipY];
}
function pixelLine(ctx,color,x,y,a,b){
  const steps=Math.max(Math.abs(a-x),Math.abs(b-y),1);
  for(let i=0;i<=steps;i++) rect(ctx,color,x+(a-x)*i/steps,y+(b-y)*i/steps,1,1);
}

const FISH_PROFILES = [
  [7,5,11,'#c8e4ca','bars'], [7,4,10,'#354b45','bars'], [8,4,8,'#c7b68c','whisker'], [9,5,9,'#d8e6bd','dragon'],
  [8,2,9,'#ffffff','stripe'], [8,3,9,'#b65684','spots'], [7,4,9,'#c1da83','turtle'], [7,4,9,'#fff3c6','patch'],
  [9,4,9,'#e2fa9e','dragon'], [5,6,9,'#fb8c52','rings'], [6,6,9,'#397751','puffer'], [6,5,9,'#fff8e8','clown'],
  [9,2,10,'#fff16a','eel'], [8,3,8,'#ffc472','sword'], [9,2,9,'#d8f3fa','saury'], [6,4,12,'#ffdc82','crab'],
  [8,3,11,'#865831','flat'], [8,4,9,'#ffcc91','spots'], [9,4,9,'#ffda78','dragon'], [9,2,10,'#d5b7b5','loach'],
  [7,4,9,'#e5fcff','cod'], [7,4,9,'#596a93','seal'], [6,5,9,'#e8fd9c','lantern'], [9,4,10,'#d5f8ff','dragon'],
  [10,5,11,'#ffd785','dragon'],
] as const;

export const FISH_NOTES = [
  '鲫鱼常在缓流和水草边觅食，搅起的小泡有时会暴露它的位置。',
  '河鲈背上的深色横带，能让它在水草的阴影里藏得更好。',
  '鲶鱼会用须感知食物，在浑水中也能找准方向。',
  '腔棘鱼的肉质偶鳍有骨骼支撑，游动时会交替摆动。',
  '白条常成群贴着水面游，侧身时像一串闪动的银片。',
  '樱花鳟的粉色斑纹让它在春溪里格外显眼。',
  '龟壳和肋骨相连，青苔龟走到哪儿都带着自己的屋顶。',
  '这尾锦鲤的橙白色块像手绘的，每一尾的花纹都不同。',
  '传说翡翠龙鲤游过浅滩时，水下会闪过一线绿光。',
  '圆身和高背让太阳鱼侧看像一粒在水里发光的铜钱。',
  '河鲀鼓起时会吞入水让身体膨胀，绿条纹也跟着撑开。',
  '小丑鱼常在海葵的触手间躲藏，亮色条纹是它的招牌。',
  '电鳗能用放电感知环境，也能释放更强的电脉冲捕猎。',
  '剑鱼用长吻挥击鱼群，常能在一趟冲刺里打散猎物。',
  '秋刀鱼的细长轮廓能减少阻力，切开水面像一把小刀。',
  '大闸蟹有一对螯足和四对步足，横走时尤其灵活。',
  '比目鱼幼鱼的双眼分居两侧，长大时一只眼会移到另一侧。',
  '鲑鱼能借助熟悉的水中气味，找到幼年生活过的河流。',
  '枫叶龙鱼的鳞片像落叶叠在一起，转身时会透出金红光。',
  '泥鳅喜欢钻入软泥，唇边的小须能帮它找到藏在泥里的食物。',
  '鳕鱼下颌的小须像一根探针，善于在海底寻找食物。',
  '雪绒海豹鱼的圆脸和小鳍，让它看起来像裹着绒衣的海豹。',
  '灯笼鱼腹部的发光器能帮助它融入从上方照下来的微光。',
  '老渔夫说，冰龙睁眼时，冰层下面会亮起两粒蓝色星点。',
  '鱼王只在每日讨伐中出现，它的金色鳍刺在深水里宛如王冠。',
];

export function fishSprite(ctx,x,y,color,scale=2,variant='fish_01',paint=rect) {
  const id=Number(variant.slice(-2));
  const [width,height,center,accent,pattern]=FISH_PROFILES[id-1];
  const dot=(px,py,shade)=>paint(ctx,shade,x+px*scale,y+py*scale,scale,scale);
  const ink='#19283a';
  const dark=mix(color,ink,.48);
  const dragon=pattern==='dragon';
  const thin=['eel','saury','loach'].includes(pattern);
  const shell=pattern==='turtle'||pattern==='crab';
  const mid=7;
  if(pattern==='crab'){
    for(const direction of [-1,1]){
      for(let leg=0;leg<4;leg++){
        const px=center+direction*(4+leg);
        for(let step=0;step<4;step++) dot(px+direction*Math.floor(step/2),8+step+leg%2,step===3?accent:dark);
      }
      for(let py=2;py<7;py++) for(let px=0;px<4;px++){
        if(py<4 && px===1) continue;
        dot(center+direction*(7+px),py,py<4?accent:color);
      }
    }
  } else if(pattern==='turtle'){
    for(const px of [3,5,12,15]) for(let py=9;py<13;py++){dot(px,py,dark);dot(px+1,py,color);}
    for(let py=5;py<=8;py++) for(let px=0;px<5;px++) dot(px,py,color);
    dot(1,6,ink);
    dot(17,8,dark);
  } else if(!thin){
    const tailX=center+width-1;
    for(let t=0;t<4;t++) for(let py=mid-t;py<=mid+t;py++){
      if(t>=2 && py===mid && pattern!=='seal') continue;
      dot(tailX+t,py,py<mid?accent:dark);
    }
    for(let f=0;f<(dragon?5:3);f++){
      if(pattern==='flat'||pattern==='seal') break;
      const pos=center-4+f*2;
      for(let h=0;h<(dragon?4:2)+f%2;h++) dot(pos+h%2,mid-height-h,h%2?accent:dark);
      dot(pos+1,mid+height,dark);
    }
  }
  if(pattern==='sword') for(let px=0;px<5;px++) dot(px,mid,accent);
  if(pattern==='lantern'){
    for(const [px,py] of [[5,5],[5,4],[4,3],[3,3],[2,4]]) dot(px,py,accent);
    dot(2,5,'#fff6a9');
  }
  if(pattern==='puffer') for(let i=0;i<6;i++){
    const px=center-5+i*2;
    dot(px,mid-5-i%2,accent);dot(px,mid+5+i%2,accent);
  }
  const left=center-width;
  const right=center+width;
  for(let px=left;px<=right;px++){
    const location=(px-center)/width;
    const wave=thin?Math.round(Math.sin((px-left)*.47)*(pattern==='eel'?2:1)):0;
    const taper=thin&&px>center?Math.max(.45,1-(px-center)/width*.65):1;
    const half=Math.max(thin?0:1,Math.round(height*Math.sqrt(Math.max(0,1-location**2))*taper));
    for(let dy=-half;dy<=half;dy++){
      const py=mid+wave+dy;
      let shade=dy===-half?dark:dy===half?dark:dy===half-1?mix(color,accent,.52):color;
      if(shell && (px+py)%5===0) shade=accent;
      if(pattern==='bars' && px%4===0) shade=mix(color,accent,.55);
      if((pattern==='stripe'||pattern==='saury') && dy===0) shade=accent;
      if(pattern==='spots' && (px*3+py*7)%11<2) shade=accent;
      if(pattern==='patch' && (Math.floor(px/3)+Math.floor(py/3))%4===0) shade=accent;
      if(pattern==='rings' && (Math.abs(px-center)+Math.abs(dy))%4===0) shade=accent;
      if(pattern==='puffer' && px%3===0) shade=accent;
      if(pattern==='clown' && [0,1,2,3].includes(px%6)) shade=px%6===1||px%6===2?accent:ink;
      if(pattern==='eel' && dy===((px%4)<2?-1:0)) shade=accent;
      if(pattern==='loach' && (px+py)%4===0) shade=accent;
      if(pattern==='flat' && (px*5+py)%9<2) shade=accent;
      if(pattern==='cod' && px%4===0 && dy<=0) shade=accent;
      if(pattern==='seal' && px<center-1 && dy>=0) shade=accent===color?'#d7eeed':mix(color,'#ffffff',.6);
      if(dragon) shade=mix(color,accent,Math.max(0,.38-dy*.075)+((px+py)%4===0?.18:0));
      if(pattern==='lantern' && dy===half-1 && px%3===0) shade=accent;
      dot(px,py,shade);
    }
  }
  if(pattern==='crab'){dot(center-4,5,ink);dot(center+4,5,ink);return;}
  if(pattern==='turtle') return;
  const eyeX=left+2;
  const eyeY=mid-1+(thin?Math.round(Math.sin(.94)*(pattern==='eel'?2:1)):0);
  dot(eyeX,eyeY,ink);
  if(dragon){
    dot(eyeX+1,eyeY,'#fffed2');
    dot(left-1,mid+1,accent);
    dot(left-2,mid+2,accent);
    dot(left-3,mid+2,accent);
  } else if(pattern==='whisker'||pattern==='cod'||pattern==='loach'){
    for(let p=0;p<3;p++) dot(left-p,mid+Math.floor(p/2),accent);
  }
}

const spriteBounds = new Map<string,number[]>();
function fishBounds(fish){
  if(!spriteBounds.has(fish.id)){
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
    fishSprite(null,0,0,fish.color,1,fish.id,(_ctx,_color,x,y,w,h)=>{
      left=Math.min(left,x);right=Math.max(right,x+w);
      top=Math.min(top,y);bottom=Math.max(bottom,y+h);
    });
    spriteBounds.set(fish.id,[left,top,right,bottom]);
  }
  return spriteBounds.get(fish.id);
}
function centeredFish(ctx,fish,x,y,scale,color=fish.color){
  const [left,top,right,bottom]=fishBounds(fish);
  fishSprite(ctx,x-(left+right)*scale/2,y-(top+bottom)*scale/2,color,scale,fish.id);
}
export function fishPortrait(fish){
  const canvas=document.createElement('canvas');
  canvas.width=120;canvas.height=78;
  centeredFish(canvas.getContext('2d'),fish,canvas.width/2,canvas.height/2,4);
  return canvas.toDataURL();
}

export function rodPortrait(rod){
  const canvas=document.createElement('canvas');
  canvas.width=32;canvas.height=32;
  const ctx=canvas.getContext('2d');
  const index=Number(rod.id.slice(-2))-1;
  const [shaft,light,handle]=[
    ['#a17946','#f7ce88','#5b4336'],['#367c7d','#b9ebd3','#31515e'],
    ['#488966','#b7ed92','#663f59'],['#37374a','#9b9ba8','#b24657'],
    ['#ad6e35','#ffe28c','#26616f']
  ][index];
  pixelLine(ctx,'#111d2a',6,27,24,7);
  pixelLine(ctx,shaft,7,26,25,6);
  pixelLine(ctx,light,8,26,26,6);
  pixelLine(ctx,handle,6,27,12,21);
  pixelLine(ctx,handle,7,28,13,22);
  if(index===0||index===2){
    for(const [x,y] of [[13,20],[17,15],[22,10]]) rect(ctx,index===0?'#6f513c':'#e1f4aa',x,y,3,2);
    if(index===2){rect(ctx,'#f1b0d0',22,12,3,2);rect(ctx,'#90d58e',24,10,3,2);}
  } else if(index===1){
    for(const [x,y] of [[13,17],[17,13],[21,9]]){
      rect(ctx,light,x,y,3,1);rect(ctx,light,x,y,1,3);rect(ctx,light,x+2,y,1,3);
    }
    rect(ctx,'#e7be83',10,20,4,4);
  } else if(index===3){
    for(const [x,y] of [[12,21],[16,17],[21,11],[25,7]]) rect(ctx,'#f36667',x,y,3,2);
  } else {
    pixelLine(ctx,shaft,20,10,26,11);
    pixelLine(ctx,light,18,9,23,4);
    pixelLine(ctx,light,22,9,28,2);
    pixelLine(ctx,light,26,11,31,6);
    rect(ctx,'#d6ffff',18,13,2,2);
  }
  return canvas.toDataURL();
}

function treasureSprite(ctx,kind,x,y,s=1){
  const p=(color,px,py,w,h)=>rect(ctx,color,x+px*s,y+py*s,w*s,h*s);
  if(kind==='chest'){
    p('#211e2a',-9,-6,18,13);p('#a45e38',-8,-5,16,11);
    p('#ebad58',-7,-6,14,3);p('#70452f',-8,0,16,2);
    p('#e8a646',-7,-5,2,11);p('#e8a646',5,-5,2,11);
    p('#ffdd86',-2,-1,4,4);p('#603d32',-1,1,2,1);
    p('#ffd87b',-6,5,12,1);
  } else {
    p('#29475c',-6,-3,12,12);p('#4d9b9d',-5,-2,10,10);
    p('#74d6c4',-3,-7,6,8);p('#d49d6d',-3,-8,6,3);
    p('#bdf5db',-4,0,1,6);p('#d6bc85',-2,1,5,4);
    p('#f9e7ab',-1,1,4,1);p('#6cd2c0',-4,7,8,1);
  }
}
export function treasurePortrait(kind){
  const canvas=document.createElement('canvas');
  canvas.width=80;canvas.height=72;
  treasureSprite(canvas.getContext('2d'),kind,40,36,4);
  return canvas.toDataURL();
}

function paintSpotDetails(ctx,spot){
  if(spot==='coral'){
    for(const [x,y,h,color] of [[21,211,36,'#eb987c'],[54,217,27,'#eda0a9'],[114,221,24,'#e1b478'],[421,221,34,'#cf80a0'],[453,207,39,'#88c8ae']]){
      rect(ctx,'#224f55',x-8,y,17,4);
      rect(ctx,color,x,y-h,3,h);
      for(let n=0;n<3;n++){
        const y0=y-7-n*8;
        pixelLine(ctx,color,x+1,y0,x-5-n*2,y0-6);
        rect(ctx,color,x-6-n*2,y0-10,2,6);
        pixelLine(ctx,color,x+2,y0-2,x+8+n,y0-9);
        rect(ctx,color,x+7+n,y0-12,2,5);
      }
    }
  }
  if(spot==='abyss'){
    for(let x=30;x<440;x+=2){
      const y=31+Math.sin(x/50)*11+Math.sin(x/27)*3;
      const strength=Math.sin((x-30)/410*Math.PI);
      for(let row=0;row<20*strength;row+=2){
        rect(ctx,mix('#222957',row<5?'#7ad9ba':'#5f72ba',strength*(1-row/25)*.72),x,y+row,2,2);
      }
    }
  }
}

function paintJellies(ctx,time){
  for(let i=0;i<5;i++){
    const x=78+i*69+Math.sin(time*.63+i)*8;
    const y=168+i%2*25+Math.sin(time*.9+i*1.2)*7;
    rect(ctx,'#283f77',x-6,y+1,13,6);
    rect(ctx,'#6a8cb9',x-4,y,9,2);
    rect(ctx,'#88cbd4',x-5,y+3,11,2);
    for(let j=0;j<3;j++){
      const strand=x-4+j*4;
      pixelLine(ctx,'#688fc3',strand,y+5,strand+Math.sin(time*2+i+j)*2,y+11+j%2*2);
    }
  }
}

export function createScene(canvas: HTMLCanvasElement){
  canvas.width=W;canvas.height=H;
  const ctx=canvas.getContext('2d');
  const backdrop=document.createElement('canvas');
  backdrop.width=W;backdrop.height=H;
  const bg=backdrop.getContext('2d');
  let previous='';
  const rng=random(654);
  const particles=Array.from({length:40},()=>[rng()*W,rng()*H,rng(),rng()]);
  return (time,season,phase,power,caught,tension=0,reeling=false,flight=1,fighting=null,spot='lake')=>{
    const p=SPOT_PALETTES[spot]??PALETTES[season];
    const key=spot+season;
    if(previous!==key){landscape(bg,p);paintSpotDetails(bg,spot);previous=key;}
    ctx.drawImage(backdrop,0,0);
    for(let i=0;i<28;i++){
      const y=116+i*3.6,x=(i*97+time*(i%4+1)*2)%W;
      rect(ctx,mix(p.water[1],p.fx,.19+(Math.sin(time*1.8+i)+1)*.11),x,y,3+i%11,1);
    }
    particles.forEach(([x,y,rate,offset],i)=>{
      const px=(x+time*(2+rate*5)+Math.sin(time+offset*9)*3)%W;
      const py=season===1?y+Math.sin(time*2+offset*9)*4:(y+time*(3+rate*8))%H;
      if(season!==1 || Math.sin(time*2+i)>.08) rect(ctx,p.fx,px,py,i%4===0?2:1,i%4===0?2:1);
    });
    if(spot==='abyss') paintJellies(ctx,time);
    const [tipX,tipY]=fisherman(ctx,time,!['idle','charge','result'].includes(phase),tension);
    if(!['wait','bite','fight','jump'].includes(phase)) return;
    const bx=279-power*80+Math.sin(time*4)*(phase==='fight'?7:1)+(fighting?.position??0)*58;
    const by=148+Math.sin(time*5)*1.5+(phase==='bite'?3:0);
    if(flight<1){
      const x=tipX+(bx-tipX)*flight;
      const y=tipY+(by-tipY)*flight-Math.sin(flight*Math.PI)*22;
      pixelLine(ctx,'#bad1d1',tipX,tipY,x,y);
      rect(ctx,'#ffae83',x-1,y,3,2);
      return;
    }
    pixelLine(ctx,'#bad1d1',tipX,tipY,bx,by);
    for(let i=0;i<3;i++){
      const r=4+(time*13+i*5)%17;
      rect(ctx,p.water[0],bx-r,by+2+i,r*.7,1);
      rect(ctx,'#b9a4ad',bx+r*.4,by+2+i,r*.65,1);
    }
    rect(ctx,'#ffca9c',bx-1,by-2,3,2);
    rect(ctx,'#f26e62',bx-1,by,3,2);
    if(phase==='fight'){
      for(let i=0;i<(reeling?18:8);i++){
        const age=(time*(1.4+tension/120)+i*.173)%1;
        const drift=(i%2?1:-1)*(6+i%7)*age;
        rect(ctx,age>.73?'#adceda':'#f1fbff',bx+drift,by-age*(1-age)*(17+i%5*5),1+i%3,1);
      }
      if(fighting){
        const rush=fighting.stance==='rush';
        const swimX=bx+Math.sin(time*(rush?49:4))*(rush?6:4);
        const swimY=by+9+Math.sin(time*8)*1.8;
        if(fighting.fish.loot) treasureSprite(ctx,fighting.fish.loot,swimX,swimY);
        else if(!(fighting.skills[fighting.skillIndex]==='ambush'&&fighting.skillPhase==='active')){
          centeredFish(ctx,fighting.fish,swimX,swimY,fighting.boss?2:1,rush?'#e94e61':fighting.fish.color);
        }
        if(fighting.stance==='warn'){
          rect(ctx,'#422a23',bx-4,by-21,8,12);
          rect(ctx,'#ffd677',bx-1,by-19,2,5);
          rect(ctx,'#ffd677',bx-1,by-12,2,1);
        }
      }
    }
    if(phase==='bite'){
      rect(ctx,'#342440',bx-6,by-22,14,16);
      rect(ctx,'#fff0bb',bx-4,by-20,10,12);
      rect(ctx,'#b6534a',bx,by-19,2,6);
      rect(ctx,'#b6534a',bx,by-11,2,2);
    }
    if(phase==='jump' && caught){
      const rise=Math.sin(Math.PI*Math.min(1,(time-caught.start)/.85));
      if(caught.kind) treasureSprite(ctx,caught.kind,bx,by-rise*44,2);
      else centeredFish(ctx,caught.fish,bx,by-rise*44,2);
      for(let i=0;i<22;i++){
        const angle=i*2.4;
        rect(ctx,caught.kind||caught.card.crown?'#ffd272':'#b1e4eb',bx+Math.cos(angle)*rise*(7+i),by-rise*(4+i%12*4),2,2);
      }
    }
  };
}

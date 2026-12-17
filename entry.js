'use strict';
const sel23=id=>document.getElementById(id);
const ua23=navigator.userAgent||'',mobileUA23=!!navigator.userAgentData?.mobile||/Android|iPhone|iPad|iPod|Mobile|HarmonyOS/i.test(ua23)||(/MacIntel/i.test(navigator.platform)&&navigator.maxTouchPoints>1);
const coarse23=matchMedia('(pointer:coarse)').matches,preferTouch23=mobileUA23||(coarse23&&!matchMedia('(hover:hover)').matches);
const mode23=new URLSearchParams(location.search).get('input');
const touchN=mode23==='touch'||(mode23!=='keys'&&preferTouch23);
const light12=touchN||mobileUA23||((navigator.deviceMemory||8)<=4);
const mobile23=mobileUA23||touchN;
const status23=sel23('loadNote'),bar23=sel23('rate23'),label23=sel23('percent23'),boot23=sel23('arrive'),more23=sel23('retry23');
document.documentElement.dataset.device=touchN?'touch':'desktop';
document.documentElement.classList.toggle('landscapeOnly',mobile23);
const tip23=touchN?'左侧滑动闪避　右侧轻触施术，长按回望':'按住右键回望　左键施术　W A S D 闪避';
sel23('touchNote').textContent=tip23;
let done23=false,interrupted23=false;
function fail23(reason){
 interrupted23=true;
 if(!done23){status23.textContent=reason;label23.textContent='';more23.hidden=false;}
 else{sel23('warning').textContent=reason;sel23('recover23').hidden=false}
}
function progress23(n,s){
 if(done23||interrupted23)return;
 let amount=Math.max(Number(bar23.dataset.rate||0),Math.min(n,100));
 bar23.dataset.rate=amount;bar23.style.transform='scaleX('+(amount/100)+')';
 label23.textContent=Math.floor(amount)+'%';status23.textContent=s
}
function finish23(){done23=true;clearTimeout(badTimer23);boot23.hidden=true;sel23('device23').hidden=false;screenUi23('menu')}
const retry23=()=>location.reload();
more23.onclick=sel23('recover23').onclick=retry23;
sel23('device23').onclick=()=>{const next=new URL(location.href);next.searchParams.set('input',touchN?'keys':'touch');location.replace(next.href)};
sel23('device23').textContent=touchN?'切换为键鼠':'切换为触控';
addEventListener('securitypolicyviolation',e=>{if(e.blockedURI!=='inline'||e.effectiveDirective!=='style-src-attr')console.warn('Blocked by policy',e.effectiveDirective)});
const loadingFail23=()=>fail23('未能载入。请检查网络，或在系统浏览器中重试。');
window.addEventListener('error',e=>{
 if(e.target?.tagName==='SCRIPT')loadingFail23();
 else if(e.message&&!done23)fail23(/WebGL|context/i.test(e.message)?'无法启动三维画面，请在 Safari 或 Chrome 中打开。':'未能启动，请在系统浏览器中重试。')
},true);
window.addEventListener('unhandledrejection',()=>{if(!done23)loadingFail23()});
sel23('world').addEventListener('webglcontextlost',()=>fail23('图形资源不足，关闭其他页面后再试。'));
const badTimer23=setTimeout(()=>{if(!done23&&!interrupted23){more23.hidden=false}},35000);
let tex23=0,audio23=0;const sizes23=new Map();
function update23(){
 const total=media23.reduce((s,v)=>s+v.size,0);
 const loaded=Array.from(sizes23.values()).reduce((s,v)=>s+v,0);
 let n=4+Math.min(1,tex23/Math.max(1,Object.keys(assets).length))*12+audio23*8+65*loaded/total;
 progress23(n,loaded>=total?'正在展开山川':'正在载入山川与人物')
}
async function bytes23(a,show){
 for(let i=0;i<3;i++){
  const ctrl=new AbortController();let t;
  const watch=()=>{clearTimeout(t);t=setTimeout(()=>ctrl.abort(),27000)};
  try{
   watch();const resp=await fetch('assets/'+a.file,{signal:ctrl.signal,credentials:'omit',cache:i?'reload':'default'});
   if(!resp.ok)throw Error('bad response');
   let arr=new Uint8Array(a.size),offset=0;
   if(resp.body&&resp.body.getReader){
    let reader=resp.body.getReader();
    while(true){let {value,done}=await reader.read();if(done)break;
     watch();arr.set(value,offset);offset+=value.length;show(offset)
    }
   }else{arr=new Uint8Array(await resp.arrayBuffer());offset=arr.length;show(offset)}
   if(offset!==a.size)throw Error('short');
   if(a.sha&&window.crypto?.subtle){
    const digest=await crypto.subtle.digest('SHA-256',arr);
    const actual=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
    if(actual!==a.sha)throw Error('invalid chunk')
   }
   return arr
  }catch(e){
   if(i===2)throw e;
   await new Promise(ok=>setTimeout(ok,450*(i+1)));
  }finally{clearTimeout(t)}
 }
}
async function loadHero23(){
 const pieces=new Array(media23.length);let next=0;
 async function reader(){
  while(next<media23.length){
   const i=next++,a=media23[i];
   pieces[i]=await bytes23(a,n=>{sizes23.set(i,n);update23()})
  }
 }
 await Promise.all(Array.from({length:Math.min(media23.length,3)},reader));
 progress23(91,'正在凝聚灵气');
 const compressed=new Blob(pieces);pieces.length=0;
 let out;
 if(window.DecompressionStream&&compressed.stream){
  try{out=await new Response(compressed.stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()}catch(e){}
 }
 if(!out){out=fflate.unzlibSync(new Uint8Array(await compressed.arrayBuffer())).buffer}
 if(out.byteLength!==modelSize23)throw Error('model length');
 progress23(96,'正在展开山川');return out
}
function side23(p,event){
 const ring=sel23('cursor23');
 if(!p||!event){ring.hidden=true;return}
 ring.hidden=false;ring.style.left=p.x+'px';ring.style.top=p.y+'px';
 const r=Math.min(48,innerHeight*.096),xx=event.clientX-p.x,yy=event.clientY-p.y,amount=Math.max(1,Math.hypot(xx,yy)/r);
 sel23('dot23').style.transform='translate('+(xx/amount)+'px,'+(yy/amount)+'px)'
}
progress23(2,'正在准备画面');
const screenButton23=sel23('screen23');
let allowScreen23=mobile23&&!!document.fullscreenEnabled&&typeof document.documentElement.requestFullscreen==='function';
let screenState23='boot';
function screenUi23(mode){
 screenState23=mode;
 screenButton23.hidden=!(allowScreen23&&(mode==='menu'||mode==='pause'||mode==='end'));
 screenButton23.textContent=document.fullscreenElement?'退出全屏':'全屏'
}
function notify23(str){
 const el=sel23('warning');
 if(el.textContent&&!el.dataset.temporary)return;
 el.textContent=str;el.dataset.temporary='1';
 clearTimeout(notify23.id);notify23.id=setTimeout(()=>{if(el.textContent===str){el.textContent='';delete el.dataset.temporary}},5600)
}
screenButton23.onclick=async()=>{
 try{
  if(document.fullscreenElement)await document.exitFullscreen();
  else await document.documentElement.requestFullscreen({navigationUI:'hide'})
 }catch(err){
  if(!document.fullscreenElement)allowScreen23=false;
  notify23('此浏览器不能切换全屏，可继续横屏游玩')
 }
 screenUi23(screenState23)
};
document.addEventListener('fullscreenchange',()=>screenUi23(screenState23));
let flick23=null;
function sideMotion23(e){
 if(!right||right.id!==e.pointerId)return;
 const xx=e.clientX-right.x,yy=e.clientY-right.y;
 const stop=Math.max(26,Math.min(70,innerHeight*.115));
 if(Math.hypot(xx,yy)>Math.max(10,Math.min(19,innerHeight*.038)))right.moved=true;
 if(Math.abs(xx)>stop&&Math.abs(xx)>Math.abs(yy)*.85){lookTouch=true;right.peek=Math.sign(xx)}
 else if(Math.abs(xx)<stop*.53)right.peek=0
}
function texture23(f,ok,no){
 let trial=0;
 const repeat=()=>{
  const url='assets/'+assets[f]+(trial?'?retry='+trial:'');
  loader.load(url,m=>{
   target.image=m.image;target.needsUpdate=true;m.dispose();tex23++;update23();ok(target)
  },undefined,err=>{if(++trial>=3)no(err);else setTimeout(repeat,trial*470)})
 };
 const target=new T.Texture();
 target.colorSpace=T.SRGBColorSpace;target.anisotropy=8;images[f]=target;
 repeat()
}
function silent23(){
 notify23('未能播放声音，可看字幕继续游玩')
}
function ensureAudio23(){
 try{soundN()}catch(err){
  try{if(ac&&ac.state!=='closed')ac.close()?.catch(()=>{})}catch(_){}
  ac=null;silent23()
 }
}

const assets=light12?{"aerial_grass_rock":"s_aerial_grass_rock.webp","aerial_rocks_02":"s_aerial_rocks_02.webp","art14_bracer":"s_art14_bracer.webp","art14_cape":"s_art14_cape.webp","art14_crown":"s_art14_crown.webp","art14_face":"s_art14_face.webp","art14_palm":"s_art14_palm.webp","coast_sand_01":"s_coast_sand_01.webp","forest_leaves_02":"s_forest_leaves_02.webp","grey_roof_01":"s_grey_roof_01.webp","mask_fir_tree_01":"s_mask_fir_tree_01.webp","mask_grass_medium_01":"s_mask_grass_medium_01.webp","mask_grass_medium_02":"s_mask_grass_medium_02.webp","mask_jacaranda_tree":"s_mask_jacaranda_tree.webp","mask_pine_tree_01":"s_mask_pine_tree_01.webp","mask_tree_small_02":"s_mask_tree_small_02.webp","rock_face_04_Diffuse":"s_rock_face_04_Diffuse.webp","rock_wall_08":"s_rock_wall_08.webp","rough_wood":"s_rough_wood.webp","snow_02":"s_snow_02.webp","wild_boulder_01_diff_2k":"s_wild_boulder_01_diff_2k.webp","wild_fir_tree_01_bark_diff_1k":"s_wild_fir_tree_01_bark_diff_1k.webp","wild_fir_tree_01_twig_diff_1k":"s_wild_fir_tree_01_twig_diff_1k.webp","wild_grass_medium_01_diff_1k":"s_wild_grass_medium_01_diff_1k.webp","wild_grass_medium_02_diff_1k":"s_wild_grass_medium_02_diff_1k.webp","wild_jacaranda_tree_branches_diff_1k":"s_wild_jacaranda_tree_branches_diff_1k.webp","wild_jacaranda_tree_leaves_diff_1k":"s_wild_jacaranda_tree_leaves_diff_1k.webp","wild_jacaranda_tree_trunk_diff_1k":"s_wild_jacaranda_tree_trunk_diff_1k.webp","wild_namaqualand_cliff_01_diff_2k":"s_wild_namaqualand_cliff_01_diff_2k.webp","wild_pine_tree_01_bark_diff_1k":"s_wild_pine_tree_01_bark_diff_1k.webp","wild_pine_tree_01_trunk_a_diff_1k":"s_wild_pine_tree_01_trunk_a_diff_1k.webp","wild_pine_tree_01_twig_diff_1k":"s_wild_pine_tree_01_twig_diff_1k.webp","wild_rock_face_02_diff_2k":"s_wild_rock_face_02_diff_2k.webp","wild_tree_small_02_branch_diff_1k":"s_wild_tree_small_02_branch_diff_1k.webp","wild_tree_small_02_diff_1k":"s_wild_tree_small_02_diff_1k.webp","wild_tree_small_02_leaves_diff_1k":"s_wild_tree_small_02_leaves_diff_1k.webp"}:{"aerial_grass_rock":"h_aerial_grass_rock.webp","aerial_rocks_02":"h_aerial_rocks_02.webp","art14_bracer":"h_art14_bracer.webp","art14_cape":"h_art14_cape.webp","art14_crown":"h_art14_crown.webp","art14_face":"h_art14_face.webp","art14_palm":"h_art14_palm.webp","coast_sand_01":"h_coast_sand_01.webp","forest_leaves_02":"h_forest_leaves_02.webp","grey_roof_01":"h_grey_roof_01.webp","mask_fir_tree_01":"h_mask_fir_tree_01.webp","mask_grass_medium_01":"h_mask_grass_medium_01.webp","mask_grass_medium_02":"h_mask_grass_medium_02.webp","mask_jacaranda_tree":"h_mask_jacaranda_tree.webp","mask_pine_tree_01":"h_mask_pine_tree_01.webp","mask_tree_small_02":"h_mask_tree_small_02.webp","rock_face_04_Diffuse":"h_rock_face_04_Diffuse.webp","rock_wall_08":"h_rock_wall_08.webp","rough_wood":"h_rough_wood.webp","snow_02":"h_snow_02.webp","wild_boulder_01_diff_2k":"h_wild_boulder_01_diff_2k.webp","wild_fir_tree_01_bark_diff_1k":"h_wild_fir_tree_01_bark_diff_1k.webp","wild_fir_tree_01_twig_diff_1k":"h_wild_fir_tree_01_twig_diff_1k.webp","wild_grass_medium_01_diff_1k":"h_wild_grass_medium_01_diff_1k.webp","wild_grass_medium_02_diff_1k":"h_wild_grass_medium_02_diff_1k.webp","wild_jacaranda_tree_branches_diff_1k":"h_wild_jacaranda_tree_branches_diff_1k.webp","wild_jacaranda_tree_leaves_diff_1k":"h_wild_jacaranda_tree_leaves_diff_1k.webp","wild_jacaranda_tree_trunk_diff_1k":"h_wild_jacaranda_tree_trunk_diff_1k.webp","wild_namaqualand_cliff_01_diff_2k":"h_wild_namaqualand_cliff_01_diff_2k.webp","wild_pine_tree_01_bark_diff_1k":"h_wild_pine_tree_01_bark_diff_1k.webp","wild_pine_tree_01_trunk_a_diff_1k":"h_wild_pine_tree_01_trunk_a_diff_1k.webp","wild_pine_tree_01_twig_diff_1k":"h_wild_pine_tree_01_twig_diff_1k.webp","wild_rock_face_02_diff_2k":"h_wild_rock_face_02_diff_2k.webp","wild_tree_small_02_branch_diff_1k":"h_wild_tree_small_02_branch_diff_1k.webp","wild_tree_small_02_diff_1k":"h_wild_tree_small_02_diff_1k.webp","wild_tree_small_02_leaves_diff_1k":"h_wild_tree_small_02_leaves_diff_1k.webp"};

const voice15="echo.mp3",bank15=[[0, 0, 0, 196080], [0, 257520, 197880, 133440], [0, 521760, 333120, 235200], [0, 847680, 570120, 321840], [0, 1189440, 893760, 269760], [0, 1494000, 1165320, 199440], [0, 1870560, 1366560, 98640], [0, 1978080, 1467000, 141840], [1, 1920, 1610640, 124800], [1, 128400, 1737240, 44640], [1, 237840, 1783680, 277920], [1, 1350720, 2063400, 73680], [2, 172080, 2138880, 265200], [2, 1387680, 2405880, 42960], [3, 673440, 2450640, 218640], [3, 1314720, 2671080, 51119], [-1, -24000, 2723999, 70560], [-1, -24000, 2796359, 44880], [-1, -24000, 2843039, 114720], [-1, -24000, 2959559, 66240], [-1, -24000, 3027599, 40800], [-1, -24000, 3070199, 51600], [-1, -24000, 3123599, 112800], [-1, -24000, 3238199, 112800], [-1, -24000, 3352799, 112800], [-1, -24000, 3467399, 89520], [-1, -24000, 3558719, 93600], [-1, -24000, 3654119, 45600], [-1, -24000, 3701519, 79200], [0, 0, 3782519, 2102880], [1, 0, 5887199, 1440000], [2, 0, 7328999, 1440000], [3, 0, 8770799, 1590960]];

const media23=light12?[{"file":"lite-0-2d9bd0892058.bin","size":3600000,"sha":"2d9bd0892058f7671e25362835560acfd27afae4bf533e88f6f9bfe6c72662a2"},{"file":"lite-1-39a8a997a07b.bin","size":3600000,"sha":"39a8a997a07b7c5bdd7a11eb6de356f3e4139d843deaea8b66a422a9819b3ce0"},{"file":"lite-2-5f692284e7ed.bin","size":3464069,"sha":"5f692284e7edee65ceacb0550f5c4513e9cfbe0664141661a34fc38614bc46f7"}]:[{"file":"stride-0-6dd2ff474120.bin","size":3600000,"sha":"6dd2ff4741209d70e63a0f109d98081c259b1488b90ce39bea51b4d128362d7a"},{"file":"stride-1-b9445c5d9bdc.bin","size":3600000,"sha":"b9445c5d9bdc00cb8e477af6604048a39a66405d1a339f52050e7348e84772cb"},{"file":"stride-2-2db7fc8d5307.bin","size":3600000,"sha":"2db7fc8d5307405ae7383981a1826c2463029034faeb5113b22314f15846795b"},{"file":"stride-3-a6f967889d4c.bin","size":3600000,"sha":"a6f967889d4c7a319b2e9e59131c242b7e252eaa35044ef8924a691c52769be1"},{"file":"stride-4-31b4d9f67125.bin","size":3600000,"sha":"31b4d9f67125a2dc8b6090ceb59c6018df1f7a1b42ad86235e5020af644af225"},{"file":"stride-5-df33790728d9.bin","size":3600000,"sha":"df33790728d990af2af069378ed0a8e10f5f2bff641f245a9b56257b0d240887"},{"file":"stride-6-f9504b071788.bin","size":3600000,"sha":"f9504b0717889fd0ff7408df8f924b13bc6fc4459ec7e3b6ec195d3f5c88aebc"},{"file":"stride-7-f9abc63fd79f.bin","size":3600000,"sha":"f9abc63fd79f3e98597da73ddedf8c0bc46bb55746765a2f77fd58b71b906f17"},{"file":"stride-8-0236a9b48cc7.bin","size":3600000,"sha":"0236a9b48cc7c4accc3a26b7e714ae47ab182e1a7a54c6af74751348ff58595b"},{"file":"stride-9-350b9539037a.bin","size":3183558,"sha":"350b9539037a6a50389a86b93968f47e0f5b3a2e746f9f6849995e48b341d0f6"}];
const modelSize23=light12?21940380:96136176;
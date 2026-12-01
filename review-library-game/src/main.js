import { requestCatalog } from './requests.js';
import earlyBooks from '../data/early-books.json' with {type:'json'};
import foundations from '../data/foundations.json' with {type:'json'};
import { createWorld,yearName,years,basementYear } from './world.js';
import { makeReader } from './reader.js';
import { exhibits } from './exhibits.js';
const by=id=>document.getElementById(id),fmt=n=>n.toLocaleString('en-US');
const yes=document.querySelector('#featured'),all=document.querySelector('#all');
const cache=new Map(),loads=new Map();
const query=new URLSearchParams(location.search);let year=query.get('year')==='basement'?basementYear:Number(query.get('year')||2025);
const floorLabel=y=>y===basementYear?'Foundations':String(y);
const embedded=query.get('embed')==='1' && window.parent!==window;
const parentOrigin=document.referrer?new URL(document.referrer).origin:location.origin;
const foundationCatalog={year:basementYear,featured:foundations,posts:foundations,provisional:false};
cache.set(basementYear,foundationCatalog);
for(const floor of exhibits) {
  const featured=floor.exhibits.map(({postId,title,category})=>({id:postId,title,category}));
  cache.set(floor.year,{year:floor.year,featured,posts:[],arrival:true,provisional:false});
}
for(const book of earlyBooks) {
  if(!cache.has(book.year))cache.set(book.year,{year:book.year,featured:[],posts:[],arrival:true,provisional:false});
  cache.get(book.year).featured.push(book);
}
if(!years.includes(year))year=2025;
const artMode=query.get('view');let view='walk',advanced=false,section='featured',show=50,world,carrying,error=false;
by('year').replaceChildren(...[...years].reverse().map(y=>new Option(floorLabel(y),String(y))));
function closeIndex(){by('index').close();world?.pause(false);world?.focus();}
function target(item,reachable){const el=by('target');el.hidden=!item||!advanced||view!=='walk';
  el.textContent=item?(reachable?'Pick up · ':'Walk closer · ')+item.title:'';}
function start(){if(view!=='walk')switchView('walk');advanced=true;by('welcome').hidden=true;by('walking').hidden=false;by('touch').hidden=false;}
function switchView(mode){view=mode;world?.setView(mode);}
function updateView(mode){
  view=mode;const cut=mode!=='walk';by('view').textContent=cut?'Walk the hall':'Cutaway';by('welcome').hidden=cut||advanced;by('walking').hidden=cut||!advanced;by('cutaway-label').hidden=!cut;by('touch').hidden=cut||!advanced;
}
function place(y){
  const previous=year;year=y;by('year').value=String(y);by('room').textContent=yearName(y);by('location').textContent=floorLabel(y);
  by('welcome-year').textContent=floorLabel(y);by('floor-name').textContent=yearName(y);
  by('floor-intro').textContent=y===basementYear?'The books and thinkers beneath the library. Select a volume for its source.':y<2018?'Early LessWrong essays rest on these reading tables. Browse the shelves for more from this year.':y===2027?'The next floor is under construction. Take the stairs down to the reading tables.':y===2026?'This quiet mezzanine overlooks the lanterns of the 2025 Review.':y===2025?'Fifty volumes await the Review. The year’s other essays line the shelves. Pick one up and turn the pages.':'The published Best of LessWrong volumes rest on the tables. The rest of the year lines the shelves.';
  const url=new URL(location.href);if(y!==2025)url.searchParams.set('year',y===basementYear?'basement':String(y));else url.searchParams.delete('year');history.replaceState(null,'',url);
  error=false;if(y>2025){drawIndex();return;}
  if(cache.has(y))world?.setData(cache.get(y));
  if(y!==basementYear&&!loads.has(y)){
    const promise=requestCatalog(y).then(c=>{const arrival=cache.get(y);if(arrival?.arrival&&c.featured.length===0&&arrival.featured.length)c={...c,featured:arrival.featured,provisional:arrival.provisional};cache.set(y,c);if(year===y){world?.setData(c);error=false;drawIndex();}}).catch(()=>{loads.delete(y);if(year===y){error=true;drawIndex();}});
    loads.set(y,promise);
  }
  if(previous!==y)by('search').value='';drawIndex();
}
function setYear(y){if(world)world.setYear(y);else place(y);}
function openIndex(){by('index').showModal();world?.pause(true);drawIndex();by('search').focus();}
function drawIndex(){
  const c=cache.get(year), q=by('search').value.trim().toLowerCase(), isAll=section==='all';
  const list=(isAll?c?.posts:c?.featured)||[];
  const result=q?list.filter(p=>(p.title+' '+p.author).toLowerCase().includes(q)):list;
  by('catalog-year').textContent=floorLabel(year)+' · LESSWRONG';yes.setAttribute('aria-pressed',String(!isAll));all.setAttribute('aria-pressed',String(isAll));
  const count=by('count');
  if(year>2025)count.textContent=year===2027?'This floor is still being built. Choose an earlier year to find books.':'The 2026 Review has yet to begin. Choose an earlier year to browse the collection.';
  else if(error)count.textContent=c?'The full catalogue could not be reached. The arrival list remains available.':'The catalogue could not be reached.';
  else if(!c||isAll&&c.arrival)count.textContent='Opening the library index…';
  else if(q)count.textContent=fmt(result.length)+' matching volumes';
  else if(year===basementYear)count.textContent=list.length+' foundational works';
  else if(year<2018&&!isAll)count.textContent=list.length+' works from early LessWrong';
  else if(isAll)count.textContent=fmt(list.length)+' public posts with 10 or more karma';
  else count.textContent=c.provisional?'Provisional selection · '+list.length+' highest-karma posts, pending the Review.':list.length+' volumes from the published Best of LessWrong.';
  if(error){const retry=document.createElement('button');retry.textContent='Try again';retry.onclick=()=>place(year);count.append(' ',retry);}
  const entries=result.slice(0,show).map(p=>{const button=document.createElement('button');button.className='entry';const name=document.createElement('span');name.textContent=p.title;const meta=document.createElement('small');meta.textContent=[p.author,p.category,p.score!==null&&p.score!==undefined?p.score+' karma':''].filter(Boolean).join(' · ');button.append(name,meta);button.onclick=()=>pickUp(p);return button;});
  by('results').replaceChildren(...entries);by('more').hidden=show>=result.length;
}
function pickUp(book){if(by('index').open)by('index').close();reader.open(book);}
const reader=makeReader({onOpen(item){carrying=item;by('carried').hidden=true;world?.setHeld(item.id);world?.pause(true);},
  onCarry(item){carrying=item;by('carried').textContent='Open '+item.title;by('carried').hidden=false;world?.pause(false);world?.focus();},
  onReturn(){carrying=null;by('carried').hidden=true;world?.setHeld(null);world?.pause(false);world?.focus();}});
by('carried').onclick=()=>carrying&&pickUp(carrying);
by('catalogue').onclick=openIndex;by('browse-fallback').onclick=openIndex;by('index-close').onclick=closeIndex;
by('index').addEventListener('close',()=>{if(!by('reader').open)world?.pause(false);});
for(const [el,tab] of [[yes,'featured'],[all,'all']])el.onclick=()=>{section=tab;show=50;drawIndex();};
by('more').onclick=()=>{show+=50;drawIndex();};by('search').oninput=()=>{show=50;drawIndex();};
by('year').onchange=e=>setYear(Number(e.target.value));by('enter').onclick=()=>{start();world?.begin();world?.focus();world?.lockLook();};
by('view').onclick=()=>switchView(view==='walk'?'overview':'walk');by('front-view').onclick=()=>switchView(view==='elevation'?'overview':'elevation');
for(const button of by('touch').querySelectorAll('button')){const key=button.dataset.jog;button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);world?.jog(key,true);};button.onpointerup=button.onpointercancel=()=>world?.jog(key,false);}
try{world=createWorld(by('world'),{onFloor:place,onBook:pickUp,onTarget:target,onWalk:start,onView:updateView});}
catch(err){console.error('Library renderer unavailable',err);by('fallback').hidden=false;by('welcome').hidden=true;by('view').hidden=true;}
if(['plate','elevation','overview'].includes(artMode)){if(artMode==='plate'||query.has('clean'))document.body.classList.add('plate');switchView(artMode);}
setYear(year);
if(query.has('arrive') && world) {
  const suppliedX=Number(query.get('x')??.5), suppliedDepth=Number(query.get('depth')??.85);
  world.arrive(Number.isFinite(suppliedX)?suppliedX:.5,Number.isFinite(suppliedDepth)?suppliedDepth:.85);
  world.focus();
}
if(embedded) {
  window.parent.postMessage('review-library:ready',parentOrigin);
  window.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!document.pointerLockElement&&!document.querySelector('dialog[open]')) {
      event.preventDefault();window.parent.postMessage('review-library:return',parentOrigin);
    }
  });
}
fetch('./arrival.json').then(r=>r.json()).then(featured=>{if(cache.get(2025)?.featured.length)return;const introduction={year:2025,featured,posts:[],provisional:true,arrival:true};cache.set(2025,introduction);if(year===2025){world?.setData(introduction);drawIndex();}}).catch(()=>{});

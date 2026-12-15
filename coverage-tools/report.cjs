const fs=require('node:fs'),vm=require('node:vm'),A=require('node:assert/strict');
process.chdir(require('node:path').resolve(__dirname,'..'));
const ts=require('typescript'),{createInstrumenter}=require('istanbul-lib-instrument'),{createCoverageMap}=require('istanbul-lib-coverage');
const i=createInstrumenter({esModules:false,parserPlugins:['typescript']});
const source=fs.readFileSync('game.ts','utf8'),html=fs.readFileSync('index.html','utf8');
A.match(html,/<script[^>]+src="game.js"/);
const js=ts.transpileModule(i.instrumentSync(source,'game.ts'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText;
const map=createCoverageMap({});
const ctxMethods='arc arcTo beginPath bezierCurveTo clearRect closePath drawImage ellipse fill fillRect fillText lineTo moveTo quadraticCurveTo restore rotate save setTransform stroke translate'.split(' ');
function boot(saved,spec={}){
 let now=100, raf, next=0, calls=0, wide=900;
 const painted=[];
 const tasks=new Map(), elements=new Map(), wnd=new Map(), storage=new Map(), saveKey='mosswharf-new-horizons-v2';
 if(saved!==undefined) storage.set(saveKey,typeof saved==='string'?saved:JSON.stringify(saved));
 const ctx=Object.fromEntries(ctxMethods.map(n=>[n,()=>{calls++}]));
 Object.assign(ctx,{fillText(text){calls++;painted.push({text,font:this.font});},measureText:x=>({width:String(x).length*7}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})});
 function attrs(txt){return Object.fromEntries([...txt.matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)].map(m=>[m[1],m[2]??m[3]??m[4]??'']));}
 class E{
  constructor(tag='div',a={},label=''){
    this.tagName=tag.toUpperCase();this.dataset={};this.hidden='hidden'in a;
    for(const [k,v] of Object.entries(a)) if(k.startsWith('data-'))this.dataset[k.slice(5)]=v;
    this.textContent=label;this.style={};this.children=[];this.width=Number(a.width||300);this.height=Number(a.height||150);
    this.disabled='disabled'in a; this.ev=new Map(); const c=new Set((a.class||'').split(/\s+/));
    this.classList={add:k=>c.add(k),remove:k=>c.delete(k),contains:k=>c.has(k),toggle(k,f){const v=f??!c.has(k);if(v)c.add(k);else c.delete(k);return v;}};
    this.stubs=new Map();
  }
  getContext(n){A.equal(n,'2d');return ctx;}
  getBoundingClientRect(){return {left:0,top:0,width:wide,height:650};}
  addEventListener(n,f){A.ok(!this.ev.has(n));this.ev.set(n,f);}
  fire(n,o={}){const cb=this.ev.get(n);A.ok(cb,'missing handler '+n);return cb({target:this,preventDefault(){},...o});}
  append(b){this.children.push(b);}
  replaceChildren(){this.children=[];}
  setPointerCapture(){}
  set innerHTML(v){
    for(const child of this.children) if (child.id) elements.delete(child.id); this.raw=v;
    this.children=[...v.matchAll(/<(button|canvas)\b([^>]*)>(?:([\s\S]*?)<\/\1>)?/gi)].map(m=>{
      const a=attrs(m[2]);const e=new E(m[1],a,(m[3]||'').replace(/<[^>]*>/g,''));if(a.id){e.id=a.id;elements.set(a.id,e);}return e;
    });
  }
  get innerHTML(){return this.raw??'';}
  querySelectorAll(s){const m=/^\[data-(\w+)\]$/.exec(s);A.ok(m,s);return this.children.filter(e=>m[1] in e.dataset);}
  querySelector(s){A.ok(['span','.durability b'].includes(s),s);if(!this.stubs.has(s))this.stubs.set(s,new E('span',{},this.textContent));return this.stubs.get(s);}
 }
 const tags=[...html.matchAll(/<([a-z][\w-]*)\b([^>]*?)>/gi)].map(m=>{const a=attrs(m[2]);const e=new E(m[1],a);if(a.id)elements.set(a.id,e);return {a,e};});
 const nodes=(p)=>tags.filter(x=>p(x.a,x.e)).map(x=>x.e);
 const toolSlots=nodes(a=>(a.class||'').split(/\s+/).includes('tool-slot'));
 const season=nodes(a=>(a.class||'').split(/\s+/).includes('season-mark'))[0];
 const doc={getElementById(n){return elements.get(n)??null;},createElement:s=>new E(s),
 querySelectorAll(s){
     if(s==='.tool-slot') return toolSlots;
     if(s==='[data-close]')return nodes(a=>'data-close'in a);
     if(s==='.phone-apps [data-page]')return nodes(a=>'data-page'in a);
     if(s==='.dpad button')return nodes(a=>'data-move'in a);
     throw Error(s);
 },
 querySelector(s){if(s==='.season-mark'){A.ok(season);return season;}
 const m=/^\.tool-slot\[data-tool="([^"]+)"\]$/.exec(s);A.ok(m,s);return toolSlots.find(e=>e.dataset.tool===m[1])||null;}};
 const win={devicePixelRatio:spec.ratio??1,addEventListener(n,f){A.ok(!wnd.has(n));wnd.set(n,f);}};
 class I {constructor(){this.complete=!!spec.image;this.naturalWidth=spec.image?512:0;this.naturalHeight=this.naturalWidth;}}
 class D extends Date { constructor(...a){super(...(a.length?a:[spec.date??'2026-11-29T12:00:00Z']));} static now(){return 1760000000000+now;} }
 const sandbox=vm.createContext({window:win,document:doc,Element:E,Image:I,Date:D,performance:{now:()=>now},
 structuredClone, requestAnimationFrame:f=>{A.equal(raf,undefined);raf=f;return 1;},
 setTimeout:(f,ms)=>{const id=++next;tasks.set(id,[now+ms,f]);return id;},clearTimeout:id=>tasks.delete(id),
 localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>{if(spec.denied)throw Error('readonly');storage.set(k,v);}}});
 vm.runInContext(`Math.random=()=>${JSON.stringify(spec.random??0.25)}`,sandbox);
 vm.runInContext(js,sandbox,{timeout:3000});
 const el=id=>{const x=elements.get(id);A.ok(x,'missing '+id);return x;};
 const event=(n,p={})=>{const cb=wnd.get(n);A.ok(cb,n);let prevented=false;cb({target:el('world'),preventDefault(){prevented=true},...p});return prevented;};
 const press=(code,extra={})=>{event('keydown',{code,...extra});event('keyup',{code});};
 const snapshot=()=>{event('pagehide');return JSON.parse(storage.get(saveKey)||'null');};
 const click=id=>el(id).fire('click');
 const advance=(n=1,dt=40)=>{while(n--){now+=dt;for(const [k,[t,f]] of tasks)if(t<=now){tasks.delete(k);f();} const f=raf;A.equal(typeof f,'function');raf=undefined;f(now);}};
 const phone=page=>{if(!el('screen-overlay').hidden)press('Escape');click('phone-button');const b=doc.querySelectorAll('.phone-apps [data-page]').find(x=>x.dataset.page===page);A.ok(b,page);b.fire('click');};
 const option=re=>{const b=el('dialogue-options').children.find(x=>re.test(x.textContent));A.ok(b,'missing '+re+' in '+el('dialogue-options').children.map(x=>x.textContent));b.fire('click');};
 const pageAction=(tag,id)=>{const b=el('panel-content').querySelectorAll('[data-'+tag+']').find(x=>x.dataset[tag]===id);A.ok(b,'missing '+tag+':'+id);A.equal(b.disabled,false);b.fire('click');};
 return {painted,el,event,press,snapshot,click,advance,phone,option,pageAction,season:()=>season.textContent,dpad:dir=>doc.querySelectorAll('.dpad button').find(x=>x.dataset.move===dir),input:()=>doc.createElement('input'),closePanel:()=>doc.querySelectorAll('[data-close]')[0].fire('click'),view:w=>{wide=w;event('resize')},calls:()=>calls,coverage:sandbox.__coverage__};
}
const scenarios=[];
function use(s,spec){const b=boot(s,spec);scenarios.push(b);return b;}
const b=use(undefined);
b.advance(3);A.ok(b.calls()>100);A.equal(b.el('world').width,900);
const initial=b.snapshot();
A.equal(initial.loan,98000);
for(const p of ['pockets','miles','passport','map','home','diy']){b.phone(p);A.equal(b.el('screen-overlay').hidden,false);b.press('Tab');A.equal(b.el('screen-overlay').hidden,true);}
b.event('keydown',{code:'ArrowDown'});b.advance(14);b.event('keyup',{code:'ArrowDown'});
A.notDeepEqual(b.snapshot().player,initial.player);
b.click('map-toggle');A.equal(b.el('minimap').classList.contains('visible'),true);b.press('KeyM');
A.equal(b.el('minimap').classList.contains('visible'),false);
b.view(550);b.advance();A.equal(b.el('world').width,550);
const invalid=use('{not json'); invalid.advance(); A.equal(invalid.snapshot().loan,98000);
const readonly=use(undefined,{denied:true}); A.equal(readonly.snapshot(),null);
const fixture=(x,y,extra={})=>({...structuredClone(initial),player:{x,y},...extra});
const neighbor=use(fixture(14.5,10.3));
neighbor.press('KeyE'); neighbor.option(/explore/i); A.equal(neighbor.el('dialogue-box').hidden,true);
const museum=use(fixture(5.2,8.1,{inventory:{...initial.inventory,fossil:2}}));
museum.press('KeyE'); museum.option(/Donate 2/); A.equal(museum.snapshot().donatedFossils,2);A.equal(museum.snapshot().inventory.fossil,0);
museum.option(/wonderful/i);A.equal(museum.el('dialogue-box').hidden,true);
const shop=use(fixture(17.2,8.45,{inventory:{...initial.inventory,shell:15}}));
shop.press('KeyE'); shop.option(/sell pocket/i); A.equal(shop.snapshot().inventory.shell,0);A.ok(shop.snapshot().bells>initial.bells);
shop.option(/thanks/i);shop.press('KeyE');shop.option(/buy medicine/i);A.equal(shop.snapshot().inventory.medicine,1);
const nearFossil=use(fixture(10,5,{selectedTool:'shovel'}));
nearFossil.press('Space'); A.equal(nearFossil.snapshot().inventory.fossil,1); A.equal(nearFossil.snapshot().tools.shovel,17);
const rock=use(fixture(7,7,{selectedTool:'shovel'}));
for(let k=0;k<3;k++) rock.press('Space');
A.equal(rock.snapshot().tappedRocks['rock-0'],3); A.equal(rock.snapshot().inventory.stone,3);
rock.press('Space'); A.equal(rock.snapshot().tools.shovel,15);
const tree=use(fixture(3,5,{selectedTool:'axe'}));
tree.press('Space'); A.equal(tree.snapshot().inventory.wood,1);
tree.press('KeyE'); A.ok(tree.snapshot().fruitDrops.length);
const full=use(fixture(3,5,{selectedTool:'axe',inventory:{apple:20,branch:0,shell:0}}));
full.press('Space'); A.equal(full.snapshot().tools.axe,16);A.match(full.el('world-toast').textContent,/full/);
const net=use(fixture(7.3,7.6,{selectedTool:'net',tools:{...initial.tools,net:1}}));
net.press('Space'); A.equal(net.snapshot().inventory.butterfly,1);A.equal(net.snapshot().tools.net,0);
net.press('Space'); A.match(net.el('world-toast').textContent,/broke/);
const rod=use(fixture(12.8,8.1,{selectedTool:'rod'}));
rod.press('Space'); A.match(rod.el('world-toast').textContent,/cast your line/);
rod.press('Space'); A.match(rod.el('world-toast').textContent,/Wait for a bite/);
rod.advance(60); A.equal(rod.el('fish-bite').hidden,false);
rod.press('Space'); A.equal(rod.snapshot().inventory.fish,1); A.equal(rod.snapshot().tools.rod,17);
rod.press('Space');rod.advance(110);A.equal(rod.el('fish-bite').hidden,true);A.match(rod.el('world-toast').textContent,/got away/);
const crafter=use(fixture(8.5,11,{facing:'left',inventory:{...initial.inventory,wood:3,branch:9}}),{ratio:2,image:true});
crafter.phone('diy');crafter.pageAction('craft','campfire');A.equal(crafter.snapshot().inventory.campfire,1);
crafter.press('Escape');crafter.phone('pockets');crafter.pageAction('place','campfire');A.equal(crafter.snapshot().furniture.length,1);
crafter.advance(3);A.equal(crafter.el('world').width,1800);
const lender=use(fixture(10.2,10.1,{loan:750,bells:300000}));
lender.phone('home');lender.pageAction('do','pay');A.equal(lender.snapshot().loan,0);
lender.pageAction('do','upgrade');A.equal(lender.snapshot().homeLevel,2);A.ok(lender.snapshot().loan>0);

const edge=use(fixture(7.5,10.2));
const start=edge.snapshot();
for(const [code,axis,sign] of [['KeyA','x',-1],['KeyD','x',1],['KeyW','y',-1],['KeyS','y',1]]){
 const p=edge.snapshot().player;edge.event('keydown',{code});edge.advance(3);edge.event('keyup',{code});
 A.ok((edge.snapshot().player[axis]-p[axis])*sign>0,code);
}
edge.el('world').fire('pointerdown',{button:2,clientX:460,clientY:340});
const p0=edge.snapshot().player;edge.advance(2); A.deepEqual(edge.snapshot().player,p0);
edge.el('world').fire('pointerdown',{button:0,clientX:-500,clientY:-500}); A.match(edge.el('world-toast').textContent,/river and cliffs/);
edge.el('world').fire('pointerdown',{button:0,clientX:460,clientY:338});edge.advance(20);
A.notDeepEqual(edge.snapshot().player,p0);
const stopped=edge.snapshot().player;edge.advance(10);A.deepEqual(edge.snapshot().player,stopped);
edge.press('Tab');A.equal(edge.el('screen-overlay').hidden,false);
edge.el('world').fire('pointerdown',{button:0,clientX:470,clientY:340});edge.advance(3);A.deepEqual(edge.snapshot().player,stopped);
edge.press('KeyM');A.equal(edge.el('minimap').classList.contains('visible'),false);
edge.click('phone-button');A.equal(edge.el('screen-overlay').hidden,true);
edge.press('KeyB');A.equal(edge.el('phone-title').textContent,'Pockets');edge.press('Escape');
edge.press('KeyM');edge.advance(1,9_000_000);A.equal(edge.el('weather-label').textContent,'Clear night');
const shell=use(fixture(6.8,14.2));shell.press('KeyE');A.equal(shell.snapshot().inventory.shell,2);
A.equal(shell.snapshot().notices.shells,true);
const picked=use(fixture(3.85,5.75,{fruitDrops:tree.snapshot().fruitDrops}));
picked.press('KeyE');A.equal(picked.snapshot().inventory.apple,3);
A.equal(picked.snapshot().fruitDrops.length,tree.snapshot().fruitDrops.length-1);
const noRoom=use(fixture(6.8,14.2,{inventory:{apple:20,branch:0,shell:0}}));
noRoom.press('KeyE');A.match(noRoom.el('world-toast').textContent,/full/);A.equal(noRoom.snapshot().inventory.shell,0);
const noFossil=use(fixture(5.2,8.1));noFossil.press('KeyE');noFossil.option(/keep an eye/);A.equal(noFossil.el('dialogue-box').hidden,true);
const palm=use(fixture(21,13));palm.press('KeyE');A.ok(palm.snapshot().fruitDrops.some(x=>x.item==='coconut'));
palm.press('KeyE');A.equal(palm.snapshot().inventory.coconut,1);const palmWait=use({...palm.snapshot(),fruitDrops:[]});palmWait.press('KeyE');A.match(palmWait.el('world-toast').textContent,/Nothing nearby/);
const away=use(fixture(11.5,8.5,{selectedTool:'net'}));away.press('Space');A.match(away.el('world-toast').textContent,/No bugs/);
away.press('Digit3');away.press('Space');A.match(away.el('world-toast').textContent,/close to a tree/);
const cooldown=use(fixture(7.3,7.6,{selectedTool:'net'}));cooldown.press('Space');cooldown.press('Space');A.match(cooldown.el('world-toast').textContent,/resting/);
const broke=use(fixture(9.15,10.3,{tools:{...initial.tools,shovel:0}}));broke.press('Digit4');A.match(broke.el('world-toast').textContent,/No shovel/);
broke.phone('diy');broke.pageAction('craft','net');A.equal(broke.snapshot().tools.net,30);A.equal(broke.snapshot().selectedTool,'net');
const penniless=use(fixture(17.2,8.45,{bells:0,inventory:{apple:0,branch:0,shell:0}}));
penniless.press('KeyE');penniless.option(/buy medicine/i);A.match(penniless.el('world-toast').textContent,/400 Bells/);
penniless.option(/sell pocket/i);A.match(penniless.el('world-toast').textContent,/nothing to sell/);
penniless.press('Escape');penniless.phone('home');penniless.pageAction('do','pay');A.match(penniless.el('world-toast').textContent,/Save up/);
const roomPoor=use(fixture(10.2,10.1,{bells:20,loan:0}));roomPoor.phone('home');roomPoor.pageAction('do','upgrade');A.equal(roomPoor.snapshot().homeLevel,1);A.match(roomPoor.el('world-toast').textContent,/Save .* Bells/);
const legacy=use({inventory:{apple:3},player:{x:7.2},islandName:'Alder'});const repaired=legacy.snapshot();
A.equal(repaired.inventory.apple,3);A.equal(repaired.inventory.branch,5);A.equal(repaired.player.y,10.1);A.deepEqual(repaired.picked,[]);

const payment=use(fixture(12,8.2,{bells:2000,loan:1300}));
payment.press('KeyE'); A.match(payment.el('dialogue-text').textContent,/Resident Services/);
payment.option(/craft something/i); A.match(payment.el('phone-title').textContent,/DIY/);
payment.press('Escape'); payment.press('KeyE'); payment.option(/home loan/i);
payment.pageAction('do','pay'); A.equal(payment.snapshot().loan,300); A.match(payment.el('world-toast').textContent,/Paid 1,000/);
payment.pageAction('do','pay'); A.equal(payment.snapshot().loan,0);
payment.press('Escape'); payment.press('KeyE'); payment.option(/plan a room addition/i); A.match(payment.el('phone-title').textContent,/Home/);
payment.press('Escape'); payment.press('KeyE'); payment.option(/do today/i);
A.match(payment.el('dialogue-text').textContent,/fossils/);
const duringDialogue=payment.snapshot().player;
payment.press('KeyW'); payment.advance(4); A.deepEqual(payment.snapshot().player,duringDialogue);
A.equal(payment.event('keydown',{code:'Enter'}),true); A.equal(payment.el('dialogue-box').hidden,true);
payment.press('KeyE'); payment.option(/all set/i); A.equal(payment.el('dialogue-box').hidden,true);

lender.advance(2); A.equal(lender.snapshot().homeLevel,2);
for(const tool of ['axe','shovel','rod','net']) {
 for(const image of [false,true]) {
  const artist=use(fixture(8,11,{selectedTool:tool}),{image}); const calls=artist.calls();
  artist.advance(2); A.ok(artist.calls()>calls); A.equal(artist.snapshot().selectedTool,tool);
 }
}
const shore=use(fixture(21,13,{selectedTool:'rod'}));
shore.press('Space'); A.match(shore.el('world-toast').textContent,/cast your line/);
const inland=use(fixture(16,11,{selectedTool:'rod'}));
inland.press('Space'); A.match(inland.el('world-toast').textContent,/water|river|shore/);

const pond=use(fixture(6,6.8,{selectedTool:'rod'})); pond.press('Space');
A.match(pond.el('world-toast').textContent,/cast your line/);
const repeatCatch=use(fixture(12.8,8.1,{selectedTool:'rod',notices:{...initial.notices,caught:true}}));
repeatCatch.press('Space'); repeatCatch.advance(59); repeatCatch.press('Space');
A.equal(repeatCatch.snapshot().inventory.fish,1); A.equal(repeatCatch.snapshot().miles,initial.miles);
const crowdedRod=use(fixture(12.8,8.1,{selectedTool:'rod',inventory:{apple:20,branch:0,shell:0}}));
crowdedRod.press('Space'); crowdedRod.advance(60); crowdedRod.press('Space');
A.equal(crowdedRod.snapshot().inventory.fish||0,0); A.equal(crowdedRod.snapshot().tools.rod,initial.tools.rod);
const crowdedNet=use(fixture(7.3,7.6,{selectedTool:'net',inventory:{apple:20,branch:0,shell:0}}));
crowdedNet.press('Space'); A.match(crowdedNet.el('world-toast').textContent,/full/);
A.equal(crowdedNet.snapshot().tools.net,initial.tools.net);
const crowdedFossil=use(fixture(10,5,{selectedTool:'shovel',inventory:{apple:20,branch:0,shell:0}}));
crowdedFossil.press('KeyE'); A.match(crowdedFossil.el('world-toast').textContent,/full/);
A.equal(crowdedFossil.snapshot().tools.shovel,initial.tools.shovel);
const crowdedRock=use(fixture(7,7,{selectedTool:'shovel',inventory:{apple:20,branch:0,shell:0}}));
crowdedRock.press('KeyE'); A.match(crowdedRock.el('world-toast').textContent,/full/);
A.equal(crowdedRock.snapshot().tappedRocks['rock-0'],undefined);
rock.advance(6); nearFossil.advance(2); cooldown.advance(2);
const noDrop=use(fixture(21,13),{random:.9}); noDrop.press('KeyE'); noDrop.advance(3);
A.equal(noDrop.snapshot().fruitDrops.length,3);
A.ok(noDrop.snapshot().fruitDrops.every(item=>item.item==='coconut'));

for(const [date,symbol] of [['2026-03-21T12:00:00Z','🌸'],['2026-07-10T12:00:00Z','☀️'],['2026-10-10T12:00:00Z','🍂'],['2026-12-06T12:00:00Z','❄️']]){
 const season=use(undefined,{date,ratio:0}); season.advance(3);
 A.equal(season.el('world').width,900);
 A.equal(season.el('clock').textContent,'9:12 AM'); season.advance(1,2_520_000); A.equal(season.el('clock').textContent,'12:00 PM');
 A.equal(season.season(),symbol);
}
const input=use(undefined);
const startInput=input.snapshot().player;
input.event('keydown',{code:'KeyD'}); input.advance(3); input.event('blur');
const afterBlur=input.snapshot().player; A.notDeepEqual(afterBlur,startInput); input.advance(4); A.deepEqual(input.snapshot().player,afterBlur);
input.event('keydown',{code:'Tab',repeat:true}); A.equal(input.el('screen-overlay').hidden,true);
input.click('dismiss-note'); A.equal(input.el('start-note').classList.contains('fade'),true);

const field=use(fixture(8,11));
const beforePad=field.snapshot().player;
const west=field.dpad('left');
west.fire('pointerdown',{pointerId:1}); A.ok(west.classList.contains('pressed'));
field.advance(4); west.fire('pointercancel',{pointerId:1});
const afterPad=field.snapshot().player; A.ok(afterPad.x<beforePad.x); A.ok(!west.classList.contains('pressed'));
field.advance(4); A.deepEqual(field.snapshot().player,afterPad);
field.phone('pockets'); west.fire('pointerdown',{pointerId:1}); field.advance(4);
west.fire('lostpointercapture',{pointerId:1}); A.deepEqual(field.snapshot().player,afterPad);
field.closePanel(); A.ok(field.el('screen-overlay').hidden);
field.event('keydown',{code:'KeyD',target:field.input()}); field.advance(4); A.deepEqual(field.snapshot().player,afterPad);
field.click('phone-button'); A.ok(!field.el('screen-overlay').hidden);
field.click('phone-button'); A.ok(field.el('screen-overlay').hidden);
field.click('talk-button');
const firstDonation=use(fixture(5.2,8.1,{inventory:{...initial.inventory,fossil:1}}));
firstDonation.press('KeyE'); firstDonation.option(/^Donate 1 fossil$/);
A.match(firstDonation.el('dialogue-text').textContent,/1 fossil in the collection/);
const otherDonation=use(fixture(5.2,8.1,{donatedFossils:1,inventory:{...initial.inventory,fossil:1}}));
otherDonation.press('KeyE'); otherDonation.option(/^Donate 1 fossil$/);
A.equal(otherDonation.snapshot().donatedFossils,2);
A.equal(otherDonation.snapshot().miles,initial.miles);
const branch=use(fixture(9,10.6)); branch.click('talk-button');
A.equal(branch.snapshot().inventory.branch,initial.inventory.branch+1);
A.ok(branch.snapshot().picked.includes('branch-0'));
const secondShell=use(fixture(6.8,14.2,{notices:{...initial.notices,shells:true}}));
secondShell.click('talk-button'); A.equal(secondShell.snapshot().miles,initial.miles);
const merchant=use(fixture(17.2,7.3,{inventory:{apple:20,branch:0,shell:0}}));
merchant.click('talk-button'); merchant.option(/buy medicine/i); A.match(merchant.el('world-toast').textContent,/full/);
A.equal(merchant.snapshot().bells,initial.bells); merchant.option(/never mind/i); A.equal(merchant.el('dialogue-box').hidden,true);
const services=use(fixture(12.8,7)); services.click('talk-button'); A.match(services.el('dialogue-text').textContent,/Resident Services/);
const door=use(fixture(8.1,10.5)); door.click('talk-button'); A.match(door.el('phone-title').textContent,/Home/);
const dryFire=use(fixture(21,13,{facing:'right',inventory:{...initial.inventory,campfire:1}}));
dryFire.phone('pockets'); dryFire.pageAction('place','campfire'); A.match(dryFire.el('world-toast').textContent,/clear patch/);
A.equal(dryFire.snapshot().inventory.campfire,1); A.deepEqual(dryFire.snapshot().furniture,[]);
const lowWood=use(fixture(8,11,{inventory:{apple:0,wood:0,branch:0,shell:0}}));
lowWood.phone('diy');
A.ok(lowWood.el('panel-content').querySelectorAll('[data-craft]').every(button=>button.disabled));

const hiddenSurface=use(); hiddenSurface.view(0);
A.equal(hiddenSurface.el('world').width,900);
hiddenSurface.view(1100); A.equal(hiddenSurface.el('world').width,1100);
const earlyEvening=use(undefined,{ratio:3});
earlyEvening.advance(1,(17*60-552)*15000); A.equal(earlyEvening.el('clock').textContent,'5:00 PM');
A.equal(earlyEvening.el('weather-label').textContent,'Clear skies'); A.equal(earlyEvening.el('world').width,1800);
const bridger=use(fixture(11.45+Math.sin((9.2-2.5)*.43)*3.05-1,9.2));
bridger.event('keydown',{code:'ArrowRight'}); bridger.advance(22); bridger.event('keyup',{code:'ArrowRight'});
A.ok(bridger.snapshot().player.x>13,'bridge permits crossing the river');
const bank=use(fixture(11.45+Math.sin((8.2-2.5)*.43)*3.05-.75,8.2));
const bankStart=bank.snapshot().player;
bank.event('keydown',{code:'ArrowRight'}); bank.advance(9); bank.event('keyup',{code:'ArrowRight'});
A.equal(bank.snapshot().player.x,bankStart.x,'the river without a bridge blocks movement');
const longSeller=use(fixture(17.2,8.45,{inventory:{...initial.inventory,campfire:1,shell:1},notices:{...initial.notices,sold:true}}));
longSeller.click('talk-button'); longSeller.option(/sell pocket/i);
A.equal(longSeller.snapshot().inventory.campfire,1);
A.equal(longSeller.snapshot().inventory.shell,0);
A.equal(longSeller.snapshot().miles,initial.miles);
const veteranBug=use(fixture(7.3,7.6,{selectedTool:'net',notices:{...initial.notices,caught:true}}));
veteranBug.click('use-tool'); A.equal(veteranBug.snapshot().inventory.butterfly,1);
A.equal(veteranBug.snapshot().miles,initial.miles);
const pointAlreadyHere=use(fixture(8,11)); const pointStart=pointAlreadyHere.snapshot().player;
pointAlreadyHere.el('world').fire('pointerdown',{button:0,clientX:450,clientY:331.5});
pointAlreadyHere.advance(3); A.deepEqual(pointAlreadyHere.snapshot().player,pointStart);

const once=use(fixture(8,11,{inventory:{apple:0,branch:5,wood:3,shell:0}}));
once.phone('diy');
const onlyCampfire=once.el('panel-content').querySelectorAll('[data-craft]').find(button=>button.dataset.craft==='campfire');
A.ok(onlyCampfire&&!onlyCampfire.disabled);
onlyCampfire.fire('click');
const crafted=once.snapshot();
onlyCampfire.fire('click'); // A delayed callback from the replaced recipe must not spend twice.
A.deepEqual(once.snapshot().inventory,crafted.inventory);
A.equal(once.snapshot().stats.crafted,crafted.stats.crafted);
once.press('Escape'); once.phone('pockets');
const onlyPlace=once.el('panel-content').querySelectorAll('[data-place]').find(button=>button.dataset.place==='campfire');
A.ok(onlyPlace&&!onlyPlace.disabled); onlyPlace.fire('click'); onlyPlace.fire('click');
A.equal(once.snapshot().furniture.length,1);

const finalPayment=use(fixture(8,11,{bells:300000,loan:100}));
finalPayment.phone('home');
const payAgain=finalPayment.el('panel-content').querySelectorAll('[data-do]').find(button=>button.dataset.do==='pay');
payAgain.fire('click'); payAgain.fire('click');
A.equal(finalPayment.snapshot().bells,299900);
A.match(finalPayment.el('world-toast').textContent,/Visit Tilly/);
const buildAgain=finalPayment.el('panel-content').querySelectorAll('[data-do]').find(button=>button.dataset.do==='upgrade');
buildAgain.fire('click');
const upgraded=finalPayment.snapshot();
buildAgain.fire('click');
A.equal(finalPayment.snapshot().homeLevel,2);
A.equal(finalPayment.snapshot().bells,upgraded.bells);
A.match(finalPayment.el('world-toast').textContent,/Pay off your current home loan/);


const twoTrees=use(fixture(6.5,3.6,{selectedTool:'axe'}));
twoTrees.click('use-tool');
A.equal(twoTrees.snapshot().choppedTrees['tree-2'],1);
A.equal(twoTrees.snapshot().choppedTrees['tree-1'],undefined);
const onceShaken=use(fixture(3,5,{shakenTrees:{'tree-0':1760000000100}}));
onceShaken.advance(2); onceShaken.click('talk-button');
A.equal(onceShaken.snapshot().fruitDrops.length,0);
onceShaken.advance(1,10_050);
onceShaken.click('talk-button');
A.equal(onceShaken.snapshot().fruitDrops.filter(d=>d.item==='apple').length,3);
const glittering=use(fixture(7,7,{tappedRocks:{'rock-0':1}}));
glittering.advance(2);
A.ok(glittering.painted.some(mark=>mark.text==='✦'&&mark.font==='13px sans-serif'));

for(const x of scenarios){
 const cov=x.coverage['game.ts'];for(const k of ['statementMap','fnMap','branchMap'])A.equal(JSON.stringify(cov[k]),JSON.stringify(i.lastFileCoverage()[k]));map.merge(x.coverage);
}
A.deepEqual(map.files(),['game.ts']);
A.equal(process.version,'v24.20.0'); const c=map.getCoverageSummary().data;
console.log(JSON.stringify({checkout:require('node:child_process').execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),scope:map.files(),lines:c.lines,branches:c.branches,scenarios:scenarios.length},null,2));

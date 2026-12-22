// Exercise the actual staff navigation and modal rendering with a lightweight DOM stub.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {permissionsFor} from '../../src/lib/policy.ts';

const source = fs.readFileSync(new URL('../../../restaurant-erp.html', import.meta.url),'utf8').split('<script>')[1].split('</script>')[0];
new vm.Script(source);
const elements = {};
const noop = () => {};
const handlers = {};
const document = {
  querySelector: key => elements[key] ??= {innerHTML:'', setAttribute:noop, focus:noop},
  body:{classList:{add:noop,remove:noop,contains:()=>true}}, documentElement:{setAttribute:noop},addEventListener:(event,fn)=>{handlers[event]=fn}
};
const ctx = {document,window:{addEventListener:noop,scrollTo:noop},location:{hash:''},setTimeout:noop,clearTimeout:noop};
vm.runInNewContext(source.slice(0,source.indexOf('/* ============ boot')) + `
  MODE='api'; S=baseData(); S.orders=[]; S.pending=[];
  LOGIN.staff=[{id:'b',name:'B',role:'worker'},{id:'a',name:'Owner',role:'manager'}];
  window.loginAs=function(role,permissions){
    PERMS=permissions;STAFF={id:'a',name:'Staff',role:role};ME='a';CAN_ADMIN=perm('config.write');route();
  };
  window.staffList=function(){
    api=function(){return Promise.resolve({staff:[STAFF,{id:'b',name:'B',role:'worker',active:true}]})};
    A['staff-load']();
  };
  window.printed=MENU;window.bounds=reportBounds;window.report=reportHTML;window.csv=()=>reportDownload.text;
  window.kot=kotHTML;window.ticket=ticketHTML;window.stock=stockPanel;
  window.clickFree=function(){A['table-free']({dataset:{id:'A1'}})};
})();`,ctx);
const printed=JSON.parse(fs.readFileSync(new URL('../../prisma/menu.json',import.meta.url),'utf8'));
assert.equal(printed.length,31);
assert.equal(new Set(printed.map(m=>m.name)).size,31);
assert(printed.every(m=>!m.avail && m.price===0));
assert.deepEqual(JSON.parse(JSON.stringify(ctx.window.printed)),printed);
function tap(act,data={}) {
  handlers.click({target:{closest:()=>({dataset:{act,...data}})}});
}
function key(key) {handlers.keydown({key,preventDefault:noop});}
function checkSlots(total,filled) {
  const view=elements['#view'].innerHTML;
  assert.equal((view.match(/<i class="[f]?"><\/i>/g)||[]).length,total);
  assert.equal((view.match(/<i class="f"><\/i>/g)||[]).length,filled);
}
tap('login-pick',{id:'b'});
checkSlots(4,0);
for (const k of '012345') tap('login-key',{k});
checkSlots(4,4);
tap('login-key',{k:'⌫'});
checkSlots(4,3);
tap('login-pick',{id:'a'});
checkSlots(4,0);
for (const k of '987654') key(k);
checkSlots(4,4);
key('Backspace');
checkSlots(4,3);
assert.match(elements['#view'].innerHTML,/4-digit PIN/);
console.log('Four-digit keypad and keyboard passed');
function enter(role,hash) {
  ctx.location.hash=hash;
  ctx.window.loginAs(role,permissionsFor(role));
  return elements['#nav'].innerHTML;
}
for(const hash of ['#collection','#reports','#setup','#dashboard','#pos']){
  const nav=enter('worker',hash);
  assert.deepEqual([...nav.matchAll(/href="#(\w+)"/g)].map(m=>m[1]),['waiter','kitchen','tables']);
  assert.match(elements['#view'].innerHTML,/New order/);
  assert.match(elements['#view-actions'].innerHTML,/Log out/);
}
enter('worker','#tables');
ctx.window.clickFree();
assert.equal(ctx.location.hash,'#waiter');
enter('worker','#kitchen');
assert.match(elements['#view'].innerHTML,/Preparing/);
assert.match(enter('manager','#setup'),/#reports/);
assert.match(elements['#view'].innerHTML,/Manage staff/);
assert.match(elements['#view'].innerHTML,/data-act="shop-edit"/);
assert.match(elements['#view'].innerHTML,/data-act="item-new"/);
assert.match(elements['#view'].innerHTML,/aria-label="Edit Chicken Biriyani"/);
assert.match(elements['#view'].innerHTML,/Needs price/);
assert.match(elements['#view'].innerHTML,/Filter by category/);
handlers.input({target:{closest:()=>({dataset:{in:'item-query'},value:'chicken biriyani'})}});
assert.match(elements['#item-list'].innerHTML,/Chicken Biriyani/);
assert.doesNotMatch(elements['#item-list'].innerHTML,/Kuboos/);
enter('kitchen','#setup');
assert.doesNotMatch(elements['#view'].innerHTML,/data-act="shop-edit"/);
assert.doesNotMatch(elements['#view'].innerHTML,/data-act="item-(new|edit)"/);
assert.doesNotMatch(elements['#view'].innerHTML,/data-ch="menu-avail"/);
enter('kitchen','#kitchen');
assert.match(elements['#view-actions'].innerHTML,/Item availability/);
document.querySelector('#stock-search').value='chicken biriyani';
ctx.window.stock();
assert.match(elements['#stock-list'].innerHTML,/Needs price/);
assert.doesNotMatch(elements['#stock-list'].innerHTML,/Kuboos/);
const bottled={mid:'m146',name:'Mineral Water',qty:2,serveDirect:true,kot:1};
const ticket={no:1,kotNo:2,type:'take',createdAt:Date.now(),ks:'new',items:[bottled,{name:'Soup',qty:1,kot:1}]};
assert.doesNotMatch(ctx.window.ticket(ticket),/Mineral Water/);
assert.match(ctx.window.ticket(ticket),/data-i="1"/);
assert.match(ctx.window.kot(ticket),/Soup/);
assert.doesNotMatch(ctx.window.kot(ticket),/Mineral Water/);
assert.equal(ctx.window.kot({...ticket,items:[bottled]}),'');
console.log('Kitchen availability, direct service and printed ticket checks passed');
enter('manager','#setup');
ctx.window.staffList();
await Promise.resolve();
const panel=elements['#modal-root'].innerHTML;
assert.match(panel,/value="worker" selected/);
assert.match(panel,/Owner \/ Admin/);
assert.match(panel,/Change role/);
console.log('Worker navigation and Owner/Admin staff panel passed');

const {bounds,report,csv}=ctx.window;
const today='2026-12-22';
assert.equal(bounds('day',today,null,today).compareFrom,'2026-12-21');
assert.equal(bounds('month','2024-02-01',null,today).to,'2024-02-29');
assert.equal(bounds('month','2026-12-01',null,today).compareTo,'2026-11-22');
assert.equal(bounds('year','2026-01-01',null,today).compareTo,'2025-12-22');
assert.equal(bounds('custom','2025-12-31','2026-01-02',today).compareFrom,'2025-12-28');
assert.equal(bounds('custom',today,'2026-01-01',today),null);
const annual=bounds('year','2024-01-01',null,today);
const day={k:'2024-02-29',bills:2,gross:200,disc:20,tax:9,net:189,cash:90,card:0,upi:99};
assert.match(report({days:[day],items:[{name:'Tea',cat:'Drinks',qty:2,rev:200}],previous:0},annual,'year'),/Tea/);
assert.equal(csv().split('\r\n').length,14);
assert.match(csv(),/2024-02-01,2024-02-29,2,200,20,9,189/);
assert.match(csv(),/Total,,2,200,20,9,189,95,90,0,99$/);
console.log('Report calendar ranges, annual grouping and CSV passed');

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
  window.clickFree=function(){A['table-free']({dataset:{id:'A1'}})};
})();`,ctx);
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
ctx.window.staffList();
await Promise.resolve();
const panel=elements['#modal-root'].innerHTML;
assert.match(panel,/value="worker" selected/);
assert.match(panel,/Owner \/ Admin/);
assert.match(panel,/Change role/);
console.log('Worker navigation and Owner/Admin staff panel passed');

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {readDraft} from '../../src/app/t/[token]/draft.ts';

const html = fs.readFileSync(new URL('../../../restaurant-erp.html',import.meta.url),'utf8');
const code = html.slice(html.indexOf('var settling='),html.indexOf('function cancelOrder('));
const draft = {mid:'m101',size:'Half',qty:2,note:'less spicy'};
const menu = new Map([['m101',{avail:true,sizes:[{n:'Half'}]}]]);
const reload = (lines,expires=Date.now()+60000) => readDraft(JSON.stringify({lines,expires}), menu);
assert.deepEqual(reload([draft]).lines,[draft]);
assert.deepEqual(reload([draft],1).lines,[]);
assert.deepEqual(readDraft('{',menu).lines,[]);
assert.deepEqual(reload([draft,{...draft,size:'Small'},null,{...draft,qty:-1}]).lines,[draft]);
menu.get('m101').avail=false;
assert.deepEqual(reload([draft]).lines,[]);

for (const scenario of ['network','stale','success','malformed','changed','full-storage']) {
  const o={id:'a',no:1,kotNo:2,total:882,status:'running'};
  const btn={dataset:{no:'1',kot:'2',total:scenario==='changed'?'840':'882'},isConnected:true};
  let writes=0, prints=0, successes=0;
  const ctx={MODE:scenario==='full-storage'?'local':'api',S:{audit:[]},KEY:'test',audit(){},
    localStorage:{setItem(){throw Error('storage full')}},perm:()=>true,canAct:()=>true,orderByNo:()=>o,
    $:()=>null,ui:{settleMethod:'Cash'},who:()=>'',fm:String,billNo:String,
    api:async()=>{writes++;if(['network','stale'].includes(scenario))throw {code:scenario};
      if(scenario==='malformed')return {};
      return {order:{...o,method:'Cash',status:'paid',paidAt:123}};},
    applyServerOrder:Object.assign,apiFail(){},poll(){},closeModal(){},render(){},
    toast:m=>{if(m.includes(' settled:'))successes++},receiptHTML:()=>'',doPrint:()=>prints++};
  vm.runInNewContext(code,ctx);
  const pending=ctx.settleOrder(btn);
  assert.equal(prints,0);
  if(scenario==='success')await ctx.settleOrder(btn);
  await pending;
  assert.equal(writes,['changed','full-storage'].includes(scenario)?0:1);
  assert.equal(prints,Number(scenario==='success'));
  assert.equal(successes,prints);
  assert.equal(o.status,prints?'paid':'running');
}
console.log('Cart restoration and checkout regression checks passed');

// End-to-end API test for CREV KITCHEN (run against a TEST database only).
// Usage: BASE=http://localhost:4180 OWNER_PIN=xxxx node scripts/verify/api-smoke.mjs
import 'dotenv/config';
import pg from 'pg';

const BASE = process.env.BASE || 'http://localhost:4180';
const PIN = process.env.OWNER_PIN;
let pass = 0, fail = 0;
const ok = (c, m, extra = '') => { if (c) { pass++; console.log('PASS', m); } else { fail++; console.log('FAIL', m, extra); } };

function client() {
  let cookie = '';
  return async (method, path, body) => {
    const r = await fetch(BASE + path, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}), origin: BASE }, body: body ? JSON.stringify(body) : undefined, redirect: 'manual' });
    const sc = r.headers.get('set-cookie'); if (sc && sc.startsWith('ck_session=')) cookie = sc.split(';')[0];
    let j = {}; try { j = await r.json(); } catch {}
    return { s: r.status, j };
  };
}

const owner = client(), waiter = client(), kitchen = client(), cashier = client(), anon = client();
const staffList = (await anon('GET', '/api/auth/staff')).j.staff;
const ownerId = staffList.find((x) => x.role === 'manager').id;

ok((await anon('GET', '/api/state')).s === 401, 'state requires login');
ok((await owner('POST', '/api/auth/login', { staffId: ownerId, pin: '0000' === PIN ? '1111' : '0000' })).s === 401, 'wrong PIN refused');
ok((await owner('POST', '/api/auth/login', { staffId: ownerId, pin: PIN })).s === 200, 'owner login');

for (const pin of ['123', '12345', '123456', '1a23']) {
  ok((await anon('POST','/api/auth/login',{staffId:ownerId,pin})).s===400,'invalid PIN rejected at login');
  ok((await owner('POST','/api/staff',{name:'Invalid',role:'worker',pin})).s===400,'invalid PIN rejected at creation');
  ok((await owner('PATCH','/api/staff/'+ownerId,{pin})).s===400,'invalid PIN rejected on reset');
}

// staff accounts
const mk = async (name, role, pin) => (await owner('POST', '/api/staff', { name, role, pin })).j.staff;
const w = await mk('Test Waiter', 'waiter', '4321'), k = await mk('Test Kitchen', 'kitchen', '5432'), c = await mk('Test Cashier', 'cashier', '6543');
ok(w && k && c, 'manager creates staff');
ok((await waiter('POST', '/api/auth/login', { staffId: w.id, pin: '4321' })).s === 200, 'waiter login');
ok((await kitchen('POST', '/api/auth/login', { staffId: k.id, pin: '5432' })).s === 200, 'kitchen login');
ok((await cashier('POST', '/api/auth/login', { staffId: c.id, pin: '6543' })).s === 200, 'cashier login');
ok((await waiter('POST', '/api/staff', { name: 'x', role: 'manager', pin: '1111' })).s === 403, 'waiter cannot create staff');

// Only a fresh disposable test shop gets these synthetic prices.
const printed = (await owner('GET','/api/state?since=0')).j.config.menu;
if (printed.length !== 31 || printed.some(m => m.avail || m.price !== 0)) throw Error('Expected a fresh test shop with 31 unpriced items');
ok(new Set(printed.map(m=>m.cat)).size===8 && printed.filter(m=>m.photo).length===6, 'printed menu categories and retained photos');
ok((await kitchen('POST','/api/menu/m1001/avail',{avail:true})).s===409,'stock toggle cannot enable an unpriced dish');
ok((await waiter('POST','/api/orders',{type:'take',customer:'Test',items:[{mid:'m1001',qty:1}]})).s===409,'cannot order a pending price');
const juiceSizes=[{n:'Small',p:140},{n:'Medium',p:180},{n:'Large',p:220}];
const prices={m103:220,m110:160,m1001:220,m1006:120,m128:150,m1022:160,m1016:220,m1011:140,m138:140,m1026:30,m1027:30};
for(const m of printed.filter(m=>prices[m.id])){
  const sizes=m.id==='m103'?[{n:'Quarter',p:220},{n:'Half',p:420},{n:'Full',p:820}]:['m1011','m138'].includes(m.id)?juiceSizes:[];
  const saved=await owner('PUT','/api/menu',{...m,photo:undefined,price:prices[m.id],avail:true,sizes,serveDirect:m.id==='m1027'});
  if(saved.s!==200) throw Error('Test item setup failed: '+m.id);
}
// waiter order
let r = await waiter('POST', '/api/orders', { type: 'dine', tableId: 'A1', items: [{ mid: 'm1001', qty: 1, note: 'less spicy' }, { mid: 'm1006', qty: 2 }] });
ok(r.s === 201 && r.j.order.no >= 1 && r.j.order.total === 460 + 23, 'waiter places order, server prices (₹483)', JSON.stringify(r.j).slice(0, 200));
const o1 = r.j.order;
const kitchenView = (await kitchen('GET', '/api/state?since=0')).j;
ok(kitchenView.orders.some(o => o.id === o1.id && o.ks === 'new'), 'kitchen sees waiter ticket');
if (process.env.SHOP_LOCAL === '1') ok(kitchenView.shopLocal === true, 'local server indicator');
ok((await waiter('POST', '/api/orders', { type: 'dine', tableId: 'A1', items: [{ mid: 'm128', qty: 1 }] })).s === 409, 'second open bill on same table refused');
ok((await waiter('POST', '/api/orders', { type: 'take', customer: 'X', items: [{ mid: 'm128', qty: 1 }], discType: 'pct', discVal: 10 })).s === 403, 'waiter cannot give discount');
ok((await waiter('POST', '/api/orders', { type: 'dine', tableId: 'A2', items: [{ mid: 'm1002', qty: 1 }] })).s === 409, 'sold-out dish refused');
ok((await waiter('POST', '/api/orders', { type: 'dine', tableId: 'A2', items: [{ mid: 'm128', qty: 0 }] })).s === 400, 'invalid qty refused (zod)');

// kitchen flow + permissions
ok((await waiter('PATCH', '/api/orders/' + o1.id, { op: 'ks', ks: 'preparing' })).s === 403, 'waiter cannot start preparing');
ok((await kitchen('PATCH', '/api/orders/' + o1.id, { op: 'done', index: 0, done: true })).s === 200, 'kitchen ticks a dish');
ok((await kitchen('PATCH', '/api/orders/' + o1.id, { op: 'ks', ks: 'preparing' })).s === 200, 'kitchen → preparing');
ok((await kitchen('PATCH', '/api/orders/' + o1.id, { op: 'ks', ks: 'preparing' })).s === 409, 'stale bump refused');
ok((await kitchen('PATCH', '/api/orders/' + o1.id, { op: 'ks', ks: 'ready' })).s === 200, 'kitchen → ready');
ok((await waiter('PATCH', '/api/orders/' + o1.id, { op: 'ks', ks: 'served' })).s === 200, 'waiter marks served');
ok((await waiter('PATCH', '/api/orders/' + o1.id, { op: 'settle', expectedTotal: o1.total, expectedKot: o1.kotNo, method: 'Cash' })).s === 403, 'waiter cannot settle');
ok((await kitchen('PATCH', '/api/orders/' + o1.id, { op: 'cancel' })).s === 403, 'kitchen cannot cancel');

// add items
r = await waiter('POST', '/api/orders/' + o1.id + '/items', { items: [{ mid: 'm1026', qty: 1 }] });
ok(r.s === 200 && r.j.order.ks === 'new' && r.j.order.total === 490 + 25 && r.j.order.kotNo > o1.kotNo, 'add items → new KOT, total ₹515');

// customer QR flow
const db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect();
const tok = (await db.query(`select token from "DiningTable" where id='A1'`)).rows[0].token;
const tok3 = (await db.query(`select token from "DiningTable" where id='A3'`)).rows[0].token;
ok((await anon('GET', '/api/public/table/' + tok)).j.table?.name === 'A1', 'customer opens table menu');
ok((await anon('GET', '/api/public/table/notavalidtoken1')).s === 404, 'bad QR token refused');
r = await anon('POST', '/api/public/order', { token: tok, items: [{ mid: 'm1016', qty: 2, note: 'warm' }], name: 'Riya' });
ok(r.s === 201 && r.j.status === 'pending', 'customer order is pending', JSON.stringify(r.j));
const ref1 = r.j.ref;
ok((await anon('POST', '/api/public/order', { token: tok, items: [{ mid: 'm1016', qty: 1 }] })).s === 429, 'table flood limited');
ok((await anon('POST', '/api/orders/' + ref1 + '/review', { decision: 'accept' })).s === 401, 'customer cannot accept own order');
let st = (await waiter('GET', '/api/state?since=0')).j;
ok(st.pending.some((p) => p.id === ref1), 'staff sees pending QR order');
const reviews = await Promise.all([waiter, cashier].map(send => send('POST', '/api/orders/' + ref1 + '/review', { decision: 'accept' })));
ok(reviews.filter(x => x.s === 200).length === 1 && reviews.some(x => x.s === 409), 'simultaneous QR acceptance merges once');
r = reviews.find(x => x.s === 200);
ok(r.s === 200 && r.j.order.id === o1.id && r.j.order.items.length === 4, 'accept merges into table A1 open bill');
ok((await waiter('POST', '/api/orders/' + ref1 + '/review', { decision: 'accept' })).s === 409, 'double accept refused');
let ps = (await anon('GET', `/api/public/orders?token=${tok}&ids=${ref1}`)).j.orders[0];
ok(ps && ps.merged && ps.status === 'running', 'customer sees status of merged order');
ok((await anon('GET', `/api/public/orders?token=${tok3}&ids=${ref1}`)).j.orders.length === 0, 'other table cannot read this order');
r = await anon('POST', '/api/public/order', { token: tok3, items: [{ mid: 'm128', qty: 1 }] });
const ref3 = r.j.ref;
r = await cashier('POST', '/api/orders/' + ref3 + '/review', { decision: 'accept' });
ok(r.s === 200 && r.j.order.no && r.j.order.tableId === 'A3', 'accept opens new bill for empty table');

// concurrency: 8 parallel takeaway orders get unique bill numbers
const res = await Promise.all(Array.from({ length: 8 }, (_, i) => cashier('POST', '/api/orders', { type: 'take', customer: 'C' + i, items: [{ mid: 'm138', size: 'Small', qty: 1 }] })));
const nos = res.map((x) => x.j.order?.no);
ok(res.every((x) => x.s === 201) && new Set(nos).size === 8, 'parallel orders → unique bill numbers', nos.join(','));
// concurrency: two waiters seat the same free table at once
const race = await Promise.all([waiter('POST', '/api/orders', { type: 'dine', tableId: 'B4', items: [{ mid: 'm128', qty: 1 }] }), cashier('POST', '/api/orders', { type: 'dine', tableId: 'B4', items: [{ mid: 'm1022', qty: 1 }] })]);
ok(race.filter((x) => x.s === 201).length === 1 && race.some((x) => x.s === 409), 'same table race → only one bill', race.map((x) => x.s).join(','));

// A modal opened before the additions must not settle the newer amount.
const billUrl = '/api/orders/' + o1.id;
ok((await cashier('PATCH', billUrl, { op: 'settle', expectedTotal: o1.total, expectedKot: o1.kotNo, method: 'Cash' })).s === 409, 'stale amount refused');
const additions = await Promise.all([cashier, waiter].map(send => send('POST', billUrl + '/items', { items: [{ mid: 'm1026', qty: 1 }] })));
const current = additions.map(a => a.j.order).sort((a,b) => b.kotNo - a.kotNo)[0];
ok(additions.every(a => a.s === 200) && current.items.length === 6 && current.sub === current.items.reduce((sum, line) => sum + line.price * line.qty, 0), 'concurrent additions retain both lines and totals');
const reviewed = { expectedTotal: current.total, expectedKot: current.kotNo };
// settle + double settle
const settlements = await Promise.all(['UPI','Cash'].map(method => cashier('PATCH', billUrl, { op: 'settle', ...reviewed, method })));
ok(settlements.filter(x => x.s === 200).length === 1 && settlements.some(x => x.s === 409), 'simultaneous payments record one method');
ok((await waiter('POST', billUrl + '/items', { items: [{ mid: 'm1026', qty: 1 }] })).s === 409, 'cannot change a paid bill');
ok((await cashier('PATCH', '/api/orders/' + o1.id, { op: 'settle', ...reviewed, method: 'UPI' })).s === 409, 'double settle refused');
ok((await owner('PATCH', '/api/orders/' + o1.id, { op: 'cancel' })).s === 409, 'paid bill cannot be cancelled');

// integrity in DB
const bad = (await db.query(`select o.no from "Order" o join (select "orderId", sum(price*qty) s from "OrderItem" group by "orderId") i on i."orderId"=o.id where o.status in ('running','paid','cancelled') and (i.s<>o.sub or o.tax<>round((o.sub-o.disc)*o."gstBp"/10000.0) or o.total<>o.sub-o.disc+o.tax)`)).rows;
ok(bad.length === 0, 'DB integrity: every bill subtotal/tax/total correct', JSON.stringify(bad));
const dup = (await db.query(`select no from "Order" where no is not null group by no having count(*)>1`)).rows;
ok(dup.length === 0, 'DB integrity: bill numbers unique');
const audits = (await db.query(`select count(*)::int n from "AuditLog"`)).rows[0].n;
ok(audits > 10, 'audit trail written (' + audits + ' rows)');

// sizes
ok((await cashier('POST', '/api/orders', { type: 'take', customer: 'S', items: [{ mid: 'm1011', qty: 1 }] })).s === 400, 'sized dish without size refused');
ok((await cashier('POST', '/api/orders', { type: 'take', customer: 'S', items: [{ mid: 'm128', size: 'Large', qty: 1 }] })).s === 400, 'size on a one-price dish refused');
r = await cashier('POST', '/api/orders', { type: 'take', customer: 'Size test', items: [{ mid: 'm1011', size: 'Large', qty: 2 }, { mid: 'm1011', size: 'Small', qty: 1 }] });
ok(r.s === 201 && r.j.order.sub === 220 * 2 + 140 && r.j.order.items[0].size === 'Large', 'Pineapple Juice Large ×2 + Small priced from sizes (₹580)', JSON.stringify(r.j).slice(0, 160));
let menuNow = (await owner('GET', '/api/state?since=0')).j.config.menu;
ok(menuNow.length === 31 && menuNow.find((m) => m.id === 'm103').sizes[0].n === 'Quarter' && menuNow.find((m) => m.id === 'm1011').sizes.length === 3 && menuNow.find((m) => m.id === 'm128').photo === '/dishes/m128.jpg', 'menu carries sizes and demo photos');
const cfg = { settings: { name: 'CREV KITCHEN', address: '', phone: '', gstin: '', gstRate: 5, currency: '₹', requireApproval: true }, menu: menuNow.filter(m=>m.price>0).map((m) => ({ id: m.id, name: m.name, price: m.price, cat: m.cat, veg: m.veg, sizes: m.sizes.length ? m.sizes : null })) };
cfg.menu.find((m) => m.id === 'm110').sizes = [{ n: 'Half', p: 260 }, { n: 'Full', p: 480 }];
ok((await waiter('PUT', '/api/config', cfg)).s === 403, 'waiter cannot change sizes');
ok((await owner('PUT', '/api/config', cfg)).s === 200, 'owner sets Half/Full on Normal Alfaham');
menuNow = (await owner('GET', '/api/state?since=0')).j.config.menu;
ok(JSON.stringify(menuNow.find((m) => m.id === 'm110').sizes) === '[{"n":"Half","p":260},{"n":"Full","p":480}]' && menuNow.find((m) => m.id === 'm110').price === 260, 'sizes saved, price = smallest size');
const badCfg = cfg.menu.map((m) => (m.id === 'm110' ? { ...m, sizes: [{ n: 'Full', p: 1 }, { n: 'Full', p: 2 }] } : m));
ok((await owner('PUT', '/api/config', { ...cfg, menu: badCfg })).s === 400, 'duplicate size names refused');
const mixCfg = cfg.menu.map((m) => (m.id === 'm110' ? { ...m, sizes: [{ n: 'Half', p: 200 }, { n: 'Large', p: 300 }] } : m));
ok((await owner('PUT', '/api/config', { ...cfg, menu: mixCfg })).s === 400, 'mixing Quarter/Half/Full with Small/Medium/Large refused');

// takeaway from the public menu link
ok((await anon('GET', '/api/public/menu')).j.menu?.length === 31, 'public menu loads (31 dishes)');
ok((await anon('POST', '/api/public/takeaway', { items: [{ mid: 'm128', qty: 1 }], name: 'Asha', phone: '12345' })).s === 400, 'takeaway needs a valid mobile');
r = await anon('POST', '/api/public/takeaway', { items: [{ mid: 'm103', size: 'Half', qty: 1, note: 'spicy' }, { mid: 'm128', qty: 2 }], name: 'Asha', phone: '+91 98765 43210' });
ok(r.s === 201 && r.j.status === 'pending' && r.j.key, 'takeaway order is pending with a private key', JSON.stringify(r.j));
const tk = r.j;
ok((await anon('GET', `/api/public/takeaway?o=${tk.ref}.${'x'.repeat(24)}`)).j.orders.length === 0, 'wrong key cannot read the order');
let ts = (await anon('GET', `/api/public/takeaway?o=${tk.ref}.${tk.key}`)).j.orders[0];
ok(ts && ts.status === 'pending' && ts.items[0].includes('(Half)'), 'customer sees own takeaway status with size');
st = (await cashier('GET', '/api/state?since=0')).j;
const pend = st.pending.find((p) => p.id === tk.ref);
ok(pend && pend.type === 'take' && pend.phone === '9876543210' && pend.customer === 'Asha', 'staff sees takeaway with name and phone');
ok((await kitchen('POST', '/api/orders/' + tk.ref + '/review', { decision: 'accept' })).s === 403, 'kitchen cannot accept customer orders');
r = await cashier('POST', '/api/orders/' + tk.ref + '/review', { decision: 'accept' });
ok(r.s === 200 && r.j.order.type === 'take' && r.j.order.no && !r.j.order.tableId && r.j.order.total === 420 + 300 + 36, 'accept → takeaway bill with bill number', JSON.stringify(r.j).slice(0, 200));
ts = (await anon('GET', `/api/public/takeaway?o=${tk.ref}.${tk.key}`)).j.orders[0];
ok(ts.status === 'running' && ts.bill === r.j.order.no, 'customer sees confirmed with order number');
ok(!JSON.stringify(st).includes('pickKey'), 'private key hash never sent to staff screens');

// photos
const jpg = 'data:image/jpeg;base64,' + Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xd9]).toString('base64');
ok((await waiter('POST', '/api/menu/m1022/photo', { data: jpg })).s === 403, 'waiter cannot change photos');
ok((await owner('POST', '/api/menu/m1022/photo', { data: 'data:image/jpeg;base64,' + Buffer.from('<svg onload=alert(1)>').toString('base64') })).s === 400, 'fake image refused');
ok((await owner('POST', '/api/menu/m1022/photo', { data: 'data:image/svg+xml;base64,AAAA' })).s === 400, 'SVG refused');
r = await owner('POST', '/api/menu/m1022/photo', { data: jpg });
ok(r.s === 200 && /^\/api\/photo\/m1022\?v=\d+$/.test(r.j.photo), 'owner uploads a photo');
const ph = await fetch(BASE + r.j.photo);
ok(ph.status === 200 && ph.headers.get('content-type') === 'image/jpeg' && ph.headers.get('x-content-type-options') === 'nosniff', 'photo served as image/jpeg with nosniff');
ok((await owner('DELETE', '/api/menu/m1022/photo')).s === 200 && (await fetch(BASE + '/api/photo/m1022')).status === 404, 'photo removed');

// Worker permissions, table service and role changes on a disposable database.
const worker = client();
const general = await mk('Shift Worker', 'worker', '5872');
ok(general?.role === 'worker', 'owner creates worker');
const workerLogin = () => worker('POST', '/api/auth/login', {staffId: general.id, pin:'5872'});
const login = await workerLogin();
ok(login.s === 200 && login.j.permissions.includes('order.kitchen') && !login.j.permissions.includes('order.settle'), 'worker login has operational permissions');
const wf = '/api/staff/' + general.id;
for (const [verb,path,body] of [
  ['GET','/api/export'], ['GET','/api/staff'], ['PATCH',wf,{role:'manager'}],
  ['POST','/api/staff',{name:'Another',role:'manager',pin:'4567'}],
  ['PUT','/api/config',{}], ['DELETE','/api/orders',{}],
  ['POST','/api/menu/m1022/avail',{avail:false}]
]) ok((await worker(verb,path,body)).s === 403, 'worker blocked from '+verb+' '+path);
const dine = {type:'dine',tableId:'B2',items:[{mid:'m128',qty:1}]};
ok((await worker('POST','/api/orders',{...dine,discVal:5})).s === 403,'worker cannot discount');
const created = await worker('POST','/api/orders',dine);
ok(created.s===201 && created.j.order.tableId==='B2','worker opens table order');
const url = '/api/orders/'+created.j.order.id;
const added = await worker('POST',url+'/items',{items:dine.items});
ok(added.s===200 && added.j.order.items.length===2,'worker adds items to table');
const pay = {op:'settle',method:'Cash',expectedTotal:added.j.order.total,expectedKot:added.j.order.kotNo};
ok((await worker('PATCH',url,pay)).s===403,'worker cannot collect payment');
ok((await worker('PATCH',url,{op:'cancel'})).s===403,'worker cannot cancel bill');
ok((await worker('PATCH',url,{op:'ks',ks:'preparing'})).s===200,'worker starts cooking');
ok((await worker('PATCH',url,{op:'done',index:0,done:true})).s===200,'worker ticks item');
ok((await cashier('PATCH',url,pay)).s===200,'cashier can settle worker order');
const board = (await worker('GET','/api/state?audit=1')).j;
const ticket = board.orders.find(x => x.id===created.j.order.id);
ok(board.replaceOrders && !board.audit && ticket?.status==='paid' && !('total' in ticket) && !('method' in ticket),'worker board excludes financial history and audit');
for(const ks of ['ready','served']){
  const result = await worker('PATCH',url,{op:'ks',ks});
  ok(result.s===200 && !('method' in result.j.order),'worker marks prepaid ticket '+ks);
}
ok(!(await worker('GET','/api/state?since=1')).j.orders.some(o=>o.id===ticket.id),'closed bill removed from worker view');
ok((await owner('PATCH','/api/staff/'+ownerId,{role:'worker'})).s===409,'last owner cannot be demoted');
ok((await owner('PATCH','/api/staff/'+ownerId,{active:false})).s===409,'last owner cannot be disabled');
ok((await owner('PATCH',wf,{role:'manager'})).s===200,'owner grants admin access');
ok((await worker('GET','/api/state')).s===401,'promotion revokes existing session');
ok((await workerLogin()).s===200 && (await worker('GET','/api/staff')).s===200,'new admin can manage staff after login');
ok((await owner('PATCH',wf,{role:'worker'})).s===200 && (await worker('GET','/api/staff')).s===401,'demotion revokes admin session');
ok((await workerLogin()).s===200 && (await worker('GET','/api/staff')).s===403,'demoted worker has restricted access');

// Direct-service lines are billed but never require preparation.
const water=[{mid:'m1027',qty:2}];
const waterOrder=await waiter('POST','/api/orders',{type:'take',customer:'Direct',items:water});
const direct=waterOrder.j.order;
ok(direct?.ks==='served' && direct.status==='running' && direct.sub===60 && direct.items[0].done && direct.items[0].serveDirect,'water served immediately, bill stays open');
const mixed=(await waiter('POST','/api/orders',{type:'dine',tableId:'G1',items:[...water,{mid:'m128',qty:1}]})).j.order;
const mixPath='/api/orders/'+mixed.id;
ok(mixed.ks==='new' && mixed.items[0].done && !mixed.items[1].done && mixed.sub>60,'mixed order includes both lines on bill');
ok((await kitchen('PATCH',mixPath,{op:'done',index:0,done:false})).s===400,'cannot send water back to prep');
ok((await kitchen('PATCH',mixPath,{op:'done',index:1,done:true})).s===200,'kitchen ticks original index');
await kitchen('PATCH',mixPath,{op:'ks',ks:'preparing'});
ok((await waiter('POST',mixPath+'/items',{items:water})).j.order.ks==='preparing','water addition preserves kitchen progress');
const gToken=(await db.query(`SELECT token FROM "DiningTable" WHERE id='G1'`)).rows[0].token;
const qrWater=await anon('POST','/api/public/order',{token:gToken,items:water});
const reviewWater='/api/orders/'+qrWater.j.ref+'/review';
const waterStock='/api/menu/m1027/avail';
ok((await kitchen('POST',waterStock,{avail:false})).s===200,'kitchen marks sold out');
ok((await anon('GET','/api/public/menu')).j.menu.find(m=>m.id==='m1027').avail===false,'sold out on customer menu');
ok((await waiter('POST','/api/orders',{type:'take',customer:'Sold',items:water})).s===409,'sold out blocks staff order');
ok((await waiter('POST',reviewWater,{decision:'accept'})).s===409,'sold out blocks pending QR acceptance');
ok((await kitchen('POST',waterStock,{avail:true})).s===200,'kitchen restores availability');
const mergedWater=await waiter('POST',reviewWater,{decision:'accept'});
ok(mergedWater.j.order?.ks==='preparing' && mergedWater.j.order.items.at(-1).serveDirect,'QR water preserves mixed ticket state');
cfg.menu.find(m=>m.id==='m1027').serveDirect=false;
ok((await kitchen('PUT','/api/config',cfg)).s===403,'kitchen cannot change preparation rules');
ok((await owner('PUT','/api/config',cfg)).s===200,'owner can change preparation rules');
const changed=await waiter('POST','/api/orders',{type:'take',customer:'Changed',items:water});
ok(changed.j.order?.ks==='new' && (await owner('GET','/api/state?since=0')).j.orders.find(o=>o.id===direct.id).items[0].serveDirect,'only future orders change');
cfg.menu.find(m=>m.id==='m1027').serveDirect=true;
await owner('PUT','/api/config',cfg);

// The editor saves a single dish, including stock and photo, in one transaction.
const dish={name:'Cold Brew',price:90,cat:'Tea & Drinks',veg:true,avail:false,serveDirect:true,photo:jpg,sizes:[{n:'Small',p:80},{n:'Large',p:110}]};
ok((await kitchen('PUT','/api/menu',dish)).s===403 && (await worker('PUT','/api/menu',dish)).s===403,'only managers can edit the menu');
ok((await owner('PUT','/api/menu',{...dish,name:'x'.repeat(61)})).s===400,'menu name length enforced');
const newDish=(await owner('PUT','/api/menu',dish)).j.item;
ok(newDish?.price===80 && newDish.serveDirect && !newDish.avail && newDish.photo.startsWith('/api/photo/'),'new sized dish with stock, photo and preparation');
ok((await owner('PUT','/api/menu',{...dish,name:' cold brew '})).s===409,'duplicate menu item refused');
const edit={...dish,id:newDish.id,version:newDish.version,name:'Iced Coffee',sizes:[],avail:true,serveDirect:false};
ok((await owner('PUT','/api/menu',{...edit,photo:'bad'})).s===400,'invalid photo rejects the full edit');
const updated=(await owner('PUT','/api/menu',{...edit,photo:undefined})).j.item;
ok(updated?.name===edit.name && updated.price===90 && updated.avail && !updated.serveDirect && !updated.sizes.length && updated.photo===newDish.photo,'edit preserves existing photo');
await kitchen('POST','/api/menu/'+updated.id+'/avail',{avail:false});
ok((await owner('PUT','/api/menu',{...edit,version:updated.version})).s===409,'stale menu editor cannot override kitchen stock');
const fresh=(await owner('GET','/api/state?since=0')).j.config.menu.find(m=>m.id===updated.id);
ok(!fresh.avail && (await owner('PUT','/api/menu',{...edit,version:fresh.version,photo:null})).j.item?.photo==='','fresh edit removes photo');

// Shop branding is shared while the device's display mode stays local.
const style={color:'#155bb4',font:'classic',logo:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='};
ok((await kitchen('PUT','/api/appearance',style)).s===403 && (await worker('PUT','/api/appearance',style)).s===403,'branding limited to owner/admin');
ok((await owner('PUT','/api/appearance',{...style,color:'bad'})).s===400 && (await owner('PUT','/api/appearance',{...style,font:'invalid'})).s===400,'invalid color and font rejected');
ok((await owner('PUT','/api/appearance',{...style,logo:'data:image/svg+xml;base64,AAAA'})).s===400,'unsupported logo rejected');
const brand=(await owner('PUT','/api/appearance',style)).j.appearance;
ok(brand?.logo.startsWith('/api/photo/logo?v=') && (await fetch(BASE+brand.logo)).headers.get('content-type')==='image/png','logo stored and served');
for(const path of ['/api/auth/staff','/api/public/menu','/api/public/table/'+tok]){
  const a=(await anon('GET',path)).j.appearance;
  ok(a?.color===style.color && a.font===style.font && a.logo===brand.logo,'branding synced to '+path.split('/').slice(0,4).join('/'));
}
const menuPage=await (await fetch(BASE+'/menu')).text();
ok(menuPage.includes(brand.logo)&&menuPage.includes('Georgia')&&menuPage.includes(style.color),'takeaway page renders branding');
ok((await owner('PUT','/api/appearance',{color:'#007878',font:'rounded'})).j.appearance.logo===brand.logo,'changing color preserves logo');
const device=(await waiter('GET','/api/state?since=0')).j.config.settings.appearance;
ok(device.font==='rounded' && device.color==='#007878' && device.logo===brand.logo,'another staff device gets branding');
const resetBrand=(await owner('PUT','/api/appearance',{font:'default',color:'#1d5a3b',logo:null})).j.appearance;
ok(!resetBrand.logo && (await fetch(BASE+brand.logo)).status===404,'reset removes logo');

// security headers + login lockout
const h = await fetch(BASE + '/staff');
ok(h.headers.get('x-frame-options') === 'DENY' && (h.headers.get('content-security-policy') || '').includes("frame-ancestors 'none'"), 'security headers present');
ok((await fetch(BASE + '/api/orders', { method: 'POST', headers: { origin: 'https://evil.example', 'content-type': 'application/json' }, body: '{}' })).status === 403, 'cross-site POST blocked');
const lw = client();
for (let i = 0; i < 5; i++) await lw('POST', '/api/auth/login', { staffId: k.id, pin: '0000' });
ok((await lw('POST', '/api/auth/login', { staffId: k.id, pin: '5432' })).s === 429, 'account locks after 5 wrong PINs');

// Historical reports use payment time and an inclusive local calendar interval.
const reportUrl='/api/reports?from=2024-02-29&to=2024-02-29&compareFrom=2024-02-28&compareTo=2024-02-28&zone=Asia%2FKolkata';
ok((await worker('GET',reportUrl)).s===403 && (await cashier('GET',reportUrl)).s===403,'sales reports restricted to admins');
ok((await owner('GET',reportUrl.replace('to=2024-02-29','to=2024-02-27'))).s===400,'reversed dates rejected');
const original=(await db.query('SELECT "paidAt"::text AS stamp,total FROM "Order" WHERE id=$1',[o1.id])).rows[0];
const setTime=stamp=>db.query('UPDATE "Order" SET "paidAt"=$1 WHERE id=$2',[stamp,o1.id]);
try {
  await setTime('2024-02-28 18:30:00');
  const leap=await owner('GET',reportUrl);
  const row=leap.j.days?.[0];
  ok(row?.k==='2024-02-29' && row.net===original.total && row.cash+row.card+row.upi===row.net && leap.j.items.length>0,'local midnight included in historical sales and items');
  await setTime('2024-02-29 18:30:00');
  ok((await owner('GET',reportUrl)).j.days?.length===0,'next midnight excluded');
  await setTime('2024-02-28 18:29:59');
  ok((await owner('GET',reportUrl)).j.previous===original.total,'previous period total');
} finally { await setTime(original.stamp); }
await db.end();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

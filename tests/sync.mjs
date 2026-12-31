import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const rows = [Array(9).fill('')];
const sheet = {
  getDataRange: () => ({getValues: () => structuredClone(rows)}),
  getLastRow: () => rows.length,
  getRange: start => ({setValues: data => data.forEach((r,i) => rows[start+i-1] = r)})
};
const server = {Date};
vm.runInNewContext(read('google-apps-script/Code.gs'), server);
Object.assign(server, {readSessions_: () => [{id:'s'}, {id:'other'}], ensureRows_:()=>{}, jsonOut_: x=>x});
const send = (items,device_id='A',sesi='s') => server.push_({getSheetByName:()=>sheet},{sesi,device_id,items});
const item = (p,t,sku='X') => ({sku,p,at:new Date(t).toISOString()});
send([item(10,2)]);
send([item(4,2)],'B');
assert.equal(send([item(7,1)]).skipped[0].p,10);
assert.equal(rows[1][6]+rows[2][6],14);
assert.equal(send([item(10,2)]).saved,0);
assert.equal(send([item(99,2)]).skipped.length,1);
assert.equal(send([{sku:'X',p:9}]).error,'bad_request');
send([item(2,1,'X#B'),item(1,0,'X#B')]);
send([item(3,1)],'A','other');
assert.deepEqual(rows.slice(1).map(r=>r[6]),[10,4,2,3]);
rows[1][7]=new Date(2);
assert.equal(send([item(1,1)]).saved,0);
const app=read('assets/app.js');
const S={sessionId:'s',local:{items:{}},dirty:{},plog:[]};
const API={post:async body=>send(body.items)};
const client={S,API,Date:class extends Date {static now(){return 100}},wireItem:(_,it)=>it,baseSku:x=>x,
  codeFor:()=>'',saveLocal:()=>{},showBanner:()=>{},netFail:()=>false};
for(const name of ['function markDirty','async function pushSession']){
  const start=app.indexOf(name);
  vm.runInNewContext(app.slice(start,app.indexOf('\n}',start)+2),client);
}
const push=async()=>assert.equal(await client.pushSession('s'),true);
client.markDirty('X');
const deleted=item(0,100);
await push();
assert.equal(rows[1][6],0);
S.local.items.X=item(7,1); // Undo restores an old object
client.markDirty('X');
await push();
send([deleted]);
assert.equal(rows[1][6],7);
send([item(12,200)]);
client.markDirty('X');
await push();
assert.equal(S.local.items.X.p,12);
client.markDirty('X');
assert.equal(Date.parse(S.local.items.X.at),201);
send([item(15,201)]); // A conflicting response arrives after another local scan
const pending=push();
S.local.items.X.p=13;
client.markDirty('X');
await pending;
assert.ok(S.dirty.X);
await push();
assert.equal(rows[1][6],13);
assert.equal(Object.keys(S.dirty).length,0);
console.log('Sync regression checks passed');

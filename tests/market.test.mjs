import test from 'node:test';
import assert from 'node:assert/strict';
import {parsePx,parseJsonStat} from '../src/pricing.js';
import {createMarketStore,CACHE_KEY} from '../src/marketStore.js';

const locations = Array.from({length:7},(_,i)=>String(i+84));
const meta = {Geolocation:Object.fromEntries(locations.map(id=>[id,'Area '+id])), Commodity:{12:'Test commodity'},Year:{16:'2026',17:'2027'},Period:{0:'January',12:'Annual'}};
const query = Object.fromEntries(Object.entries(meta).map(([key,map])=>[key,Object.keys(map)]));
const values = Array(28).fill(null);
values[0]=12; values[1]=13; values[2]=14; values[7]=19;
const dimensions = Object.fromEntries(Object.entries(query).map(([key,index])=>[key,{category:{index}}]));
const json = {class:'dataset',id:Object.keys(meta),size:[7,1,2,2],dimension:dimensions,extension:{unit:'pesos per kilogram'},value:values};
const px = 'STUB="Geolocation","Commodity";HEADING="Year","Period";'+Object.entries(meta).map(([k,v])=>'VALUES("'+k+'")='+Object.values(v).map(s=>JSON.stringify(s)).join(',')+';').join('')+'UNITS="pesos per kilogram";SOURCE="PSA";DATA='+values.map(n=>n??'".."').join(' ')+';';
const data = {...parsePx(px,meta,query),syncedAt:Date.now()};

test('both formats select the latest published period independently for each location',()=>{
  const r = parseJsonStat(json,meta,query);
  assert.deepEqual(r.rows,data.rows);
  assert.equal(r.rows[0].observation.price,14);
  assert.equal(r.rows[0].observation.period,'January 2027');
  assert.equal(r.rows[1].observation.period,'Annual 2027');
  assert.equal(r.rows[2].observation,null);
});
test('rejects malformed shapes, unit omissions and bad cells',()=>{
  assert.throws(()=>parseJsonStat({...json,value:[1]},meta,query));
  assert.throws(()=>parseJsonStat({...json,extension:{}},meta,query));
  assert.throws(()=>parsePx(px.replace('12 13','oops 13'),meta,query));
});
const memory = () => {const m=new Map();return {getItem:async k=>m.get(k),setItem:async(k,v)=>m.set(k,v)};};
test('first offline launch, concurrent sync, restart, cooldown and cache retention',async()=>{
  const storage=memory();
  let outcome, calls=0;
  const download=async()=>{calls++;if(!outcome)throw new Error('Offline / Unreachable');return outcome;};
  const first=createMarketStore(storage,download);
  await first.refresh();assert.equal(first.snapshot().data,null);assert.equal(first.snapshot().status,'Offline / Unreachable');
  outcome=data;await Promise.all([first.refresh(true),first.refresh(true)]);assert.equal(calls,2);
  const raw=await storage.getItem(CACHE_KEY);
  const restart=createMarketStore(storage,download);
  await restart.refresh();assert.equal(calls,2);assert.deepEqual(restart.snapshot().data,data);
  for (outcome of [null,{}, {...data,rows:[]}]) {
    await restart.refresh(true);assert.equal(await storage.getItem(CACHE_KEY),raw);assert.deepEqual(restart.snapshot().data,data);
  }
});
test('corrupt and unwritable storage produce explicit errors',async()=>{
  const store=createMarketStore({getItem:async()=>'{',setItem:async()=>{throw Error();}},async()=>data);
  await store.refresh();assert.equal(store.snapshot().cacheStatus,'Storage error');assert.equal(store.snapshot().data,null);
});

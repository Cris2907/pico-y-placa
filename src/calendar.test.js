import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {holidays,date,restriction,detectCity} from './calendar.js';
const rules=JSON.parse(readFileSync(new URL('../public/rotations.json',import.meta.url)));
test('verified private-car rotations and expiry',()=>{
  const d=date(2026,12,3);
  assert.deepEqual(restriction(rules.Medellín,d).digits,[3,6]);
  assert.deepEqual(restriction(rules.Bogotá,d).digits,[6,7,8,9,0]);
  assert.deepEqual(restriction(rules.Bogotá,date(2026,12,4)).digits,[1,2,3,4,5]);
  assert.deepEqual(restriction(rules.Bogotá,date(2026,12,16)).digits,[1,2,3,4,5]);
  assert.equal(restriction(rules.Bogotá,date(2026,12,25),holidays(2026)['2026-12-25']).label,'No citywide restriction');
  assert.equal(restriction(rules.Bogotá,date(2026,12,27)).label,'No citywide restriction');
  assert.deepEqual(restriction(rules.Bogotá,date(2026,12,31)).digits,[6,7,8,9,0]);
  assert.equal(restriction(rules.Bogotá,date(2027,1,4)).label,'Schedule unverified');
  assert.equal(restriction(rules.Bogotá,date(2026,12,8),'Holiday').digits,undefined);
});
test('observed Colombian holidays',()=>{
  assert.ok(holidays(2026)['2026-07-13']);
  assert.ok(holidays(2026)['2026-04-03']);
  assert.ok(holidays(2026)['2026-12-08']);
  assert.equal(holidays(2025)['2025-07-14'],undefined);
});
test('resolve only locations near supported cities',()=>{
  const near=(latitude,longitude,accuracy=100)=>detectCity({latitude,longitude,accuracy});
  assert.equal(near(6.244,-75.581),'Medellín');
  assert.equal(near(4.711,-74.072),'Bogotá');
  assert.equal(near(3.45,-76.5),'');
  assert.equal(near(4.711,-74.072,50000),'');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {status,holidays,date,restriction,detectCity} from './calendar.js';
const rules=JSON.parse(readFileSync(new URL('../public/rotations.json',import.meta.url)));
test('verified private-car rotations and expiry',()=>{
  const d=date(2026,12,3);
  assert.deepEqual(restriction(rules.Medellín,d).digits,[3,6]);
  assert.deepEqual(restriction(rules.Bogotá,d).digits,[6,7,8,9,0]);
  assert.deepEqual(restriction(rules.Bogotá,date(2026,12,4)).digits,[1,2,3,4,5]);
  assert.equal(restriction(rules.Bogotá,date(2027,1,1)).label,'Sin confirmar');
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

test('year-end suspensions include both endpoints and expire safely',()=>{
  const check=(city,y,m,d)=>restriction(rules[city],date(y,m,d));
  assert.deepEqual(check('Medellín',2026,12,22).digits,[1,4]);
  assert.ok(check('Medellín',2026,12,23).source);
  assert.ok(check('Medellín',2027,1,11).source);
  assert.equal(check('Medellín',2027,1,12).label,'Sin confirmar');
  assert.deepEqual(check('Bogotá',2026,12,30).digits,[1,2,3,4,5]);
  assert.ok(check('Bogotá',2026,12,31).source);
  assert.equal(check('Bogotá',2026,12,31).digits,undefined);
});

test('plate filter handles zero, exceptions and unverified days',()=>{
  const day = d => restriction(rules.Bogotá,date(2026,12,d));
  assert.equal(status(day(29),0),'restricted');
  assert.equal(status(day(30),0),'free');
  assert.equal(status(day(30),null),'general');
  assert.equal(status(day(31),0),'free');
  assert.equal(status(day(32),0),'unknown');
});

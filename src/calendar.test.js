import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {holidayHat,countdown,events,agenda,google,status,holidays,date,restriction,detectCity} from './calendar.js';
const rules=JSON.parse(readFileSync(new URL('../public/rotations.json',import.meta.url)));
test('verified private-car rotations and expiry',()=>{
  const d=date(2026,12,3);
  assert.deepEqual(restriction(rules.Medellín,d).digits,[3,6]);
  assert.deepEqual(restriction(rules.Bogotá,d).digits,[6,7,8,9,0]);
  assert.deepEqual(restriction(rules.Bogotá,date(2026,12,4)).digits,[1,2,3,4,5]);
  assert.equal(restriction(rules.Bogotá,date(2027,1,9)).label,'Sin confirmar');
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
  assert.equal(near(3.45,-76.5),'Cali');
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
  assert.equal(status(day(40),0),'unknown');
});

test('Cali rotation, alarms and Bogotá time zone',()=>{
  const now=Date.parse('2026-12-26T19:00:00Z');
  const plan=events(rules.Cali,0,date(2026,12,26),now);
  assert.deepEqual(plan.map(x=>x.day),['2026-12-28']);
  assert.match(agenda(plan,'Cali','Carro',0,now),/TRIGGER;VALUE=DATE-TIME:20261228T010000Z/);
  assert.match(google(plan[0],'Cali','Carro',0),/20261228T110000Z/);
  assert.equal(countdown(rules.Cali,date(2026,12,28),plan[0].end-60000),'Termina en 0 h 1 min');
  assert.equal(events(rules.Medellín,8,date(2026,12,26),now).length,0);
  assert.ok(events(rules.Bogotá,0,date(2026,12,26),now).every(e=>e.day!=='2027-01-01'&&e.day<='2027-01-08'));
});

test('seasonal mark uses inclusive Colombian calendar dates every year',()=>{
  for(const year of [2026,2027,2028]){
    assert.equal(holidayHat(date(year,11,30)),false);
    assert.equal(holidayHat(date(year,12,1)),true);
    assert.equal(holidayHat(date(year,12,31)),true);
    assert.equal(holidayHat(date(year+1,1,7)),true);
    assert.equal(holidayHat(date(year+1,1,8)),false);
  }
});

import {shiftMonth,validDigit,favorites,cityPath,queryDay,validSchedule} from './calendar.js';
test('city switch preserves date and kind without leaking the plate',()=>{
 const today=date(2026,12,26);
 assert.equal(cityPath('Bogotá','Moto',date(2027,1,2),today),'bogota/?tipo=moto&fecha=2027-01-02');
 assert.equal(cityPath('Cali','Carro',today,today),'cali/');
 assert.equal(queryDay('2027-02-31',today),today);
 assert.equal(+queryDay('2027-01-02',today),+date(2027,1,2));
});
test('month navigation clamps short months and preserves a valid day across years',()=>{
 const d=date(2026,12,26);
 assert.equal(+shiftMonth(shiftMonth(d,1),-1),+d);
 assert.equal(+shiftMonth(date(2028,1,31),1),+date(2028,2,29));
});
test('bad local records and incomplete schedules fail safely',()=>{
 assert.equal(validDigit('0'),null);
 assert.equal(validDigit(0),0);
 assert.deepEqual(favorites({}),[]);
 const v={city:'Cali',kind:'Carro',digit:0};
 assert.equal(favorites([null,v,v,{...v,digit:99}]).length,1);
 assert.ok(validSchedule(rules));
 assert.ok(!validSchedule({...rules,Cali:{...rules.Cali,weekly:[]}}));
 assert.ok(!validSchedule({}));
});
test('an extra holiday excludes the same date from reminders',()=>{
 assert.deepEqual(events(rules.Cali,0,date(2026,12,26),0,()=> 'Festivo'),[]);
});

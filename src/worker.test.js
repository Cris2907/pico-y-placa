import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const script=readFileSync(new URL('../worker.js',import.meta.url),'utf8');
const path='/pico-y-placa/rotations.json';
async function request(fetch,put=async()=>{}){
  const listeners={};
  const location=new URL('https://ownbrand.dev'+path);
  const cache={match:async()=>new Response('cached'),put};
  runInNewContext(script,{URL,Response,location,fetch,files:[path],version:'test',
    caches:{open:async()=>cache},self:{addEventListener:(key,fn)=>{listeners[key]=fn}}});
  let result;
  listeners.fetch({request:new Request(location),respondWith:value=>{result=value}});
  return (await result).text();
}
test('cached schedule survives disconnection and server failure',async()=>{
  assert.equal(await request(async()=>{throw Error('offline')}),'cached');
  assert.equal(await request(async()=>new Response('',{status:503})),'cached');
});
test('cache failure does not swallow successful network responses',async()=>{
  const data=JSON.stringify(JSON.parse(readFileSync(new URL('../public/rotations.json',import.meta.url))));
  assert.equal(await request(async()=>new Response(data),async()=>{throw Error('quota')}),data);
});
test('an HTML fallback never replaces cached rotations',async()=>{
  let writes=0;
  await request(async()=>new Response('<html>'),async()=>{writes++});
  assert.equal(writes,0);
});

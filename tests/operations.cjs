const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const source=fs.readFileSync('app.js','utf8');
function extract(name,next){const start=source.indexOf('function '+name+'(');const end=source.indexOf(next,start);assert.ok(start>=0&&end>start);return source.slice(start,end);}
const ctx=vm.createContext({today:()=> '2026-11-29',availableLots:()=>[{id:'expired',remaining:100,bestBefore:'2026-11-28'},{id:'later',remaining:100,bestBefore:'2027-02-01'},{id:'soon',remaining:20,bestBefore:'2026-12-01'}]});
vm.runInContext(extract('autoAllocateLots','function renderLotAllocation'),ctx);
assert.equal(JSON.stringify(vm.runInContext('autoAllocateLots("salt",50)',ctx)),JSON.stringify([{lotId:'soon',amount:20},{lotId:'later',amount:30}]));
assert.equal(JSON.stringify(vm.runInContext('autoAllocateLots("salt",250)',ctx)),JSON.stringify([{lotId:'soon',amount:20},{lotId:'later',amount:100}]));
console.log('Expiry allocation regression tests passed');

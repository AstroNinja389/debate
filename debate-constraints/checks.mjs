// Run with Node.js. Uses only standard library modules.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const range = n => Array.from({length:n}, (_,i)=>i)
const bit = (x,i)=> (x>>i)&1
const pop = x=>x===0?0:1+pop(x&(x-1))
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9*Math.max(1,Math.abs(a),Math.abs(b)),a+' vs '+b)
function differences(A,B){
  return new Set(A.flatMap(x=>B.map(y=>x^y)))
}
function classify(F){
  if(F.has(0))return 'ambiguous'
  const singles=[...F].filter(i=>pop(i)===1)
  if(!singles.length)return 'split'
  if(singles.length>=2)return 'paths'
  return [...F].every(f=>f&singles[0])?'fixed':'intermediate'
}
const counts = {}
for(let i=1;i<256;i++)for(let j=1;j<256;j++){
  const A=range(8).filter(x=>bit(i,x)),B=range(8).filter(x=>bit(j,x))
  const kind=classify(differences(A,B))
  counts[kind]=(counts[kind]||0)+1
}
assert.equal(classify(differences([0],[1,6])),'intermediate')
assert.equal(classify(differences([0],[1,6,2])),'paths')
assert.equal(classify(differences([0],[1])),'fixed')
console.log('All 65,025 three-child relations with both roots possible',counts)

// Verify the support recursion by enumerating every legal depth-2 truth
// and every support on 7 vertices for every binary-child relation.
let tested=0
for(let i=1;i<16;i++)for(let j=1;j<16;j++){
  const rows=[i,j].map(v=>range(4).filter(x=>bit(v,x)))
  const F=differences(...rows)
  const truths=[0,1].map(b=>rows[b].flatMap(r=>rows[r&1].flatMap(s=>
      rows[r>>1].map(t=>b+(r<<1)+(s<<3)+(t<<5)))))
  const pairs=[...differences(...truths)]
  const rec=(mask,x)=>bit(mask,x)+(x>=3?0:Math.min(...[...F].map(f=>
          (f&1)*rec(mask,2*x+1)+(f>>1)*rec(mask,2*x+2))))
  for(let mask=0;mask<128;mask++){
    assert.equal(rec(mask,0),Math.min(...pairs.map(d=>pop(mask&d))))
    tested++
  }
}
console.log('Support recursions checked against exhaustive pairs:',tested)

// L=2 has no tolerated spine errors under strict majority. Use L=3
// to check one-error-per-spine correction, with one additional exit error.
// Instead of looping over all noisy observations, compute exact overlap
// of the product Hamming balls for every pair of opposite block roots.
const block=(rows,b)=>{
  const chains=(v,n)=>n===1?[{bits:v,side:[]}]:rows[v].flatMap(r=>
    chains(r&1,n-1).map(s=>({bits:v+2*s.bits,side:[bit(r,1),bit(r,2),...s.side]})))
  return chains(b,3).flatMap(main=>{
    let lists=[{spines:[main.bits],exits:0}]
    for(const v of main.side){
      const candidates=chains(v,3)
      lists=lists.flatMap(o=>candidates.map(s=>({spines:[...o.spines,s.bits],
        exits:16*o.exits+s.side.reduce((x,y)=>2*x+y,0)})))
    }
    return lists
  })
}
let blockPairs=0
for(const rows of [[[0],[1,6]], [[0,1],[2,5]] ,[[0,6],[1,7]],[[0,7],[1,6]],[[0,7],[1,2]]]){
  if(classify(differences(...rows))!=='intermediate')continue
  const zeros=block(rows,0),ones=block(rows,1)
  for(const a of zeros)for(const b of ones){
    assert.ok(a.spines.some((x,i)=>(x^b.spines[i])===7)||pop(a.exits^b.exits)>=4)
    blockPairs++
  }
}
assert.ok(blockPairs>0)
console.log('Opposite block-root pairs checked, spine length 3:',blockPairs)

// Compare the exact second moment of the barrier-truncated likelihood,
// computed by enumerating all observations, with the shared-prefix formula.
const ln=Math.log,exp=Math.exp
let lo=0,hi=.5
for(let i=0;i<60;i++){
  const p=(lo+hi)/2
  if((1-2*p)*ln((1-p)/p)>ln(2)) lo=p
  else hi=p
}
const p=(lo+hi)/2,L=(1-p)/p
console.log('Critical binary OR noise:',p)
function moments(n,h){
  const step = y=>(2*y-1)*ln(L)-ln(2)
  const N=2**(n+1)-2
  const paths=range(2**n).map(x=>{
    let u=0
    return range(n).map(k=>{u=2*u+1+bit(x,k);return u-1})
  })
  let first=0,second=0
  for(let mask=0;mask<2**N;mask++){
    const prob=p**pop(mask)*(1-p)**(N-pop(mask))
    let Z=0
    outer:for(const path of paths){
      let s=0
      for(const v of path){s+=step(bit(mask,v));if(s>h) continue outer}
      Z+=exp(s)
    }
    first+=prob*Z
    second+=prob*Z*Z
  }
  const u=(m,z)=>z<0?0:m===0?1:p*u(m-1,z-step(0))+(1-p)*u(m-1,z-step(1))
  const pairs=(k,s)=>{
    if(s>h)return 0
    if(k===n)return exp(s)
    return .5*exp(s)*u(n-k,h-s)**2+p*pairs(k+1,s+step(0))+(1-p)*pairs(k+1,s+step(1))
  }
  near(first,u(n,h))
  near(second,pairs(0,0))
}
for(const n of [1,2,3]) for(const h of [.25*ln(n),.75,1.3,3])moments(n,h)
console.log('Exact first and second moments matched in 12 finite tests.')

for(const p of [.05,.22271810528224872,.25,.49])for(const eta of [1e-6,.01,.1,.25,.5]){
  const failure=(truth,z)=>{
    const y0=truth?p:1-p
    return y0*(z?eta:1-eta)/(y0*(z?eta:1-eta)+(1-y0)*(z?1-eta:eta))
  }
  const a=failure(1,1),d=failure(0,1)
  assert.ok(a<d && d<=failure(0,0)+1e-14)
  for(const truth of [0,1])for(const z of [0,1]){
    const match=z?1-failure(truth,z):failure(truth,z)
    assert.ok(match+1e-12>=exp(-2*((1-p)/p)*eta))
  }
  if(p===.25&&eta===.01)console.log('Preview example, conditional failure:',a,d)
}
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8')
const stack=[]
for(const [,end,tag] of html.matchAll(/<(\/?)([a-z][a-z0-9]*)\b[^>]*>/gi)){
  if(tag==='meta'||tag==='br')continue
  if(end)assert.equal(stack.pop(),tag)
  else stack.push(tag)
}
assert.deepEqual(stack,[])
for(const [,id] of html.matchAll(/href="#([^"]+)"/g))assert.ok(html.includes('id="'+id+'"'))
console.log('HTML tags balanced and all internal links resolved.')

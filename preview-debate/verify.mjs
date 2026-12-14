// Run node verify.mjs. No imports beyond the Node standard library.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const range = n => Array.from({length:n}, (_,i)=>i)
const bit = (s,i) => (s>>>i)&1
const pop = n => n ? 1 + pop(n & (n-1)) : 0
const close = (x,y,tol=1e-10)=>assert.ok(Math.abs(x-y)<tol, x+' versus '+y)

function forecast(x,z,p,eta) {
  const prior = x ? 1-p : p
  const p1 = prior*(z?1-eta:eta), p0=(1-prior)*(z?eta:1-eta)
  return p1/(p0+p1)
}
for(const p of [.1,.2113248654051871,.25,.4])for(const eta of [.01,p,.2,.25,.3,.5]) {
  const A=Math.log((1-p)/p),B=Math.log((1-eta)/eta)
  for(const x of [0,1])for(const z of [0,1]) {
    const w=forecast(x,z,p,eta)
    close(Math.log(w/(1-w)),(2*x-1)*A+(2*z-1)*B)
    for(const z2 of [0,1]){
      const collision=Math.abs(w-forecast(1-x,z2,p,eta))<1e-10
      assert.equal(collision,eta===p && x!==z && z2===x)
    }
  }
}
const r=.375, crit=(9-Math.sqrt(69))/6
for(const [eta,n] of [[.3,1755],[.2,1341]]) {
  const affinities=range(4).map(s=>{
    const x=forecast(0,bit(s,0),.25,eta), y=forecast(1,bit(s,1),.25,eta)
    return Math.sqrt(x*y)+Math.sqrt((1-x)*(1-y))
  })
  const H=Math.max(...affinities)
  assert.ok(H**n<=1e-6 && H**(n-1)>1e-6)
  console.log('eta',eta,'length',n,'upper bound',H**n)
}
const f3=z=>1-(1-z)**3
close(r*f3(crit),crit)
assert.ok(r*(1-.75**6)**2 > .25)
console.log('Ternary XOR, p = eta = 1/4. Asymptotic lower bound:',crit/2)
for(const eta of [.3,.25,.2]){
  console.log('eta =',eta,'probabilities for (x,z) = 00,01,10,11:',
     range(4).map(i=>forecast(i>>1,i&1,.25,eta).toFixed(6)))
}
// Check the conditional likelihood bound directly for all opposing 4-bit
// reports in a small set of channel regimes. Count each vertex only once.
let comparisons=0
for(const eta of [.2,.25,.3]){
  const prob=range(16).map(x=>range(16).map(z=>range(16).map(y=>
    range(4).reduce((a,i)=>{const u=forecast(bit(x,i),bit(z,i),.25,eta)
      return a*(bit(y,i)?u:1-u)},1))))
  for(let x=0;x<16;x++)for(let z=0;z<16;z++)for(let w=0;w<16;w++){
    const a=prob[x][z],b=prob[x^15][w]
    const loss=a.reduce((s,v,i)=>s+(b[i]>=v?v:0),0)
    const H=a.reduce((s,v,i)=>s+Math.sqrt(v*b[i]),0)
    assert.ok(loss<=H+1e-12)
    comparisons++
  }
}
console.log('Conditional likelihood comparisons:',comparisons)

function inspect(name,m,n,F,affine) {
  const N=(m**n-1)/(m-1), internal=(N-1)/m
  assert.ok(N<25)
  const directions=F.map(mask=>range(m).filter(i=>bit(mask,i)))
  const f=z=>range(1<<m).reduce((a,s)=>a+(F.some(d=>(s&d)===d)
    ?z**pop(s)*(1-z)**(m-pop(s)):0),0)
  const laws=affine?range(1<<N).filter(s=>range(internal).every(v=>{
    const row=(s>>>(m*v+1))&((1<<m)-1)
    return affine(bit(s,v),row)
  })):[]
  const flips=laws.filter(s=>bit(s,0))
  const valid=new Set(laws)
  const mass=Array(n+1).fill(0)
  let pairings=0
  for(let d=0;d<(1<<N);d++){
    const V=Array(N)
    for(let v=N-1;v>=0;v--){
      V[v]=1-bit(d,v)
      if(v<internal)V[v]+=Math.min(...directions.map(row=>Math.max(...row.map(i=>V[v*m+1+i]))))
    }
    const prob=r**pop(d)*(1-r)**(N-pop(d))
    mass[V[0]]+=prob
    if(!affine)continue
    // Brute force over actual linear solutions, without the path recursion.
    const flip=flips.find(s=>(s&d)===s)
    assert.equal(flip!==undefined,V[0]===0)
    if(flip===undefined)continue
    const seen=new Set()
    for(const x of laws) {
      const y=x^flip
      assert.ok(valid.has(y) && bit(y,0)!==bit(x,0))
      assert.equal((x^y)&~d,0)
      seen.add(y)
      pairings++
    }
    assert.equal(seen.size,laws.length)
  }
  let u=Array(n+1).fill(1)
  for(let i=1;i<=n;i++)u=u.map((x,k)=>r*f(x)+(k?(1-r)*f(u[k-1]):0))
  let total=0
  mass.forEach((value,k)=>{total+=value;close(total,u[k])})
  console.log(name,1<<N,'masks,',pairings,'paired states, zero value',u[0])
}
inspect('ternary XOR',3,3,[1,2,4],(parent,k)=>pop(k)%2===parent)
inspect('binary XOR',2,4,[1,2],(parent,k)=>pop(k)%2===parent)
inspect('two binary XORs',4,2,[5,6,9,10],(parent,k)=>pop(k&3)%2===parent && pop(k>>2)%2===parent)
inspect('single direction or split',3,3,[1,6],(parent,k)=>parent?k===1||k===6:k===0||k===7)
inspect('three pair offers',3,3,[3,5,6],null)
// Exact check of the deterministic local-lookahead lemma. Use each possible
// minimum-rank choice, including all ties, with arbitrary adversarial offers.
let paths=0
for(let d=0;d<8192;d++){
  const L=2
  const offers=[[0],[1,2]]
  const rank=(v,l)=>!l||!bit(d,v)?0:1+Math.max(...offers.map(F=>
    Math.min(...F.map(i=>rank(3*v+1+i,l-1)))))
  for(let v=0;v<=3;v++)for(const F of offers){
    const R=rank(v,L),child=Math.min(...F.map(i=>rank(3*v+1+i,L)))
    if(R>0 && R<L)assert.ok(child<R)
    paths++
  }
}
console.log('Local rank comparisons:',paths)
// One-claimant converse. For the ternary tree with root + 2 child
// generations, sum over all observations and over all planted rays.
const rays = range(9).map(i=>1 | (1 << (1+Math.floor(i/3))) | (1 << (4+i)))
let first=0,second=0,overlap=0
for(let y=0;y<8192;y++){
  const P=0.25**pop(y)*0.75**(13-pop(y))
  const W=rays.reduce((sum,ray)=>sum+3**(2*pop(y&ray)-pop(ray)),0)/rays.length
  first+=P*W
  second+=P*W*W
  overlap+=P*Math.min(W,1)
}
const a=7/3
close(first,1)
close(second,2*a/3+2*a*a/9+a**3/9)
close(a*(1-1/3)/(1-a/3),7)
assert.ok(second<7 && overlap>=1/(1+second))
console.log('Single proof, 3 levels, second moment and overlap:',second,overlap)
for(const filename of ['./index.html','./proofs.html']){
  const url = new URL(filename,import.meta.url)
  const html = readFileSync(url,'utf8')
  const stack=[]
  for(const [,end,tag] of html.matchAll(/<(\/?)([a-z][a-z0-9]*)\b[^>]*>/gi)){
    if(['meta','br','link'].includes(tag))continue
    if(end)assert.equal(stack.pop(),tag)
    else stack.push(tag)
  }
  assert.deepEqual(stack,[])
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1])
  assert.equal(ids.length,new Set(ids).size)
  for(const [,href] of html.matchAll(/href="([^"]+)"/g)){
    const target=new URL(href,url)
    if(target.protocol!=='file:')continue
    if(target.pathname.endsWith('/'))target.pathname+='index.html'
    const page=readFileSync(target,'utf8')
    if(target.hash)assert.ok(page.includes('id="'+target.hash.slice(1)+'"'),href)
  }
  console.log(filename,'links, anchors and tag balance passed.')
}

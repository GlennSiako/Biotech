const LIB={ZF10:{ymin:.05,ymax:6.4,K:.42,n:2.6},ZF21:{ymin:.03,ymax:8.1,K:.65,n:2.9},
PhlF:{ymin:.06,ymax:7.3,K:1.10,n:2.4},BM3R1:{ymin:.09,ymax:4.6,K:.54,n:1.9},
SrpR:{ymin:.05,ymax:6.9,K:.72,n:2.7},AmeR:{ymin:.08,ymax:5.8,K:.95,n:2.1}};
const hill=(x,p)=>p.ymin+(p.ymax-p.ymin)/(1+Math.pow(Math.max(x,1e-9)/p.K,p.n));
const A=0.30, THR=1.0;
function run(ch,on,init){
  const s={};
  ch.inputs.forEach(i=>s[i.id]=on[i.id]?i.on:i.off);
  ch.gates.forEach(g=>s[g.id]=LIB[g.lib].ymin);
  if(init) Object.assign(s,init);
  for(let k=0;k<800;k++){
    ch.inputs.forEach(i=>{const t=on[i.id]?i.on:i.off; s[i.id]+=A*(t-s[i.id]);});
    const nx={}; ch.gates.forEach(g=>nx[g.id]=hill(g.in.reduce((a,id)=>a+s[id],0),LIB[g.lib]));
    ch.gates.forEach(g=>s[g.id]+=A*(nx[g.id]-s[g.id]));
  }
  return s;
}
const T={inputs:[{id:"A",on:8.0,off:.03},{id:"B",on:5.5,off:.08},{id:"C",on:7.2,off:.04}],
 gates:[{id:"g1",lib:"ZF10",in:["A"]},{id:"g2",lib:"ZF21",in:["B"]},
 {id:"g3",lib:"PhlF",in:["g1","g2"]},{id:"g4",lib:"BM3R1",in:["g3"]},
 {id:"g5",lib:"SrpR",in:["g4","C"]}],out:"g5",ev:(a,b,c)=>a&&b&&!c};
const NK={inputs:[{id:"A",on:8.0,off:.03},{id:"B",on:7.2,off:.04},{id:"C",on:4.8,off:.10}],
 gates:[{id:"g1",lib:"PhlF",in:["A","B"]},{id:"g2",lib:"AmeR",in:["g1","C"]}],
 out:"g2",ev:(a,b,c)=>(a||b)&&!c};
const M={inputs:[{id:"A",on:5.5,off:.08},{id:"B",on:6.1,off:.12},{id:"R",on:7.2,off:.04}],
 gates:[{id:"g1",lib:"ZF10",in:["A"]},{id:"g2",lib:"ZF21",in:["B"]},
 {id:"g3",lib:"PhlF",in:["g1","g2"]},{id:"g4",lib:"SrpR",in:["g3","g5"]},
 {id:"g5",lib:"BM3R1",in:["R","g4"]}],out:"g5",ev:(a,b,r)=>a&&b&&!r,
 reset:{g4:6.9,g5:.09}};
for(const [nm,ch] of [["CAR-T",T],["CAR-NK",NK],["CAR-M",M]]){
  console.log("\n== "+nm+" ==");
  let bad=0, minMargin=1e9;
  for(let m=0;m<8;m++){
    const bits=[0,1,2].map(k=>!!(m&(1<<(2-k))));
    const on={}; ch.inputs.forEach((i,k)=>on[i.id]=bits[k]);
    const s=run(ch,on,ch.reset);
    const v=s[ch.out], got=v>=THR, exp=ch.ev(...bits);
    const margin = got? v/THR : THR/v;
    minMargin=Math.min(minMargin,margin);
    if(got!==exp) bad++;
    console.log(bits.map(b=>b?1:0).join(" ")+"  -> "+v.toFixed(3)+" RPU  "+(got?1:0)+
      "  expect "+(exp?1:0)+(got!==exp?"   <<< MISMATCH":"")+"   margin "+margin.toFixed(0)+"x");
  }
  console.log("mismatches: "+bad+" | worst margin: "+minMargin.toFixed(1)+"x");
}
// bistability of the CAR-M latch, all inputs off, from both initial conditions
console.log("\n== CAR-M latch bistability (A=B=R=0) ==");
const off={A:false,B:false,R:false};
const lo=run(M,off,{g4:6.9,g5:.09}), hi=run(M,off,{g4:.05,g5:4.4});
console.log("from reset   -> Q="+lo.g5.toFixed(3)+"  ("+(lo.g5>=THR?"HIGH":"LOW")+")");
console.log("from set     -> Q="+hi.g5.toFixed(3)+"  ("+(hi.g5>=THR?"HIGH":"LOW")+")");
console.log("bistable: "+((lo.g5<THR)&&(hi.g5>=THR)));
// set then withdraw hypoxia+lactate: does it hold?
const setS=run(M,{A:true,B:true,R:false},{g4:6.9,g5:.09});
const held=run(M,off,{g4:setS.g4,g5:setS.g5});
const reset=run(M,{A:false,B:false,R:true},{g4:held.g4,g5:held.g5});
const afterReset=run(M,off,{g4:reset.g4,g5:reset.g5});
console.log("set(A,B)     -> Q="+setS.g5.toFixed(3));
console.log("hold(no in)  -> Q="+held.g5.toFixed(3)+"   memory: "+(held.g5>=THR));
console.log("rapalog R=1  -> Q="+reset.g5.toFixed(3));
console.log("after R=0    -> Q="+afterReset.g5.toFixed(3)+"   stays off: "+(afterReset.g5<THR));

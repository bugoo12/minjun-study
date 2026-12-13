const fs=require('fs'),vm=require('vm'),A=require('assert');
const ctx=vm.createContext({console,Date,Intl,Math});ctx.window=ctx;
let saved={};ctx.localStorage={getItem:k=>saved[k]||null,setItem:(k,v)=>saved[k]=v};
for(const f of ['dateutil','storage','math-generator','math-grade'])vm.runInContext(fs.readFileSync('js/'+f+'.js','utf8'),ctx);
const cfg=JSON.parse(fs.readFileSync('data/math-config.json'));
const settings={units:{mixed:true},difficulty:cfg.difficulty,_weights:{mixed:1},_problemsPerDay:15};
const seen=new Set();
for(let day=0;day<365;day++){
 const date=ctx.DateUtil.addDays('2026-12-14',day),ps=ctx.MathGen.generate(date,settings);
 A.equal(ps.length,15);A.deepEqual(JSON.parse(JSON.stringify(ps)),JSON.parse(JSON.stringify(ctx.MathGen.generate(date,settings))));
 A.deepEqual(['easy','normal','hard'].map(d=>ps.filter(p=>p.difficulty===d).length),[3,8,4]);
 for(const p of ps){
  A.equal(p.unit,'mixed');A(Number.isInteger(p.answer.value)&&p.answer.value>=0);
  const expression=p.expression.replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-');
  A(/^[\d\s+*\/()\-]+$/.test(expression));
  A.equal(vm.runInNewContext(expression),p.answer.value,'independent operator precedence');
  A(ctx.gradeMath(p,{value:String(p.answer.value)}).correct);
  A(!ctx.gradeMath(p,{value:String(p.answer.value+1)}).correct);
  A(ctx.explainMath(p,{value:String(p.answer.value+1)}).length>=5);
  for(const step of p.explanationSteps){
   const m=step.match(/^(\d+) ([+−×÷]) (\d+) = (\d+)예요/);
   if(m)A.equal(vm.runInNewContext((m[1]+m[2]+m[3]).replace('−','-').replace('×','*').replace('÷','/')),Number(m[4]));
  }
  seen.add(p.expression);
 }
}
const data=ctx.Storage.get();
const old={date:'2026-12-14',problems:[{id:'old1',unit:'fraction'}],answers:{old1:{completed:true,attempts:1}}};
data.mathSets['2026-12-14']=old;data.mathSets['2026-12-13']={problems:[{unit:'polygon'}]};
data.engSets['2026-12-14']={test:'preserve'};data.reviewMath=[{date:'2026-12-14',problemId:'old1'}];
const beforeEng=JSON.stringify(data.engSets), beforeHistory=JSON.stringify(data.mathSets['2026-12-13']);
ctx.Storage.prepareMathCurriculum('2026-12-14',['mixed']);
A(!data.mathSets['2026-12-14']);A.equal(data.mathArchives['2026-12-14'][0],old);
A.equal(data.mathSets[data.reviewMath[0].date],old);A.equal(JSON.stringify(data.engSets),beforeEng);A.equal(JSON.stringify(data.mathSets['2026-12-13']),beforeHistory);
ctx.Storage.prepareMathCurriculum('2026-12-14',['mixed']);A.equal(data.mathArchives['2026-12-14'].length,1);
ctx.Storage.importJSON(ctx.Storage.exportJSON());A.equal(ctx.Storage.get().mathArchives['2026-12-14'].length,1);
console.log('Grade 5: 5475 answers and worked steps checked; '+seen.size+' unique expressions; migration preserves old/English/review records.');

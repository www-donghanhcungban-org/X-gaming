const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const src=['story-data.js','excerpts.js','trials.js','pronunciations/index.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n');
const {books,branches,excerpts,makeTrial,trialNames,dhcbFiles}=vm.runInNewContext(src+'\n({books:adventures.concat(Object.values(extraBooks)),branches,excerpts,makeTrial,trialNames,dhcbFiles})');
const totals={},paths=new Set(),seen=new Set(),words=new Set();
let n=0;
for(const book of books){
  const scenes=book.scenes, [index,alt]=branches[book.id];
  assert.equal(excerpts[book.id].lines.length,scenes.length);
  assert(scenes[index]&&scenes[index][0]===alt[0]);
  for(const w of book.words)words.add(w);
  paths.add(scenes.map(s=>s[2]).join(','));
  for(const s of [...scenes,alt]){
    const type=s[2];
    totals[type]=(totals[type]||0)+1;
    if(type==='listen')s[5].split(' ').forEach(w=>words.add(w));
    if(!trialNames[type])continue;
    const t=makeTrial(s,book.id);
    let state=t.initial;
    assert(!t.won(state),s[3]);
    for(let i=0;i<40&&!t.won(state);i++){
      const moves=t.guide(state);
      assert(moves?.length&&t.actions.includes(moves[0]),s[3]);
      state=t.move(state,moves[0]);
      assert(state!=null,s[3]);
    }
    assert(t.won(state),s[3]);n++;
  }
  seen.add(book.id);
}
for(const w of words)assert.equal(Object.keys(dhcbFiles[w]||{}).length,4,w);
assert.equal(seen.size,129);
assert.equal(paths.size,129);
console.log(totals,n,'puzzles solved,',words.size,'words with four voices.');

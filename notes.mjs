// Shows what is known about the goals, as described in AGENTS.md.
//   node notes.mjs           what was expected when, then every goal with the day of its last check
//   node notes.mjs 2k-A95    a goal with its notes, the goals right below it and the notes on the goals above it
import fs from 'node:fs';

const goals=JSON.parse(fs.readFileSync('goals.json','utf8')),by=Object.fromEntries(goals.map(g=>[g.id,g]));
const below=id=>goals.filter(g=>g.parent===id);
const notes=id=>fs.existsSync(`notes/${id}.md`)?fs.readFileSync(`notes/${id}.md`,'utf8').trim():'';
const line=(g,depth=0)=>`${g.checked||'never     '} ${'  '.repeat(depth)}${g.id} ${g.title}${g.status?` [${g.status}]`:''}${notes(g.id)?' *':''}`;
const id=process.argv[2];

if(!id){
  const expected=goals.flatMap(g=>[...(notes(g.id).split(/^## /m).find(part=>part.startsWith('Expected'))||'').matchAll(/^- (\d{4}-\d\d-\d\d: .*)/gm)].map(m=>`${m[1]} [${g.id}]`));
  console.log(`EXPECTED\n\n${expected.sort().join('\n')}\n\nGOALS, with the day of the last check (* has notes)\n`);
  const list=(g,depth)=>{console.log(line(g,depth));below(g.id).forEach(b=>list(b,depth+1))};
  goals.filter(g=>!g.parent).forEach(g=>list(g,0));
}else if(!by[id])console.log(`There is no goal ${id}.`);
else{
  const up=[];
  for(let g=by[by[id].parent];g;g=by[g.parent])up.unshift(g);
  if(up.length)console.log(`GOALS ABOVE\n\n${up.map(g=>`${g.id} ${g.title}${notes(g.id)?`\n\n${notes(g.id)}\n`:''}`).join('\n')}\n`);
  console.log(`THE GOAL\n\n${JSON.stringify(by[id],null,2)}\n`);
  if(below(id).length)console.log(`GOALS BELOW, with the day of the last check (* has notes)\n\n${below(id).map(g=>line(g)).join('\n')}\n`);
  console.log(`NOTES\n\n${notes(id)||`There are none yet. Write them in notes/${id}.md.`}`);
}

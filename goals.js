// Turns goals.json into the HTML of the goal tree. build.mjs uses this when the site is published,
// and tree.html uses it in the browser when it was not built, such as on your own computer.
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pow=s=>esc(s).replace(/10\^(\d+)/g,'10<sup>$1</sup>');
const ORDER=['open','ongoing','done','waiting'],NAME={open:'Open',ongoing:'Ongoing',done:'Done',waiting:'Waiting'};
const LINE={'2k-A':'happen','2k-B':'design','2k-C':'work','2k-D':'grow'};
const lower=s=>s.replace(/^./,c=>c.toLowerCase());
const words=c=>ORDER.filter(s=>c[s]).map(s=>`${c[s]} ${s}`).join(', ');

// Each goal has a short link, such as 2000hours.org/2k-C118. The build makes a page for it. Without one, _redirects opens it in the tree.
const url=k=>'https://2000hours.org/'+k;

// goals.json is the only place to edit the goals. Here each one gets the short names used in this script.
// An ID never changes. Its letter is the track the goal started on, and "parent" says where it is now.
const read=g=>({n:g.id,k:g.id,p:g.parent,
  t:g.title,s:g.status,why:g.status?undefined:g.why,note:g.details||(g.status?g.why:undefined),who:g.who,asof:g.date,help:g.how_to_help,fin:g.done_when,size:g.rough_size,first:g.first_step,
  on:g.waiting_on,ontext:g.waiting_on_other,fit:g.suits,nxt:g.leads_to,also:g.also_serves,links:g.links?.map(l=>[l.text,l.url])});

// Reads the goals and leaves out what cannot be shown. Every mistake it finds is listed in "problems".
export function load(json){
  const problems=[],by={},ch={},alias={},bad=(id,x)=>problems.push(`${id}: ${x}`);
  let rows=json.map(read).filter((r,i)=>{
    if(!r.k||!r.t){bad(r.k||`Entry ${i+1}`,'has no ID or no title');return false}
    if(by[r.k]){bad(r.k,'this ID is used twice');return false}
    if(r.s&&!NAME[r.s]){bad(r.k,`unknown status "${r.s}"`);return false}
    by[r.k]=r;return true});
  const root=rows.find(r=>!r.p);
  if(!root)throw new Error('There is no top goal');
  for(const r of rows)if(r.p){if(by[r.p])(ch[r.p]??=[]).push(r);else bad(r.k,`its parent ${r.p} does not exist`)}
  const count=(r,d)=>{r.d=d;r.seen=true;return r.c=ch[r.k]?ch[r.k].reduce((a,x)=>{const c=count(x,d+1);for(const s in c)a[s]=(a[s]||0)+c[s];return a},{}):r.s?{[r.s]:1}:{}};
  count(root,0);
  for(const r of rows){
    if(!r.seen){if(by[r.p])bad(r.k,'is not shown, because a goal above it has a wrong parent');delete by[r.k];continue}
    if(!ch[r.k]&&!r.s)bad(r.k,'has no status and no goals under it');
    if(ch[r.k]&&r.s){bad(r.k,'has a status, but also goals under it');r.s=undefined}
  }
  rows=rows.filter(r=>r.seen);
  for(const r of rows)for(const [f,name] of [['on','waiting_on'],['nxt','leads_to'],['also','also_serves']]){
    if(!r[f])continue;
    r[f]=r[f].filter(k=>by[k]||(bad(r.k,`${name} names ${k}, which does not exist`),false));
    if(!r[f].length)r[f]=undefined}
  for(const r of rows)for(const p of r.also||[])(alias[p]??=[]).push(r);
  return {rows,root,by,ch,problems,...render({by,ch,alias})};
}

function render({by,ch,alias}){
  // Links between goals jump within the tree. On a goal's own page they open the other page.
  let at=k=>'#'+k;
  const link=k=>{const r=by[k];return `<a href="${at(r.k)}">${r.n} ${pow(r.t)}</a>`};
  const list=a=>a.length>1?`<ul>${a.map(x=>`<li>${x}</li>`).join('')}</ul>`:a[0];
  const row=(l,v)=>v?`<div><dt>${l}</dt><dd>${v}</dd></div>`:'';
  const srcs=r=>(r.links||[]).map(l=>`<a href="${esc(l[1])}" target="_blank" rel="noopener">${esc(l[0])}</a>`);
  const card=r=>`<div class="card"><dl>${
    row('Who',r.who&&esc(r.who)+(r.asof?`. ${/^\d|^[A-Z][a-z]+ \d/.test(r.asof)?(r.s==='ongoing'?'Last seen ':'')+esc(r.asof):esc(r.asof)}`:''))+
    row(r.s==='done'||r.s==='ongoing'?'Details':'Why',r.note&&pow(r.note))+
    row('Can you help?',r.help&&pow(r.help))+
    row('Done when',r.fin&&pow(r.fin))+
    row('Rough size (a guess)',r.size&&pow(r.size))+
    row('First step',r.first&&pow(r.first))+
    row('Waiting on',r.s==='waiting'&&list([...(r.on||[]).map(k=>link(k)),...(r.ontext?[esc(r.ontext)]:[])]))+
    row('Suits',r.fit&&esc(r.fit.join(', ')))+
    row('Leads to',r.nxt&&list(r.nxt.map(k=>link(k))))+
    row(r.s==='done'?'Result':'Links',r.links&&list(srcs(r)))
  }</dl></div>`;
  const subline=r=>{
    if(!r.s)return words(r.c);
    const x=r.s==='open'?`Suits ${esc((r.fit||['Anyone']).map(lower).join(', '))}`:r.s==='waiting'?(r.on?.length?'On '+r.on.map(k=>by[k].n).join(' and '):'On '+esc(lower(r.ontext||'something else'))):esc(r.who||'A volunteer');
    return `<span class="st">${NAME[r.s]}</span> · ${x}`};
  const node=r=>{
    const kids=ch[r.k];
    if(!kids)return `<li id="${r.k}" data-s="${r.s}" data-fit="${esc((r.fit||[]).join(','))}"><details class="goal"><summary><i class="dot ${r.s}"></i><span class="t">${pow(r.t)}</span><span class="sub">${r.n} · ${subline(r)}</span></summary>${card(r)}</details></li>`;
    return `<li id="${r.k}"><details class="goal up${r.d===2?' l2':''}"><summary><i class="dot"></i><span class="t">${pow(r.t)}</span><span class="sub">${r.n} · ${words(r.c)}</span></summary><div class="big">${big(r)}</div>${under(r)}</details></li>`};
  const big=r=>`<p>${pow(r.why)}</p><p><span class="small">Done when:</span> ${pow(r.fin)}</p>${r.links?`<p class="small">${srcs(r).join(' · ')}</p>`:''}`;
  const under=r=>`<ul class="kids">${ch[r.k].map(node).join('')}${(alias[r.k]||[]).map(x=>`<li class="also" data-also="${x.k}"><i class="dot"></i><a href="#${x.k}">${pow(x.t)}</a><span class="sub">Also serves this goal. Counted under ${x.n}.</span></li>`).join('')}</ul>`;
  const tree=root=>ch[root.k].map(r=>`<section class="line ${LINE[r.k]||'happen'}" id="${r.k}"><details open><summary><h2>${pow(r.t)}</h2><span class="sub">${r.n} · ${words(r.c)}</span></summary><div class="big">${big(r)}</div>${under(r)}</details></section>`).join('\n');

  // The page of a single goal, without the frame around it.
  const page=r=>{
    at=k=>'/'+k;
    const up=[];for(let x=by[r.p];x;x=by[x.p])up.unshift(x);
    const track=[...up,r].find(x=>x.d===1),kids=ch[r.k];
    const html=`<div class="line ${LINE[track.k]||'happen'}"><p class="up-to">${up.map(x=>`<a href="${x.p?at(x.k):'/tree'}">${pow(x.t)}</a>`).join(' › ')}</p>
<h1>${pow(r.t)}</h1>
<p class="sub">${r.n} · ${subline(r)}</p>
${kids?`<div class="big">${big(r)}</div><ul class="under">${kids.map(x=>`<li>${link(x.k)}<span class="sub">${subline(x)}</span></li>`).join('')}</ul>`:card(r)+acts(r)}
<p><a class="to-tree" href="/tree#${r.k}">Show it in the goal tree</a></p></div>`;
    at=k=>'#'+k;return html};
  return {tree,page};
}

// The small links under a task. They open a GitHub issue with the goal filled in.
const issue=(r,title,ask)=>`https://github.com/oskarkraak/2000hours.org/issues/new?title=${encodeURIComponent(`${title} ${r.n}: ${r.t}`)}&body=${encodeURIComponent(`Goal: ${url(r.k)}\n\n${ask.map(x=>x+'\n\n').join('')}`)}`;
export const acts=r=>`<p class="acts">${[
  r.s==='open'&&["I'm on it",'Say that you are working on this',issue(r,'Working on',['What you have done so far:','When you expect a result:','Help you could use:'])],
  r.s!=='done'&&['I finished it','Say that this is done',issue(r,'Finished',['Link to the result:','Name or group to credit on the page (optional):','Anything others should know:'])],
  ['Suggest fix','Suggest a change to this entry',issue(r,'Change to',['What should change:','Why:'])]
].filter(Boolean).map(([t,tip,u])=>`<a href="${esc(u)}" title="${tip}" target="_blank" rel="noopener">${t}</a>`).join('')}</p>`;

// Puts the finished site in dist/, with the goals written into tree.html and a page for each goal, such as /2k-C118.
// Cloudflare runs this on every push, as set in wrangler.jsonc.
// It never fails. If something is wrong, it says so on the page, so that nobody misses it.
import fs from 'node:fs';

const out='dist',SITE='https://2000hours.org';
const LEAVE_OUT=['.git','.gitignore','.wrangler','dist','node_modules','README.md','AGENTS.md','notes','notes.mjs','build.mjs','wrangler.jsonc'];
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(out);
for(const f of fs.readdirSync('.'))if(!LEAVE_OUT.includes(f))fs.cpSync(f,`${out}/${f}`,{recursive:true});
const source=fs.readFileSync('tree.html','utf8'),write=(name,text)=>fs.writeFileSync(`${out}/${name}`,text);
const plain=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`);
const MAIN='<main class="wrap" id="tree">';
const warning=list=>`<div class="wrap"><p class="warn">${list.map(plain).join('<br>')}</p></div>\n`;

try{
  const {load}=await import('./goals.js');
  let json;
  try{json=JSON.parse(fs.readFileSync('goals.json','utf8'))}catch(e){throw new Error(`goals.json: ${e.message}`)}
  const g=load(json);
  if(!source.includes(MAIN))throw new Error('tree.html has no place for the goals');
  const top=g.problems.length?warning(['There are mistakes in goals.json.',...g.problems]):'';
  const tree=source.replace(MAIN,()=>top+MAIN+g.tree(g.root));

  const styles=[...source.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('');
  const nav=source.match(/<nav[\s\S]*?<\/nav>/)[0].replace('index.html','/');
  const css=styles.replaceAll('url(fonts/','url(/fonts/')+`
.goal-page{padding-block:22px 60px;max-width:720px}
.goal-page .line{margin:0}
.goal-page h1{font-size:clamp(28px,6vw,40px);line-height:1.1;margin:14px 0 8px;padding-left:16px;border-left:8px solid var(--c)}
.goal-page .sub{font-size:15px}
.goal-page h1+.sub{margin-bottom:16px}
.up-to{font-size:14px;color:var(--mute)}
.goal-page .line .big{padding:0}
.under{display:grid;gap:12px;margin-top:20px}
.under a{font-weight:600}
.goal-page .acts{margin:2px 0 14px;font-size:15px;gap:0 18px}
.to-tree{display:inline-block;margin-top:14px;padding:11px 18px;border-radius:10px;background:var(--c);color:var(--on);font-weight:700;text-decoration:none}
`;
  const pages=g.rows.filter(r=>r.p).map(r=>{
    const about=plain(r.fin?`Done when: ${r.fin}`:r.note||r.t),title=plain(r.t);
    return [r.k,`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} (${r.k})</title>
<meta name="description" content="${about}">
<link rel="canonical" href="${SITE}/${r.k}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${about}">
<meta property="og:url" content="${SITE}/${r.k}">
<meta property="og:site_name" content="2000hours.org">
<meta property="og:type" content="article">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="/goal.css">
</head>
<body>
${nav}
<main class="wrap goal-page">
${g.page(r)}
</main>
</body>
</html>
`]});

  // Everything worked, so write it.
  for(const [k,html] of pages)write(`${k}.html`,html);
  write('goal.css',css);
  write('tree.html',tree);
  // The goals have their own pages now. Only names typed in lowercase still go to the tree.
  write('_redirects',['a','b','c','d'].map(x=>`/2k-${x}* /tree#2k-${x}:splat 302\n`).join(''));
  write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/','/tree',...pages.map(p=>'/'+p[0])].map(p=>`<url><loc>${SITE}${p}</loc></url>`).join('\n')}\n</urlset>\n`);
  write('robots.txt',`User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
  console.log(`Built the tree and ${pages.length} goal pages. ${g.problems.length?'Mistakes:\n'+g.problems.join('\n'):'No mistakes found.'}`);
}catch(e){
  console.error(e);
  write('tree.html',source.replace(MAIN,()=>warning(['The goals could not be shown, because the last update has a mistake.',e.message])+MAIN));
}

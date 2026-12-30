const fs=require('node:fs'),path=require('node:path')
// 内置登记只做回退。线上进程启动后 gallery.js 不再重新装载，而快照（public/）每次都从 GitHub 拉新的，
// 所以馆藏顺序和封面显示方式放在 public/museum/catalog.json 里，改它不用重新部署。
const builtin={
 existing:[
  ['wall-night','夜园','纹样','Night Garden'],['corridor','花窗回廊','庭园','Garden Corridor'],['quilt','一床拼布被','织物','Patchwork Quilt'],
  ['dragon-in-a-dragon','龙腹藏龙','数学','Dragon in a Dragon'],['wall-qinghua','青花','纹样','Blue and White'],['daughter-poems','花兒诗笺','诗笺','Poems from 花兒'],
  ['grow','花窗生长机','庭园','Living Window'],['wall-autumn','秋','纹样','Autumn'],['wall-meadow','草甸','纹样','Meadow'],
  ['windows','花漏窗','庭园','Garden Windows'],['walls','四面花墙','纹样','Four Patterned Walls'],
  ['mooncat','月亮上的黏土小猫','黏土','Clay Cat on the Moon'],
  ['crab-bucket','螃蟹桶控制面板','机器','Crab Bucket Control Panel'],
  ['crab-ridge','螃蟹桶刀刃图','机器','Crab Bucket Ridge Map'],
  ['crab-appeal','螃蟹桶申诉渠道实验','机器','Crab Bucket Appeal Channel'],
  ['fish-laser','发光的鱼','机器','Fish Skin Laser Workbench']
 ],
 whole:['windows','walls','quilt','grow','lantern','crab-ridge','fish-laser','crab-appeal']
}
const readCatalog=(dir,snapshot)=>{
 let raw
 try{raw=snapshot?snapshot.get('museum/catalog.json'):fs.readFileSync(path.join(dir,'museum','catalog.json'))}
 catch{return builtin}
 try{
  const c=JSON.parse(raw.toString('utf8'))
  if(!Array.isArray(c.existing)||!c.existing.length||c.existing.some(x=>!Array.isArray(x)||typeof x[0]!=='string'||typeof x[1]!=='string'))throw 0
  return {
   existing:c.existing.map(x=>[x[0],x[1],String(x[2]??''),String(x[3]??'')]),
   whole:Array.isArray(c.whole)?c.whole.map(String):builtin.whole
  }
 }catch{return builtin}
}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const num=n=>String(n).padStart(2,'0')
module.exports=(dir,html,url,snapshot)=>{
 const {existing,whole}=readCatalog(dir,snapshot)
 const files=(snapshot?[...snapshot.keys()].filter(f=>!f.includes('/')):fs.readdirSync(dir)).filter(f=>/\.html?$/i.test(f)&&!['index.html','404.html'].includes(f))
 const works=existing.filter(x=>files.includes(x[0]+'.html')).map(([slug,title,type,en],i)=>({slug,title,type,en,file:slug+'.html',id:i+1}))
 for(const file of files){
   if(works.some(w=>w.file===file))continue
   const src=(snapshot?snapshot.get(file).toString():fs.readFileSync(path.join(dir,file),'utf8')).slice(0,8000)
   const slug=file.replace(/\.html?$/i,'')
   const parts=(src.match(/<title>([^<]+)<\/title>/i)?.[1]||slug).split('·')
   const type=src.match(/<meta name="gallery" content="([^"]+)"/i)?.[1]||'新作'
   works.unshift({file,slug,title:parts[0].trim(),type,en:parts[1]?.trim()||'',id:works.length+1})
 }
 const cover=w=>{
   const ext=['webp','jpg','png'].find(k=>snapshot?snapshot.has('museum/'+w.slug+'.'+k):fs.existsSync(path.join(dir,'museum',w.slug+'.'+k)))
   return ext?`<img src="/museum/${encodeURIComponent(w.slug)}.${ext}" alt="" loading="lazy">`:`<span class="typography">${esc(w.title)}</span>`
 }
 const group=url.searchParams.get('room')||''
 const filtered=works.filter(w=>!group||group===w.type)
 const pages=Math.ceil(filtered.length/12)||1
 const p=Math.min(pages,Math.max(1,parseInt(url.searchParams.get('page'))||1))
 const link=(room,n=1)=>'/?room='+encodeURIComponent(room)+'&amp;page='+n+'#collection'
 const rooms=['',...new Set(works.map(w=>w.type))].map(r=>`<a href="${link(r)}" ${r===group?'aria-current="page"':''}>${esc(r||'全部')}</a>`).join('')
 const list=filtered.slice((p-1)*12,p*12).map(w=>`<a class="piece" href="/${encodeURIComponent(w.file)}"><div class="print ${whole.includes(w.slug)?'whole':''}">${cover(w)}</div><div class="tag"><small>${num(w.id)}</small><strong>${esc(w.title)}</strong><em>${esc(w.en)}</em></div></a>`).join('')
 const pager=pages>1?`<div class="pager">${p>1?`<a href="${link(group,p-1)}">← 上一页</a>`:'<span></span>'} ${p} / ${pages} ${p<pages?`<a href="${link(group,p+1)}">下一页 →</a>`:'<span></span>'}</div>`:''
 return html.replace('<!--GALLERY-->',()=>`<div class="heading"><h2>馆藏 <sup>${num(works.length)}</sup></h2><nav>${rooms}</nav></div><div class="grid">${list}</div>${pager}`)
}

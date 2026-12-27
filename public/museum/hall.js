
const exhibits=[['wall-night','夜园','Night Garden'],['quilt','一床拼布被','Patchwork Quilt'],['wall-qinghua','青花','Blue and White'],['dragon-in-a-dragon','龙腹藏龙','Dragon in a Dragon']]
let i=0
const el=id=>document.getElementById(id)
function move(d){
i=(i+d+exhibits.length)%exhibits.length
const [slug,title,en]=exhibits[i]
const img=el('image').firstElementChild
img.src='/museum/'+slug+'.webp';img.alt=title
img.style.objectFit=['quilt','dragon-in-a-dragon'].includes(slug)?'contain':'cover'
el('title').textContent=title;el('subtitle').textContent=en;el('count').textContent='0'+(i+1)+' — 04'
el('image').href=el('enter').href='/'+slug+'.html'
}
el('back').onclick=()=>move(-1);el('next').onclick=()=>move(1)

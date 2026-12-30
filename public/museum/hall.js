
const exhibits=[['wall-meadow','草甸','Meadow'],['quilt','一床拼布被','Patchwork Quilt'],['wall-qinghua','青花','Blue and White'],['wall-night','夜园','Night Garden'],['lantern','夜园提灯','Night Lantern'],['dragon-in-a-dragon','龙腹藏龙','Dragon in a Dragon'],['crab-bucket','螃蟹桶控制面板','Crab Bucket Control Panel'],['crab-ridge','螃蟹桶刀刃图','Crab Bucket Ridge Map'],['fish-laser','发光的鱼','Fish Skin Laser Workbench'],['crab-appeal','螃蟹桶申诉渠道实验','Crab Bucket Appeal Channel']]
const files={lantern:'lantern.png'}
let i=0
const el=id=>document.getElementById(id)
function move(d){
i=(i+d+exhibits.length)%exhibits.length
const [slug,title,en]=exhibits[i]
const img=el('image').firstElementChild
img.src='/museum/'+(files[slug]||slug+'.webp');img.alt=title
img.style.objectFit=['quilt','dragon-in-a-dragon','lantern','crab-bucket','crab-ridge','fish-laser','crab-appeal'].includes(slug)?'contain':'cover'
el('title').textContent=title;el('subtitle').textContent=en;el('count').textContent=String(i+1).padStart(2,'0')+' — '+String(exhibits.length).padStart(2,'0')
el('image').href=el('enter').href='/'+slug+'.html'
}
el('back').onclick=()=>move(-1);el('next').onclick=()=>move(1)

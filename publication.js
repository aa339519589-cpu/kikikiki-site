// Read only public assets, never execute server code from a downloaded revision.
// vendor/zip.cjs is the unzipSync export of fflate 0.8.2, bundled for --no-build.
const {unzipSync}=require('./vendor/zip.cjs')
const project='aa339519589-cpu/kikikiki-site'
async function fetchFile(url,ms,max){
  const r=await fetch(url,{headers:{'user-agent':'Kiki-Museum','cache-control':'no-cache'},signal:AbortSignal.timeout(ms),redirect:'error'})
  if(!r.ok) throw Error('HTTP '+r.status)
  const parts=[]
  for await(const buf of r.body){
    max-=buf.length
    if(max<0)throw Error('oversize')
    parts.push(buf)
  }
  return Buffer.concat(parts)
}
async function head(){
  const refs=await fetchFile('https://github.com/'+project+'.git/info/refs?service=git-upload-pack',4500,524288)
  const sha=refs.toString().match(/([a-f0-9]{40}) refs\/heads\/main(?:\x00|\n)/)?.[1]
  if(!sha)throw Error('no main')
  return sha
}
async function snapshot(sha){
  const zip=await fetchFile('https://codeload.github.com/'+project+'/zip/'+sha,16000,48*1024*1024)
  const prefix='kikikiki-site-'+sha+'/public/'
  let remaining=72*1024*1024
  const contents=unzipSync(zip,{filter:f=>{
    if(!f.name.startsWith(prefix)||f.name.endsWith('/'))return false
    const key=f.name.slice(prefix.length)
    if(key.includes('\\')||key.split('/').some(p=>!p||p.startsWith('.')))return false
    remaining-=f.originalSize
    if(remaining<0)throw Error('oversize')
    return true
  }})
  const files=new Map(Object.entries(contents).map(([k,v])=>[k.slice(prefix.length),Buffer.from(v)]))
  if(!files.get('index.html')?.includes('<!--GALLERY-->')||!files.has('museum/hall.js')||!files.has('museum/hall.css'))throw Error('incomplete')
  return files
}
let current={sha:null,files:null},checking,next=0,problem=null
async function edition(){
  if(checking)return checking
  if(Date.now()<next)return current
  checking=(async()=>{
    try{
      const sha=await head()
      if(sha!==current.sha)current={sha,files:await snapshot(sha)}
      problem=null
    }catch(err){problem=err.message==='oversize'?'size':err.message==='incomplete'?'incomplete':'upstream'}
    finally{next=Date.now()+(problem?20000:60000);checking=null}
    return current
  })()
  return checking
}
module.exports={edition,warning:()=>problem}

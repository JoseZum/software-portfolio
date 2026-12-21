// Build the phone's textures at their useful sizes. The originals also serve
// the zoomed desktop and the editor, so never overwrite them. Requires Sharp.
const sharp = require('sharp')
const fs = require('node:fs')
const path = require('node:path')
const root = path.resolve(__dirname,'../art')
const output = path.join(root,'phone')
fs.mkdirSync(output,{recursive:true})

// Keep all print dimensions next to the reader's choice of artwork.
const materials = [
  ['table',1728,75],['table-grain',824,79],['table-finish',800,76],
  ['binding',608,77],['binding-finish',396,74],
  ['vellum-recto',1136,74],['vellum-verso',1136,74],['grain',640,76]
]
async function build(list) {
  let total=0
  for(const [name,width,quality,alphaQuality=54] of list) {
    const file=path.join(root,name+'.webp')
    const dest=path.join(output,path.basename(file))
    const {size}=await sharp(file).resize({width,withoutEnlargement:true})
      .webp({quality,alphaQuality,smartSubsample:true,effort:6}).toFile(dest)
    total+=size
    console.log(name,fs.statSync(file).size,'->',size)
  }
  console.log('bytes:',total)
}
import('../assets.js').then(async ({ phoneCuts }) => {
  // itinerary.cjs prints both sizes from the same uncompressed source.
  await build(Object.entries(phoneCuts).filter(([name])=>name!=='itinerary').map(([name,size]) => [name,...size]))
  await build(materials)
}).catch(e=>{ console.error(e); process.exitCode=1 })

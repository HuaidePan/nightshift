const fs=require('fs'), esbuild=require('esbuild')
const js=esbuild.buildSync({entryPoints:['main.js'],bundle:true,minify:true,write:false,legalComments:'inline',format:'iife',target:'es2020'}).outputFiles[0].text
fs.mkdirSync('../outputs',{recursive:true})
fs.writeFileSync('../outputs/Nightshift.html',fs.readFileSync('index.html','utf8').replace('/*SCRIPT*/',()=>js.replace(/<\/script/gi,'<\\/script')).replace('/*CSS*/',()=>fs.readFileSync('style.css','utf8'))+'\n<!-- Three.js\n'+fs.readFileSync('node_modules/three/LICENSE','utf8')+' -->')

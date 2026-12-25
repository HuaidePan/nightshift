const {chromium}=require('playwright-core');
(async()=>{
let browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader','--no-first-run','--allow-file-access-from-files']});
try{
let p=await browser.newPage({viewport:{width:+process.env.W||1440,height:+process.env.H||900}});
p.on('pageerror',e=>console.error(e.stack));p.on('console',m=>console.log(m.text().slice(0,2500)));
if(!process.argv[2])return console.log(await p.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')));
await p.goto('file://'+process.cwd()+'/../outputs/Nightshift.html'+(process.env.Q||''),{waitUntil:'load'});
await p.waitForTimeout(1200);
await eval('(async()=>{'+process.argv[2]+'})()')
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

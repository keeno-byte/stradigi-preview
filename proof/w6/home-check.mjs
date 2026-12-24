import { createRequire } from "node:module";
import { createServer } from "node:http"; import { readFileSync, existsSync, statSync } from "node:fs"; import { join, extname } from "node:path";
const require = createRequire("/Users/keenoarrington/twa-thanos/package.json"); const { chromium } = require("playwright");
const SITE=process.argv[2]; const M={".html":"text/html",".js":"text/javascript",".css":"text/css",".webp":"image/webp",".png":"image/png",".jpg":"image/jpeg",".glb":"model/gltf-binary",".json":"application/json"};
const srv=createServer((q,r)=>{let p=decodeURIComponent(q.url.split("?")[0]);const f=join(SITE,p);if(!existsSync(f)||statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{"content-type":M[extname(f)]||"application/octet-stream"});r.end(readFileSync(f));});
await new Promise(o=>srv.listen(0,"127.0.0.1",o)); const B="http://127.0.0.1:"+srv.address().port;
const b=await chromium.launch({executablePath:"/Users/keenoarrington/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",args:["--use-angle=metal","--enable-gpu"]});
for (const pre of ["none","tabwalk"]) {
const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}); const p=await c.newPage(); await p.goto(B+"/index.html");
await p.waitForTimeout(800);
if(pre==="tabwalk"){for(let i=0;i<44;i++)await p.keyboard.press("Tab");}
const info=await p.evaluate(()=>document.activeElement.className+"|"+document.activeElement.tagName);
await p.evaluate(()=>scrollTo({top:6000,behavior:"instant"})); await p.waitForTimeout(500);
await p.keyboard.press("Home"); const curve=[]; for(let t=0;t<6;t++){await p.waitForTimeout(500);curve.push(Math.round(await p.evaluate(()=>scrollY)));}
const act=await p.evaluate(()=>document.activeElement.className+"|"+document.activeElement.tagName);
console.log(pre, info, "->", act, curve.join(","));
await c.close();}
await b.close(); srv.close();

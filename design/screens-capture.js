const http=require('http'),fs=require('fs'),path=require('path');
const { chromium } = require('playwright');
const { makeFixture } = require('../tests/fixture.js');
const ROOT=require('path').join(__dirname,'..','renderer');
const srv=http.createServer((q,r)=>{ let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0])); if(!fs.existsSync(f)||fs.statSync(f).isDirectory()) f=path.join(ROOT,'index.html');
  const ext=path.extname(f); r.writeHead(200,{'Content-Type':{'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'}[ext]||'application/octet-stream'}); r.end(fs.readFileSync(f)); });
srv.listen(8766, async ()=>{
  const b=await chromium.launch(); const p=await b.newPage({viewport:{width:390,height:844}});
  await p.goto('http://127.0.0.1:8766/index.html');
  const fx=makeFixture(); fx.settings.theme='dark';
  await p.evaluate(d=>{localStorage.clear();localStorage.setItem('gymtrack-data',d);},JSON.stringify(fx));
  await p.reload(); await p.waitForTimeout(500);
  const out=[];
  for (const [r,label] of [['today','Σήμερα'],['workout','Προπόνηση'],['food','Διατροφή'],['progress','Πρόοδος']]) {
    await p.evaluate(x=>go(x), r); await p.waitForTimeout(400);
    // ενσωμάτωση εικόνων (logo.svg) ως data URI
    const html = await p.evaluate(()=>{ const a=document.querySelector('.app').cloneNode(true); a.querySelectorAll('img').forEach(i=>{ i.remove(); }); return a.outerHTML; });
    out.push(`<div class="screen" data-name="ENYO · ${label}" style="width:390px;height:844px;overflow:hidden;position:relative;background:var(--bg)">${html}</div>`);
  }
  const theme = await p.evaluate(()=>document.documentElement.outerHTML.match(/<html[^>]*>/)[0]);
  let css=fs.readFileSync(ROOT+'/css/app.css','utf8').replace(/@font-face[^}]*}/,'').replace(/@media \(max-width: \d+px\)/g,'@media all').replace('@media (display-mode: standalone) and (max-width: 640px)','@media all');
  const doc=`<!DOCTYPE html>${theme}<head><meta charset="utf-8"><style>${css}
  body{overflow:visible;display:flex;gap:80px;padding:40px;background:#2a2d33;width:auto;height:auto}
  .screen .app{height:844px!important;width:390px!important}
  .screen .main{overflow:hidden}
  </style></head><body>${out.join('\n')}</body></html>`;
  fs.writeFileSync(''+__dirname+'/screens.html',doc);
  await p.setViewportSize({width:1900,height:930}); await p.setContent(doc); await p.waitForTimeout(500);
  await p.screenshot({path:''+__dirname+'/check.png'});
  console.log('bytes', doc.length); await b.close(); srv.close();
});

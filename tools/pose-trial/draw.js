const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const root=process.argv[2],outd=process.argv[3];const T={js:'text/javascript',html:'text/html',css:'text/css',webp:'image/webp'};
const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':T[f.split('.').pop()]||'application/octet-stream'});r.end(d)})}).listen(0,'127.0.0.1',async()=>{
 const b=await chromium.launch(),g=await b.newPage();g.on('pageerror',e=>console.log('ERR',e.message));await g.goto(`http://127.0.0.1:${s.address().port}/index.html`);await g.waitForFunction('window.modelDraw&&window.lookPacked&&window.sbsCast',{timeout:60000});
 const L=JSON.parse(fs.readFileSync(process.argv[4]));
 for(const [n,w,k] of L){const u=await g.evaluate(async([w,k])=>{const u=await modelDraw(w,k),im=new Image();im.src=u;await im.decode();const c=document.createElement('canvas');c.width=96;c.height=128;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(im,0,0,96,128);return c.toDataURL()},[w,k]);fs.writeFileSync(path.join(outd,n+'.png'),Buffer.from(u.split(',')[1],'base64'))}
 if(!L.length)console.log(await g.evaluate("JSON.stringify([LK.clean({b:'athletic'},{g:'M'}),LK.clean({b:'fit'},{g:'F'})])"));
 await b.close();s.close()});

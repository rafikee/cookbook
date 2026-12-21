// Local preview with the same SPA fallback nginx uses: node scripts/dev-server.js
const http=require('http'),fs=require('fs'),path=require('path');
const root=process.argv[2]||require('path').join(__dirname,'..','site');const port=+process.env.PORT||8765;const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
http.createServer((q,s)=>{let p=decodeURIComponent(q.url.split('?')[0]);let f=path.join(root,p);
 if(!fs.existsSync(f)||fs.statSync(f).isDirectory())f=path.join(root,'index.html');
 s.writeHead(200,{'content-type':T[path.extname(f)]||'text/plain'});fs.createReadStream(f).pipe(s)}).listen(port,()=>console.log('http://localhost:'+port));

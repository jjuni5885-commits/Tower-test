const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const S=6;const p=await b.newPage({viewport:{width:Math.round(103.2*S),height:Math.round(168.2*S)}});
for(const f of fs.readdirSync('.').filter(f=>f.endsWith('.svg'))){const svg=fs.readFileSync(f,'utf8').replace('<svg width="103.2" height="168.2"','<svg width="100%" height="100%"');
await p.setContent(`<body style="margin:0;background:transparent">${svg}</body>`);await p.screenshot({path:f.replace('.svg','.png'),omitBackground:true});}
await b.close();})();

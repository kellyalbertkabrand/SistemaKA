const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
(async()=>{const deck=JSON.parse(fs.readFileSync('project/deck.json'));const css=fs.readFileSync('project/deck.css','utf8');
const font=fs.readFileSync('outfit.css','utf8');
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
fs.mkdirSync('png',{recursive:true});const ids=process.argv.slice(2).length?process.argv.slice(2):deck.order;
for(const id of ids){let h=fs.readFileSync(`project/slides/${id}.html`,'utf8').replace(/src="\/_blob\/[^"]+"/g,'src="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22300%22 height=%2295%22><rect width=%22300%22 height=%2295%22 fill=%22%23152535%22 opacity=%22.25%22/></svg>"');
await p.setContent(`<html><head><style>${font}*{margin:0;box-sizing:content-box}body{margin:0}section{width:1920px;height:1080px;position:relative;box-sizing:border-box;overflow:hidden;text-wrap:pretty}b{font-weight:700}aside{display:none}${css}</style></head><body>${h}</body></html>`);
await p.evaluate(()=>document.fonts.ready);
const over=await p.evaluate(()=>{const r=[];document.querySelectorAll('section *').forEach(e=>{if(e.closest('aside'))return;const b=e.getBoundingClientRect();if(e.classList.contains('pilula')||e.classList.contains('rodape')||e.classList.contains('logo-ka'))return;if(b.bottom>921&&b.height>0)r.push(e.tagName+'.'+e.className+' '+Math.round(b.bottom));});return r.slice(0,5)});
if(over.length)console.log(id,'OVER',over);
await p.screenshot({path:`png/${id}.png`});}
await b.close();})();

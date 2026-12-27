function formatCityIdentity(value){
 const match=String(value).trim().match(/^(\d+)\s*[|•:–—-]?\s*(\p{L}[\p{L}\p{M}\s.'’\-]*)$/u);
 if(!match)throw new Error('No campo ID e nome na cidade, informe primeiro o ID numérico e depois o nome. Ex.: 12345 | Clóvis Silva');
 return match[1]+' | '+match[2].trim().replace(/\s+/g,' ');
}
async function makePdf(v){
if(typeof PDFLib==='undefined')throw new Error('O gerador ainda está carregando. Atualize a página e tente novamente.');
const {PDFDocument,PDFName,PDFString,rgb}=PDFLib;
const response=await fetch('assets/termo-base.pdf',{signal:AbortSignal.timeout(20000)});if(!response.ok)throw new Error('Não foi possível carregar o modelo.');
const doc=await PDFDocument.load(await response.arrayBuffer());doc.registerFontkit(fontkit);const fontResponse=await fetch('assets/arial.ttf',{signal:AbortSignal.timeout(20000)});if(!fontResponse.ok)throw new Error('Não foi possível carregar a fonte Arial.');const font=await doc.embedFont(await fontResponse.arrayBuffer(),{subset:true});const pages=doc.getPages();for(const page of pages){page.node.wrapContentStreams(doc.context.register(doc.context.flateStream("q\n")),doc.context.register(doc.context.flateStream("\nQ")));}
function write(pi,value,x,top,maxWidth,size=16){const text=String(value).trim();let fs=size;while(font.widthOfTextAtSize(text,fs)>maxWidth&&fs>6)fs-=.25;if(font.widthOfTextAtSize(text,fs)>maxWidth)throw new Error('Um dos nomes é muito longo. Reduza o texto e tente novamente.');pages[pi].drawText(text,{x,y:842-top,size:fs,font,color:rgb(0,0,0)});}
write(0,v.nome,108,252,235);write(0,formatCityIdentity(v.cidade),171,274,260);write(0,v.email,77,295,195,16);write(1,v.assinatura,190,487,193,16);
const cargos=['Ajudante','Suporte','Moderador','Administrador'];const index=cargos.indexOf(v.cargo);if(index<0)throw new Error('Selecione um cargo.');write(1,'X',93,573+index*22.1504,11,12);
write(0,'X',93,593,11,12);
const [ano,mes,dia]=v.data.split('-');write(1,`${dia}/${mes}/${ano}`,402,707,124,16);
const rulesLink=doc.context.register(doc.context.obj({Type:'Annot',Subtype:'Link',Rect:[72,308,333,328],Border:[0,0,0],A:{Type:'Action',S:'URI',URI:PDFString.of('https://www.regraslotusgroup.com.br')}}));pages[0].node.addAnnot(rulesLink);
doc.setTitle('Termo de responsabilidade - Lotus Group');doc.setAuthor('Lotus Group');return doc.save();
}

const $=id=>document.getElementById(id);
const form=$('form'),terms=$('terms'),signature=$('signature'),intro=$('intro');
const now=new Date();form.elements.data.value=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
let active='intro',page=1,visitedSecond=false,currentPdfUrl=null,currentPdfBlob=null,currentPdfDataUrl=null,currentPdfName='Termo_STAFF.pdf';
function show(stage){
  active=stage;intro.hidden=stage!=='intro';terms.hidden=stage!=='terms';signature.hidden=stage!=='signature';
  window.staffAnalyticsView?.(stage);
  document.body.dataset.stage=stage;window.scrollTo({top:0,behavior:'instant'});
  if(stage==='terms')$('term-title').focus({preventScroll:true});
  if(stage==='signature')$('form-title').focus({preventScroll:true});
  if(stage==='intro')$('start').focus({preventScroll:true});
}
function updateAgree(){ $('agree').disabled=!visitedSecond; $('to-form').disabled=!visitedSecond||!$('agree').checked; }
function setPage(n){page=n;$('part1').hidden=n!==1;$('part2').hidden=n!==2;$('page-count').textContent=n+' / 2';$('previous-page').disabled=n===1;$('next-page').disabled=n===2;$('document').scrollTop=0;if(n===2){visitedSecond=true;window.staffAnalyticsEvent?.('staff_term_part2')}updateAgree(); }
$('brand').addEventListener('click',e=>{e.preventDefault();show('intro')});
$('start').addEventListener('click',()=>show('terms'));
$('back-intro').addEventListener('click',()=>show('intro'));
$('next-page').addEventListener('click',()=>{setPage(2);$('document').focus()});
$('previous-page').addEventListener('click',()=>{setPage(1);$('document').focus()});
$('agree').addEventListener('change',updateAgree);
$('to-form').addEventListener('click',()=>{if(visitedSecond&&$('agree').checked)show('signature')});
$('back-terms').addEventListener('click',()=>show('terms'));
const result=$('result'),status=$('status'),button=$('download'),saveLink=$('save-pdf'),openLink=$('open-pdf'),saveStatus=$('save-status');
function clearPdf(){
  if(currentPdfUrl)URL.revokeObjectURL(currentPdfUrl);
  currentPdfUrl=null;currentPdfBlob=null;currentPdfDataUrl=null;openLink.removeAttribute('href');saveStatus.textContent='';
}
form.addEventListener('input',()=>{result.hidden=true;status.textContent='';clearPdf()});
function dataUrlOf(blob){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
function downloadFile(blob,name){
  // An attachment, not a navigation: the browser saves to its configured
  // Downloads folder (or asks where to save, depending on its preferences).
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=name;a.style.display='none';
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),120000);
}
function frameAllowsDownload(){
  if(window.self===window.top)return true;
  try{
    const frame=window.frameElement;
    return !!frame&&(!frame.hasAttribute('sandbox')||frame.sandbox.contains('allow-downloads'));
  }catch{return false}
}
function downloadFromSeparateContext(dataUrl,name){
  // A Site embedded in a cross-origin/sandboxed preview may be prohibited
  // from downloading. Use the user gesture to open a temporary download
  // context, never navigate to the filled PDF viewer.
  const popup=window.open('about:blank','_blank');
  if(!popup)return false;
  try{
    const doc=popup.document;
    doc.title='Baixando termo STAFF';
    doc.documentElement.lang='pt-BR';
    doc.body.style.cssText='margin:0;min-height:100vh;display:grid;place-items:center;background:#100508;color:#f6e1df;font-family:Arial,sans-serif';
    const box=doc.createElement('main');
    box.style.cssText='padding:36px;max-width:440px;text-align:center';
    const title=doc.createElement('h1');title.textContent='Baixando termo STAFF';
    const note=doc.createElement('p');note.textContent='Download solicitado. Se não começar, clique abaixo.';
    const link=doc.createElement('a');link.href=dataUrl;link.download=name;link.textContent='Baixar novamente';
    link.style.cssText='display:inline-block;margin-top:14px;padding:14px 24px;background:#a81d35;color:white;border-radius:999px;text-decoration:none;font-weight:bold';
    box.append(title,note,link);doc.body.append(box);
    // Trigger the actual downloadable file in the top-level context.
    link.click();
    try{popup.opener=null}catch{}
    // The temporary page is not the PDF and can close once the download
    // has been handed off to the browser.
    setTimeout(()=>{try{if(!popup.closed)popup.close()}catch{}},5500);
    return true;
  }catch{
    try{popup.close()}catch{}
    return false;
  }
}
saveLink.addEventListener('click',()=>{
  if(!currentPdfBlob||!currentPdfUrl){saveStatus.textContent='Gere o termo novamente antes de baixar.';return}
  const blob=currentPdfBlob,filename=currentPdfName;
  if(frameAllowsDownload()){
    downloadFile(blob,filename);
  }else if(!currentPdfDataUrl||!downloadFromSeparateContext(currentPdfDataUrl,filename)){
    // If popups are blocked, still request a conventional file download.
    downloadFile(blob,filename);
  }
  window.staffAnalyticsEvent?.('staff_pdf_download');
  saveStatus.textContent='Download solicitado. Confira a pasta Downloads do navegador.';
});

form.addEventListener('submit',async event=>{
  event.preventDefault();if(!visitedSecond||!$('agree').checked){show('terms');return}if(!form.reportValidity())return;
  button.disabled=true;result.hidden=true;status.textContent='Preparando seu PDF…';
  try{
   const values=Object.fromEntries(new FormData(form));
   for(const key of ['nome','cidade','email','assinatura'])if(!values[key].trim())throw new Error('Preencha todos os campos.');
   const bytes=await makePdf(values);
   clearPdf();
   currentPdfName='Termo_STAFF_'+(values.nome.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,100)||'Brasil_RP')+'.pdf';
   currentPdfBlob=new Blob([bytes],{type:'application/pdf'});
   currentPdfDataUrl=await dataUrlOf(currentPdfBlob);
   currentPdfUrl=URL.createObjectURL(currentPdfBlob);
   openLink.href=currentPdfUrl;result.hidden=false;window.staffAnalyticsEvent?.('staff_pdf_generated');status.textContent='';result.scrollIntoView({block:'nearest'});saveLink.focus({preventScroll:true});
  }catch(error){status.textContent=error.name==='TimeoutError'?'O modelo demorou para carregar. Tente novamente.':error.message||'Não foi possível gerar o PDF. Tente novamente.';}
  finally{button.disabled=false;}
});
setPage(1);
const canvas=$('embers'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
if(!reduced.matches){
 const ctx=canvas.getContext('2d');let w=0,h=0,particles=[],last=0;
 function resize(){w=innerWidth;h=innerHeight;const dpr=Math.min(devicePixelRatio||1,2);canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);particles=Array.from({length:Math.min(48,Math.max(18,Math.floor(w/30)))},()=>({x:Math.random()*w,y:Math.random()*h,s:.4+Math.random()*1.3,v:5+Math.random()*11,a:.10+Math.random()*.37,t:Math.random()*9}));}
 function animate(t){let dt=Math.min((t-last)/1000,.05);last=t;ctx.clearRect(0,0,w,h);for(const p of particles){p.y-=p.v*dt;p.x+=Math.sin(p.t+t/4000)*6*dt;if(p.y<-4){p.y=h+4;p.x=Math.random()*w}if(p.x<-5)p.x=w;if(p.x>w+5)p.x=0;ctx.globalAlpha=p.a*(.6+.4*Math.sin(p.t+t/900));ctx.fillStyle='#e04c54';ctx.beginPath();ctx.arc(p.x,p.y,p.s,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;requestAnimationFrame(animate)}
 resize();window.addEventListener('resize',resize,{passive:true});requestAnimationFrame(animate)
}

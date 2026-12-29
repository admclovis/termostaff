function formatCityIdentity(value){
 const match=String(value).trim().match(/^(\d+)\s*[|•:–—-]?\s*(\p{L}[\p{L}\p{M}\s.'’\-]*)$/u);
 if(!match)throw new Error('No campo ID e nome na cidade, informe primeiro o ID numérico e depois o nome. Ex.: 12345 | Clóvis Silva');
 return match[1]+' - '+match[2].trim().replace(/\s+/g,' ');
}
async function makePdf(v){
 if(typeof PDFLib==='undefined')throw new Error('O gerador ainda está carregando. Atualize a página e tente novamente.');
 const {PDFDocument,StandardFonts,rgb}=PDFLib;
 const [response,fontResponse]=await Promise.all([
  fetch('assets/termo-lotus-v2.pdf',{signal:AbortSignal.timeout(20000)}),
  fetch('assets/arial.ttf',{signal:AbortSignal.timeout(20000)})
 ]);
 if(!response.ok)throw new Error('Não foi possível carregar o modelo.');
 if(!fontResponse.ok)throw new Error('Não foi possível carregar a fonte Arial.');
 const doc=await PDFDocument.load(await response.arrayBuffer());
 doc.registerFontkit(fontkit);
 const font=await doc.embedFont(await fontResponse.arrayBuffer(),{subset:true});
 const bold=await doc.embedFont(StandardFonts.HelveticaBold);
 const pages=doc.getPages();
 if(pages.length!==2)throw new Error('O modelo do termo está incompleto.');
 for(const page of pages)page.node.wrapContentStreams(doc.context.register(doc.context.flateStream('q\n')),doc.context.register(doc.context.flateStream('\nQ')));
 const white=rgb(1,1,1),black=rgb(0,0,0);
 const clean=value=>String(value).trim().replace(/\s+/g,' ');
 function cover(page,x,top,w,h){
  page.drawRectangle({x,y:page.getHeight()-top-h,width:w,height:h,color:white});
 }
 function write(page,value,x,top,maxWidth,size=14,align='left'){
  const text=clean(value);let fs=size;
  while(font.widthOfTextAtSize(text,fs)>maxWidth&&fs>6)fs-=.25;
  const width=font.widthOfTextAtSize(text,fs);
  if(width>maxWidth)throw new Error('Um dos nomes é muito longo. Reduza o texto e tente novamente.');
  page.drawText(text,{x:align==='right'?x+maxWidth-width:x,y:page.getHeight()-top,size:fs,font,color:black});
 }
 // The new model is a PDF made from two full-page images. Preserve its
 // artwork and static wording; reflow only the paragraph with personal data.
 const chunks=[
  [`Eu, ${clean(v.nome)}, Portador do ID e nome na cidade: ${formatCityIdentity(v.cidade)} e e-mail ${clean(v.email)}, venho por meio deste instrumento, declarar `,font],
  ['estar ciente do trabalho voluntário, sem fins lucrativos,',bold],
  [' realizado nos ',font],
  ['SERVIDORES DA LOTUS GROUP (Brasil Roleplay, Alta RJ, Vice City, Distrito)',bold],
  [' pelo prazo de 30 DIAS, a contar desta data. Declaro ter lido e estar de acordo com todas as regras que os SERVIDORES LOTUS GROUP presa, assumindo o compromisso de cumpri-la e respeitá-la em todas as minhas atividades no servidor.',font]
 ];
 const left=37.4,lineWidth=520.8;
 function layout(size){
  const tokens=chunks.flatMap(([text,f])=>text.trim().split(/\s+/).flatMap(word=>{
   // Long unbroken emails can wrap rather than overflow the margin.
   if(f.widthOfTextAtSize(word,size)<=lineWidth)return [{word,f}];
   const parts=[];let part='';
   for(const ch of word){
    if(part&&f.widthOfTextAtSize(part+ch,size)>lineWidth){parts.push({word:part,f});part='';}
    part+=ch;
   }
   if(part)parts.push({word:part,f});
   return parts;
  }));
  const lines=[];let line=[],width=0;
  const space=font.widthOfTextAtSize(' ',size);
  for(const token of tokens){
   const w=token.f.widthOfTextAtSize(token.word,size);
   if(w>lineWidth)return null;
   if(line.length&&width+space+w>lineWidth){lines.push({line,width});line=[];width=0;}
   if(line.length)width+=space;
   line.push({...token,w});width+=w;
  }
  if(line.length)lines.push({line,width});return {lines,space};
 }
 let size=13.1,measure;
 for(;size>=9;size-=.25){
  measure=layout(size);
  if(measure&&measure.lines.length<=8)break;
 }
 if(size<9||!measure||measure.lines.length>8)throw new Error('Os dados são longos demais para o termo. Reduza o texto e tente novamente.');
 const first=pages[0];
 cover(first,36,190,524,119);
 const step=Math.min(20.2,132/Math.max(1,measure.lines.length-1));
 measure.lines.forEach(({line,width},i)=>{
  let x=left;
  const justified=line.length>1?measure.space+(lineWidth-width)/(line.length-1):measure.space;
  const gap=i===measure.lines.length-1||justified>measure.space*2.5?measure.space:justified;
  for(const token of line){
   first.drawText(token.word,{x,y:first.getHeight()-204-i*step,size,font:token.f,color:black});
   x+=token.w+gap;
  }
 });
 const second=pages[1];
 const signatureText=clean(v.assinatura);
 if(font.widthOfTextAtSize(signatureText,14)<=361)write(second,signatureText,38,387,361,14);
 else{
  const lines=[];let line='';
  for(const word of signatureText.split(' ')){
   const next=line?line+' '+word:word;
   if(line&&font.widthOfTextAtSize(next,13)>361){lines.push(line);line=word;}else line=next;
  }
  if(line)lines.push(line);
  if(lines.length<=3&&lines.every(l=>font.widthOfTextAtSize(l,13)<=361)){
   lines.forEach((l,i)=>write(second,l,38,387-15*(lines.length-1-i),361,13));
  }else write(second,signatureText,38,387,361,14);
 }
 const cargos=['Helper','Suporte','Moderador'];
 const index=cargos.indexOf(v.cargo);
 if(index<0)throw new Error('Selecione um cargo.');
 // Check precisely the selected role. The original sample check was cleared.
 const x=39.3,top=446.9+20.3*index,y=second.getHeight()-top;
 second.drawLine({start:{x,y:y-3.1},end:{x:x+2.1,y:y-5.5},thickness:1.05,color:black});
 second.drawLine({start:{x:x+2.1,y:y-5.5},end:{x:x+6.3,y:y-.5},thickness:1.05,color:black});
 const [ano,mes,dia]=v.data.split('-');
 write(second,`${dia}/${mes}/${ano}`,500,556.6,58.2,11,'right');
 doc.setTitle('Termo de responsabilidade - Lotus Group');doc.setAuthor('Lotus Group');
 return doc.save();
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
   if(frameAllowsDownload()){downloadFile(currentPdfBlob,currentPdfName);window.staffAnalyticsEvent?.('staff_pdf_download');saveStatus.textContent='Download solicitado. Confira a pasta Downloads do navegador.';}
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



const toggle=document.querySelector('.menu-toggle');const nav=document.querySelector('#menu');toggle.addEventListener('click',()=>{const state=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(state))});nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');toggle.setAttribute('aria-expanded','false')}));document.querySelector('.mobile-contact').addEventListener('click',()=>{nav.classList.remove('open');toggle.setAttribute('aria-expanded','false')});

document.querySelectorAll('.service-check').forEach(box=>{
 const checks=[...box.querySelectorAll('input[type="checkbox"]')],counter=box.querySelector('.check-count');
 const update=()=>{counter.textContent=checks.filter(c=>c.checked).length+' de '+checks.length+' itens selecionados'};
 checks.forEach(c=>c.addEventListener('change',update));box.querySelector('.check-reset').addEventListener('click',()=>{checks.forEach(c=>c.checked=false);update()});
 update();
});

const guideStart=document.querySelector('#guide-start'),guidePanels=[...document.querySelectorAll('[data-guide-panel]')];
function showGuideGroup(key){
 const panel=guidePanels.find(p=>p.dataset.guidePanel===key);
 guideStart.hidden=Boolean(panel);guidePanels.forEach(p=>p.hidden=p!==panel);
 if(panel){panel.querySelector('h2').focus({preventScroll:true});panel.scrollIntoView({block:'nearest',behavior:'instant'});}
 else {guideStart.querySelector('button').focus({preventScroll:true});}
}
document.querySelectorAll('[data-guide-group]').forEach(button=>button.addEventListener('click',()=>showGuideGroup(button.dataset.guideGroup)));
document.querySelectorAll('.guide-back').forEach(button=>button.addEventListener('click',()=>showGuideGroup(null)));

document.querySelectorAll('.print-resource').forEach(button=>button.addEventListener('click',()=>window.print()));
const resourceFilters=[...document.querySelectorAll('[data-resource-filter]')], resourceCards=[...document.querySelectorAll('[data-resource-category]')];
resourceFilters.forEach(button=>button.addEventListener('click',()=>{
 resourceFilters.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
 resourceCards.forEach(card=>card.hidden=button.dataset.resourceFilter!=='all'&&card.dataset.resourceCategory!==button.dataset.resourceFilter);
}));

if(document.querySelector('#expense-rows')){
const expenseCategories=['Moradia','Alimentação','Educação','Saúde','Transporte','Vestuário e higiene','Atividades e lazer','Outras despesas'];
const frequencies={mensal:['Mensal',1],trimestral:['Trimestral',3],semestral:['Semestral',6],anual:['Anual',12],eventual:['Eventual',0]};
const currency=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
const expenseRows=document.querySelector('#expense-rows'),expenseFeedback=document.querySelector('#expense-feedback'),expenseSummary=document.querySelector('#expense-summary'),expensePrintRows=document.querySelector('#expense-print-rows'),expensePrintButton=document.querySelector('#expense-print');
let expenseSerial=0;
function parseExpense(raw){
 const t=raw.trim();if(!t)return null;
 if(!/^\d{1,7}([,.]\d{1,2})?$/.test(t))return NaN;
 const parts=t.replace(',','.').split('.');return Number(parts[0])*100+Number((parts[1]||'').padEnd(2,'0'));
}
function expenseCalculation(entries){
 const totals=new Map();let monthly=0,eventual=0,invalid=0,valid=0;
 for(const entry of entries){
  const cents=parseExpense(entry.value);
  if(cents===null)continue;
  if(!Number.isSafeInteger(cents)||!Object.hasOwn(frequencies,entry.frequency)||!expenseCategories.includes(entry.category)){invalid++;continue;}
  valid++;
  const rec=totals.get(entry.category)||{monthly:0,eventual:0};
  const divisor=frequencies[entry.frequency][1];
  if(divisor){const m=cents/divisor;rec.monthly+=m;monthly+=m;}else{rec.eventual+=cents;eventual+=cents;}
  totals.set(entry.category,rec);
 }
 return {monthly,eventual,invalid,valid,totals};
}
function makeNode(tag,txt,cls){const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;if(cls)el.className=cls;return el;}
function createExpenseRow(initial='Moradia'){
 if(expenseRows.children.length>=60){expenseFeedback.textContent='Limite de 60 linhas nesta sessão.';return;}
 const id=++expenseSerial,row=makeNode('div',undefined,'expense-row');
 const cat=makeNode('select');cat.setAttribute('aria-label','Categoria da despesa '+id);
 for(const category of expenseCategories){const opt=makeNode('option',category);opt.value=category;cat.append(opt);}cat.value=initial;
 const val=makeNode('input');val.type='text';val.inputMode='decimal';val.autocomplete='off';val.placeholder='0,00';val.maxLength=10;val.setAttribute('aria-label','Valor da despesa '+id);
 const freq=makeNode('select');freq.setAttribute('aria-label','Frequência da despesa '+id);
 for(const [key,[label]] of Object.entries(frequencies)){const opt=makeNode('option',label);opt.value=key;freq.append(opt);}freq.value='mensal';
 const remove=makeNode('button','×','expense-remove');remove.type='button';remove.setAttribute('aria-label','Remover despesa '+id);
 for(const [label,el] of [['Categoria',cat],['Valor (R$)',val],['Frequência',freq]]){const wrap=makeNode('label');wrap.append(makeNode('span',label),el);row.append(wrap);}
 row.append(remove);expenseRows.append(row);row._expense={cat,val,freq};
 for(const el of [cat,val,freq])el.addEventListener(el===val?'input':'change',updateExpenses);
 remove.addEventListener('click',()=>{row.remove();updateExpenses();});updateExpenses();
}
function updateExpenses(){
 const entries=[...expenseRows.children].map(row=>{
  const {cat,val,freq}=row._expense;const cents=parseExpense(val.value);val.setAttribute('aria-invalid',String(Number.isNaN(cents)));return {category:cat.value,value:val.value,frequency:freq.value};
 });
 const result=expenseCalculation(entries);const fmt=c=>currency.format(Math.round(c)/100);
 document.querySelector('#expense-monthly').textContent=fmt(result.monthly);
 document.querySelector('#expense-eventual').textContent=fmt(result.eventual);
 expenseSummary.replaceChildren();expensePrintRows.replaceChildren();
 if(!result.valid){const tr=makeNode('tr');const td=makeNode('td','Nenhuma despesa informada.');td.colSpan=3;tr.append(td);expenseSummary.append(tr);}
 for(const category of expenseCategories){const rec=result.totals.get(category);if(rec){const tr=makeNode('tr');tr.append(makeNode('td',category),makeNode('td',fmt(rec.monthly)),makeNode('td',fmt(rec.eventual)));expenseSummary.append(tr);}}
 for(const e of entries){const cents=parseExpense(e.value);if(Number.isSafeInteger(cents)){const tr=makeNode('tr');tr.append(makeNode('td',e.category),makeNode('td',fmt(cents)),makeNode('td',frequencies[e.frequency][0]));expensePrintRows.append(tr);}}
 document.querySelector('#expense-invalid-note').hidden=!result.invalid;
 expenseFeedback.textContent=result.invalid?'Revise os valores destacados. Use até duas casas decimais, sem separador de milhar.':'';
 expensePrintButton.disabled=!result.valid||Boolean(result.invalid);
}
function resetExpenses(){expenseRows.replaceChildren();expenseSerial=0;for(const c of expenseCategories.slice(0,6))createExpenseRow(c);updateExpenses();}
document.querySelector('#expense-add').addEventListener('click',()=>createExpenseRow('Outras despesas'));
document.querySelector('#expense-clear').addEventListener('click',()=>{resetExpenses();expenseFeedback.textContent='Valores apagados.';});
expensePrintButton.addEventListener('click',()=>{if(!expensePrintButton.disabled)window.print();});
resetExpenses();
window.addEventListener('pagehide',resetExpenses);
}

const filterButtons=[...document.querySelectorAll('#editorial-list [data-filter]')], catalogCards=[...document.querySelectorAll('#editorial-list .editorial-card')];
filterButtons.forEach(button=>button.addEventListener('click',()=>{
 filterButtons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
 catalogCards.forEach(card=>card.hidden=button.dataset.filter!=='all'&&card.dataset.category!==button.dataset.filter);
}));

(function(){
 const header=document.querySelector('.header');
 const syncOffset=()=>{document.documentElement.style.setProperty('--sticky-offset',(Math.ceil(header.getBoundingClientRect().height)+12)+'px');};
 if(header){syncOffset();if(typeof ResizeObserver!=='undefined'){new ResizeObserver(syncOffset).observe(header);}window.addEventListener('resize',syncOffset);}
 const skip=document.querySelector('.skip');
 if(skip)skip.addEventListener('click',function(e){
  const current=document.querySelector('main:not([hidden])');
  if(!current)return;
  e.preventDefault();current.tabIndex=-1;current.focus({preventScroll:true});current.scrollIntoView({block:'start',behavior:'instant'});
 });
})();

(function(){
 const toggle=document.querySelector('.menu-toggle'),nav=document.querySelector('#menu');
 if(!toggle||!nav)return;
 const header=document.querySelector('.header');
 function closeMenu(returnFocus){
  if(!nav.classList.contains('open'))return;
  nav.classList.remove('open');toggle.setAttribute('aria-expanded','false');
  if(header)document.documentElement.style.setProperty('--sticky-offset',(Math.ceil(header.getBoundingClientRect().height)+12)+'px');
  if(returnFocus)toggle.focus();
 }
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open'))closeMenu(true)});
 const compact=window.matchMedia('(max-width:900px)');
 if(compact.addEventListener)compact.addEventListener('change',e=>{if(!e.matches)closeMenu(false)});
 nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{if(header)document.documentElement.style.setProperty('--sticky-offset',(Math.ceil(header.getBoundingClientRect().height)+12)+'px')}));
})();


(function(){
  'use strict';
  const ID='G-XKEEVL9XGK', KEY='cd_cookie_pref_v1', DAYS=90;
  const pages={'/':'Início','/index.html':'Início','/artigos/':'Catálogo de artigos','/artigos/index.html':'Catálogo de artigos','/guias/':'Catálogo de guias','/guias/index.html':'Catálogo de guias'};
  const pathname=location.pathname, page=pages[pathname];
  const eligible=location.origin==='https://carvalhoedias.com.br' && Boolean(page) && !location.search && !location.hash;
  const canonical=page==='Início'?'https://carvalhoedias.com.br/':page==='Catálogo de artigos'?'https://carvalhoedias.com.br/artigos/':'https://carvalhoedias.com.br/guias/';
  let tagStarted=false, allowed=false, choice;
  try{ const saved=JSON.parse(localStorage.getItem(KEY)||'null'); if(saved && (saved.value==='yes'||saved.value==='no') && Number.isFinite(saved.expires) && saved.expires>Date.now())choice=saved.value; }catch(e){}
  window['ga-disable-'+ID]=true;
  const section=document.createElement('section');
  section.className='cd-cookie-panel';section.setAttribute('role','region');section.setAttribute('aria-label','Preferências de cookies');section.hidden=true;
  section.innerHTML='<h2>Preferências de cookies</h2><p>Se você permitir, usaremos cookies de estatística nas páginas gerais para entender as visitas ao site. Você pode recusar sem perder nenhuma funcionalidade.</p><div class="cd-cookie-actions"><button type="button" data-cd-cookie="no">Recusar</button><button type="button" data-cd-cookie="yes">Aceitar estatísticas</button></div><a href="#privacidade" class="cd-cookie-policy">Privacidade e segurança</a>';
  document.body.appendChild(section);
  const settings=document.querySelector('[data-cookie-settings]');
  const privacy=section.querySelector('.cd-cookie-policy');
  function remember(value){choice=value;try{localStorage.setItem(KEY,JSON.stringify({value,expires:Date.now()+DAYS*86400000}));}catch(e){}}
  function eraseCookies(){
    for(const part of document.cookie.split(';')){
      const name=part.split('=')[0].trim();
      if(/^_ga(?:_[A-Za-z0-9]+)?$/.test(name)){
        for(const domain of ['', '; domain=carvalhoedias.com.br','; domain=.carvalhoedias.com.br']){
          document.cookie=name+'=; Max-Age=0; path=/; SameSite=Lax; Secure'+domain;
        }
      }
    }
  }
  function show(focus){section.hidden=false;if(focus)section.querySelector('button').focus();}
  function hide(returnFocus){section.hidden=true;if(returnFocus&&settings)settings.focus({preventScroll:true});}
  function source(){
    try{const u=new URL(document.referrer);const h=u.hostname.toLowerCase();
      if(/(^|\.)google\.(com|com\.br|pt)$/.test(h))return 'https://www.google.com/';
      if(/(^|\.)instagram\.com$/.test(h))return 'https://www.instagram.com/';
      if(/(^|\.)facebook\.com$/.test(h))return 'https://www.facebook.com/';
      if(/(^|\.)bing\.com$/.test(h))return 'https://www.bing.com/';
      if(u.origin===location.origin)return 'https://carvalhoedias.com.br/';
    }catch(e){}return '';
  }
  function start(){
    if(!eligible||tagStarted||choice!=='yes')return;
    tagStarted=true;allowed=true;window['ga-disable-'+ID]=false;
    window.dataLayer=window.dataLayer||[];
    window.gtag=function(){window.dataLayer.push(arguments);};
    window.gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    window.gtag('set','ads_data_redaction',true);
    window.gtag('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    window.gtag('js',new Date());
    window.gtag('config',ID,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,cookie_expires:5184000,cookie_update:false,cookie_flags:'SameSite=Lax;Secure',page_location:canonical,page_title:page,page_referrer:source()});
    window.gtag('event','page_view',{page_location:canonical,page_title:page,page_referrer:source()});
    const script=document.createElement('script');script.async=true;script.referrerPolicy='no-referrer';script.src='https://www.googletagmanager.com/gtag/js?id='+ID;document.head.appendChild(script);
  }
  function select(value){
    remember(value);hide(section.contains(document.activeElement));
    if(value==='yes')start();
    else{
      allowed=false;window['ga-disable-'+ID]=true;eraseCookies();
      if(tagStarted){location.reload();}
    }
  }
  section.querySelectorAll('[data-cd-cookie]').forEach(b=>b.addEventListener('click',()=>select(b.dataset.cdCookie)));
  if(settings)settings.addEventListener('click',()=>show(true));
  privacy.addEventListener('click',()=>{const details=document.querySelector('#privacidade');if(details)details.open=true;hide(false);});
  section.addEventListener('keydown',e=>{if(e.key==='Escape'){hide(true);}});
  document.addEventListener('click',event=>{
    if(!allowed||!tagStarted||!eligible||choice!=='yes')return;
    const link=event.target instanceof Element?event.target.closest('a[href]'):null;if(!link)return;
    try{
      const url=new URL(link.href);if(url.protocol==='https:'&&(url.hostname==='wa.me'||url.hostname==='api.whatsapp.com')){
        window.gtag('event','whatsapp_click',{page_location:canonical,page_title:page});
      }
    }catch(e){}
  },true);
  window.addEventListener('storage',event=>{
    if(event.key!==KEY)return;
    try{const p=JSON.parse(event.newValue||'null');if(!p||p.value!=='yes'){allowed=false;window['ga-disable-'+ID]=true;eraseCookies();if(tagStarted)location.reload();}}catch(e){}
  });
  if(choice==='yes')start();else if(!choice&&eligible)show(false);else if(choice==='no')eraseCookies();
})();

'use strict';
/* Interakcje strony bez zewnętrznych bibliotek. Formularze wysyłane są wyłącznie do api/send.php na tym samym serwerze. */
const sections = [
 {name:'O Tobie',items:[
  ['Imię i nazwisko rodzica/opiekuna *','short'],['Adres e-mail *','email'],['Telefon (opcjonalnie)','tel'],['Imię dziecka','short'],['Wiek dziecka','short'],['Kto będzie uczestniczył w konsultacji?','short']
 ]},
 {name:'Dlaczego szukasz wsparcia?',items:[
  ['Co skłoniło Cię do umówienia konsultacji?'],['Co jest obecnie dla Ciebie największym wyzwaniem?'],['Gdyby po naszym spotkaniu miała zmienić się jedna rzecz, co chciałabyś/chciałbyś, żeby to było?'],['Od kiedy obserwujesz tę sytuację?','select',['','Od niedawna','Od kilku miesięcy','Od dłuższego czasu','Trudno mi określić']],['Jeśli chcesz, napisz więcej'],['W jakich sytuacjach trudność pojawia się najczęściej?'],['Czy są sytuacje, w których problem nie występuje lub występuje znacznie rzadziej?']
 ]},
 {name:'Poznaję Twoje dziecko',items:[
  ['Jak opisałabyś/opisałbyś swoje dziecko?','textarea','Charakter, zainteresowania, mocne strony, radości…'],['Co Twoje dziecko najbardziej lubi robić?'],['W czym jest dobre?'],['Co najłatwiej pomaga nawiązać z nim kontakt?'],['Co najczęściej wywołuje u niego radość, spokój lub zaangażowanie?']
 ]},
 {name:'Emocje i zachowanie',items:[
  ['Jak dziecko pokazuje radość?'],['Jak dziecko pokazuje złość?'],['Jak dziecko pokazuje smutek?'],['Jak dziecko pokazuje strach lub niepokój?'],['Czy zdarzają się silne reakcje emocjonalne?','select',['','Tak','Nie','Czasami']],['Jeśli tak, jak zazwyczaj wyglądają?'],['Co najczęściej poprzedza trudną sytuację?'],['Co pomaga dziecku się uspokoić?'],['Jak Ty zazwyczaj reagujesz?'],['Czy są sytuacje, w których szczególnie trudno Ci znaleźć właściwą reakcję?']
 ]},
 {name:'Ciało, ruch i zmysły',items:[
  ['Jak opisałabyś/opisałbyś potrzebę ruchu dziecka?','select',['','Bardzo duża','Duża','Umiarkowana','Niewielka','Trudno mi określić']],['Jakie aktywności ruchowe dziecko najbardziej lubi?'],['Czy dziecko lubi intensywny ruch?'],['Czy szuka określonych bodźców?'],['Czy unika określonych bodźców?'],['Czy nie lubi dotyku lub określonych faktur?'],['Czy reaguje mocno na dźwięki?'],['Czy ma trudność z określonymi ubraniami, materiałami lub metkami?'],['Czy potrzebuje dużo ruchu, aby się wyciszyć?'],['Czy coś w codziennym funkcjonowaniu szczególnie Cię zastanawia?']
 ]},
 {name:'Codzienność',items:[
  ['Jak wygląda typowy dzień dziecka?','textarea','Poranek, przedszkole lub szkoła, popołudnie, wieczór…'],['Jak dziecko reaguje na zmiany planu lub przejścia między aktywnościami?'],['Jak wygląda odpoczynek i wyciszenie?'],['Jak wygląda sen?'],['Jak dziecko radzi sobie z codziennymi czynnościami?','textarea','Ubieranie, mycie, jedzenie, toaleta, porządkowanie, wyjścia…']
 ]},
 {name:'Relacja i otoczenie',items:[
  ['Z kim dziecko spędza najwięcej czasu?'],['Jak wygląda Wasza relacja?'],['Jak dziecko funkcjonuje w kontakcie z innymi dziećmi?'],['Jak reaguje na nowe osoby lub miejsca?'],['Czy ostatnio zaszły większe zmiany w życiu dziecka lub rodziny?','textarea','Np. przeprowadzka, rodzeństwo, nowe przedszkole…']
 ]},
 {name:'Co już próbowaliście?',items:[
  ['Czy korzystaliście wcześniej ze wsparcia specjalistów? Jeśli tak, z jakiego i kiedy?'],['Czy dziecko ma rozpoznania lub zalecenia specjalistów, o których chcesz wspomnieć?'],['Jakie działania lub strategie już próbowaliście?'],['Co pomogło?'],['Co nie pomogło lub pogorszyło sytuację?']
 ]},
 {name:'Twoje pytania i podsumowanie',items:[
  ['Pierwsze najważniejsze pytanie'],['Drugie najważniejsze pytanie'],['Trzecie najważniejsze pytanie'],['Czy jest coś jeszcze, o czym powinnam wiedzieć przed spotkaniem?'],['Chciałabym/chciałbym lepiej zrozumieć moje dziecko, ponieważ…'],['Po naszej konsultacji chciałabym/chciałbym…']
 ]}
];

const areaContent = [
  {id:'cialo',name:'Ciało i ruch',description:'Jak dziecko doświadcza swojego ciała? Czy potrzebuje dużo ruchu, czy może trudno mu znaleźć moment na odpoczynek? Poszukamy sposobów na wspieranie go w codziennych aktywnościach.', tags:['Potrzeba ruchu','Codzienne aktywności','Odpoczynek']},
  {id:'emocje',name:'Emocje',description:'Co dziecko komunikuje poprzez swoje reakcje? Porozmawiamy o emocjach i o tym, jak możemy odpowiadać na potrzeby dziecka bez oceniania go.',tags:['Silne reakcje','Wyrażanie emocji','Wyciszenie']},
  {id:'zmysly',name:'Zmysły',description:'Niektóre bodźce mogą przytłaczać. Przyjrzymy się reakcjom na dotyk, dźwięki, ruch i otoczenie — w kontekście codziennego funkcjonowania.',tags:['Dotyk i faktury','Dźwięki','Wrażliwość sensoryczna']},
  {id:'relacje',name:'Relacja',description:'Jak dziecko nawiązuje kontakt, jak okazuje potrzebę bliskości i co dzieje się w trudnych momentach? Ważna jest zarówno perspektywa dziecka, jak i rodzica.',tags:['Bliskość','Kontakt z otoczeniem','Rodzinna codzienność']},
  {id:'rozwoj',name:'Rozwój',description:'Każde dziecko rozwija się we własnym tempie. Możemy porozmawiać o zabawie, samodzielności, mocnych stronach i obszarach, które budzą Twoje pytania.',tags:['Zabawa','Samodzielność','Mocne strony']}
];

function initAreaMap() {
  const points=[...document.querySelectorAll('.map-point')];
  const lines=[...document.querySelectorAll('.map-line')];
  const root=document.getElementById('area-panels');
  if(!points.length || !root)return;
  // Stacked panels reserve the tallest description at every viewport width.
  // Switching areas never moves the illustration, pager or following section.
  const panels=areaContent.map(area=>{
    const panel=document.createElement('div');
    panel.className='area-panel';panel.id='area-panel-'+area.id;
    const heading=document.createElement('h3');
    heading.id='area-heading-'+area.id;heading.textContent=area.name;
    const description=document.createElement('p');description.textContent=area.description;
    const tags=document.createElement('div');tags.className='map-tags';
    tags.append(...area.tags.map(text=>{const tag=document.createElement('span');tag.textContent=text;return tag;}));
    panel.setAttribute('aria-labelledby',heading.id);panel.append(heading,description,tags);
    return panel;
  });
  root.replaceChildren(...panels);
  let current=0;
  function setArea(index,focus=false) {
    current=(index+areaContent.length)%areaContent.length;
    points.forEach((button,i)=>{
      const active=i===current;
      button.classList.toggle('is-active',active);
      button.setAttribute('aria-pressed',String(active));
      button.setAttribute('aria-controls',panels[i].id);
      panels[i].classList.toggle('is-active',active);
      panels[i].setAttribute('aria-hidden',String(!active));
      panels[i].inert=!active;
    });
    lines.forEach(line=>line.classList.toggle('is-active',line.dataset.line===areaContent[current].id));
    document.getElementById('area-number').textContent=String(current+1).padStart(2,'0')+' / 05';
    document.getElementById('area-pager-count').textContent=String(current+1).padStart(2,'0')+' — 05';
    if(focus)points[current].focus({preventScroll:true});
  }
  points.forEach((button,index)=>{
    button.addEventListener('click',()=>setArea(index));
    button.addEventListener('keydown',event=>{
      const offset={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[event.key];
      if(offset){event.preventDefault();setArea(index+offset,true);}
      if(event.key==='Home'){event.preventDefault();setArea(0,true);}
      if(event.key==='End'){event.preventDefault();setArea(points.length-1,true);}
    });
  });
  document.getElementById('area-prev').addEventListener('click',()=>setArea(current-1));
  document.getElementById('area-next').addEventListener('click',()=>setArea(current+1));
  setArea(0);
}

function buildForm() {
  const root=document.getElementById('generated-form');
  if(!root)return;
  let itemIndex=0;
  const fragment=document.createDocumentFragment();
  sections.forEach((section,sectionIndex)=>{
    const group=document.createElement('details');
    group.className='form-block';
    if(sectionIndex===0)group.open=true;
    const summary=document.createElement('summary');
    const number=document.createElement('span');
    number.className='form-num';
    number.textContent=String(sectionIndex+1).padStart(2,'0');
    summary.append(number,document.createTextNode(section.name));
    group.append(summary);
    const inner=document.createElement('div');
    inner.className='form-inner';
    section.items.forEach(item=>{
      const [question,type='textarea',extra]=item;
      const id='answer-'+(++itemIndex);
      const wrapper=document.createElement('div');
      wrapper.className='form-field'+(type==='textarea'?' full':'');
      const label=document.createElement('label');
      label.htmlFor=id;
      label.textContent=question;
      let field;
      if(type==='short'||type==='email'||type==='tel') {
        field=document.createElement('input');
        field.type=type==='short'?'text':type;
      } else if(type==='select') {
        field=document.createElement('select');
        for(const optionText of extra) {
          const option=document.createElement('option');
          option.value=optionText;
          option.textContent=optionText||'Wybierz odpowiedź';
          field.append(option);
        }
      } else {
        field=document.createElement('textarea');
        field.rows=3;
        if(typeof extra==='string')field.placeholder=extra;
      }
      field.id=id;
      field.name='odp_'+itemIndex;
      field.autocomplete=({1:'name',2:'email',3:'tel'})[itemIndex] || 'off';
      field.dataset.section=section.name;
      field.addEventListener('input',updateProgress);
      field.addEventListener('change',updateProgress);
      wrapper.append(label,field);
      inner.append(wrapper);
    });
    group.append(inner);
    fragment.append(group);
  });
  root.append(fragment);
  updateProgress();
}
function updateProgress() {
  const fields=[...document.querySelectorAll('#generated-form input,#generated-form textarea,#generated-form select')];
  const answered=fields.filter(field=>field.value.trim()!=='').length;
  const progress=Math.round(answered/Math.max(1,fields.length)*100);
  document.getElementById('form-progress-label').textContent=answered+' z '+fields.length+' uzupełnionych';
  document.getElementById('form-progress-fill').style.width=progress+'%';
  document.getElementById('form-progress').setAttribute('aria-valuenow',String(progress));
}
function initForm() {
  buildForm();
  const form=document.getElementById('intake-form');
  form.addEventListener('submit',event=>{event.preventDefault();sendIntake(form);});
  form.addEventListener('focusin',()=>{getToken('ankieta').catch(()=>{});},{once:true});
  // Enter w krótkim polu nie wysyła całej ankiety przez przypadek.
  form.addEventListener('keydown',event=>{
    if(event.key==='Enter' && event.target.matches('#generated-form input'))event.preventDefault();
  });
  form.addEventListener('reset',event=>{
    if(!window.confirm('Czy na pewno wyczyścić wszystkie odpowiedzi?')) {
      event.preventDefault();
    } else {
      setStatus(document.getElementById('intake-status'),'','');
      window.requestAnimationFrame(updateProgress);
    }
  });
  const blocks=[...document.querySelectorAll('.form-block')];
  let stateBeforePrint=null;
  window.addEventListener('beforeprint',()=>{
    document.querySelectorAll('.print-answer').forEach(el=>el.remove());
    document.querySelectorAll('#generated-form input,#generated-form textarea,#generated-form select').forEach(field=>{
      const answer=document.createElement('div');answer.className='print-answer';
      answer.textContent=field.value.trim() || '(pominięto)';field.after(answer);
    });
    stateBeforePrint=blocks.map(block=>block.open);
    blocks.forEach(block=>block.open=true);
  });
  window.addEventListener('afterprint',()=>{
    if(stateBeforePrint)blocks.forEach((block,index)=>{block.open=stateBeforePrint[index];});
    stateBeforePrint=null;
  });
  document.getElementById('print-form').addEventListener('click',()=>window.print());
}

function downloadAnswers() {
  const lines=['ANKIETA PRZED KONSULTACJĄ', 'Natalia Szymala', ''];
  for(const block of document.querySelectorAll('.form-block')) {
    lines.push(block.querySelector('summary').textContent.trim().replace(/^(\d{2})/, '$1. '), '');
    for(const field of block.querySelectorAll('input,textarea,select')) {
      lines.push(block.querySelector('label[for="'+field.id+'"]').textContent, field.value.trim() || '(pominięto)', '');
    }
  }
  const url=URL.createObjectURL(new Blob(['\uFEFF'+lines.join('\n')],{type:'text/plain;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;link.download='ankieta-przed-konsultacja-odpowiedzi.txt';
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  document.getElementById('export-status').textContent='Pobrano plik z odpowiedziami.';
}

/* ---------- Wysyłka formularzy (kontakt + ankieta) ---------- */
const API_BASE='api/';
const FALLBACK_MESSAGE='Nie udało się wysłać wiadomości. Spróbuj ponownie za chwilę albo napisz bezpośrednio na nataliaszymala1989@gmail.com lub zadzwoń: 695 998 687.';
const EMAIL_RE=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE=/^[0-9 +()\-]{7,20}$/;
const tokens=new Map();
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));

// Podpisany, jednorazowy token pobierany przy pierwszym kontakcie z formularzem (antyspam).
function getToken(key,fresh=false) {
  if(fresh || !tokens.has(key)) {
    const request=fetch(API_BASE+'token.php',{cache:'no-store',credentials:'same-origin',headers:{Accept:'application/json'}})
      .then(response=>response.ok?response.json():Promise.reject(new Error('token')))
      .then(data=>data && data.token ? data.token : Promise.reject(new Error('token')));
    request.catch(()=>{if(tokens.get(key)===request)tokens.delete(key);});
    tokens.set(key,request);
  }
  return tokens.get(key);
}
async function postForm(key,body) {
  for(let attempt=0;attempt<2;attempt++) {
    body.set('token',await getToken(key,attempt>0));
    // Serwer odrzuca formularze wysłane w ciągu kilku sekund od pobrania tokenu.
    if(attempt>0)await wait(4500);
    const response=await fetch(API_BASE+'send.php',{method:'POST',body,credentials:'same-origin',headers:{Accept:'application/json'}});
    let data={};
    try{data=await response.json();}catch{data={};}
    // Przy błędzie walidacji token pozostaje ważny; w pozostałych przypadkach pobieramy nowy.
    if(response.status!==422 && !data.retry)getToken(key,true).catch(()=>{});
    if(data.retry && attempt===0)continue;
    return {ok:response.ok && data.ok===true,data};
  }
  return {ok:false,data:{}};
}
function setStatus(element,text,state) {
  if(!element)return;
  element.textContent=text;
  element.classList.toggle('is-error',state==='error');
  element.classList.toggle('is-success',state==='success');
  element.classList.toggle('is-pending',state==='pending');
}
function setBusy(button,busy) {
  if(!button)return;
  button.disabled=busy;
  button.setAttribute('aria-busy',String(busy));
}

function initContactForm() {
  const form=document.getElementById('contact-form');
  if(!form)return;
  const status=form.querySelector('.form-status');
  const button=form.querySelector('button[type="submit"]');
  const fields={name:form.elements.name,email:form.elements.email,phone:form.elements.phone,message:form.elements.message,consent:form.elements.consent};
  const showError=(name,text)=>{
    const field=fields[name];
    const error=document.getElementById('cf-'+name+'-error');
    if(error)error.textContent=text||'';
    if(field){
      field.setAttribute('aria-invalid',text?'true':'false');
      if(error)field.setAttribute('aria-describedby',error.id);
    }
  };
  const validate=()=>{
    const errors={};
    if(fields.name.value.trim().length<2)errors.name='Podaj imię (i nazwisko).';
    if(!EMAIL_RE.test(fields.email.value.trim()))errors.email='Podaj poprawny adres e-mail.';
    if(fields.phone.value.trim() && !PHONE_RE.test(fields.phone.value.trim()))errors.phone='Podaj poprawny numer telefonu lub zostaw pole puste.';
    if(fields.message.value.trim().length<10)errors.message='Napisz kilka słów (min. 10 znaków).';
    if(!fields.consent.checked)errors.consent='Zaznacz zgodę, abym mogła odpowiedzieć na wiadomość.';
    return errors;
  };
  form.addEventListener('focusin',()=>{getToken('kontakt').catch(()=>{});},{once:true});
  Object.entries(fields).forEach(([name,field])=>field.addEventListener(field.type==='checkbox'?'change':'input',()=>{
    if(field.getAttribute('aria-invalid')==='true')showError(name,validate()[name]);
  }));
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(button.disabled)return;
    const errors=validate();
    Object.keys(fields).forEach(name=>showError(name,errors[name]));
    const first=Object.keys(fields).find(name=>errors[name]);
    if(first){setStatus(status,'Popraw zaznaczone pola.','error');fields[first].focus();return;}
    setBusy(button,true);
    setStatus(status,'Wysyłam wiadomość…','pending');
    try {
      const body=new FormData(form);
      body.set('type','kontakt');
      const {ok,data}=await postForm('kontakt',body);
      if(ok){
        form.reset();
        setStatus(status,data.message,'success');
      } else {
        if(data.errors)Object.entries(data.errors).forEach(([name,text])=>showError(name,text));
        setStatus(status,data.message||FALLBACK_MESSAGE,'error');
      }
    } catch {
      setStatus(status,FALLBACK_MESSAGE,'error');
    } finally {
      setBusy(button,false);
      if(status.textContent)status.focus({preventScroll:true});
    }
  });
}

async function sendIntake(form) {
  const status=document.getElementById('intake-status');
  const button=document.getElementById('intake-submit');
  if(button.disabled)return;
  const fields=[...document.querySelectorAll('#generated-form input,#generated-form textarea,#generated-form select')];
  const [nameField,emailField,phoneField]=fields;
  const consent=document.getElementById('intake-consent');
  let problem=null;
  if(nameField.value.trim().length<2)problem=[nameField,'Wpisz imię i nazwisko w pierwszej części ankiety.'];
  else if(!EMAIL_RE.test(emailField.value.trim()))problem=[emailField,'Wpisz poprawny adres e-mail w pierwszej części ankiety – na niego odpowiem.'];
  else if(phoneField.value.trim() && !PHONE_RE.test(phoneField.value.trim()))problem=[phoneField,'Popraw numer telefonu lub zostaw to pole puste.'];
  else if(fields.slice(3).filter(field=>field.value.trim()).length<3)problem=[fields[3],'Uzupełnij przynajmniej kilka odpowiedzi przed wysłaniem.'];
  else if(!consent.checked)problem=[consent,'Zaznacz zgodę na przetwarzanie danych, aby wysłać ankietę.'];
  fields.slice(0,3).forEach(field=>field.removeAttribute('aria-invalid'));
  if(problem){
    const [field,text]=problem;
    const block=field.closest('details');
    if(block && !block.open)block.querySelector('summary').click();
    if(field!==consent)field.setAttribute('aria-invalid','true');
    setStatus(status,text,'error');
    setTimeout(()=>field.focus(),block?340:0);
    return;
  }
  setBusy(button,true);
  setStatus(status,'Wysyłam ankietę…','pending');
  try {
    const body=new FormData();
    body.set('type','ankieta');
    body.set('name',nameField.value.trim());
    body.set('email',emailField.value.trim());
    body.set('phone',phoneField.value.trim());
    body.set('consent','tak');
    body.set('website',form.elements.website ? form.elements.website.value : '');
    const answers=fields.slice(3).map(field=>[field.dataset.section,document.querySelector('label[for="'+field.id+'"]').textContent,field.value.trim()]);
    body.set('answers',JSON.stringify(answers));
    const {ok,data}=await postForm('ankieta',body);
    setStatus(status,ok?data.message:(data.message||FALLBACK_MESSAGE),ok?'success':'error');
  } catch {
    setStatus(status,FALLBACK_MESSAGE,'error');
  } finally {
    setBusy(button,false);
    if(status.textContent)status.focus({preventScroll:true});
  }
}


function initDialogs() {
  const states=new WeakMap();
  let lockedScrollY=0;
  const open=(dialog,trigger)=>{
    if(!dialog || typeof dialog.showModal!=='function' || dialog.open)return false;
    lockedScrollY=window.scrollY;
    states.set(dialog,{trigger,scrollY:lockedScrollY});
    // Fixed-position lock also prevents the background moving in iOS Safari.
    document.body.style.top='-'+lockedScrollY+'px';
    document.body.classList.add('dialog-open');
    dialog.showModal();
    dialog.querySelector('[data-close-dialog]').focus({preventScroll:true});
    return true;
  };
  document.querySelectorAll('[data-dialog]').forEach(button=>button.addEventListener('click',()=>open(document.getElementById(button.dataset.dialog),button)));
  document.querySelectorAll('[data-booking]').forEach(link=>link.addEventListener('click',event=>{
    if(open(document.getElementById('booking-dialog'),link))event.preventDefault();
  }));
  document.querySelectorAll('dialog').forEach(dialog=>{
    dialog.querySelector('[data-close-dialog]').addEventListener('click',()=>dialog.close());
    let startedOnBackdrop=false;
    const outside=event=>{
      const r=dialog.getBoundingClientRect();
      return event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom;
    };
    dialog.addEventListener('pointerdown',event=>{startedOnBackdrop=event.target===dialog && outside(event);});
    dialog.addEventListener('click',event=>{if(startedOnBackdrop && event.target===dialog && outside(event))dialog.close();startedOnBackdrop=false;});
    dialog.addEventListener('close',()=>{
      const state=states.get(dialog);
      document.body.classList.remove('dialog-open');
      document.body.style.top='';
      const html=document.documentElement;
      const previousBehavior=html.style.scrollBehavior;
      html.style.scrollBehavior='auto';
      window.scrollTo(0,state?.scrollY ?? lockedScrollY);
      state?.trigger?.focus({preventScroll:true});
      requestAnimationFrame(()=>{html.style.scrollBehavior=previousBehavior;});
    });
  });
  // „Napisz przez formularz” w oknie: zamyka okno i przenosi do formularza kontaktowego.
  document.querySelectorAll('[data-close-to]').forEach(link=>link.addEventListener('click',event=>{
    event.preventDefault();
    const dialog=link.closest('dialog');
    const state=states.get(dialog);
    if(state)state.trigger=null;
    dialog.close();
    const section=document.querySelector(link.getAttribute('href'));
    const target=document.querySelector(link.dataset.closeTo);
    requestAnimationFrame(()=>{
      section?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
      target?.focus({preventScroll:true});
    });
  }));
  document.getElementById('download-answers').addEventListener('click',downloadAnswers);
}

function initNavigation() {
  const menu=document.getElementById('main-nav');
  const toggle=document.getElementById('menu-toggle');
  const header=document.querySelector('.site-header');
  const links=[...menu.querySelectorAll('a')];
  const back=document.getElementById('back-to-top');
  const progress=document.getElementById('scroll-progress');
  const closeMenu=()=>{
    menu.classList.remove('is-open');
    toggle.setAttribute('aria-expanded','false');
    toggle.setAttribute('aria-label','Otwórz menu');
  };
  toggle.addEventListener('click',()=>{
    const isOpen=!menu.classList.contains('is-open');
    menu.classList.toggle('is-open',isOpen);
    toggle.setAttribute('aria-expanded',String(isOpen));
    toggle.setAttribute('aria-label',isOpen?'Zamknij menu':'Otwórz menu');
    if(isOpen)links[0].focus({preventScroll:true});
  });
  links.forEach(link=>link.addEventListener('click',closeMenu));
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&menu.classList.contains('is-open')){
      closeMenu();toggle.focus();
    }
  });
  document.addEventListener('click',event=>{
    if(menu.classList.contains('is-open')&&!menu.contains(event.target)&&!toggle.contains(event.target))closeMenu();
  });
  window.addEventListener('resize',()=>{if(window.innerWidth>1100)closeMenu();},{passive:true});
  let scheduled=false;
  const observed=links.map(link=>document.querySelector(link.getAttribute('href'))).filter(Boolean);
  const onScroll=()=>{
    if(scheduled || document.body.classList.contains('dialog-open'))return;
    scheduled=true;
    window.requestAnimationFrame(()=>{
      if(document.body.classList.contains('dialog-open')){scheduled=false;return;}
      const y=window.scrollY;
      const max=Math.max(1,document.documentElement.scrollHeight-window.innerHeight);
      header.classList.toggle('is-scrolled',y>20);
      back.classList.toggle('is-visible',y>600);
      const boundary=header.getBoundingClientRect().height+100;
      const current=y<300?null:observed.filter(section=>section.getBoundingClientRect().top<=boundary).at(-1);
      links.forEach(link=>{
        const active=!!current && link.getAttribute('href')==='#'+current.id;
        link.classList.toggle('is-current',active);
        if(active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
      });
      progress.style.width=Math.min(100,Math.max(0,y/max*100))+'%';
      scheduled=false;
    });
  };
  window.addEventListener('scroll',onScroll,{passive:true});
  onScroll();
  if('ResizeObserver' in window)new ResizeObserver(onScroll).observe(document.querySelector('main'));
  back.addEventListener('click',()=>window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));

}

function initAccordions() {
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('.situation,.faq-list details,.blog-card details,.form-block').forEach(details=>{
    const summary=details.querySelector('summary');
    let animation=null;
    let expanded=details.open;
    const finish=()=>{
      details.open=expanded;
      details.style.overflow='';
      summary.setAttribute('aria-expanded',String(expanded));
      animation=null;
    };
    summary.setAttribute('aria-expanded',String(expanded));
    summary.addEventListener('click',event=>{
      event.preventDefault();
      const startHeight=details.getBoundingClientRect().height;
      if(animation)animation.cancel();
      expanded=!expanded;
      summary.setAttribute('aria-expanded',String(expanded));
      if(motion.matches || typeof details.animate!=='function'){finish();return;}
      details.open=true;
      const border=details.offsetHeight-details.clientHeight;
      const endHeight=expanded?details.getBoundingClientRect().height:summary.getBoundingClientRect().height+border;
      details.style.overflow='clip';
      animation=details.animate({height:[startHeight+'px',endHeight+'px']},{duration:Math.min(320,180+Math.abs(endHeight-startHeight)*.12),easing:'cubic-bezier(.2,.7,.2,1)'});
      animation.onfinish=finish;
    });
    details.addEventListener('toggle',()=>{
      if(!animation){expanded=details.open;summary.setAttribute('aria-expanded',String(expanded));}
    });
    window.addEventListener('beforeprint',()=>{
      if(animation)animation.cancel();
      animation=null;details.style.overflow='';
    });
  });
}

function initReveal() {
  if(!('IntersectionObserver' in window)||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const els=[...document.querySelectorAll('[data-reveal]')];
  const observer=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){
        const el=entry.target;
        el.classList.add('is-visible');observer.unobserve(el);
        // Release the entrance transform so later hover and focus effects stay independent.
        setTimeout(()=>el.classList.remove('reveal-ready','is-visible'),950);
      }
    });
  },{threshold:.06,rootMargin:'0px 0px 30px 0px'});
  els.forEach(el=>{
    if(el.getBoundingClientRect().top<window.innerHeight){el.classList.add('is-visible');return;}
    el.classList.add('reveal-ready');observer.observe(el);
  });
}

document.addEventListener('DOMContentLoaded',()=>{
  document.getElementById('year').textContent=String(new Date().getFullYear());
  initDialogs();
  initAreaMap();
  initForm();
  initContactForm();
  initNavigation();
  initAccordions();
  initReveal();
});

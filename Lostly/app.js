(() => {
  const STORAGE_KEY = 'lostly-listings-v1';
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const emoji = {
    'Электроника':'🎧','Документы':'📄','Ключи':'🔑','Одежда и аксессуары':'🧢',
    'Сумки и кошельки':'🎒','Учёба':'📚','Другое':'🧸'
  };
  const categoryClass = {'Электроника':'electronics','Документы':'documents','Ключи':'keys','Одежда и аксессуары':'clothes','Сумки и кошельки':'bags','Учёба':'study','Другое':''};
  const seed = [
    {id:'demo-1',type:'found',title:'Беспроводные наушники',category:'Электроника',date:todayOffset(-1),location:'Библиотека, 2 этаж',description:'Белые беспроводные наушники в небольшом зарядном кейсе. Найдены на столе у окна.',contact:'@lostly_demo',photo:'',created:Date.now()-3600000*3,demo:true},
    {id:'demo-2',type:'lost',title:'Связка ключей с брелоком',category:'Ключи',date:todayOffset(-2),location:'Главный корпус, вход',description:'Три ключа на металлическом кольце, с синим брелоком. Возможно, выпали около входа.',contact:'@lostly_demo',photo:'',created:Date.now()-3600000*7,demo:true},
    {id:'demo-3',type:'found',title:'Синий блокнот',category:'Учёба',date:todayOffset(0),location:'Корпус 3, аудитория 214',description:'Небольшой синий блокнот в клетку. Личных данных на обложке нет.',contact:'@lostly_demo',photo:'',created:Date.now()-3600000*12,demo:true},
    {id:'demo-4',type:'lost',title:'Чёрный рюкзак',category:'Сумки и кошельки',date:todayOffset(-1),location:'Столовая рядом с корпусом 3',description:'Чёрный городской рюкзак с ноутбуком и зарядным устройством внутри. На боковом кармане светлая нашивка.',contact:'@lostly_demo',photo:'',created:Date.now()-3600000*22,demo:true},
    {id:'demo-5',type:'found',title:'Карта в прозрачном чехле',category:'Документы',date:todayOffset(-3),location:'Остановка у университета',description:'Найдена карта в прозрачном чехле. Чтобы подтвердить владельца, потребуется описать дополнительные признаки.',contact:'@lostly_demo',photo:'',created:Date.now()-3600000*27,demo:true},
    {id:'demo-6',type:'lost',title:'Зелёная бутылка для воды',category:'Другое',date:todayOffset(-1),location:'Спортзал, раздевалка',description:'Зелёная многоразовая бутылка с чёрной крышкой.',contact:'@lostly_demo',photo:'',created:Date.now()-3600000*34,demo:true}
  ];
  function todayOffset(n=0){const d=new Date();d.setDate(d.getDate()+n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
  function escapeHtml(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function loadListings(){try{const raw=localStorage.getItem(STORAGE_KEY);if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed))return parsed;}}catch(e){}return seed.map(x=>({...x}));}
  let listings=loadListings(), activeType='all', currentPhoto='', toastTimer=null, lastMatches=[];
  function save(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(listings));}catch(e){showToast('Хранилище браузера заполнено. Попробуй фото меньшего размера.');}}
  function dateLabel(d){if(!d)return 'Дата не указана';const [y,m,day]=d.split('-').map(Number);return new Date(y,m-1,day).toLocaleDateString('ru-RU',{day:'numeric',month:'short'});}
  function timeAgo(ts){const h=Math.max(0,Math.floor((Date.now()-ts)/3600000));if(h<1)return 'только что';if(h<24)return `${h} ч. назад`;const d=Math.floor(h/24);return `${d} дн. назад`;}
  function norm(s){return (s||'').toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim();}
  function tokens(s){return norm(s).split(' ').filter(w=>w.length>2&&!['для','это','или','что','около','рядом','есть','моя','мое','нашел','нашла','потерял','потеряла'].includes(w));}
  function similarity(a,b){const aa=new Set(tokens([a.title,a.description,a.category].join(' '))), bb=new Set(tokens([b.title,b.description,b.category].join(' ')));if(!aa.size||!bb.size)return 0;let common=0;aa.forEach(x=>{if(bb.has(x))common++;});return common/Math.max(aa.size,bb.size);}
  function matchScore(item){const candidates=listings.filter(x=>x.id!==item.id&&x.type!==item.type);let best=0;candidates.forEach(x=>{let s=similarity(item,x);if(item.category===x.category)s+=.22;if(norm(item.location)&&norm(x.location)){const a=tokens(item.location),b=tokens(x.location);if(a.some(t=>b.includes(t)))s+=.08;}best=Math.max(best,Math.min(.98,s));});return best;}
  function render(){const query=norm($('#searchInput').value), category=$('#categoryFilter').value, sort=$('#sortSelect').value;
    let filtered=listings.filter(x=>(activeType==='all'||x.type===activeType)&&(category==='all'||x.category===category));
    if(query)filtered=filtered.filter(x=>norm([x.title,x.description,x.location,x.category].join(' ')).includes(query));
    if(sort==='match'&&query){filtered.sort((a,b)=>matchScore(b)-matchScore(a));}else filtered.sort((a,b)=>b.created-a.created);
    $('#cardsGrid').innerHTML=filtered.map(cardHtml).join('');
    $('#emptyState').classList.toggle('hidden',filtered.length!==0);
    $('#cardsGrid').classList.toggle('hidden',filtered.length===0);
    $('#statAll').textContent=listings.length;$('#statLost').textContent=listings.filter(x=>x.type==='lost').length;$('#statFound').textContent=listings.filter(x=>x.type==='found').length;
    $('#countAll').textContent=listings.length;$('#countLost').textContent=listings.filter(x=>x.type==='lost').length;$('#countFound').textContent=listings.filter(x=>x.type==='found').length;
    if(query){lastMatches=filtered.filter(x=>matchScore(x)>.3);$('#matchNotice').classList.toggle('hidden',lastMatches.length===0);}else $('#matchNotice').classList.add('hidden');
  }
  function cardHtml(x){const score=matchScore(x), badge=x.type==='lost'?'Потеряно':'Найдено';const photo=x.photo?`<img src="${x.photo}" alt="${escapeHtml(x.title)}">`:`<div class="placeholder-art ${categoryClass[x.category]||''}">${emoji[x.category]||'🔎'}</div>`;
    return `<article class="listing-card" tabindex="0" role="button" data-id="${escapeHtml(x.id)}" aria-label="Открыть объявление: ${escapeHtml(x.title)}"><div class="listing-image">${photo}<span class="listing-badge ${x.type}">${badge}</span>${score>=.45?`<span class="match-pill">✦ Похоже</span>`:''}</div><div class="listing-content"><div class="listing-category">${escapeHtml(x.category)}</div><h3 class="listing-title">${escapeHtml(x.title)}</h3><div class="listing-meta"><span>⌖</span><span>${escapeHtml(x.location)}</span></div><div class="listing-meta"><span>◷</span><span>${dateLabel(x.date)}</span></div><div class="listing-bottom"><span class="listing-date">${x.demo?'Пример объявления':timeAgo(x.created)}</span><button class="card-link" tabindex="-1">Подробнее ↗</button></div></div></article>`;
  }
  function showToast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3000);}
  function openCreate(){currentPhoto='';$('#listingForm').reset();$('#photoPreview').src='';$('#photoPreview').classList.add('hidden');$('#uploadName').textContent='';$('#listingForm [name="date"]').value=todayOffset();$('#createModal').classList.remove('hidden');document.body.style.overflow='hidden';}
  function closeCreate(){$('#createModal').classList.add('hidden');document.body.style.overflow='';}
  function openDetail(id){const x=listings.find(y=>y.id===id);if(!x)return;const score=matchScore(x), photo=x.photo?`<img src="${x.photo}" alt="${escapeHtml(x.title)}">`:`<div class="placeholder-art ${categoryClass[x.category]||''}">${emoji[x.category]||'🔎'}</div>`;
    const matching=listings.filter(y=>y.type!==x.type&&y.id!==x.id&&similarity(x,y)>.2).sort((a,b)=>similarity(x,b)-similarity(x,a)).slice(0,2);
    $('#detailTitle').textContent=x.title;
    $('#detailContent').innerHTML=`<div class="detail-layout"><div class="detail-image">${photo}</div><div class="detail-copy"><div class="detail-type ${x.type}">${x.type==='lost'?'Потеряно':'Найдено'} · ${escapeHtml(x.category)}</div><h3>${escapeHtml(x.title)}</h3><div class="listing-meta">⌖ ${escapeHtml(x.location)}</div><div class="listing-meta">◷ ${dateLabel(x.date)}</div><p class="detail-description">${escapeHtml(x.description||'Дополнительное описание не указано.')}</p><div class="detail-contact"><small>Контакт для связи</small><b>${escapeHtml(x.contact)}</b></div>${matching.length?`<div class="match-label">✦ Есть ${matching.length} возможных совпадения</div>`:''}<p class="detail-description">Перед передачей вещи попроси человека описать дополнительные признаки, которые не опубликованы в объявлении.</p>${x.demo?'':`<button class="button button-light" id="deleteListing" style="margin-top:10px">Удалить своё объявление</button>`}</div></div>${matching.length?`<div style="margin-top:22px"><b>Похожие объявления</b><div class="cards-grid" style="grid-template-columns:repeat(${Math.min(matching.length,2)},minmax(0,1fr));margin-top:10px">${matching.map(cardHtml).join('')}</div></div>`:''}`;
    $('#detailModal').classList.remove('hidden');document.body.style.overflow='hidden';
    const del=$('#deleteListing');if(del)del.addEventListener('click',()=>{if(confirm('Удалить это объявление?')){listings=listings.filter(y=>y.id!==x.id);save();$('#detailModal').classList.add('hidden');document.body.style.overflow='';render();showToast('Объявление удалено.');}});
  }
  function closeDetail(){$('#detailModal').classList.add('hidden');document.body.style.overflow='';}
  function openDetailFromEvent(e){const card=e.target.closest('[data-id]');if(card)openDetail(card.dataset.id);}
  ['openCreateTop','openCreateHero','openCreateFeed','emptyCreate','mobileAdd'].forEach(id=>$('#'+id).addEventListener('click',openCreate));
  ['closeModal','cancelCreate'].forEach(id=>$('#'+id).addEventListener('click',closeCreate));
  $('#closeDetail').addEventListener('click',closeDetail);
  $('#createModal').addEventListener('click',e=>{if(e.target===$('#createModal'))closeCreate();});
  $('#detailModal').addEventListener('click',e=>{if(e.target===$('#detailModal'))closeDetail();});
  $('#searchInput').addEventListener('input',render);$('#categoryFilter').addEventListener('change',render);$('#sortSelect').addEventListener('change',render);
  $$('.segment').forEach(btn=>btn.addEventListener('click',()=>{$$('.segment').forEach(x=>x.classList.remove('active'));btn.classList.add('active');activeType=btn.dataset.type;render();}));
  $('#cardsGrid').addEventListener('click',openDetailFromEvent);$('#detailContent').addEventListener('click',openDetailFromEvent);
  $('#cardsGrid').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-id]')){e.preventDefault();openDetail(e.target.dataset.id);}});
  $('#dismissNotice').addEventListener('click',()=>$('#matchNotice').classList.add('hidden'));
  $('#photoInput').addEventListener('change',e=>{const f=e.target.files?.[0];if(!f)return;if(!['image/jpeg','image/png','image/webp'].includes(f.type)){showToast('Выбери изображение JPG, PNG или WEBP.');e.target.value='';return;}if(f.size>3*1024*1024){showToast('Фото должно быть не больше 3 МБ.');e.target.value='';return;}const reader=new FileReader();reader.onload=()=>{currentPhoto=reader.result;$('#photoPreview').src=currentPhoto;$('#photoPreview').classList.remove('hidden');$('#uploadName').textContent=f.name;};reader.readAsDataURL(f);});
  $('#uploadZone').addEventListener('click',e=>{if(e.target.id!=='photoInput')$('#photoInput').click();});
  $('#listingForm').addEventListener('submit',e=>{e.preventDefault();const form=new FormData(e.currentTarget);const item={id:'item-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),type:form.get('type'),title:String(form.get('title')).trim(),category:form.get('category'),date:form.get('date'),location:String(form.get('location')).trim(),description:String(form.get('description')||'').trim(),contact:String(form.get('contact')).trim(),photo:currentPhoto,created:Date.now(),demo:false};if(!item.title||!item.category||!item.date||!item.location||!item.contact){showToast('Заполни все обязательные поля.');return;}listings.unshift(item);save();render();closeCreate();$('#searchInput').value='';$('#categoryFilter').value='all';activeType='all';$$('.segment').forEach(x=>x.classList.toggle('active',x.dataset.type==='all'));render();document.querySelector('#feed').scrollIntoView({behavior:'smooth'});showToast('Объявление опубликовано на этом устройстве!');});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeCreate();closeDetail();}});
  $('#listingForm [name="date"]').value=todayOffset();
  render();
})();
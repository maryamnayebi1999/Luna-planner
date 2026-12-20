(() => {
  'use strict';
  const KEY='purpleMoonDreamPagesV1';
  const read=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{meals:[],workouts:[],languages:[],code:[],personal:[],projects:[]}}catch{return {meals:[],workouts:[],languages:[],code:[],personal:[],projects:[]}}};
  const data=read();
  const save=()=>localStorage.setItem(KEY,JSON.stringify(data));
  const $=s=>document.querySelector(s);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const today=()=>new Date().toISOString().slice(0,10);
  const fa=n=>new Intl.NumberFormat('fa-IR').format(n);
  function add(title,fields,callback){
    const modal=document.getElementById('modal-backdrop');
    if(!modal)return;
    document.getElementById('modal-title').textContent=title;
    document.getElementById('modal-fields').innerHTML=fields.map(f=>`<div class="modal-field"><label>${f.label}</label><input name="${f.name}" type="${f.type||'text'}" ${f.required?'required':''} placeholder="${f.placeholder||''}" ${f.min?`min="${f.min}"`:''}></div>`).join('');
    modal.classList.add('open');
    document.getElementById('modal-form').onsubmit=e=>{e.preventDefault();callback(Object.fromEntries(new FormData(e.target).entries()));save();modal.classList.remove('open');e.target.reset();renderAll()};
  }
  function list(id,items,icon){const el=$('#'+id);if(!el)return;el.innerHTML=items.length?items.slice().reverse().map(x=>`<div class="task-item"><span>${icon}</span><div class="task-main"><b>${esc(x.name||x.title||x.topic)}</b><small>${esc(x.detail||x.date||today())}${x.minutes?` · ${fa(x.minutes)} دقیقه`:''}</small></div></div>`).join(''):'<div class="empty-state">هنوز موردی ثبت نشده است.</div>'}
  function renderAll(){
    list('meal-list',data.meals,'🥗');list('workout-list',data.workouts,'🏃');list('language-list',data.languages,'🌍');list('code-list',data.code,'💻');list('personal-list',data.personal,'💜');list('project-list',data.projects,'✨');
    if($('#meal-count'))$('#meal-count').textContent=fa(data.meals.filter(x=>x.date===today()).length);
    if($('#nutrition-water'))$('#nutrition-water').textContent=fa((JSON.parse(localStorage.getItem('purpleMoonDataV1')||'{}').water||{})[today()]||0);
    if($('#workout-count'))$('#workout-count').textContent=fa(data.workouts.length);
    if($('#workout-minutes'))$('#workout-minutes').textContent=fa(data.workouts.reduce((n,x)=>n+(+x.minutes||0),0));
  }
  $('#add-meal')?.addEventListener('click',()=>add('ثبت وعده',[{name:'name',label:'نام وعده',required:true},{name:'detail',label:'توضیح یا گروه غذایی'},{name:'calories',label:'کالری تقریبی (اختیاری)',type:'number'}],v=>data.meals.push({...v,date:today()})));
  $('#add-workout')?.addEventListener('click',()=>add('ثبت تمرین',[{name:'name',label:'نوع فعالیت',required:true},{name:'minutes',label:'مدت (دقیقه)',type:'number',required:true,min:1},{name:'detail',label:'حس بعد از تمرین'}],v=>data.workouts.push({...v,date:today()})));
  $('#add-language')?.addEventListener('click',()=>add('ثبت جلسه زبان',[{name:'name',label:'زبان و موضوع',required:true},{name:'minutes',label:'مدت (دقیقه)',type:'number',min:1},{name:'detail',label:'مهارت (Speaking / Listening / ... )'}],v=>data.languages.push({...v,date:today()})));
  $('#add-code-session')?.addEventListener('click',()=>add('ثبت تمرین برنامه‌نویسی',[{name:'name',label:'موضوع یا زبان برنامه‌نویسی',required:true},{name:'minutes',label:'مدت (دقیقه)',type:'number',min:1},{name:'detail',label:'لینک یا یادداشت پروژه'}],v=>data.code.push({...v,date:today()})));
  $('#add-personal')?.addEventListener('click',()=>add('ثبت لحظه شخصی',[{name:'name',label:'عنوان لحظه',required:true},{name:'detail',label:'یادداشت کوتاه'}],v=>data.personal.push({...v,date:today()})));
  $('#add-project')?.addEventListener('click',()=>add('پروژه یا رؤیای جدید',[{name:'name',label:'نام پروژه',required:true},{name:'detail',label:'اولین قدم کوچک'}],v=>data.projects.push({...v,date:today()})));
  renderAll();
  window.PurpleMoonExtras={data,renderAll};
})();

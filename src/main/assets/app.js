'use strict';
const $ = id => document.getElementById(id);
const stateKey = 'leaf.tasks.v1';
const uid = () => Array.from(crypto.getRandomValues(new Uint32Array(3)), n => n.toString(36)).join('-');
const defaultState = { lists:[{ id:'inbox', name:'我的任务' }], tasks:[], view:'inbox', sort:'created' };
let state = JSON.parse(localStorage.getItem(stateKey) || 'null') || defaultState;
let messageTimer, closeDialog, previousFocus;
function notify(message) {
  $('toast').textContent = message;
  $('toast').hidden = false;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => $('toast').hidden = true, 2300);
}
function change(edit, updateView = render) {
  const next = JSON.parse(JSON.stringify(state));
  edit(next);
  try { localStorage.setItem(stateKey, JSON.stringify(next)); }
  catch (error) { notify('保存失败，请检查设备存储空间'); return false; }
  state = next;
  updateView();
  return true;
}
function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}
function button(label, cls, action, description) {
  const node = el('button', cls, label);
  node.type = 'button';
  node.onclick = action;
  if (description) node.setAttribute('aria-label', description);
  return node;
}
function localDate(d) {
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
}
function dateLabel(value, today) {
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate()+1);
  if (value === localDate(today)) return '今天';
  if (value === localDate(tomorrow)) return '明天';
  const [year,month,day] = value.split('-');
  return (year === String(today.getFullYear()) ? '' : year+'年') + Number(month)+'月'+Number(day)+'日';
}
function deadlineLabel(value, now) {
  const [year, month, day] = value.split('-').map(Number);
  // A date-only task is due through the end of that day in local time.
  const end = new Date(0);
  end.setHours(0,0,0,0);
  end.setFullYear(year,month-1,day+1);
  const remaining = end - now;
  const date = dateLabel(value,now)+'截止';
  if (remaining <= 0) return {text:date+' · 已逾期', late:true};

  const minutes = Math.floor(remaining/60000);
  const hours = Math.floor(minutes/60);
  const days = Math.floor(hours/24);
  let duration;
  if (days) duration = days+'天'+(hours%24 ? hours%24+'小时' : '');
  else if (hours) duration = hours+'小时'+(minutes%60 ? minutes%60+'分钟' : '');
  else if (minutes) duration = minutes+'分钟';
  return {text:date+' · '+(duration ? '还剩'+duration : '不到1分钟'), late:false};
}
function updateDeadline(badge, now) {
  const {text,late} = deadlineLabel(badge.dataset.deadline,now);
  if (badge.textContent !== text) badge.textContent = text;
  badge.classList.toggle('overdue',late);
}
function refreshDeadlines() {
  const now = new Date();
  const today = now.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'});
  if ($('today').textContent !== today) $('today').textContent = today;
  $('pending').querySelectorAll('[data-deadline]').forEach(badge=>updateDeadline(badge,now));
}
function taskRow(task) {
  const row = el('div','row'+(task.done?' completed':''));
  const toggle = key => change(s => { const t = s.tasks.find(x=>x.id===task.id); t[key]=!t[key]; });
  const check = button('','circle',()=>{
    if (task.done) {
      toggle('done');
      return;
    }
    change(s => { s.tasks.find(t=>t.id===task.id).done=true; }, () => {
      finishCard(card, () => {
        // A later action may already have refreshed the list.
        if (!card.isConnected) return;
        render();
        scatter($('pending').querySelector('.emptyMark'), true);
      });
    });
  }, (task.done?'恢复任务':'完成任务')+' '+task.title);
  check.append(el('span','',task.done?'✓':''));
  const body = button('','body',()=>editTask(task));
  body.append(el('span','title',task.title));
  const meta = el('span','meta');
  if (task.note) body.append(el('span','note',task.note));
  if (task.subs.length) meta.append(el('span','',task.subs.filter(x=>x.done).length+'/'+task.subs.length+' 子任务'));
  if (state.view==='star') meta.append(el('span','',state.lists.find(x=>x.id===task.list).name));
  if (meta.childElementCount) body.append(meta);
  const star = button(task.star?'★':'☆','star'+(task.star?' marked':''),()=>{
    if (toggle('star') && !task.star) {
      const selected = document.getElementById('star-'+task.id);
      scatter(selected);
      playMotion(selected,[{transform:'scale(.78)'},{transform:'scale(1.2)'},{transform:'scale(1)'}],320);
    }
  },(task.star?'取消星标':'加星标')+' '+task.title);
  star.id='star-'+task.id;
  star.setAttribute('aria-pressed',String(task.star));
  row.append(check,body,star);
  const card = el('div','taskCard');
  card.id='task-'+task.id;
  const cap = el('div','cap');
  const badge = el('span','tabLabel',task.done?'已完成':'待处理');
  if (!task.done && task.date) badge.dataset.deadline = task.date;
  cap.append(badge);
  if (task.subs.length) {
    const count = task.subs.filter(sub=>sub.done).length;
    const progress = el('progress');
    progress.max=task.subs.length;
    progress.value=count;
    progress.setAttribute('aria-label','子任务进度');
    const ratio=el('span','ratio');
    ratio.append(progress,document.createTextNode(Math.round(count/task.subs.length*100)+'%'));
    cap.append(ratio);
  }
  card.append(cap,row);
  return card;
}
function render() {
  const lists = [...state.lists,{id:'star',name:'星标'}];
  $('tabs').replaceChildren();
  lists.forEach(l=>{
    const active = state.view===l.id;
    const tab = button((l.id==='star'?'☆ ':'')+l.name,active?'active':'',()=>{
      if (state.view===l.id) return;
      const start=$('tabs').querySelector('.active').getBoundingClientRect();
      if (change(s=>s.view=l.id)) flipTab(start,$('tabs').querySelector('.active'));
    });
    if (active) tab.prepend(el('span','tabSurface'));
    tab.setAttribute('aria-pressed',String(active));
    $('tabs').append(tab);
    if(active) requestAnimationFrame(()=>{ if(tab.offsetLeft < $('tabs').scrollLeft || tab.offsetLeft+tab.offsetWidth > $('tabs').scrollLeft+$('tabs').clientWidth) $('tabs').scrollLeft=tab.offsetLeft-24; });
  });
  $('heading').textContent = lists.find(l=>l.id===state.view).name;
  const tasks = state.tasks.filter(t=>state.view==='star'?t.star:t.list===state.view);
  const pending = tasks.filter(t=>!t.done), done = tasks.filter(t=>t.done);
  if (state.sort==='date') pending.sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999'));
  $('sort').textContent = state.sort==='date'?'按日期 ↕':'按创建时间 ↕';
  const summary = pending.length+' 项待办　·　'+done.length+' 项已完成';
  if ($('stats').textContent && $('stats').textContent !== summary) {
    playMotion($('stats'),[{transform:'translateY(5px)',opacity:.45},{transform:'none',opacity:1}],230);
  }
  $('stats').textContent = summary;
  $('meter').max = tasks.length || 1; $('meter').value = done.length;
  $('pending').replaceChildren(...pending.map(taskRow));
  if (!pending.length) {
    const empty = el('div','empty');
    empty.append(el('span','emptyMark','✓'),el('strong','',done.length?'待办都完成了':state.view==='star'?'还没有星标待办':'清单还是空的'),document.createTextNode(state.view==='star'?'点任务右侧的 ☆，在这里集中查看。':'点下方「添加任务」，记下要做的事。'));
    $('pending').append(empty);
  }
  $('finished').hidden = !done.length;
  $('doneCount').textContent = '已完成（'+done.length+'）';
  $('done').replaceChildren(...done.map(taskRow));
  refreshDeadlines();
}
function hide() {
  $('shade').hidden=true; document.body.classList.remove('modal');
  document.querySelector('main').removeAttribute('inert');
  closeDialog=null;
  if(previousFocus && previousFocus.isConnected) previousFocus.focus();
}
function open(title, onClose=hide) {
  if($('shade').hidden) previousFocus=document.activeElement;
  closeDialog=onClose;
  const head=el('div','bar'), name=el('h2','',title);
  name.id='dialogTitle';
  head.append(name,button('×','',()=>closeDialog(),'关闭'));
  $('dialog').replaceChildren(head); $('shade').hidden=false;
  document.body.classList.add('modal'); document.querySelector('main').setAttribute('inert','');
  $('shade').querySelector('article').scrollTop=0;
  head.lastChild.focus();
  playMotion($('shade').querySelector('article'),[{transform:'translateY(32px)',opacity:.5},{transform:'none',opacity:1}],240);
  return $('dialog');
}
function goBack() {
  if(closeDialog) { closeDialog(); return true; }
  return false;
}
document.addEventListener('keydown',e=>{if(e.key==='Escape' && goBack()) e.preventDefault();});
function field(parent, title, node) {
  const label=el('label','field',title);
  const id=uid(); node.id=id; label.htmlFor=id;
  parent.append(label,node); return node;
}
function editorInput(value, placeholder) {
  const input=el('input'); input.type='text'; input.value=value; input.placeholder=placeholder;
  return input;
}
function editTask(task) {
  const dialog=open(task?'编辑任务':'添加任务');
  const title=field(dialog,'任务名称',editorInput(task?task.title:'','想完成什么？'));
  const note=field(dialog,'备注',el('textarea')); note.rows=2; note.value=task?task.note:'';
  const pair=el('div','pair'), left=el('div'),right=el('div');
  const list=field(left,'所属清单',el('select'));
  state.lists.forEach(l=>list.add(new Option(l.name,l.id)));
  list.value=task?task.list:state.view==='star'?state.lists[0].id:state.view;
  const date=field(right,'截止日期',el('input')); date.type='date';date.value=task?task.date:'';
  pair.append(left,right);dialog.append(pair);
  const star=el('input');star.type='checkbox';star.checked=task?task.star:state.view==='star';
  const check=el('label','check');check.append(star,document.createTextNode('标为星标'));dialog.append(check);
  dialog.append(el('h2','','子任务'));
  const subs=el('div');dialog.append(subs);
  function addSub(sub) {
    const row=el('div','sub'), tick=el('input'), text=editorInput(sub.title,'子任务名称');
    tick.type='checkbox';tick.checked=sub.done;tick.setAttribute('aria-label','完成子任务');
    text.setAttribute('aria-label','子任务名称');
    const label=el('label','subTick');
    const drawing=document.createElementNS('http://www.w3.org/2000/svg','svg');
    drawing.setAttribute('viewBox','0 0 16 16');
    drawing.setAttribute('aria-hidden','true');
    const stroke=document.createElementNS(drawing.namespaceURI,'path');
    stroke.setAttribute('d','M3.5 8.5l3 3 6-7');
    drawing.append(stroke);
    label.append(tick,drawing);
    row.append(label,text,button('×','small',()=>row.remove(),'移除子任务'));
    subs.append(row);return text;
  }
  if(task) task.subs.forEach(addSub);
  dialog.append(button('＋ 添加子任务','link',()=>{
    const input=addSub({title:'',done:false});
    input.focus();
    playMotion(input.parentElement,[{transform:'translateY(-9px)',opacity:.2},{transform:'none',opacity:1}],240);
  }));
  const foot=el('div','foot');
  if(task) foot.append(button('删除任务','danger',()=>{
    const choice=el('div','foot');
    choice.append(button('取消','',()=>choice.replaceWith(foot)),button('确认删除','primary',()=>{
      if(change(s=>s.tasks=s.tasks.filter(t=>t.id!==task.id))) hide();
    }));foot.replaceWith(choice);
  }));
  foot.append(button('保存','primary',()=>{
    if(!title.value.trim()){
      title.focus();
      playMotion(title,[0,-5,4,-3,0].map(x=>({transform:'translateX('+x+'px)'})),260);
      notify('请输入任务名称');return;
    }
    const values={title:title.value.trim(),note:note.value,list:list.value,date:date.value,star:star.checked,
      subs:Array.from(subs.children,r=>({title:r.querySelector('input[type=text]').value.trim(),done:r.querySelector('input[type=checkbox]').checked})).filter(x=>x.title)};
    const taskId = task ? task.id : uid();
    if(change(s=>{
      if(task) Object.assign(s.tasks.find(t=>t.id===task.id),values);
      else {
        s.tasks.unshift(Object.assign({id:taskId,done:false},values));
        if (s.view!=='star' || !values.star) s.view=values.list;
      }
    })) {
      hide();
      if (!task) revealCard($('task-'+taskId));
      notify(task?'任务已保存':'任务已添加');
    }
  }));
  dialog.append(foot);
  if(!task) title.focus();
}
function manageLists() {
  const dialog=open('管理清单');
  state.lists.forEach(l=>{
    const row=el('div','manageRow'), input=editorInput(l.name,'清单名称');
    input.setAttribute('aria-label','清单名称');
    row.append(input,button('改名','link',()=>saveName(l.id,input)));
    dialog.append(row);
  });
  const newName=field(dialog,'新建清单',editorInput('','输入清单名称'));
  const foot=el('div','foot');foot.append(button('创建清单','primary',()=>saveName(null,newName)));
  dialog.append(foot);
  function saveName(id,input) {
    const name=input.value.trim();
    if(!name || state.lists.some(l=>l.id!==id && l.name===name)) {notify(name?'已有同名清单':'请输入清单名称');input.focus();return;}
    if(change(s=>{if(id) s.lists.find(l=>l.id===id).name=name;
      else {s.view=uid();s.lists.push({id:s.view,name});}})) {hide();notify(id?'清单已改名':'清单已创建');}
  }
}
$('add').onclick=()=>editTask(null);
$('manage').onclick=manageLists;
$('sort').onclick=()=>change(s=>s.sort=s.sort==='date'?'created':'date');
// Refresh labels in place so a ticking deadline cannot steal focus or interrupt animations.
setInterval(()=>{ if (!document.hidden) refreshDeadlines(); },10000);
document.addEventListener('visibilitychange',()=>{ if (!document.hidden) refreshDeadlines(); });
window.addEventListener('pageshow',refreshDeadlines);
window.addEventListener('focus',refreshDeadlines);
render();


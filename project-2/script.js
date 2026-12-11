const KEY = 'taskPlanner.tasks';
const CATEGORIES = ['Work', 'Personal', 'Study'];
const $ = s => document.querySelector(s);
const list = $('#list');
let tasks = [], filter = 'All', editing = null, undoState = null, toastTimer, renderTimer;

// ---------- Storage ----------
function saveToLocalStorage() {
  try { localStorage.setItem(KEY, JSON.stringify(tasks)); $('#warn').textContent = ''; }
  catch { $('#warn').textContent = 'Changes can’t be saved. Allow browser storage to keep your tasks.'; }
}
function loadFromLocalStorage() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(data) ? data.filter(t => t && t.id && typeof t.title === 'string') : [];
  } catch { $('#warn').textContent = 'Saved tasks couldn’t be read.'; return []; }
}

// ---------- Helpers ----------
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}
function options(select, value) {
  CATEGORIES.forEach(c => select.append(new Option(c, c)));
  if (value) select.value = value;
  return select;
}
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
function dueLabel(t) {
  const now = new Date(), next = new Date(now);
  next.setDate(now.getDate() + 1);
  const date = new Date(t.due + 'T00:00').toLocaleDateString(undefined, {day:'numeric', month:'short', year:'numeric'});
  if (t.due === iso(now)) return {text: 'Due today'};
  if (t.due === iso(next)) return {text: 'Due tomorrow'};
  if (t.due < iso(now) && !t.completed) return {text: 'Overdue: ' + date, late: true};
  return {text: 'Due ' + date};
}
function visibleTasks() {
  const q = $('#search').value.trim().toLowerCase(), cat = $('#catFilter').value;
  return tasks.filter(t =>
    (filter === 'All' || (filter === 'Completed') === t.completed) &&
    (cat === 'All' || t.category === cat) &&
    t.title.toLowerCase().includes(q));
}
function commit() { saveToLocalStorage(); render(); }

// ---------- Rendering ----------
function updateSummary() {
  const left = tasks.filter(t => !t.completed).length;
  $('#summary').textContent = tasks.length ? `${left} to do, ${tasks.length - left} completed` : 'Nothing on the list yet.';
  $('#clear').hidden = left === tasks.length;
}
function editRow(t) {
  const title = el('input', {className:'title', value: editing.title, maxLength: 200, required: true, ariaLabel:'Task title'});
  const cat = options(el('select', {ariaLabel:'Category'}), editing.category);
  const due = el('input', {type:'date', value: editing.due, ariaLabel:'Due date'});
  const cancel = el('button', {type:'button', textContent:'Cancel', onclick: () => { editing = null; render(); }});
  const form = el('form', {className:'fields body'}, title, cat, due, el('button', {className:'primary', textContent:'Save changes'}), cancel);
  form.oninput = () => Object.assign(editing, {title: title.value, category: cat.value, due: due.value});
  form.onkeydown = e => { if (e.key === 'Escape') cancel.click(); };
  form.onsubmit = e => {
    e.preventDefault();
    if (!title.value.trim()) return title.focus();
    Object.assign(t, {title: title.value.trim(), category: cat.value, due: due.value});
    editing = null; commit();
  };
  return el('li', {}, form);
}
function taskRow(t) {
  if (editing?.id === t.id) return editRow(t);
  const li = el('li', {className: t.completed ? 'done' : ''});
  li.dataset.id = t.id;
  li.style.setProperty('--hl', `var(--${CATEGORIES.includes(t.category) ? t.category : 'Study'})`);
  const grip = el('button', {type:'button', className:'grip', textContent:'⠿', ariaLabel:'Reorder ' + t.title});
  grip.onpointerdown = e => startDrag(e, li);
  grip.onkeydown = e => {
    const step = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
    if (!step) return;
    e.preventDefault();
    const shown = visibleTasks(), other = shown[shown.indexOf(t) + step];
    if (!other) return;
    const to = tasks.indexOf(other);
    tasks.splice(tasks.indexOf(t), 1);
    tasks.splice(to, 0, t);
    commit();
    list.querySelector(`[data-id="${CSS.escape(t.id)}"] .grip`).focus();
  };
  const check = el('input', {type:'checkbox', className:'check', checked: t.completed, ariaLabel:'Completed: ' + t.title});
  check.onchange = () => {
    t.completed = check.checked;
    li.classList.toggle('done', t.completed);
    saveToLocalStorage(); updateSummary();
    clearTimeout(renderTimer);
    renderTimer = setTimeout(() => {
      if (filter !== 'All') li.classList.add('leaving');
      renderTimer = setTimeout(render, filter !== 'All' ? 350 : 0);
    }, 550);
  };
  const meta = el('div', {className:'meta'}, el('span', {className:'tag', textContent: t.category}));
  if (t.due) { const d = dueLabel(t); meta.append(el('span', {className: d.late ? 'late' : '', textContent: d.text})); }
  const edit = el('button', {type:'button', className:'act', textContent:'Edit', onclick: () => {
    editing = {id: t.id, title: t.title, category: t.category, due: t.due}; render(); list.querySelector('.title').focus();
  }});
  const del = el('button', {type:'button', className:'act', textContent:'Delete', onclick: () => remove([t.id], 'Task deleted')});
  li.append(grip, check, el('div', {className:'body'}, el('span', {className:'name', textContent: t.title}), meta), edit, del);
  return li;
}
function render() {
  const shown = visibleTasks();
  list.replaceChildren(...shown.map(taskRow));
  if (!shown.length) list.append(el('li', {className:'empty', textContent:
    !tasks.length ? 'Add your first task above.' :
    $('#search').value || $('#catFilter').value !== 'All' ? 'No tasks match. Try a different search or category.' :
    filter === 'Active' ? 'All done. Nothing left to do.' : 'No completed tasks yet.'}));
  document.querySelectorAll('#tabs button').forEach(b => b.ariaPressed = String(b.dataset.f === filter));
  updateSummary();
}

// ---------- Delete with undo ----------
function remove(ids, message) {
  undoState = tasks.map((t, i) => ({t, i})).filter(x => ids.includes(x.t.id));
  tasks = tasks.filter(t => !ids.includes(t.id));
  commit();
  $('#toast span').textContent = message;
  $('#toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').hidden = true, 6000);
}
$('#toast button').onclick = () => {
  undoState.forEach(({t, i}) => tasks.splice(i, 0, t));
  $('#toast').hidden = true;
  commit();
};

// ---------- Drag to reorder (mouse and touch) ----------
function startDrag(e, li) {
  if (e.button) return;
  e.preventDefault();
  li.classList.add('dragging');
  const move = ev => {
    const over = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('#list li[data-id]');
    if (!over || over === li) return;
    const box = over.getBoundingClientRect();
    list.insertBefore(li, ev.clientY < box.top + box.height / 2 ? over : over.nextSibling);
  };
  const end = () => {
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', end);
    removeEventListener('pointercancel', end);
    // Refill the visible tasks' slots in their new order; hidden tasks stay put.
    const ids = [...list.querySelectorAll('li[data-id]')].map(n => n.dataset.id);
    const queue = ids.map(id => tasks.find(t => t.id === id)).filter(Boolean);
    tasks = tasks.map(t => ids.includes(t.id) ? queue.shift() : t);
    commit();
  };
  addEventListener('pointermove', move);
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);
}

// ---------- Events ----------
options($('#category'));
options($('#catFilter'));
$('#add').onsubmit = e => {
  e.preventDefault();
  const title = $('#title').value.trim();
  if (!title) return $('#title').focus();
  tasks.unshift({id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), title,
    category: $('#category').value, due: $('#due').value, completed: false});
  $('#title').value = $('#due').value = $('#search').value = '';
  $('#catFilter').value = 'All';
  if (filter === 'Completed') filter = 'All';
  commit();
};
$('#tabs').onclick = e => { if (e.target.dataset.f) { filter = e.target.dataset.f; render(); } };
$('#search').oninput = $('#catFilter').onchange = render;
$('#clear').onclick = () => remove(tasks.filter(t => t.completed).map(t => t.id), 'Completed tasks deleted');
addEventListener('storage', e => { if (e.key === KEY) { tasks = loadFromLocalStorage(); render(); } });

tasks = loadFromLocalStorage();
render();

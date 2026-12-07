(() => {
  const STORAGE_KEY = 'pennywise.expenses.v1';
  const categories = {
    'Food & dining': { icon: '🍽', color: '#82a888' }, Transport: { icon: '🚗', color: '#9b8bbb' },
    Shopping: { icon: '🛍', color: '#d49b74' }, 'Bills & utilities': { icon: '⌂', color: '#78a3b2' },
    Health: { icon: '✚', color: '#cf8581' }, Entertainment: { icon: '♫', color: '#c0a25f' }, Other: { icon: '✦', color: '#91a097' }
  };
  const $ = id => document.getElementById(id);
  const now = new Date();
  const localDate = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const monthKey = date => date.slice(0, 7);
  const money = amount => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: amount % 1 ? 2 : 0 }).format(amount);
  let expenses = loadExpenses();
  let toastTimer;

  function loadExpenses() {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(stored) ? stored.filter(e => e && typeof e.id === 'string' && typeof e.name === 'string' && Number.isFinite(Number(e.amount)) && Number(e.amount) > 0 && /^\d{4}-\d{2}-\d{2}$/.test(e.date) && categories[e.category]) : [];
    } catch { return []; }
  }
  function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses)); }
  function selectedMonth() { return $('monthFilter').value || monthKey(localDate(now)); }
  function monthExpenses() { return expenses.filter(e => monthKey(e.date) === selectedMonth()); }
  function prettyMonth(key) { return new Date(`${key}-02T12:00:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }); }
  function render() {
    const key = selectedMonth(), inMonth = monthExpenses(), monthTotal = inMonth.reduce((s,e)=>s+Number(e.amount),0);
    const total = expenses.reduce((s,e)=>s+Number(e.amount),0);
    $('totalAmount').textContent = money(total); $('totalCaption').textContent = `${expenses.length} expense${expenses.length===1?'':'s'} recorded`;
    $('monthAmount').textContent = money(monthTotal); $('monthCount').textContent = `${inMonth.length} item${inMonth.length===1?'':'s'}`;
    const [year,month] = key.split('-').map(Number), days = new Date(year,month,0).getDate();
    $('dailyAverage').textContent = money(monthTotal / Math.max(1, Math.min(days, key===monthKey(localDate(now)) ? now.getDate() : days)));
    $('chartAmount').textContent = money(monthTotal); $('chartMonth').textContent = prettyMonth(key);
    renderChart(inMonth, days, year, month); renderCategories(inMonth, monthTotal); renderRows();
  }
  function renderChart(list, days, year, month) {
    const daily = Array(days).fill(0); list.forEach(e => daily[Number(e.date.slice(8,10))-1] += Number(e.amount));
    const max = Math.max(...daily, 1); const chart=$('chart'); chart.replaceChildren();
    daily.forEach((n,i)=>{const bar=document.createElement('div');bar.className='bar';bar.style.height=`${Math.max(n ? 5 : 1, n/max*100)}%`;bar.title=`${month}/${i+1}: ${money(n)}`;if(year===now.getFullYear()&&month===now.getMonth()+1&&i+1===now.getDate())bar.classList.add('today');chart.append(bar);});
    const axis=$('yAxis');axis.replaceChildren();[max,max*.66,max*.33,0].forEach(v=>{const span=document.createElement('span');span.textContent=shortMoney(v);axis.append(span);});
    const labels=$('xLabels');labels.replaceChildren();[1,Math.ceil(days*.25),Math.ceil(days*.5),Math.ceil(days*.75),days].forEach(day=>{const span=document.createElement('span');span.textContent=`${day} ${new Date(year,month-1,day).toLocaleDateString('en',{month:'short'})}`;labels.append(span);});
  }
  function shortMoney(n) { if(n>=100000)return `₹${(n/100000).toFixed(1)}L`; if(n>=1000)return `₹${(n/1000).toFixed(1)}k`; return `₹${Math.round(n)}`; }
  function renderCategories(list,total) {
    const host=$('categoryList'), empty=$('categoryEmpty');host.replaceChildren();const sums={};list.forEach(e=>sums[e.category]=(sums[e.category]||0)+Number(e.amount));
    const ordered=Object.entries(sums).sort((a,b)=>b[1]-a[1]).slice(0,5);empty.style.display=ordered.length?'none':'block';host.style.display=ordered.length?'grid':'none';
    ordered.forEach(([name,amount])=>{const row=document.createElement('div');row.className='category-row';const icon=document.createElement('span');icon.className='category-emoji';icon.textContent=categories[name].icon;const meta=document.createElement('div');meta.className='category-meta';const title=document.createElement('div');title.className='category-name';const label=document.createElement('span');label.textContent=name;const val=document.createElement('span');val.textContent=money(amount);title.append(label,val);const track=document.createElement('div');track.className='progress';const fill=document.createElement('i');fill.style.width=`${total?amount/total*100:0}%`;fill.style.background=categories[name].color;track.append(fill);meta.append(title,track);row.append(icon,meta);host.append(row);});
  }
  function renderRows() {
    const query=$('searchInput').value.trim().toLowerCase(), category=$('categoryFilter').value;
    const filtered=expenses.filter(e=>monthKey(e.date)===selectedMonth()&&(category==='all'||e.category===category)&&(!query||`${e.name} ${e.note||''} ${e.category}`.toLowerCase().includes(query))).sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
    const tbody=$('expenseRows');tbody.replaceChildren();filtered.forEach(e=>{const tr=document.createElement('tr');const name=document.createElement('td');const main=document.createElement('div');main.className='expense-main';const icon=document.createElement('span');icon.className='expense-symbol';icon.textContent=categories[e.category].icon;const info=document.createElement('div');info.textContent=e.name;if(e.note){const note=document.createElement('div');note.className='expense-note';note.textContent=e.note;info.append(note);}main.append(icon,info);name.append(main);const cat=document.createElement('td');const chip=document.createElement('span');chip.className='category-chip';chip.textContent=e.category;cat.append(chip);const date=document.createElement('td');date.textContent=new Date(`${e.date}T12:00:00`).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});const amount=document.createElement('td');amount.className='amount-cell';amount.textContent=money(Number(e.amount));const action=document.createElement('td');const del=document.createElement('button');del.className='delete-button';del.type='button';del.textContent='×';del.title=`Delete ${e.name}`;del.setAttribute('aria-label',`Delete ${e.name}`);del.addEventListener('click',()=>removeExpense(e.id));action.append(del);tr.append(name,cat,date,amount,action);tbody.append(tr);});
    $('emptyState').style.display=filtered.length?'none':'block';$('resultCount').textContent=`${filtered.length} expense${filtered.length===1?'':'s'} shown`;
  }
  function removeExpense(id) { const item=expenses.find(e=>e.id===id);if(!item)return;expenses=expenses.filter(e=>e.id!==id);save();render();showToast('Expense deleted'); }
  function showToast(message) { const el=$('toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2300); }
  function openDialog() { $('expenseDate').value=localDate(now);$('expenseDialog').showModal();$('expenseName').focus(); }
  $('monthFilter').value=monthKey(localDate(now));$('monthFilter').addEventListener('change',render);
  $('categoryFilter').addEventListener('change',renderRows);$('searchInput').addEventListener('input',renderRows);
  $('openAdd').addEventListener('click',openDialog);$('emptyAdd').addEventListener('click',openDialog);
  $('closeDialog').addEventListener('click',()=>$('expenseDialog').close());$('cancelDialog').addEventListener('click',()=>$('expenseDialog').close());
  $('expenseDialog').addEventListener('click',e=>{if(e.target===$('expenseDialog'))$('expenseDialog').close();});
  $('expenseForm').addEventListener('submit',e=>{e.preventDefault();const data=new FormData(e.currentTarget),amount=Number(data.get('amount'));if(!Number.isFinite(amount)||amount<=0)return;const expense={id:globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`,name:String(data.get('name')).trim(),amount,date:String(data.get('date')),category:String(data.get('category')),note:String(data.get('note')).trim()};if(!expense.name||!categories[expense.category])return;expenses.push(expense);save();$('monthFilter').value=monthKey(expense.date);$('categoryFilter').value='all';$('searchInput').value='';e.currentTarget.reset();$('expenseDialog').close();render();showToast('Expense added');});
  render();
})();

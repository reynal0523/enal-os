/* ENAL_RELEASE:6.4.9 */
(()=>{
'use strict';
const KEY='enal_os_v1_data';
const RECOVERY_KEY='enal_os_v1_recovery';
const SAVE_META_KEY='enal_os_v1_save_meta';
let writeFailed=false;
let storageIssue=false;
const NAV=[['dashboard','⌂','Dashboard'],['focus','🎯','Focus Mode'],['tasks','☑','Checklist'],['habits','*','Habits'],['finance','₱','Finances'],['insights','▤','Insights'],['weekly','◷','Weekly Review'],['savings','◎','Savings'],['ideas','✦','Idea Vault'],['calendar','▦','Calendar'],['journal','📓','Journal'],['life','*','Life Review'],['bible','*','Bible Space'],['motivation','🌄','Motivation'],['settings','⚙','Settings']];
const $=(s)=>document.querySelector(s);
const esc=(v='')=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const id=()=>typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():`id-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const pad=n=>String(n).padStart(2,'0');
const localDate=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parseDate=s=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(String(s)))return new Date(NaN);const [y,m,d]=s.split('-').map(Number);const dt=new Date(y,m-1,d);return dt.getFullYear()===y&&dt.getMonth()===m-1&&dt.getDate()===d?dt:new Date(NaN)};
const shiftDays=(s,n)=>{const d=parseDate(s);d.setDate(d.getDate()+n);return localDate(d)};
const money=n=>new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP',minimumFractionDigits:0,maximumFractionDigits:2}).format(Number(n)||0);
const shortDate=(s)=>{const d=parseDate(s);return isNaN(d)?'No date':d.toLocaleDateString('en-PH',{month:'short',day:'numeric',year:'numeric'})};
const longDate=(s)=>{const d=parseDate(s);return isNaN(d)?'':d.toLocaleDateString('en-PH',{weekday:'long',month:'long',day:'numeric'})};
const monthKey=(s)=>String(s||'').slice(0,7);
const blank=()=>({version:1,settings:{name:'Boss',monthlyGoal:0},tasks:[],transactions:[],bills:[],billPayments:[],savingsGoals:[],savingsMoves:[],routines:[],routineChecks:[],ideas:[],projectItems:[],journals:[],motivations:[],strategy:{vision:'Build a reliable, separate Automotive product with verified releases.',focus:'Identify the next verified task and current blockers.',next:'Review local repository, validation evidence, and roadmap before making changes.',risk:'Keep Velora Automotive separate from other business domains; do not expose proprietary workflow internals.'}});
function normalize(raw){if(!raw||typeof raw!=='object'||raw.version!==1)throw Error('This backup format is not supported.');const out=blank();for(const key of ['tasks','transactions','bills','billPayments','ideas','projectItems']){if(!Array.isArray(raw[key])||raw[key].length>10000)throw Error(`Invalid ${key} in backup.`);out[key]=raw[key].filter(x=>x&&typeof x==='object'&&!Array.isArray(x));}for(const key of ['journals','motivations','savingsGoals','savingsMoves']){if(raw[key]!==undefined){if(!Array.isArray(raw[key])||raw[key].length>10000)throw Error('Invalid '+key+' in backup.');out[key]=raw[key].filter(x=>x&&typeof x==='object'&&!Array.isArray(x));}}for(const key of ['routines','routineChecks']){if(raw[key]!==undefined){if(!Array.isArray(raw[key])||raw[key].length>10000)throw Error('Invalid '+key+' in backup.');out[key]=raw[key].filter(x=>x&&typeof x==='object'&&!Array.isArray(x));}}if(raw.settings&&typeof raw.settings==='object')out.settings={...out.settings,...raw.settings};if(raw.strategy&&typeof raw.strategy==='object')out.strategy={...out.strategy,...raw.strategy};return out;}
let data;try{const stored=localStorage.getItem(KEY);data=stored?normalize(JSON.parse(stored)):blank();}catch(e){data=blank();storageIssue=true;console.error('LOCK IN stored data appears invalid. Existing raw records were NOT overwritten:',e)}
let page=NAV.some(([key])=>key===location.hash.slice(1))?location.hash.slice(1):'dashboard';
if(storageIssue)page='settings';
let insightPeriod='month',taskFilter='today',transactionFilter='month',ideaFilter='all',projectFilter='all',calMonth=localDate().slice(0,7),selectedCalDate=localDate(),toastTimer;
function save(){if(storageIssue){writeFailed=true;renderSaveStatus();notify('Your stored data needs recovery. Open Settings.');return false}try{const next=JSON.stringify(data),previous=localStorage.getItem(KEY);localStorage.setItem(KEY,next);if(previous!==next)autoCheckpoint576(previous);writeFailed=false;recordSaveMeta('lastSavedAt');renderSaveStatus();return true}catch(e){writeFailed=true;renderSaveStatus();notify('Saving failed. Check storage and export a backup.');console.error(e);return false}}
/* LOCK IN V1.8 — clear locally persisted status; external backup reminder. */
function readSaveMeta(){try{const raw=JSON.parse(localStorage.getItem(SAVE_META_KEY)||"{}");return raw&&typeof raw==="object"&&!Array.isArray(raw)?raw:{}}catch{return {}}}
function recordSaveMeta(field){try{const meta=readSaveMeta();meta[field]=new Date().toISOString();localStorage.setItem(SAVE_META_KEY,JSON.stringify(meta))}catch(e){console.warn("Save metadata unavailable:",e)}}
function saveTimeLabel(iso){if(!iso||!Number.isFinite(Date.parse(iso)))return "Unknown";return new Date(iso).toLocaleString("en-PH",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})}
function backupReminder(){
 const meta=readSaveMeta(),last=Date.parse(meta.lastBackupRequestedAt||"");
 if(!Number.isFinite(last))return {needs:true,label:"No backup export request recorded yet"};
 const days=Math.max(0,Math.floor((Date.now()-last)/86400000));
 return {needs:days>=7,label:"Last backup download requested: "+saveTimeLabel(meta.lastBackupRequestedAt)+(days>=7?" · consider another backup":"")};
}
function renderSaveStatus(){
 const el=$("#save-status");if(!el)return;
 const meta=readSaveMeta();
 const state=storageIssue?"Data needs recovery":writeFailed?"Save failed":meta.lastSavedAt?"Saved locally · "+saveTimeLabel(meta.lastSavedAt):"Save time unknown";
 el.textContent=state;el.title=storageIssue?"Saved records require recovery. See Settings.":writeFailed?"The latest changes could not be saved. Export backups.":"This shows only local browser storage, not cloud sync.";
 el.dataset.state=storageIssue?"error":writeFailed?"error":meta.lastSavedAt?"saved":"unknown";
 const banner=$("#save-review");
 if(banner){const r=backupReminder();banner.textContent=r.label;banner.dataset.due=r.needs?"yes":"no";}
}
function saveReviewPanel(){
 const info=backupReminder(),meta=readSaveMeta();
 return '<section class="card upcoming-strip save-review-card" id="save-review-panel"><div><strong>◉ Data save & backup review</strong><p>Last successful local save: '+(storageIssue?"Needs recovery":esc(saveTimeLabel(meta.lastSavedAt)))+'. This app does not sync to a bank or cloud.</p><p id="save-review" data-due="'+(info.needs?"yes":"no")+'">'+esc(info.label)+'</p></div><button class="btn btn-small" data-act="nav" data-page="settings">Backup settings →</button></section>';
}
function notify(msg){const el=$('#toast');el.className='toast-visible';el.textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{el.className='';el.textContent=''},3600)}
const byDate=(a,b)=>String(a||'9999').localeCompare(String(b||'9999'));
const openTasks=()=>data.tasks.filter(t=>t.status!=='done');
function dueTag(s){if(!s)return '<span class="pill">No deadline</span>';const diff=Math.round((parseDate(s)-parseDate(localDate()))/86400000);if(diff<0)return `<span class="pill overdue">${Math.abs(diff)}d overdue</span>`;if(diff===0)return '<span class="pill soon">Today</span>';if(diff===1)return '<span class="pill soon">Tomorrow</span>';return `<span class="pill">${esc(shortDate(s))}</span>`}
function billNextDate(b){return b.nextDue||localDate()}
function nextBillDue(b){const s=billNextDate(b),dt=parseDate(s);if(isNaN(dt))return localDate();if(b.cycle==='weekly')return shiftDays(s,7);if(b.cycle==='interval')return shiftDays(s,Math.max(1,Math.min(365,Number(b.intervalDays)||4)));const y=dt.getFullYear(),m=dt.getMonth()+1,d=Number(b.dueDay)||dt.getDate();const last=new Date(y,m+1,0).getDate();return localDate(new Date(y,m,Math.min(last,d)))}
function orderedBills(){return [...data.bills].filter(b=>b.active!==false).sort((a,b)=>byDate(billNextDate(a),billNextDate(b)))}
function monthTx(){return data.transactions.filter(t=>monthKey(t.date)===monthKey(localDate()))}
function financeTotals(records=monthTx()){return records.reduce((a,t)=>{if(t.type==='income')a.income+=(Number(t.amount)||0);else a.expense+=(Number(t.amount)||0);return a},{income:0,expense:0})}
function focusTasks(){const today=localDate();return openTasks().filter(t=>t.due&&t.due<=today).sort((a,b)=>(a.priority==='high'?0:a.priority==='medium'?1:2)-(b.priority==='high'?0:b.priority==='medium'?1:2)||byDate(a.due,b.due)).slice(0,3)}
function weekBillSummary(){
 const today=localDate(),end=shiftDays(today,6),upcoming=[],overdue=[];
 for(const bill of orderedBills()){
  const amount=Number(bill.amount),first=billNextDate(bill);
  if(!Number.isFinite(amount)||amount<=0||isNaN(parseDate(first)))continue;
  if(first<today){overdue.push(bill);continue} // Do not assume overdue installments are paid.
  let due=first;
  for(let i=0;i<7&&due<=end;i++){
   upcoming.push({...bill,scheduledDate:due});
   const next=nextBillDue({...bill,nextDue:due});
   if(!next||next<=due)break;
   due=next;
  }
 }
 return {upcoming,overdue,dueAmount:upcoming.reduce((s,b)=>s+Number(b.amount||0),0),overdueAmount:overdue.reduce((s,b)=>s+Number(b.amount||0),0)};
}
function veloraNextActions(){const weights={doing:0,blocked:1,planned:2,done:3};return [...data.projectItems].filter(x=>x.status!=='done').sort((a,b)=>(weights[a.status]??3)-(weights[b.status]??3)||byDate(a.due,b.due)).slice(0,4)}
/* LOCK IN V1.2: Grab-only daily accounting; keep the V1 storage schema unchanged. */
function grabDaySummary(day){
 const same=data.transactions.filter(t=>t.date===day);
 const sum=(predicate)=>same.filter(predicate).reduce((total,t)=>total+(Number(t.amount)||0),0);
 const gross=sum(t=>t.type==='income'&&t.category==='Grab');
 const fuel=sum(t=>t.type==='expense'&&!t.billPaymentId&&(t.category==='Fuel'||t.category==='Grab Fuel'));
 const other=sum(t=>t.type==='expense'&&!t.billPaymentId&&(t.category==='Grab expense'||t.category==='Grab'||t.category==='Grab Other'));
 return {date:day,gross,fuel,other,net:gross-fuel-other};
}
function grabFinancePanel(){
 const today=localDate(),current=grabDaySummary(today);
 const foodToday=data.transactions.filter(t=>t.date===today&&t.type==='expense'&&!t.billPaymentId&&(t.category==='Food'||t.category==='Daily Food')).reduce((s,t)=>s+(Number(t.amount)||0),0);
 const billsPaidToday=data.billPayments.filter(p=>p.date===today).reduce((s,p)=>s+(Number(p.amount)||0),0);
 const onHandRecord=(Array.isArray(data.settings.dailyAccountHistory)?data.settings.dailyAccountHistory:[]).find(x=>x&&x.date===today&&Number.isFinite(Number(x.total)));
 const days=Array.from({length:7},(_,i)=>grabDaySummary(shiftDays(today,i-6)));
 const past7=days.reduce((a,d)=>({gross:a.gross+d.gross,fuel:a.fuel+d.fuel,other:a.other+d.other,net:a.net+d.net}),{gross:0,fuel:0,other:0,net:0});
 const target=Math.max(0,Number(data.settings.dailyGrabGoal)||0);
 const pct=target?Math.max(0,Math.min(100,Math.round(Math.max(0,current.net)/target*100))):0;
 const bills=weekBillSummary(),billsDue=bills.dueAmount+bills.overdueAmount;
 const gap=Math.max(0,billsDue-Math.max(0,past7.net));
 const rows=days.slice().reverse().map(d=>'<tr><td>'+esc(shortDate(d.date))+'</td><td>'+money(d.gross)+'</td><td>'+money(d.fuel+d.other)+'</td><td class="'+(d.net<0?'money-negative':'money-positive')+'">'+money(d.net)+'</td></tr>').join('');
 return '<section class="card card-pad grab-panel" id="grab-panel">'
  +'<div class="grab-panel-head"><div><span class="eyebrow">DELIVERY INCOME</span><h3>Grab Earnings Tracker</h3><p class="muted small">Today, running costs, and the next bill deadlines.</p></div><button class="btn btn-small" data-act="edit-grab-goal">Set daily target</button></div>'
  +'<div class="grab-stats">'
  +'<div><span class="eyebrow">TODAY GRAB INCOME</span><strong>'+money(current.gross)+'</strong></div>'
  +'<div><span class="eyebrow">FUEL + GRAB COSTS</span><strong>'+money(current.fuel+current.other)+'</strong></div>'
  +'<div><span class="eyebrow">TODAY RECORDED NET</span><strong class="'+(current.net<0?'money-negative':'money-positive')+'">'+money(current.net)+'</strong></div>'
  +'</div>'
  +'<div class="grab-target"><div class="flex-between"><span class="small">Daily net target</span><strong class="small">'+(target?money(Math.max(0,current.net))+' / '+money(target):'Not set')+'</strong></div><div class="meter"><div style="width:'+pct+'%"></div></div><p class="small muted">'+(target?money(Math.max(0,target-current.net))+' remaining (based on logged net)':'Set a target to track daily progress.')+'</p></div>'
  +'<div class="grab-buttons"><button class="btn btn-primary btn-small" data-act="grab-income">+ Grab income</button><button class="btn btn-small" data-act="grab-fuel">+ Fuel</button><button class="btn btn-small" data-act="grab-cost">+ Grab expense</button><button class="btn btn-small" data-act="grab-food">+ Food / personal</button></div>'
  +'<div class="grab-coverage" style="margin-top:12px"><div><span class="eyebrow">FOOD / PERSONAL TODAY</span><strong>'+money(foodToday)+'</strong></div><div><span class="eyebrow">BILLS PAID TODAY</span><strong>'+money(billsPaidToday)+'</strong><span class="small muted">Auto-logged when you use Pay</span></div><div><span class="eyebrow">SAVED ON-HAND TOTAL</span><strong>'+(onHandRecord?money(onHandRecord.total):'Not saved')+'</strong><span class="small muted">'+(onHandRecord?'Manual snapshot today':'Update below after checking balances')+'</span></div></div>'
  +'<p class="small muted grab-help">Daily check-in is a quick summary, not an extra transaction. Food is separate from Grab operating net. Bill payments count from the app’s Pay action, so don’t add them again manually. On-hand is your last saved balance snapshot.</p>'
  +'<div class="grab-coverage"><div><span class="eyebrow">LAST 7 DAYS GRAB NET</span><strong class="'+(past7.net<0?'money-negative':'')+'">'+money(past7.net)+'</strong></div><div><span class="eyebrow">NEXT 7 DAYS + OVERDUE BILLS</span><strong>'+money(billsDue)+'</strong></div><div><span class="eyebrow">ILLUSTRATIVE GAP</span><strong>'+money(gap)+'</strong></div></div>'
  +'<p class="small muted grab-help">Planning comparison only, <strong>not cash available</strong>: past earnings may already be spent. Upcoming bills are estimated from your schedules; overdue amounts are listed once and not assumed paid. Existing generic Fuel entries count as Grab fuel. Do not log costs twice if payouts already include deductions.</p>'
  +'<details class="grab-history"><summary>Past 7 days — daily breakdown</summary><div class="grab-table-wrap"><table><thead><tr><th>Date</th><th>Grab income</th><th>Costs</th><th>Net</th></tr></thead><tbody>'+rows+'</tbody></table></div></details>'
  +'</section>';
}
function grabGoalForm(){
 modal('Grab daily net target','<form id="entity-form" data-entity="grab-goal"><div class="input-group"><label class="input-label">Daily net target (PHP)</label><input class="field" name="dailyGrabGoal" type="number" min="0" max="10000000" step="0.01" required value="'+(Number(data.settings.dailyGrabGoal)||0)+'"></div><p class="small muted">This is your goal after logged fuel and Grab operating costs, not guaranteed earnings.</p>'+footer('Save target')+'</form>');
}
/* LOCK IN V1.3: 30-day bills planner; spendable funds entered manually. */
function budgetForecast(days=30){
 const today=localDate(),end=shiftDays(today,days-1),upcoming=[],overdue=[];
 for(const bill of orderedBills()){
  const amount=Number(bill.amount),first=billNextDate(bill);
  if(!Number.isFinite(amount)||amount<=0||isNaN(parseDate(first)))continue;
  if(first<today){overdue.push({name:bill.name,amount,due:first,id:bill.id});continue;}
  let scheduled=first;
  for(let i=0;i<days&&scheduled<=end;i++){
   upcoming.push({name:bill.name,amount,due:scheduled,id:bill.id});
   const next=nextBillDue({...bill,nextDue:scheduled});
   if(next<=scheduled||isNaN(parseDate(next)))break;
   scheduled=next;
  }
 }
 upcoming.sort((a,b)=>byDate(a.due,b.due));
 const upcomingAmount=upcoming.reduce((s,b)=>s+b.amount,0);
 const overdueAmount=overdue.reduce((s,b)=>s+b.amount,0);
 return {upcoming,overdue,upcomingAmount,overdueAmount,total:upcomingAmount+overdueAmount,start:today,end};
}
function budgetNumbers(){
 const p=budgetForecast(30),raw=data.settings.planningCash;
 const hasCash=raw!==null&&raw!==undefined&&String(raw).trim()!==""&&Number.isFinite(Number(raw))&&Number(raw)>=0;
 const cash=hasCash?Number(raw):null;
 const perWeek=Math.max(1,Math.min(7,Number(data.settings.workdaysPerWeek)||6));
 const plannedDays=4*perWeek+Math.ceil(2*perWeek/7);
 const gap=hasCash?Math.max(0,p.total-cash):null;
 return {...p,hasCash,cash,perWeek,plannedDays,gap,perDay:hasCash?gap/plannedDays:null};
}
function budgetMiniPanel(){
 const p=budgetNumbers();
 return '<section class="card upcoming-strip" id="budget-mini"><div><strong>◎ Your 30-day bills plan</strong><p>'+money(p.total)+' scheduled and past-due obligations · '+p.upcoming.length+' upcoming occurrences</p></div><div class="upcoming-end"><span class="pill">'+(p.hasCash?'Planning gap '+money(p.gap):'Set your available budget')+'</span><button class="btn btn-small" data-act="open-budget">Open plan →</button></div></section>';
}
function smartBudgetPanel(){
 const p=budgetNumbers();
 const next=p.upcoming.slice(0,6).map(b=>'<div class="row-item"><div class="main-info"><div class="item-title">'+esc(b.name)+'</div><div class="item-sub">'+esc(shortDate(b.due))+'</div></div><strong class="small">'+money(b.amount)+'</strong></div>').join("");
 return '<section class="card card-pad budget-plan" id="smart-budget">'
 +'<div class="budget-head"><div><span class="eyebrow">PERSONAL BILLS PLANNER</span><h3>30-Day Budget Overview</h3><p class="small muted">Based on your scheduled recurring bills, not your bank account.</p></div><button class="btn btn-small" data-act="edit-budget">Set available budget</button></div>'
 +'<div class="budget-metrics">'
 +'<div><span class="eyebrow">NEXT 30 DAYS</span><strong>'+money(p.upcomingAmount)+'</strong><span class="small muted">'+p.upcoming.length+' scheduled payments</span></div>'
 +'<div><span class="eyebrow">PAST DUE</span><strong class="'+(p.overdueAmount?'money-negative':'')+'">'+money(p.overdueAmount)+'</strong><span class="small muted">'+p.overdue.length+' unpaid schedule(s) shown once</span></div>'
 +'<div><span class="eyebrow">TOTAL BILL OBLIGATIONS</span><strong>'+money(p.total)+'</strong><span class="small muted">Including past due</span></div>'
 +'<div><span class="eyebrow">SPENDABLE BUDGET (MANUAL)</span><strong>'+(p.hasCash?money(p.cash):'Not entered')+'</strong><span class="small muted">You update this number yourself</span></div>'
 +'<div><span class="eyebrow">PLANNING SHORTFALL</span><strong class="'+(p.gap>0?'money-negative':'')+'">'+(p.hasCash?money(p.gap):'—')+'</strong><span class="small muted">Bills minus manually entered budget</span></div>'
 +'<div><span class="eyebrow">NEEDED PER PLANNED WORKDAY</span><strong>'+(p.hasCash?money(p.perDay):'—')+'</strong><span class="small muted">'+p.plannedDays+' estimated days at '+p.perWeek+'/week</span></div>'
 +'</div><p class="small muted budget-disclaimer"><strong>Planning tool, not a bank balance or prediction.</strong> Recorded earnings are not automatically added to spendable cash. Missed recurring payments older than the next unpaid due date are not reconstructed. Unrecorded daily expenses are excluded unless you add them as bills.</p>'
 +'<details class="budget-details"><summary>See next scheduled payments</summary>'+(next||'<p class="small muted">Add recurring bills to see your payment timeline.</p>')+'</details></section>';
}
function budgetSettingsForm(){
 const raw=data.settings.planningCash,cash=raw===undefined||raw===null?"":esc(raw);
 const days=Math.max(1,Math.min(7,Number(data.settings.workdaysPerWeek)||6));
 modal("Set 30-day budget assumptions",'<form id="entity-form" data-entity="budget-settings"><div class="input-group"><label class="input-label">Available spendable cash for upcoming bills (PHP)</label><input class="field" type="number" name="planningCash" step="0.01" min="0" max="100000000" placeholder="Leave empty if unknown" value="'+cash+'"></div><div class="input-group"><label class="input-label">Planned Grab workdays per week</label><select class="field" name="workdaysPerWeek">'+[1,2,3,4,5,6,7].map(n=>option(n,n+" day(s)",days)).join("")+'</select></div><p class="small muted">This is entered manually, not linked to GCash or a bank, and stays on this device. Leave blank if uncertain.</p>'+footer("Save plan")+'</form>');
}
/* LOCK IN V1.4 - manually recorded savings goals, not linked to any bank. */
function savingBalance(key){return Math.round(data.savingsMoves.filter(m=>m.goalId===key).reduce((a,m)=>a+(m.type==="deposit"?Number(m.amount)||0:-(Number(m.amount)||0)),0)*100)/100}
function savingsMiniPanel(){const g=data.savingsGoals.filter(x=>!x.archived),sum=g.reduce((a,x)=>a+Math.max(0,savingBalance(x.id)),0);return '<section class="card upcoming-strip" id="savings-mini"><div><strong>◎ Savings & emergency fund</strong><p>'+g.length+' active goal(s) · '+money(sum)+' manually saved</p></div><button class="btn btn-small" data-act="nav" data-page="savings">Open savings →</button></section>'}
function savingsPage(){
 const active=data.savingsGoals.filter(g=>!g.archived);
 const total=active.reduce((sum,g)=>sum+Math.max(0,savingBalance(g.id)),0);
 const goals=data.savingsGoals.map(g=>{const val=savingBalance(g.id),pct=Math.max(0,Math.min(100,Math.round(val/(Number(g.target)||1)*100)));
  const moves=data.savingsMoves.filter(m=>m.goalId===g.id).sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))).slice(0,5).map(m=>'<div class="savings-movement"><span>'+(m.type==="deposit"?"Added":"Withdrawn")+' · '+esc(shortDate(m.date))+(m.note?" · "+esc(m.note):"")+'</span><strong>'+(m.type==="deposit"?"+":"−")+money(m.amount)+'</strong></div>').join("");
  return '<section class="card savings-goal"><div class="flex-between"><div><span class="pill">'+(g.archived?"Archived":"Active")+'</span><h3>'+esc(g.title)+'</h3><p class="small muted">'+(g.deadline?"Target "+esc(shortDate(g.deadline)):"No target date")+(g.notes?" · "+esc(g.notes):"")+'</p></div><button class="btn btn-small" data-act="edit-savings-goal" data-id="'+esc(g.id)+'">Edit</button></div><div class="flex-between"><strong>'+money(val)+'</strong><span class="small muted">of '+money(g.target)+' · '+pct+'%</span></div><div class="meter" style="margin:10px 0"><div style="width:'+pct+'%"></div></div><div class="savings-buttons"><button class="btn btn-primary btn-small" data-act="savings-add" data-id="'+esc(g.id)+'" '+(g.archived?"disabled":"")+'>＋ Add saved</button><button class="btn btn-small" data-act="savings-withdraw" data-id="'+esc(g.id)+'" '+(g.archived||val<=0?"disabled":"")+'>− Withdraw</button><button class="btn btn-small" data-act="savings-archive" data-id="'+esc(g.id)+'">'+(g.archived?"Restore goal":"Archive")+'</button></div><details><summary class="small">Recent entries</summary>'+(moves||'<p class="small muted">No savings entries yet.</p>')+'</details></section>';
 }).join("");
 return '<div class="welcome"><div><h2>Financial Goals & Savings</h2><p>Emergency fund, motorcycle maintenance, and any savings goal you choose.</p></div><button class="btn btn-primary" data-act="savings-new">＋ New goal</button></div><div class="stats-grid">'+stat("◎",active.length,"Active goals")+stat("₱",money(total),"Manually saved","green")+stat("✎",data.savingsMoves.length,"Savings entries")+stat("✓",active.filter(g=>savingBalance(g.id)>=Number(g.target)).length,"Targets reached") +'</div><div class="savings-grid">'+(goals||empty("◎","Create a savings goal. No balance is assumed until you record real money set aside."))+'</div><p class="note warn">Manual tracker only: LOCK IN does not hold money or connect to GCash or a bank. These savings entries do not change your spendable budget or Finance transactions. Avoid recording the same money twice. Export backups regularly.</p>';
}
function savingsGoalForm(g){g=g||{title:"",target:"",deadline:"",notes:""};modal(g.id?"Edit savings goal":"New savings goal",'<form id="entity-form" data-entity="savings-goal" data-id="'+esc(g.id||"")+'"><div class="input-group"><label class="input-label">Goal name *</label><input class="field" name="title" maxlength="90" placeholder="e.g. Emergency fund" required value="'+esc(g.title)+'"></div><div class="form-grid"><div class="input-group"><label class="input-label">Target amount (PHP) *</label><input class="field" name="target" type="number" min="0.01" max="100000000" step="0.01" required value="'+esc(g.target)+'"></div><div class="input-group"><label class="input-label">Target date</label><input class="field" name="deadline" type="date" value="'+esc(g.deadline||"")+'"></div><div class="input-group full"><label class="input-label">Notes</label><textarea class="field" name="notes" maxlength="500">'+esc(g.notes||"")+'</textarea></div></div><p class="small muted">Savings start at zero until you record an actual deposit.</p>'+footer("Save goal")+'</form>')}
function savingsEntryForm(g,type){modal(type==="deposit"?"Log money saved":"Log savings withdrawal",'<form id="entity-form" data-entity="savings-entry" data-id="'+esc(g.id)+'" data-move="'+esc(type)+'"><p class="small muted">Goal: '+esc(g.title)+' · Current recorded savings '+money(savingBalance(g.id))+'</p><div class="input-group"><label class="input-label">Amount (PHP) *</label><input class="field" name="amount" type="number" min="0.01" max="100000000" step="0.01" required></div><div class="input-group"><label class="input-label">Date</label><input class="field" name="date" type="date" required value="'+localDate()+'"></div><div class="input-group"><label class="input-label">Note</label><input class="field" name="note" maxlength="180"></div><p class="small muted">Records only. No real-money transfer will occur.</p>'+footer("Save entry")+'</form>')}
/* LOCK IN V1.5: local read-only finance reports and safe CSV export. */
function insightWindow(key=insightPeriod){
 const now=localDate();
 if(key==="7d")return {start:shiftDays(now,-6),end:now,label:"Last 7 days"};
 const [y,m]=now.slice(0,7).split("-").map(Number);
 if(key==="previous"){const d=new Date(y,m-2,1),year=d.getFullYear(),mon=pad(d.getMonth()+1),last=pad(new Date(year,d.getMonth()+1,0).getDate());return {start:year+"-"+mon+"-01",end:year+"-"+mon+"-"+last,label:"Previous month"}}
 return {start:now.slice(0,7)+"-01",end:now,label:"Month to date"};
}
function insightData(){
 const window=insightWindow(),tx=data.transactions.filter(t=>t&&typeof t.date==="string"&&t.date>=window.start&&t.date<=window.end&&["income","expense"].includes(t.type)&&Number.isFinite(Number(t.amount))&&Number(t.amount)>0);
 const total=financeTotals(tx),exp=new Map(),inc=new Map();
 for(const t of tx){const category=String(t.category||"Other").trim()||"Other",target=t.type==="expense"?exp:inc;target.set(category,(target.get(category)||0)+Number(t.amount));}
 const sorted=map=>[...map].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
 return {window,tx,income:total.income,expense:total.expense,net:total.income-total.expense,expenseGroups:sorted(exp),incomeGroups:sorted(inc)};
}
function insightGroupRows(groups,total){
 const max=groups.length?groups[0][1]:1;
 return groups.length?groups.slice(0,12).map(([name,amount])=>{const pct=total>0?Math.round(amount/total*100):0,width=Math.min(100,Math.max(0,amount/max*100));return '<div class="insight-group"><div class="flex-between"><span class="item-title">'+esc(name)+'</span><strong>'+money(amount)+' <span class="muted small">('+pct+'%)</span></strong></div><div class="insight-track"><div style="width:'+width+'%"></div></div></div>'}).join(""):empty("₱","No records for this period.");
}
function balanceReport551(weekly){
 const period=insightWindow(weekly?'7d':insightPeriod),{start,end,label}=period;
 const {rows}=balance550(),prior=rows.find(x=>x.date===shiftDays(start,-1));
 const saved=rows.filter(x=>x.date>=start&&x.date<=end).reverse(),first=prior||saved[0],last=saved[saved.length-1];
 const canCompare=last&&first.date!==last.date;
 const dates=[];for(let d=start;d<=end;d=shiftDays(d,1))dates.push(d);
 const filters=weekly?'':`<div class="f544-fast">${[['7d','Last 7 days'],['month','This month'],['previous','Last month']].map(([k,t])=>`<button class="btn btn-small" data-act="insight-period" data-value="${k}" aria-pressed="${insightPeriod===k}">${t}</button>`).join('')}</div>`;
 const changes={};let prev=prior;
 for(const entry of saved){changes[entry.date]=prev;prev=entry}
 const items=dates.reverse().map(date=>{
 const row=saved.find(x=>x.date===date),before=changes[date];
 if(!row)return `<div class="line551 missing551"><span>${esc(shortDate(date))}</span><span>No entry</span><span>&mdash;</span></div>`;
 return `<details><summary class="line551"><span>${esc(shortDate(date))}</span><b>${money(row.total)}</b><span>${before?difference550(row.total,before):'Start'}</span></summary><p>Cash ${money(row.cash)} &middot; GCash ${money(row.gcash)} &middot; Grab ${money(row.grab)}</p>${before?`<p>Change since ${esc(before.date)} (${money(before.total)})</p>`:''}</details>`
 }).join('');
 return `<section class="card card-pad report551"><span class="eyebrow">BALANCES / ${label}</span><h2>Money changes</h2>${filters}
 <small>${esc(start)} &ndash; ${esc(end)} &middot; ${saved.length} of ${dates.length} days saved</small>
 <div class="net551"><small>Balance change</small><strong>${canCompare?difference550(last.total,first):'&mdash;'}</strong>
 <p>${canCompare?`${esc(first.date)} &middot; ${money(first.total)} &rarr; ${esc(last.date)} &middot; ${money(last.total)}`:last?`${money(last.total)} saved on ${esc(last.date)}. One more balance needed.`:'No balance saved for this period.'}</p></div>
 <p class="small muted">Cash + GCash + Grab. Missing days are skipped. Each change compares two saved totals.</p>
 <button class="btn btn-primary" data-act="nav" data-page="finance">Update today</button>
 ${saved.length||weekly?`<div class="line551 labels551"><span>Date</span><span>Total</span><span>Change</span></div>${items}`:''}</section>`
}
function insightsPage(){return balanceReport551(false)+financeGroup('legacy-insights','Optional transaction reports',transactionInsights551())}
function transactionInsights551(){
 const p=insightData(),positive=p.net>=0;
 const categories=insightGroupRows(p.expenseGroups,p.expense),sources=insightGroupRows(p.incomeGroups,p.income);
 return '<div class="welcome"><div><h2>Financial Insights</h2><p>See where your recorded money went. Based only on entries on this device.</p></div><button class="btn btn-primary" data-act="insight-export">↓ Export CSV</button></div>'
 +'<div class="insight-toolbar" role="group" aria-label="Financial review period">'+[["7d","Last 7 days"],["month","This month"],["previous","Last month"]].map(([k,v])=>'<button class="btn btn-filter btn-small" data-act="insight-period" data-value="'+k+'" aria-pressed="'+(insightPeriod===k)+'">'+v+'</button>').join("")+'</div>'
 +'<p class="small muted">Period: '+esc(shortDate(p.window.start))+" – "+esc(shortDate(p.window.end))+' · '+p.tx.length+' entries</p>'
 +'<div class="stats-grid insight-stats">'+stat("↗",money(p.income),"Recorded income","green")+stat("↘",money(p.expense),"Recorded expenses","red")+stat("≈",money(p.net),"Monthly net",positive?"green":"red")+stat("▤",p.tx.length,"Money records")+'</div>'
 +'<div class="insight-split"><section class="card card-pad"><div class="card-head"><h3>Expense categories</h3></div>'+categories+'</section><section class="card card-pad"><div class="card-head"><h3>Income sources</h3></div>'+sources+'</section></div>'
 +'<section class="card card-pad insight-summary"><h3>Weekly review notes</h3><p>Largest recorded expense: <strong>'+(p.expenseGroups.length?esc(p.expenseGroups[0][0])+" — "+money(p.expenseGroups[0][1]):"None")+'</strong></p><p>Recorded difference: <strong>'+money(p.net)+'</strong> (income minus recorded expenses).</p><p class="small muted">CSV includes individual transactions for the chosen period, including bills already paid and logged. Unpaid scheduled bills and separate manual savings entries are not included. Avoid double counting if another app or payout already deducts costs.</p></section>'
 +'<p class="note">These totals do not represent available cash, complete financial history, or verified bank balances. Records remain on your current device, unless you export them yourself.</p>';
}
function csvCell(input){let v=String(input??"");if(/^[\s]*[=+\-@\t\r]/.test(v))v="\u0027"+v;return "\""+v.replace(/\"/g,"\"\"")+"\""}
function exportInsightCSV(){
 const p=insightData(),table=[["Date","Type","Category","Amount PHP","Note","Bill payment"]];
 for(const t of [...p.tx].sort((a,b)=>String(a.date).localeCompare(String(b.date))))table.push([t.date,t.type,t.category||"Other",Number(t.amount).toFixed(2),t.note||"",t.billPaymentId?"Yes":"No"]);
 const csv="\uFEFF"+table.map(row=>row.map(csvCell).join(",")).join("\r\n")+"\r\n";
 const blob=new Blob([csv],{type:"text/csv;charset=utf-8;"}),url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download="LOCK-IN-Finances-"+insightPeriod+"-"+localDate()+".csv";document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);notify("CSV export created. Keep it private.");
}
function exportWeeklyMoneyCSV(){
 const end=localDate(),start=shiftDays(end,-6),table=[["Date","All income PHP","All expenses PHP","Overall net PHP","Grab income PHP","Grab fuel PHP","Grab other costs PHP","Grab net PHP"]];
 for(let i=0;i<7;i++){const day=shiftDays(start,i),tx=data.transactions.filter(t=>t&&t.date===day&&(t.type==="income"||t.type==="expense")&&Number.isFinite(Number(t.amount))&&Number(t.amount)>0),totals=financeTotals(tx),grab=grabDaySummary(day);table.push([day,totals.income.toFixed(2),totals.expense.toFixed(2),(totals.income-totals.expense).toFixed(2),grab.gross.toFixed(2),grab.fuel.toFixed(2),grab.other.toFixed(2),grab.net.toFixed(2)]);}
 const csv="\uFEFF"+table.map(row=>row.map(csvCell).join(",")).join("\r\n")+"\r\n",blob=new Blob([csv],{type:"text/csv;charset=utf-8;"}),url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download="LOCK-IN-Weekly-Money-"+start+"-to-"+end+".csv";document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);notify("Weekly money CSV downloaded. Keep it private.");
}
function exportDailyAccountsCSV(){const rows=[['Date','Grab app balance PHP','GCash balance PHP','Physical cash PHP','Total on hand PHP','Last updated'],...(Array.isArray(data.settings.dailyAccountHistory)?data.settings.dailyAccountHistory:[]).slice().sort((a,b)=>a.date.localeCompare(b.date)).map(x=>[x.date,x.grab,x.gcash,x.cash,x.total,x.updatedAt||''])];const csv=rows.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');downloadText('LOCK-IN-daily-on-hand-'+localDate()+'.csv','\uFEFF'+csv,'text/csv;charset=utf-8');notify('Daily on-hand CSV export requested.');}
function exportCashHistoryCSV(){
 const history=Array.isArray(data.settings.cashOnHandHistory)?data.settings.cashOnHandHistory.filter(x=>x&&typeof x.date==='string'&&Number.isFinite(Number(x.amount))&&Number(x.amount)>=0):[];
 const table=[["Date","Time","Cash on hand PHP"],...history.slice().sort((a,b)=>String(a.date).localeCompare(String(b.date))||String(a.time||'').localeCompare(String(b.time||''))).map(x=>[x.date,x.time||'',Number(x.amount).toFixed(2)])];
 const csv="\uFEFF"+table.map(row=>row.map(csvCell).join(",")).join("\r\n")+"\r\n",blob=new Blob([csv],{type:"text/csv;charset=utf-8;"}),url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download="LOCK-IN-Cash-Checkins-"+localDate()+".csv";document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);notify(history.length?"Cash check-in history CSV downloaded. Keep it private.":"Empty cash check-in CSV downloaded. No snapshots have been saved yet.");
}
function insightsMiniPanel(){const p=insightData();return '<section class="card upcoming-strip" id="insights-mini"><div><strong>▤ Money review — this month</strong><p>'+money(financeTotals().income-financeTotals().expense)+' recorded net. Actual available cash may differ.</p></div><button class="btn btn-small" data-act="nav" data-page="insights">Open insights →</button></section>'}
/* LOCK IN V1.7 — today-first delivery finances without changing data schema. */
function dailyMoneyPanel(){
 const today=localDate();
 const recorded=data.transactions.filter(t=>t&&t.date===today&&(t.type==="income"||t.type==="expense")&&Number.isFinite(Number(t.amount))&&Number(t.amount)>0);
 const total=financeTotals(recorded),grab=grabDaySummary(today),running=grab.fuel+grab.other;
 const target=Math.max(0,Number(data.settings.dailyGrabGoal)||0);
 const remaining=target?Math.max(0,target-grab.net):null;
 const pct=target?Math.max(0,Math.min(100,Math.round(Math.max(0,grab.net)/target*100))):0;
 return '<section class="card card-pad daily-money" id="daily-money"><div class="daily-money-head"><div><span class="eyebrow">TODAY · '+esc(shortDate(today))+'</span><h3>Daily Money Summary</h3><p class="small muted">Fast recording before or after a delivery shift — only when safely stopped.</p></div><button class="btn btn-small" data-act="nav" data-page="finance">Full finances →</button></div>'
 +'<div class="daily-money-stats">'+
 '<div><span class="eyebrow">GRAB INCOME</span><strong>'+money(grab.gross)+'</strong></div>'+
 '<div><span class="eyebrow">FUEL + GRAB COSTS</span><strong>'+money(running)+'</strong></div>'+
 '<div><span class="eyebrow">RECORDED GRAB NET</span><strong class="'+(grab.net<0?"money-negative":"money-positive")+'">'+money(grab.net)+'</strong></div>'+
 '<div><span class="eyebrow">ALL RECORDED EXPENSES</span><strong>'+money(total.expense)+'</strong></div></div>'
 +'<div class="daily-money-goal"><div class="flex-between"><span class="small">Grab daily net target</span><button class="btn btn-small btn-ghost" data-act="edit-grab-goal">'+(target?money(target):"Set target") +' ✎</button></div>'+
 (target?'<div class="meter"><div style="width:'+pct+'%"></div></div><p class="small muted">'+money(remaining)+' remaining according to logged income and costs</p>':'<p class="small muted">Set a daily net target to see your progress.</p>')+'</div>'
 +'<div class="daily-money-actions"><button class="btn btn-primary" data-act="grab-income">＋ Grab income</button><button class="btn" data-act="grab-fuel">＋ Fuel</button><button class="btn" data-act="grab-cost">＋ Grab cost</button><button class="btn" data-act="new-transaction">＋ Other record</button></div>'
 +'<p class="small muted daily-money-note">'+recorded.length+' total money record(s) today, across all categories. Grab net is not available cash. Generic Fuel counts as Grab fuel; expenses should not be logged twice if already deducted from payouts. No automatic account connection.</p></section>';
}
/* LOCK IN V2.0 editable daily routines; local data only. */
function days558(r){return Array.isArray(r.days558)&&r.days558.length?r.days558:[1,2,3,4,5,6,0]}
function choices558(r){
 const labels=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
 const cats=['Personal','VA Work','Health & Fitness'];
 const current=r.category==='Health'?'Health & Fitness':r.category||'Personal';
 return (cats.includes(current)?'':option(current,'Keep existing: '+current,current))+cats.map(c=>option(c,c,current)).join('')
}
function repeat558(r){
 return `<fieldset class="days558"><legend>Repeat on</legend>${[1,2,3,4,5,6,0].map(day=>`<label><input name="weekday558" type="checkbox" value="${day}" ${days558(r).includes(day)?'checked':''}>${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][day]}</label>`).join('')}</fieldset>`
}
function schedule559(r,day){
 if(Array.isArray(r.schedule559)&&r.schedule559.length)return r.schedule559;
 const created=new Date(r.createdAt),start=Number.isFinite(created.getTime())?localDate(created):day;
 const first=data.routineChecks.filter(x=>x.routineId===r.id&&x.date<=day).map(x=>x.date).sort()[0];
 return [{from:first&&first<start?first:start,active:r.active!==false,days:days558(r),estimated:true}]
}
function record559(prev,days,active){
 const day=localDate(),history=prev?schedule559(prev,day).filter(x=>x.from<day):[];
 return [...history,{from:day,days,active}]
}
function streak559(r,day,checked){
 const history=schedule559(r,day),start=history[0].from,week=shiftDays(day,-6);
 let streak=0,hit=0,due=0,live=true,idx=history.length-1,flags={},estimated=false;
 for(let date=day;date>=start&&(live||date>=week);date=shiftDays(date,-1)){
 while(idx>0&&history[idx].from>date)idx--;
 const rule=history[idx],done=checked.has(date+'|'+r.id);
 if(!done&&(!rule.active||!rule.days.includes(parseDate(date).getDay())))continue;
 if(rule.estimated)estimated=true;
 if(!done&&date===day){flags[date]='Pending';continue}
 if(date>=week){due++;if(done)hit++;flags[date]=done?'Done':'Missed'}
 if(!done)live=false;
 if(live)streak++;
 }
 return {streak,hit,due,flags,estimated}
}
function markup559(s){
 return `<small class="streak559"><b>${s.streak} in a row</b> &middot; ${s.due?`${Math.round(s.hit*100/s.due)}% (${s.hit}/${s.due})`:'No scored days'} &middot; 7 days${s.estimated?' *':''}</small>`
}
function habits558(){
 const {day,list,doneIds,done}=routineToday(),other=data.routines.filter(r=>!list.includes(r));
 const week=Array.from({length:7},(_,i)=>shiftDays(day,i-6));
 const checked=new Set(data.routineChecks.map(x=>x.date+'|'+x.routineId));
 const stats=new Map(data.routines.map(r=>[r,streak559(r,day,checked)]));
 const label=r=>r.category==='Health'?'Health & Fitness':r.category||'Personal';
 const dow=d=>['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d];
 const edit=r=>`<button class="btn btn-small" data-act="routine-edit" data-id="${esc(r.id)}">Edit</button>`;
 const row=r=>`<div class="habit558"><button class="btn" data-act="routine-toggle" data-id="${esc(r.id)}" aria-pressed="${doneIds.has(r.id)}" aria-label="Check off ${esc(r.title)}">${doneIds.has(r.id)?'&#10003;':'&#9675;'}</button><div><b>${esc(r.title)}</b><small>${r.time?esc(r.time)+' &middot; ':''}${esc(label(r))}</small>${markup559(stats.get(r))}</div>${edit(r)}</div>`;
 const history=data.routines.map(r=>`<div class="history558"><b>${esc(r.title)}</b><div>${week.map(date=>{const state=stats.get(r).flags[date]||'Off';return `<span title="${date} ${state}" aria-label="${date} ${state}" class="${state==='Done'?'yes558':state==='Missed'?'miss559':''}">${dow(parseDate(date).getDay())}<br>${{Done:'&#10003;',Missed:'&times;',Pending:'...',Off:'&ndash;'}[state]}</span>`}).join('')}</div></div>`).join('');
 return `<section class="card habits558" data-day558="${day}"><div class="flex-between"><div><span class="eyebrow">DAILY ROUTINES</span><h3>${list.length?done+' of '+list.length+' done today':'Habits'}</h3></div><button class="btn btn-small" data-act="routine-new">+ Habit</button></div>
 ${list.length?list.map(row).join(''):`<small>${other.length?'No routines scheduled today.':'Choose days and a time for your first habit.'}</small>`}
 ${other.length?`<details><summary>Other days &amp; paused (${other.length})</summary>${other.map(r=>`<div class="habit558"><div>${esc(r.title)}<small>${r.active===false?'Paused':days558(r).map(dow).join(' ')}</small>${markup559(stats.get(r))}</div>${edit(r)}</div>`).join('')}</details>`:''}
 ${history?`<details><summary>Last 7 days</summary><small>Streaks count consecutive scheduled days. The percentage covers the last 7 days. Today counts once checked. Rest and paused days are skipped.<br>&#10003; Done &middot; &times; Missed &middot; ... Pending &middot; &ndash; Off or before start${[...stats.values()].some(s=>s.estimated)?'<br>* Earlier schedules are estimated from the first available settings.':''}</small>${history}</details>`:''}</section>`
}
function routineToday(){
 const day=localDate(),list=data.routines.filter(r=>r.active!==false&&days558(r).includes(parseDate(day).getDay())),doneIds=new Set(data.routineChecks.filter(x=>x.date===day).map(x=>x.routineId));
 list.sort((a,b)=>String(a.time||"99:99").localeCompare(String(b.time||"99:99"))||String(a.title||"").localeCompare(String(b.title||"")));
 return {day,list,doneIds,done:list.filter(x=>doneIds.has(x.id)).length};
}
function routinePanel(){
 const r=routineToday(),tasks=data.tasks.filter(t=>t.due===r.day),finished=tasks.filter(t=>t.status==="done").length;
 const rows=r.list.map(item=>{const done=r.doneIds.has(item.id);return '<div class="routine-item"><button type="button" class="routine-check '+(done?"routine-checked":"")+'" data-act="routine-toggle" data-id="'+esc(item.id)+'" aria-label="'+(done?"Undo completed ":"Complete ")+esc(item.title)+'" aria-pressed="'+done+'">'+(done?"✓":"○")+'</button><div class="routine-info"><strong class="'+(done?"completed":"")+'">'+esc(item.title)+'</strong><span>'+(item.time?esc(item.time)+" · ":"")+esc(item.category||"Personal")+'</span></div><button class="btn btn-small" data-act="routine-edit" data-id="'+esc(item.id)+'" aria-label="Edit routine">Edit</button></div>'}).join("");
 return '<section class="card routine-plan" id="routine-plan"><div class="routine-header"><div><span class="eyebrow">YOUR DAILY SYSTEM</span><h3>Daily Routine & Focus</h3><p class="small muted">'+esc(shortDate(r.day))+' · Your personal checklist</p></div><button class="btn btn-primary btn-small" data-act="routine-new">＋ Routine</button></div><div class="routine-stats"><div><span class="eyebrow">ROUTINES DONE</span><strong>'+r.done+" / "+r.list.length+'</strong></div><div><span class="eyebrow">TODAY TASKS DONE</span><strong>'+finished+" / "+tasks.length+'</strong></div><div><span class="eyebrow">GRAB NET LOGGED</span><strong>'+money(grabDaySummary(r.day).net)+'</strong></div></div><div class="meter" style="margin-bottom:12px"><div style="width:'+(r.list.length?Math.round(r.done/r.list.length*100):0)+'%"></div></div><div class="routine-list">'+(rows||'<p class="small muted">No routines yet. Create habits such as prayer, exercise, planning, or a money review—your choice.</p>')+'</div><div class="routine-actions"><button class="btn btn-small" data-act="nav" data-page="tasks">Today’s tasks →</button><button class="btn btn-small" data-act="grab-income">＋ Grab income</button></div><p class="small muted routine-note">Check-offs are daily. Completion history stays in local backups. No alarms or background notifications.</p></section>';
}
function lifeValues581(){
 const v=data.settings.life581;return v&&typeof v==='object'?v:{}
}
function lifeFacts581(){
 const r=routineToday(),t=taskProgress(),day=r.day,late=data.tasks.filter(x=>x.status!=='done'&&x.due&&x.due<day).length,review=dailyReviewRecords().find(x=>x.date===day),balances=Array.isArray(data.settings.dailyAccountHistory)?data.settings.dailyAccountHistory:[],balance=balances.some(x=>x.date===day);
 return {r,t,day,late,review,balance}
}
function faithHome587(){
 const v=pinned586();return `<section id="faith-home587" class="card card-pad faith-home587"><div class="flex-between"><div><span class="eyebrow">FAITH / DAILY ANCHOR</span><h3>Carry the Word into your day</h3></div><button class="btn btn-small" data-act="nav" data-page="bible">Bible Space</button></div>${v?verseBody586(v):'<p>Choose a favorite Bible verse and pin it here as a reminder of how you want to live and work.</p><button class="btn" data-act="nav" data-page="bible">Choose a verse</button>'}</section>`
}
function dreamFocus601(){
 const goals=dreamGoals594(),today=localDate(),open=goals.filter(g=>dreamProgress594(g).pct!==100),candidates=[];
 for(const g of open)for(const [i,m] of g.milestones.entries()){if(m.done)continue;const t=dreamTask595(g,m),due=t&&/^\d{4}-\d{2}-\d{2}$/.test(t.due||'')?t.due:'',rank=due&&due<today?0:due===today?1:due?2:t?3:4;candidates.push({g,m,t,due,rank,i})}
 candidates.sort((a,b)=>a.rank-b.rank||a.due.localeCompare(b.due)||(a.g.target||'9999').localeCompare(b.g.target||'9999')||a.i-b.i||a.g.title.localeCompare(b.g.title));
 const x=candidates[0],dueCount=candidates.filter(v=>v.rank<=1).length,head='<div class="flex-between"><span class="eyebrow">DREAM FOCUS</span><button class="btn btn-small" data-dream-focus-open601>Vision board</button></div>';
 if(!x)return `<div class="dream-focus601" id="dream-focus601" data-day601="${today}">${head}<p class="small muted">${!goals.length?'Start with one meaningful goal.':open.length?'Add a milestone to an open goal.':'All current dream milestones are checked.'}</p></div>`;
 const {g,m,t,due,rank}=x,p=dreamProgress594(g),when=rank===0?'Overdue · '+shortDate(due):rank===1?'Due today':rank===2?'Upcoming · '+shortDate(due):t?'Checklist task · No date':'Not scheduled';
 return `<div class="dream-focus601" id="dream-focus601" data-day601="${today}">${head}<div class="dream-focus-title601"><span class="photo-category593">${esc(photoLabel593({category593:g.category}))}</span><h4>${esc(g.title)}</h4><small>${p.done}/${p.total} milestones · ${p.pct}%</small></div><progress max="${p.total}" value="${p.done}" aria-label="Goal milestone progress"></progress><div class="dream-focus-next601"><small>${esc(when)}</small><b>${esc(t?.title||m.title)}</b>${t&&t.title!==m.title?`<small>Milestone: ${esc(m.title)}</small>`:''}<div class="life-actions581">${t?`<button class="btn btn-small" data-act="edit-task" data-id="${esc(t.id)}">Open task</button>`:`<button class="btn btn-small btn-primary" data-dream-schedule595="${esc(m.id)}" data-goal-id595="${esc(g.id)}">Schedule action</button>`}<button class="btn btn-small" data-dream-focus-open601="${esc(g.id)}">View goal</button></div></div><p class="small muted">${dueCount} linked actions due today or overdue · ${candidates.length} open milestones. Review upcoming actions without rushing them.</p></div>`
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-dream-focus-open601]');if(!b)return;photoFilter593='all';setPage('motivation');const target=[...document.querySelectorAll('[data-goal594]')].find(x=>x.dataset.goal594===b.dataset.dreamFocusOpen601)||document.querySelector('#dream-panel594');target?.scrollIntoView({block:'start',behavior:'instant'})});

function lifeHome581(){
 const f=lifeFacts581(),v=lifeValues581(),m=morningRecords584().find(x=>x.date===f.day),prior=dailyReviewRecords().find(x=>x.date===shiftDays(f.day,-1)),r=f.r,outcome={kept:'Kept',partial:'Partly kept',notyet:'Not kept',changed:'Adjusted',na:'Not assessed'};
 return `<section id="life-home581" class="card life-home581" data-day581="${f.day}"><div class="flex-between"><div><span class="eyebrow">DAILY ACCOUNTABILITY</span><h3>Take your life seriously.</h3></div><button class="btn btn-small" data-act="nav" data-page="life">Life Review</button></div><p>${v.why?esc(v.why):'Your future is shaped by what you repeatedly do today.'}</p>
 <div class="commit587"><span class="eyebrow">TODAY’S COMMITMENT</span><h4>${m?esc(m.commitment):'Choose one action that matters.'}</h4>${!m&&prior?.nextStep?`<p class="small muted">Yesterday’s next step: ${esc(prior.nextStep)}</p>`:''}${m?.control?`<p class="small muted">Within my control: ${esc(m.control)}</p>`:''}<button class="btn btn-primary" data-morning584>${m?'Edit morning intention':'Morning intention'}</button></div>
 <div class="life-metrics581"><div><button class="link645" type="button" data-act="nav" data-page="habits">Habits &#8599;</button><b>${r.list.length?r.done+'/'+r.list.length:'Not set'}</b></div><div><small>Overdue tasks</small><b>${f.late}</b></div><div><small>Daily reflection</small><b>${f.review?'Saved':'Pending'}</b></div></div>
 ${dreamFocus601()}${resetHome602()}${futureHome605()}<div class="close-quick587"><span class="eyebrow">EVENING REFLECTION</span><p>${f.review?esc(outcome[f.review.outcome584]||'Reflection saved')+(f.review.nextStep?' · Tomorrow: '+esc(f.review.nextStep):''):'Before sleeping, review how your actions matched your intention.'}</p><button class="btn" data-act="daily-review-edit">${f.review?'Edit reflection':'Close the day'}</button></div>
 <div class="life-actions581"><button class="btn" data-act="nav" data-page="life">Review my actions</button><button class="btn" data-act="nav" data-page="tasks">Open checklist</button><button class="btn" data-act="nav" data-page="weekly">Weekly transformation</button></div></section>`
}
const habitTemplates581=[['Morning prayer or reflection','Personal','05:30'],['Review today’s top priorities','Personal',''],['Practice or build a VA skill','VA Work',''],['Move or exercise','Health & Fitness',''],['Review daily money balances','Personal',''],['Prepare for sleep','Health & Fitness','']];
const lifeAreas582=[['finances','Finances','Build financial stability'],['career','Career & learning','Build useful skills and opportunities'],['health','Health & fitness','Care for my body and recovery'],['family','Family & relationships','Be present for people who matter'],['mindset','Mindset & personal growth','Practice discipline and self-awareness'],['rest','Rest & balance','Make space for recovery']];
function vision582(){
 const raw=data.settings.vision582;return raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{}
}
function audits582(){
 const raw=data.settings.audits582;
 if(!Array.isArray(raw))return [];
 const seen=new Set(),out=[];
 for(const a of raw){if(!a||typeof a.week!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(a.week)||!Number.isFinite(parseDate(a.week).getTime())||localDate(parseDate(a.week))!==a.week||parseDate(a.week).getDay()!==1||a.week>localDate()||seen.has(a.week))continue;
 const ratings={};for(const [k] of lifeAreas582){const n=a.ratings?.[k];if(Number.isInteger(n)&&n>=1&&n<=10)ratings[k]=n}
 seen.add(a.week);out.push({...a,ratings,focus:lifeAreas582.some(x=>x[0]===a.focus)?a.focus:'',action:typeof a.action==='string'?a.action.slice(0,500):''})}
 return out.sort((a,b)=>b.week.localeCompare(a.week)).slice(0,104)
}
function week582(){const today=localDate();return shiftDays(today,-((parseDate(today).getDay()+6)%7))}
function visionPanel582(){
 const v=vision582();
 return `<section class="card card-pad vision582" id="vision582"><div class="flex-between"><div><span class="eyebrow">MY FUTURE SELF</span><h3>Life vision</h3></div><button class="btn btn-small" data-vision582>Edit vision</button></div><p class="small muted">Define the future you want and one action for each area. Leave anything blank until it matters to you.</p><div class="vision-grid582">${lifeAreas582.map(([k,label,hint])=>`<article><h4>${esc(label)}</h4><p>${esc(v[k]?.vision||hint)}</p><small>${v[k]?.action?'Next: '+esc(v[k].action):'No next action set'}</small></article>`).join('')}</div></section>`
}
function auditPanel582(){
 const week=week582(),all=audits582(),current=all.find(a=>a.week===week),prev=all.find(a=>a.week===shiftDays(week,-7)),latest=current||all[0],focus=lifeAreas582.find(x=>x[0]===latest?.focus);
 return `<section class="card card-pad audit582" id="audit582"><div class="flex-between"><div><span class="eyebrow">WEEKLY LIFE CHECK-IN</span><h3>Life balance</h3></div><button class="btn btn-primary btn-small" data-audit582>${current?'Edit this week':'Rate this week'}</button></div><p class="small muted">${current?'This week: '+esc(shortDate(week))+' – '+esc(shortDate(shiftDays(week,6))):latest?'Last rated: week of '+esc(shortDate(latest.week)):'No ratings yet. Start with an honest self-assessment.'}</p>
 <div class="audit-rows582">${lifeAreas582.map(([k,label])=>{const n=latest?.ratings[k],p=current&&prev?.ratings[k],change=Number.isInteger(n)&&Number.isInteger(p)?n-p:null;return `<div class="audit-row582"><div class="flex-between"><strong>${esc(label)}</strong><b>${n===undefined?'Not rated':n+'/10'}${change===null?'':` <small class="delta582">(${change>0?'+':''}${change})</small>`}</b></div><div class="audit-track582" aria-label="${esc(label)} ${n===undefined?'not rated':n+' out of 10'}"><div style="width:${(n||0)*10}%"></div></div></div>`}).join('')}</div>
 ${latest?.action||focus?`<div class="audit-action582"><span class="eyebrow">FOCUS FOR THE WEEK</span><h4>${esc(focus?.[1]||'My next step')}</h4><p>${esc(latest.action||'No action set')}</p></div>`:''}
 ${all.length>1?`<details><summary>Previous check-ins (${all.length-1})</summary>${all.filter(a=>a!==latest).slice(0,12).map(a=>`<div class="audit-past582"><strong>Week of ${esc(shortDate(a.week))}</strong><small>${lifeAreas582.filter(([k])=>a.ratings[k]!==undefined).map(([k,label])=>esc(label)+': '+a.ratings[k]+'/10').join(' · ')||'No ratings'}</small>${a.action?`<p>${esc(a.action)}</p>`:''}</div>`).join('')}</details>`:''}
 <p class="small muted">Self-ratings, not objective measures of success. Unrated areas stay unrated. Changes compare with the immediately previous week only. Aim for useful next steps, not perfect scores.</p></section>`
}
function editVision582(){
 const old=vision582(),d=document.createElement('dialog');d.className='va-modal life-dialog581';d.setAttribute('aria-labelledby','vision-title582');
 d.innerHTML=`<form><h2 id="vision-title582">Define my future</h2><p class="small muted">Your words, your pace. A vision and a small next action for each area.</p>${lifeAreas582.map(([k,label,hint])=>`<fieldset class="vision-fields582"><legend>${esc(label)}</legend><label>My vision<textarea rows="2" maxlength="400" name="v-${k}" placeholder="${esc(hint)}">${esc(old[k]?.vision||'')}</textarea></label><label>Next action<input maxlength="200" name="a-${k}" value="${esc(old[k]?.action||'')}" placeholder="One practical step"></label></fieldset>`).join('')}<p role="status" class="small muted"></p><div class="bar549"><button type="button" class="btn" data-cancel582>Cancel</button><button type="submit" class="btn btn-primary">Save vision</button></div></form>`;
 d.querySelector('[data-cancel582]').onclick=()=>d.close();d.querySelector('form').onsubmit=e=>{e.preventDefault();const fd=new FormData(e.target),prev=data.settings.vision582;data.settings.vision582=Object.fromEntries(lifeAreas582.map(([k])=>[k,{vision:String(fd.get('v-'+k)||'').trim().slice(0,400),action:String(fd.get('a-'+k)||'').trim().slice(0,200)}]));if(!save()){if(prev===undefined)delete data.settings.vision582;else data.settings.vision582=prev;d.querySelector('[role=status]').textContent='Save failed. Your previous vision is unchanged.';return}d.close();render();notify('Life vision saved.')};
 d.onclose=()=>d.remove();document.body.append(d);d.showModal()
}
function editAudit582(){
 const week=week582(),old=audits582().find(a=>a.week===week),d=document.createElement('dialog');d.className='va-modal life-dialog581';d.setAttribute('aria-labelledby','audit-title582');
 d.innerHTML=`<form><h2 id="audit-title582">Weekly life check-in</h2><p class="small muted">Week of ${esc(shortDate(week))}. Rate how satisfied you are with each area right now. 1 = needs attention, 10 = very satisfied. Skip any area.</p>${lifeAreas582.map(([k,label])=>`<label class="audit-field582">${esc(label)}<select class="field" name="r-${k}"><option value="">Not rated</option>${Array.from({length:10},(_,i)=>`<option value="${i+1}" ${old?.ratings[k]===i+1?'selected':''}>${i+1}/10</option>`).join('')}</select></label>`).join('')}<label>Area I want to work on<select class="field" name="focus"><option value="">Choose later</option>${lifeAreas582.map(([k,label])=>`<option value="${k}" ${old?.focus===k?'selected':''}>${esc(label)}</option>`).join('')}</select></label><label>One commitment this week<textarea rows="3" name="action" maxlength="500" placeholder="What will I actually do?">${esc(old?.action||'')}</textarea></label><p role="status" class="small muted"></p><div class="bar549"><button type="button" class="btn" data-cancel582>Cancel</button><button type="submit" class="btn btn-primary">Save check-in</button></div></form>`;
 d.querySelector('[data-cancel582]').onclick=()=>d.close();d.querySelector('form').onsubmit=e=>{e.preventDefault();const status=d.querySelector('[role=status]');if(week!==week582()){status.textContent='A new week started. Reopen the check-in.';return}const fd=new FormData(e.target),ratings={};for(const [k] of lifeAreas582){const n=Number(fd.get('r-'+k));if(Number.isInteger(n)&&n>=1&&n<=10)ratings[k]=n}const focus=String(fd.get('focus')||''),action=String(fd.get('action')||'').trim().slice(0,500);
 if(!Object.keys(ratings).length&&!action){status.textContent='Choose at least one rating or write a commitment.';return}
 const prev=data.settings.audits582;data.settings.audits582=[{week,ratings,focus,action,updatedAt:new Date().toISOString()},...audits582().filter(a=>a.week!==week)].slice(0,104);
 if(!save()){if(prev===undefined)delete data.settings.audits582;else data.settings.audits582=prev;status.textContent='Save failed. Your previous check-in is unchanged.';return}d.close();render();notify('Weekly check-in saved.')};
 d.onclose=()=>d.remove();document.body.append(d);d.showModal()
}
document.addEventListener('click',e=>{if(e.target.closest('[data-vision582]'))return editVision582();if(e.target.closest('[data-audit582]'))return editAudit582()});

let heatMonth583='',heatHabit583='';
function monthShift583(month,delta){const d=parseDate(month+'-01');d.setMonth(d.getMonth()+delta);return localDate(d).slice(0,7)}
function heatState583(r,month,today,checked){
 const start=month+'-01',end=shiftDays(monthShift583(month,1)+'-01',-1),days=[],history=schedule559(r,today).filter(x=>x&&Number.isFinite(parseDate(x.from).getTime())&&Array.isArray(x.days)).slice().sort((a,b)=>a.from.localeCompare(b.from));
 let done=0,due=0,unlogged=0,pending=0,extra=0,estimated=false;
 for(let date=start;date<=end;date=shiftDays(date,1)){
  const rule=history.findLast(x=>x.from<=date),logged=checked.has(date+'|'+r.id),scheduled=!!rule&&rule.active!==false&&rule.days.includes(parseDate(date).getDay());
  let state='off';
  if(date>today)state='future';
  else if(scheduled){if(rule.estimated)estimated=true;if(logged){state='done';done++;due++}else if(date===today){state='pending';pending++}else{state='unlogged';unlogged++;due++}}
  else if(logged){state='extra';extra++}
  days.push({date,state})
 }
 return {start,end,days,done,due,unlogged,pending,extra,estimated,rate:due?Math.round(done/due*100):null}
}
function habitHeat583(){
 const today=localDate(),current=today.slice(0,7),month=heatMonth583&&heatMonth583<=current&&heatMonth583>=monthShift583(current,-23)?heatMonth583:current;
 const list=data.routines,habit=list.find(r=>r.id===heatHabit583)||list[0];
 if(!habit)return '<section class="card card-pad heat583" id="heat583"><span class="eyebrow">HABIT CONSISTENCY</span><h3>Monthly habit tracker</h3><p>No habits yet. Create a habit to start seeing your history.</p><button class="btn btn-primary" data-act="routine-new">+ Habit</button></section>';
 const checked=new Set(data.routineChecks.map(x=>x.date+'|'+x.routineId)),s=heatState583(habit,month,today,checked),offset=(parseDate(s.start).getDay()+6)%7;
 const labels={done:'Checked off',unlogged:'Not logged',pending:'Pending today',off:'Rest or before start',future:'Future',extra:'Logged off schedule'};
 const symbols={done:'✓',unlogged:'·',pending:'○',off:'–',future:'',extra:'+'};
 const title=parseDate(s.start).toLocaleDateString('en-PH',{month:'long',year:'numeric'});
 return `<section id="heat583" class="card card-pad heat583" data-today583="${today}"><div class="flex-between"><div><span class="eyebrow">HABIT CONSISTENCY</span><h3>Monthly habit tracker</h3></div><button class="btn btn-small" data-act="routine-new">+ Habit</button></div>
 <label class="heat-select583">Choose habit<select class="field" data-select583>${list.map(r=>`<option value="${esc(r.id)}" ${r.id===habit.id?'selected':''}>${esc(r.title)}${r.active===false?' (paused)':''}</option>`).join('')}</select></label>
 <div class="heat-month583"><button class="btn" data-month583="-1" aria-label="Previous month" ${month===monthShift583(current,-23)?'disabled':''}>&lsaquo;</button><strong>${esc(title)}</strong><button class="btn" data-month583="1" aria-label="Next month" ${month===current?'disabled':''}>&rsaquo;</button><button class="btn btn-small" data-current583 ${month===current?'disabled':''}>Today</button></div>
 <div class="life-metrics581 heat-metrics583"><div><small>Consistency</small><b>${s.rate===null?'—':s.rate+'%'}</b></div><div><small>Checked off</small><b>${s.done}/${s.due}</b></div><div><small>Not logged</small><b>${s.unlogged}</b></div></div>
 <div class="heat-grid583" role="group" aria-label="${esc(habit.title)} in ${esc(title)}">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>`<span class="heat-dow583">${d}</span>`).join('')}${'<span aria-hidden="true"></span>'.repeat(offset)}${s.days.map(({date,state})=>`<div class="heat-cell583 heat-${state}583 ${date===today?'heat-today583':''}" data-date583="${date}" data-state583="${state}" aria-label="${date}: ${labels[state]}" title="${date}: ${labels[state]}"><small>${Number(date.slice(-2))}</small><b aria-hidden="true">${symbols[state]}</b></div>`).join('')}</div>
 <div class="heat-legend583">${['done','unlogged','pending','off','future','extra'].map(k=>`<span><i class="heat-${k}583">${symbols[k]}</i>${labels[k]}</span>`).join('')}</div>
 ${s.extra?`<p class="small muted">${s.extra} off-schedule check-off(s), shown separately.</p>`:''}
 <p class="small muted">Consistency = checked scheduled days ÷ elapsed scheduled days. Today's pending habit is excluded until checked. Rest, paused and future days do not count. Unlogged means no saved check-off, not proof you skipped it.${s.estimated?' Earlier schedules are estimated from available settings.':''} Browse up to 24 months. Editing or deleting habits can affect historic records.</p></section>`
}
function refreshHeat583(){const el=document.querySelector('#heat583');if(el)el.outerHTML=habitHeat583()}
document.addEventListener('change',e=>{if(e.target.matches('[data-select583]')){heatHabit583=e.target.value;refreshHeat583();document.querySelector('[data-select583]')?.focus({preventScroll:true})}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-month583],[data-current583]');if(!b||b.disabled)return;const current=localDate().slice(0,7),m=heatMonth583||current;heatMonth583=b.hasAttribute('data-current583')?current:monthShift583(m,Number(b.dataset.month583));refreshHeat583()});

function morningRecords584(){
 const raw=data.settings.morningIntent584;if(!Array.isArray(raw))return [];
 const seen=new Set();return raw.filter(x=>{if(!x||!Number.isFinite(parseDate(x.date).getTime())||x.date>localDate()||seen.has(x.date))return false;seen.add(x.date);return true}).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,180)
}
function mindset584(){
 const day=localDate(),m=morningRecords584().find(x=>x.date===day),r=dailyReviewRecords().find(x=>x.date===day),prev=dailyReviewRecords().find(x=>x.date===shiftDays(day,-1)),outcome={kept:'Kept',partial:'Partly kept',notyet:'Not kept',changed:'Adjusted',na:'Not assessed'};
 const row=(label,value)=>`<div class="mind-note584"><small>${label}</small><p>${esc(value||'Not recorded')}</p></div>`;
 return `<section id="mindset584" class="card card-pad mindset584" data-day584="${day}"><span class="eyebrow">MORNING / EVENING</span><h3>Daily mindset</h3><p class="small muted">Prepare with intention. End the day with evidence, not excuses.</p>
 <div class="mind-block584"><div class="flex-between"><h4>Morning preparation</h4><span class="pill">${m?'Saved':'Not recorded'}</span></div>${prev?.nextStep?row('Yesterday’s next step',prev.nextStep):''}${m?row('Today’s commitment',m.commitment)+row('What I can control',m.control)+row('If an obstacle appears',m.response):'<p>Choose one realistic action that matters today.</p>'}<button class="btn btn-primary" data-morning584>${m?'Edit morning intention':'Start morning reflection'}</button></div>
 <div class="mind-block584"><div class="flex-between"><h4>Evening reflection</h4><span class="pill">${r?'Saved':'Not recorded'}</span></div>${r?row('One win',r.win)+row('What got in the way',r.blocker)+row('Commitment outcome',outcome[r.outcome584]||'Not assessed')+row('Next step tomorrow',r.nextStep):'<p>What did I actually do? What needs to change tomorrow?</p>'}<button class="btn btn-primary" data-act="daily-review-edit">${r?'Edit evening reflection':'Close the day'}</button></div>
 <details><summary>Last 7 days</summary>${Array.from({length:7},(_,i)=>{const d=shiftDays(day,-i),a=morningRecords584().find(x=>x.date===d),b=dailyReviewRecords().find(x=>x.date===d);return `<div class="mind-history584"><b>${esc(shortDate(d))}</b><small>Morning: ${a?'Saved':'Not recorded'} · Evening: ${b?'Saved':'Not recorded'}</small>${a?.commitment?row('Commitment',a.commitment):''}${b?.nextStep?row('Next step',b.nextStep):''}</div>`}).join('')}</details>
 <div class="life-actions581"><button class="btn" data-act="nav" data-page="weekly">Weekly review</button><button class="btn" data-act="nav" data-page="journal">Journal</button></div><p class="small muted">Private device records. Rest and changed plans are valid; a reflection is not a score of your worth.</p></section>`
}
function editMorning584(){
 const day=localDate(),m=morningRecords584().find(x=>x.date===day)||{},prior=dailyReviewRecords().find(x=>x.date===shiftDays(day,-1)),d=document.createElement('dialog');d.className='va-modal life-dialog581';d.setAttribute('aria-labelledby','morning-title584');
 d.innerHTML=`<form><h2 id="morning-title584">Prepare for today</h2><p class="small muted">${esc(longDate(day))}. Keep it specific and achievable.</p>${prior?.nextStep?`<p class="life-prior581">Yesterday’s next step: ${esc(prior.nextStep)}</p><button type="button" class="btn btn-small" data-use584>Use as commitment</button>`:''}<label>One action I commit to today<textarea name="commitment" required maxlength="500" rows="3" placeholder="One specific action...">${esc(m.commitment||'')}</textarea></label><label>What is within my control?<textarea name="control" maxlength="500" rows="2" placeholder="My choices, attention, effort...">${esc(m.control||'')}</textarea></label><label>If an obstacle appears, how will I respond?<textarea name="response" maxlength="500" rows="2" placeholder="If this happens, I will...">${esc(m.response||'')}</textarea></label><p role="status" class="small muted"></p><div class="bar549"><button type="button" class="btn" data-cancel584>Cancel</button><button type="submit" class="btn btn-primary">Save intention</button></div></form>`;
 d.querySelector('[data-cancel584]').onclick=()=>d.close();const use=d.querySelector('[data-use584]');if(use)use.onclick=()=>{d.querySelector('[name=commitment]').value=prior.nextStep};
 d.querySelector('form').onsubmit=e=>{e.preventDefault();const status=d.querySelector('[role=status]'),fd=new FormData(e.target);if(day!==localDate()){status.textContent='The date changed. Reopen the form.';return}const fields=Object.fromEntries(['commitment','control','response'].map(k=>[k,String(fd.get(k)||'').trim().slice(0,500)]));if(!fields.commitment){status.textContent='Write one specific commitment.';return}const old=data.settings.morningIntent584;data.settings.morningIntent584=[{date:day,...fields,updatedAt:new Date().toISOString()},...morningRecords584().filter(x=>x.date!==day)].slice(0,180);if(!save()){if(old===undefined)delete data.settings.morningIntent584;else data.settings.morningIntent584=old;status.textContent='Save failed; previous records unchanged.';return}d.close();render();notify('Morning intention saved.')};
 d.onclose=()=>d.remove();document.body.append(d);d.showModal()
}
document.addEventListener('click',e=>{if(e.target.closest('[data-morning584]'))editMorning584()});

function futureSelf605(){const raw=data.settings.futureSelf605;const x=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};const clean=(k,n)=>typeof x[k]==='string'?x[k].trim().slice(0,n):'';return {identity:clean('identity',300),principles:clean('principles',1200),commitments:clean('commitments',1200),show:x.show===true}}
function futureLetters605(){const raw=data.settings.futureLetters605;if(!Array.isArray(raw))return [];const seen=new Set();return raw.filter(x=>x&&typeof x.id==='string'&&x.id&&!seen.has(x.id)&&seen.add(x.id)&&typeof x.body==='string'&&x.body.trim()).slice(0,24).map(x=>({...x,title:typeof x.title==='string'?x.title.slice(0,100):'',body:x.body.slice(0,3000),revisit:typeof x.revisit==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.revisit)&&Number.isFinite(parseDate(x.revisit).getTime())&&localDate(parseDate(x.revisit))===x.revisit?x.revisit:''}))}
function futureHome605(){const x=futureSelf605();if(!x.show||!x.identity)return '';return `<div class="future-home605"><span class="eyebrow">WHO I AM BECOMING</span><p>${esc(x.identity)}</p><button class="btn btn-small" data-future-open605>My future self</button></div>`}
function futurePanel605(){
 const x=futureSelf605(),letters=futureLetters605(),lines=v=>v.split(/\r?\n/).map(t=>t.trim()).filter(Boolean);
 const block=(label,value,empty)=>`<div class="future-block605"><small>${label}</small>${value?`<ul>${lines(value).map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:`<p class="small muted">${empty}</p>`}</div>`;
 return `<section id="future605" class="card card-pad future605"><div class="flex-between"><div><span class="eyebrow">FUTURE SELF</span><h3>Who am I becoming?</h3></div><button class="btn btn-small" data-future-edit605>${x.identity||x.principles||x.commitments?'Edit identity':'Define myself'}</button></div><div class="future-identity605"><small>MY IDENTITY STATEMENT</small><h4>${esc(x.identity||'Describe the person you choose to become.')}</h4></div>${block('My principles',x.principles,'What values guide your decisions?')}${block('My commitments',x.commitments,'Choose realistic actions and boundaries, including rest.')}`
 +`<p class="small muted">These are your own intentions, not a score or automatic checklist.</p><div class="flex-between"><h4>Letters to my future self</h4><button class="btn btn-primary btn-small" data-future-letter605="" ${letters.length>=24?'disabled':''}>+ Letter</button></div><p class="small muted">${letters.length}/24 private letters. A revisit date is optional; letters remain readable anytime and do not create notifications.</p><div class="future-letters605">${letters.length?letters.map(l=>`<article><div class="flex-between"><b>${esc(l.title||'Dear future me')}</b><small>${Number.isFinite(Date.parse(l.createdAt))?esc(shortDate(localDate(new Date(l.createdAt)))):''}</small></div>${l.revisit?`<small>Revisit: ${esc(shortDate(l.revisit))}${l.revisit<=localDate()?' · Ready to revisit':''}</small>`:''}<details><summary>Read letter</summary><p>${esc(l.body)}</p></details><div class="life-actions581"><button class="btn btn-small" data-future-letter605="${esc(l.id)}">Edit</button><button class="btn btn-small btn-danger" data-future-delete605="${esc(l.id)}">Delete</button></div></article>`).join(''):'<p class="small muted">Write a letter about what matters, what you hope to learn, and what you want to remember.</p>'}</div><p class="small muted">Stored on this device, included in your JSON backup. Not encrypted by LOCK IN.</p></section>`
}
function editFuture605(){
 const x=futureSelf605(),d=document.createElement('dialog');d.className='va-modal life-dialog581 future-editor605';d.setAttribute('aria-label','Future self identity');
 d.innerHTML=`<form><h2>Define my future self</h2><label>Identity statement<textarea class="field" name="identity" maxlength="300" rows="3" placeholder="I am becoming someone who...">${esc(x.identity)}</textarea></label><label>Personal principles (one per line)<textarea class="field" name="principles" maxlength="1200" rows="4" placeholder="Choose what matters.">${esc(x.principles)}</textarea></label><label>Personal commitments (one per line)<textarea class="field" name="commitments" maxlength="1200" rows="4" placeholder="Make time for meaningful work and recovery.">${esc(x.commitments)}</textarea></label><label><input type="checkbox" name="show" ${x.show?'checked':''}> Show my identity statement on Home</label><p role="status" class="small muted"></p><div class="bar549"><button type="button" class="btn" data-future-cancel605>Cancel</button><button type="submit" class="btn btn-primary">Save identity</button></div></form>`;
 d.querySelector('[data-future-cancel605]').onclick=()=>d.close();d.querySelector('form').onsubmit=e=>{e.preventDefault();const fd=new FormData(e.target),get=(k,n)=>String(fd.get(k)||'').trim().slice(0,n),old=data.settings.futureSelf605,next={identity:get('identity',300),principles:get('principles',1200),commitments:get('commitments',1200),show:fd.has('show'),updatedAt:new Date().toISOString()};data.settings.futureSelf605=next;if(!save()){if(old===undefined)delete data.settings.futureSelf605;else data.settings.futureSelf605=old;d.querySelector('[role=status]').textContent='Save failed. Previous identity retained.';return}d.close();render();notify('Future self saved.')};d.onclose=()=>d.remove();document.body.append(d);d.showModal()
}
function editLetter605(key){
 const letters=futureLetters605(),x=letters.find(l=>l.id===key);if(key&&!x)return;if(!x&&letters.length>=24)return notify('Letter limit reached.');
 const d=document.createElement('dialog');d.className='va-modal life-dialog581 letter-editor605';d.setAttribute('aria-label','Letter to future self');
 d.innerHTML=`<form><h2>${x?'Edit letter':'Dear future me'}</h2><label>Title<input class="field" name="title" maxlength="100" value="${esc(x?.title||'')}" placeholder="A message to remember"></label><label>Revisit date (optional)<input class="field" type="date" name="revisit" value="${esc(x?.revisit||'')}"></label><label>Your letter<textarea class="field" name="body" maxlength="3000" rows="10" required placeholder="Dear future me, ...">${esc(x?.body||'')}</textarea></label><p class="small muted">You can read this anytime. No reminder will be sent.</p><p role="status" class="small muted"></p><div class="bar549"><button class="btn" type="button" data-letter-cancel605>Cancel</button><button class="btn btn-primary" type="submit">Save letter</button></div></form>`;
 d.querySelector('[data-letter-cancel605]').onclick=()=>d.close();d.querySelector('form').onsubmit=e=>{e.preventDefault();const fd=new FormData(e.target),body=String(fd.get('body')||'').trim().slice(0,3000),revisit=String(fd.get('revisit')||''),status=d.querySelector('[role=status]'),live=futureLetters605();if(!body){status.textContent='Write your letter first.';return}if(revisit&&(!/^\d{4}-\d{2}-\d{2}$/.test(revisit)||!Number.isFinite(parseDate(revisit).getTime())||localDate(parseDate(revisit))!==revisit)){status.textContent='Choose a valid date.';return}if(x&&!live.some(l=>l.id===x.id)){status.textContent='Letter no longer exists.';return}if(!x&&live.length>=24){status.textContent='Letter limit reached.';return}
 const old=data.settings.futureLetters605,now=new Date().toISOString(),item={id:x?.id||id(),title:String(fd.get('title')||'').trim().slice(0,100),body,revisit,createdAt:x?.createdAt||now,updatedAt:now};data.settings.futureLetters605=x?live.map(l=>l.id===x.id?item:l):[item,...live];if(!save()){if(old===undefined)delete data.settings.futureLetters605;else data.settings.futureLetters605=old;status.textContent='Save failed. Previous letters retained.';return}d.close();render();notify('Letter saved.')};d.onclose=()=>d.remove();document.body.append(d);d.showModal()
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-future-open605],[data-future-edit605],[data-future-letter605],[data-future-delete605]');if(!b||b.disabled)return;if(b.hasAttribute('data-future-open605')){lifeOpen606.add('purpose');setPage('life');document.querySelector('#future605')?.scrollIntoView({block:'start',behavior:'instant'});return}if(b.hasAttribute('data-future-edit605'))return editFuture605();if(b.hasAttribute('data-future-letter605'))return editLetter605(b.dataset.futureLetter605);const key=b.dataset.futureDelete605,old=data.settings.futureLetters605;if(!futureLetters605().some(x=>x.id===key)||!confirm('Delete this letter?'))return;data.settings.futureLetters605=futureLetters605().filter(x=>x.id!==key);if(!save())data.settings.futureLetters605=old;render()});

const lifeSections606=[['today','Today','Daily facts and current progress'],['purpose','Purpose & faith','Your reason, Bible space and future self'],['reflection','Mindset & reflection','Morning intention, evening review and life balance'],['growth','Goals & transformation','Vision board, achievements, monthly and yearly reviews']];
const lifeOpen606=new Set(['today']);
function lifeGroup606(k){const item=lifeSections606.find(x=>x[0]===k);return `<details class="life-group606" data-life-group606="${k}" ${lifeOpen606.has(k)?'open':''}><summary><span><strong>${item[1]}</strong><small>${item[2]}</small></span><span class="life-chevron606" aria-hidden="true">&#8250;</span></summary><div class="life-groupbody606">`}
function lifeMenu606(){return `<div class="life-menu606"><p class="small muted">Open only the area you need. Your records stay the same.</p><div class="life-actions581"><button type="button" class="btn btn-small" data-life-expand606="1">Expand all</button><button type="button" class="btn btn-small" data-life-expand606="0">Collapse all</button></div></div>`}
document.addEventListener('toggle',e=>{const el=e.target;if(!el.matches?.('details[data-life-group606]')||!el.isConnected)return;const key=el.dataset.lifeGroup606;if(el.open)lifeOpen606.add(key);else lifeOpen606.delete(key)},true);
document.addEventListener('click',e=>{const b=e.target.closest('[data-life-expand606]');if(!b)return;const open=b.dataset.lifeExpand606==='1';for(const el of document.querySelectorAll('details[data-life-group606]')){el.open=open;if(open)lifeOpen606.add(el.dataset.lifeGroup606);else lifeOpen606.delete(el.dataset.lifeGroup606)}});

function lifePage581(){
 const f=lifeFacts581(),v=lifeValues581(),prior=dailyReviewRecords().filter(x=>x.date<f.day).sort((a,b)=>b.date.localeCompare(a.date))[0];
 return `<div class="life581"><div class="welcome"><div><span class="eyebrow">DISCIPLINE / SELF-AWARENESS</span><h2>Life Review</h2><p>Review your day, your commitments and your goals.</p></div></div>
 ${lifeMenu606()}
 ${lifeGroup606("today")} <section class="card card-pad life-facts581"><span class="eyebrow">THE FACTS / ${esc(shortDate(f.day))}</span><h3>Look at today</h3><div class="life-metrics581"><div><button class="link645" type="button" data-act="nav" data-page="habits">Habits &#8599;</button><b>${f.r.list.length?f.r.done+'/'+f.r.list.length:'Not set'}</b></div><div><small>Tasks due today</small><b>${f.t.total?f.t.done+'/'+f.t.total:'None'}</b></div><div><small>Overdue tasks</small><b>${f.late}</b></div><div><small>Balance entry</small><b>${f.balance?'Saved':'Not logged'}</b></div></div><p class="small muted">These are records, not a judgment of your worth. An unchecked habit means it has not been logged; it is not proof that you failed.</p><div class="life-actions581"><button class="btn" data-act="nav" data-page="tasks">Review tasks</button><button class="btn" data-act="nav" data-page="finance">Review money</button></div></section>
</div></details>
 ${lifeGroup606("purpose")} <section class="card card-pad life-purpose581"><div class="flex-between"><div><span class="eyebrow">MY REASON</span><h3>Why this matters</h3></div><button class="btn btn-small" data-life-edit581>${v.why||v.cost||v.action?'Edit':'Set my direction'}</button></div><p>${v.why?esc(v.why):'What kind of life are you working toward, and who or what matters to you?'}</p><div class="life-reality581"><div><small>If I keep repeating the same pattern...</small><p>${esc(v.cost||'What might this cost me over time?')}</p></div><div><small>What I will do differently</small><p>${esc(v.action||'Choose one realistic commitment you can act on today.')}</p></div></div></section>
 ${biblePreview586()}
 ${visionPanel582()}
 ${futurePanel605()}
</div></details>
 ${lifeGroup606("reflection")} ${mindset584()}
 ${auditPanel582()}
</div></details>
 ${lifeGroup606("growth")} ${dreamSummary594()}
 ${achievementSummary596()}
 ${monthSummary603()}
 ${annualSummary604()}
 <section class="card card-pad"><h3>Remember your reasons</h3><p>Keep meaningful photos and reminders in your private motivation gallery.</p><button class="btn" data-act="nav" data-page="motivation">Open motivation gallery</button></section></div></details>
</div>`
}
function editLife581(){
 const v=lifeValues581(),d=document.createElement('dialog');d.className='va-modal life-dialog581';d.setAttribute('aria-labelledby','life-title581');
 d.innerHTML=`<form><h2 id="life-title581">Set my direction</h2><p>Write in your own words. You can change these anytime.</p><label>What life am I building? Why?
<textarea name="why" maxlength="500" rows="3" placeholder="My reason for taking action...">${esc(v.why||'')}</textarea></label><label>What will it cost if I keep avoiding change?
<textarea name="cost" maxlength="500" rows="3" placeholder="The consequences I want to prevent...">${esc(v.cost||'')}</textarea></label><label>What is one commitment I can keep?
<textarea name="action" maxlength="500" rows="3" placeholder="A specific, achievable next action...">${esc(v.action||'')}</textarea></label><div class="bar549"><button type="button" class="btn" data-cancel581>Cancel</button><button class="btn btn-primary" type="submit">Save direction</button></div><p role="status" class="small muted"></p></form>`;
 d.querySelector('[data-cancel581]').onclick=()=>d.close();d.querySelector('form').onsubmit=e=>{e.preventDefault();const fd=new FormData(e.target),old=data.settings.life581;data.settings.life581=Object.fromEntries(['why','cost','action'].map(k=>[k,String(fd.get(k)||'').trim().slice(0,500)]));if(!save()){if(old===undefined)delete data.settings.life581;else data.settings.life581=old;d.querySelector('[role=status]').textContent='Could not save. No changes applied.';return}d.close();render();notify('Your direction is saved.')};
 d.onclose=()=>d.remove();document.body.append(d);d.showModal()
}
document.addEventListener('click',e=>{
 if(e.target.closest('[data-life-edit581]'))return editLife581();
 const b=e.target.closest('[data-habit581]');if(!b)return;const t=habitTemplates581[Number(b.dataset.habit581)];if(!t)return;
 const existing=data.routines.find(r=>String(r.title||'').toLowerCase()===t[0].toLowerCase());routineForm(existing||{title:t[0],category:t[1],time:t[2],active:true})
});

function routineForm(entry){
 const r=entry||{title:"",time:"",category:"Personal",active:true};
 modal(entry?.id?"Edit habit":"Add habit",'<form id="entity-form" data-entity="routine" data-id="'+esc(r.id||"")+'"><div class="input-group"><label class="input-label">Routine name *</label><input class="field" name="title" required maxlength="100" placeholder="e.g. Prayer and plan the day" value="'+esc(r.title)+'"></div><div class="form-grid"><div class="input-group"><label class="input-label">Preferred time (optional)</label><input class="field" type="time" name="time" value="'+esc(r.time||"")+'"></div><div class="input-group"><label class="input-label">Category</label><select class="field" name="category">'+choices558(r)+'</select></div></div>'+repeat558(r)+'<div class="input-group"><label class="input-label">Status</label><select class="field" name="active">'+option("yes","Active",r.active===false?"no":"yes")+option("no","Paused",r.active===false?"no":"yes")+'</select></div><p class="small muted">You can pause a routine without losing past check-offs.</p>'+(entry?.id?'<button class="btn btn-danger btn-small" type="button" data-act="routine-delete" data-id="'+esc(entry.id)+'">Delete routine</button>':"")+footer(entry?.id?"Update habit":"Add habit")+'</form>');
}
function routineToggle(rid){
 if(storageIssue)return notify("Stored data needs recovery; open Settings.");
 const entry=data.routines.find(x=>x.id===rid&&x.active!==false);if(!entry||!days558(entry).includes(new Date().getDay()))return;
 const day=localDate(),index=data.routineChecks.findIndex(x=>x.routineId===rid&&x.date===day);
 const previous=index>=0?data.routineChecks[index]:null;
 if(index>=0)data.routineChecks.splice(index,1);else data.routineChecks.push({id:id(),routineId:rid,date:day,completedAt:new Date().toISOString()});
 if(!save()){if(previous)data.routineChecks.push(previous);else data.routineChecks=data.routineChecks.filter(x=>!(x.routineId===rid&&x.date===day));return}
 render();
}
/* LOCK IN V2.1 — weekly read-only review */
function weeklySummary(){
 const end=localDate(),start=shiftDays(end,-6);
 const logs=new Set(data.routineChecks.filter(x=>typeof x.date==="string"&&x.date>=start&&x.date<=end).map(x=>x.date+"|"+x.routineId));
 const tasks=data.tasks.filter(t=>{if(t.status!=="done"||!t.completedAt)return false;const time=new Date(t.completedAt);return !isNaN(time)&&localDate(time)>=start&&localDate(time)<=end});
 const days=Array.from({length:7},(_,i)=>{const date=shiftDays(start,i),g=grabDaySummary(date),checkins=[...logs].filter(x=>x.startsWith(date+"|")).length,done=tasks.filter(t=>localDate(new Date(t.completedAt))===date).length;return {date,checkins,done,net:g.net,gross:g.gross,costs:g.fuel+g.other};});
 return {start,end,days,routines:days.reduce((a,d)=>a+d.checkins,0),tasks:tasks.length,net:days.reduce((a,d)=>a+d.net,0),gross:days.reduce((a,d)=>a+d.gross,0),costs:days.reduce((a,d)=>a+d.costs,0)};
}
function dailyScorecardPanel(){
 const r=routineToday(),todayTasks=data.tasks.filter(t=>t.due===r.day),finished=todayTasks.filter(t=>t.status==="done").length;
 const target=Math.max(0,Number(data.settings.dailyGrabGoal)||0),g=grabDaySummary(r.day);
 const routinePct=r.list.length?Math.round(r.done/r.list.length*100):0,taskPct=todayTasks.length?Math.round(finished/todayTasks.length*100):0,grabPct=target?Math.min(100,Math.round(Math.max(0,g.net)/target*100)):0;
 const next=r.list.length&&r.done<r.list.length?"Complete one routine":todayTasks.length&&finished<todayTasks.length?"Finish a task due today":target&&g.net<target?"Review Grab net against target":"Review progress and choose your next priority";
 const lane=(label,value,pct,detail,action,page)=>'<div class="score-lane"><div class="score-lane-head"><span>'+label+'</span><strong>'+value+'</strong></div><div class="score-track" role="progressbar" aria-label="'+label+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><div style="width:'+pct+'%"></div></div><div class="score-lane-foot"><span>'+detail+'</span>'+(action?'<button type="button" class="btn btn-small" data-act="nav" data-page="'+page+'">'+action+' â†’</button>':'')+'</div></div>';
 return '<section class="card card-pad daily-scorecard" id="daily-scorecard"><div class="scorecard-head"><div><span class="eyebrow">V2.3 Â· DAILY SCORECARD</span><h3>Measure today, one step at a time</h3><p class="small muted">Progress from records you choose to save â€” no guessed data.</p></div></div><div class="score-lanes">'
 +lane("Routines",r.done+" / "+r.list.length,routinePct,r.list.length?routinePct+"% checked off":"No active routines yet","","dashboard")
 +lane("Tasks due today",finished+" / "+todayTasks.length,taskPct,todayTasks.length?taskPct+"% completed":"No tasks due today","Checklist","tasks")
 +lane("Grab net",money(g.net),grabPct,target?money(Math.max(0,target-g.net))+" to daily target":"Set a daily target in Settings to track progress",target?"Finances":"Settings",target?"finance":"settings")
 +'</div><div class="scorecard-next"><span class="eyebrow">SUGGESTED NEXT MOVE</span><strong>'+esc(next)+'</strong></div></section>';
}
function dailyReviewRecords(){
 const raw=data.settings.dailyReviews;
 return Array.isArray(raw)?raw.filter(x=>x&&typeof x==="object"&&typeof x.date==="string").slice(-180):[];
}
function dailyReviewPanel(){
 const records=dailyReviewRecords(),today=localDate(),entry=records.find(x=>x.date===today),latest=records.slice().sort((a,b)=>b.date.localeCompare(a.date))[0];
 const prior=latest&&latest.date!==today?'<div class="daily-review-prior"><p class="small muted">Last reflection: '+esc(shortDate(latest.date))+(latest.nextStep?' Â· Next step: '+esc(latest.nextStep):'')+'</p>'+(latest.nextStep?'<button class="btn btn-small" data-act="daily-review-to-task" data-date="'+esc(latest.date)+'">Add next step to todayâ€™s checklist â†’</button>':'')+'</div>':'';
 return '<section class="card card-pad daily-review" id="daily-review"><div class="daily-review-head"><div><span class="eyebrow">V2.3 Â· DAILY EXECUTION</span><h3>Close the day with clarity</h3><p class="small muted">A quick private reflection to make tomorrow easier.</p></div><button class="btn btn-primary btn-small" data-act="daily-review-edit">'+(entry?'Edit todayâ€™s review':'ï¼‹ End-of-day review')+'</button></div>'
 +(entry?'<div class="daily-review-grid"><div><span class="eyebrow">TODAYâ€™S WIN</span><p>'+esc(entry.win||'Not added')+'</p></div><div><span class="eyebrow">WHAT GOT IN THE WAY</span><p>'+esc(entry.blocker||'Not added')+'</p></div><div><span class="eyebrow">FIRST STEP TOMORROW</span><p>'+esc(entry.nextStep||'Not added')+'</p></div></div>':'<p class="daily-review-prompt">What went well? What slowed you down? What is the first useful step for tomorrow?</p>')
 +prior+'<p class="small muted daily-review-note">Saved on this device only. Your review does not change bills, income, or tasks.</p></section>';
}
function dailyReviewHistoryPanel(){
 const records=dailyReviewRecords().slice().sort((a,b)=>b.date.localeCompare(a.date));
 if(!records.length)return '';
 const items=records.slice(0,7).map(entry=>{
  const date=esc(shortDate(entry.date)),isToday=entry.date===localDate();
  return '<article class="review-history-item"><div class="review-history-date"><span class="eyebrow">'+(isToday?'TODAY':'REFLECTION')+'</span><strong>'+date+'</strong></div><div class="review-history-details"><div><span class="small muted">WIN</span><p>'+esc(entry.win||'Not added')+'</p></div><div><span class="small muted">BLOCKER</span><p>'+esc(entry.blocker||'Not added')+'</p></div><div><span class="small muted">NEXT STEP</span><p>'+esc(entry.nextStep||'Not added')+'</p></div></div>'+(entry.nextStep?'<div class="review-history-action"><button class="btn btn-small" data-act="daily-review-to-task" data-date="'+esc(entry.date)+'">Add next step to checklist</button></div>':'')+'</article>';
 }).join('');
 return '<section class="card card-pad review-history" id="daily-review-history"><div class="card-head"><div><span class="eyebrow">V2.5 - LOOK BACK, MOVE FORWARD</span><h3>Daily review history</h3><p class="small muted">Your latest '+Math.min(records.length,7)+' saved reflections, newest first.</p></div><span class="pill">'+records.length+' saved</span></div><div class="review-history-list">'+items+'</div><p class="small muted review-history-note">Saved on this device only. Up to 30 daily reflections are kept.</p></section>';
}
function weeklyReflectionInsightsPanel(){
 const all=dailyReviewRecords().slice().sort((a,b)=>b.date.localeCompare(a.date));
 const cutoff=new Date();cutoff.setDate(cutoff.getDate()-6);const since=[cutoff.getFullYear(),String(cutoff.getMonth()+1).padStart(2,'0'),String(cutoff.getDate()).padStart(2,'0')].join('-');
 const week=all.filter(x=>x.date>=since&&x.date<=localDate());
 const blockers={};week.forEach(x=>{const k=String(x.blocker||'').trim().toLowerCase().replace(/\s+/g,' ');if(k)blockers[k]=(blockers[k]||0)+1});
 const repeated=Object.entries(blockers).filter(([k,n])=>n>1).sort((a,b)=>b[1]-a[1])[0];
 const reflectionTasks=data.tasks.filter(t=>String(t.notes||'').startsWith('Created from daily reflection dated '));
 const completed=reflectionTasks.filter(t=>t.status==='done').length;
 const open=reflectionTasks.filter(t=>t.status!=='done').length;
 const withNext=week.filter(x=>String(x.nextStep||'').trim()).length;
 const insight=week.length===0?'Save a daily reflection to start building your weekly insights.':(repeated?'You wrote the same blocker in '+repeated[1]+' reflections: “'+esc(repeated[0])+'”. Consider one small adjustment for next week.':'No blocker was repeated in the exact same words this week. Keep logging honestly to reveal patterns over time.');
 return '<section class="card card-pad reflection-insights" id="reflection-insights"><div class="card-head"><div><span class="eyebrow">V2.6 · EVIDENCE FROM YOUR NOTES</span><h3>Weekly reflection insights</h3><p class="small muted">Last 7 calendar days · local records only</p></div><span class="pill">'+week.length+' / 7 reviews</span></div><div class="reflection-insight-metrics"><div><strong>'+withNext+'</strong><span>Next steps written</span></div><div><strong>'+completed+'</strong><span>Reflection tasks done</span></div><div><strong>'+open+'</strong><span>Reflection tasks open</span></div></div><div class="reflection-insight-note"><span class="eyebrow">PATTERN CHECK</span><p>'+insight+'</p></div><p class="small muted">Only exact repeated blocker wording is flagged. Task follow-through counts tasks created from reflections across all dates; it is not a measure of overall productivity.</p></section>';
}
function dailyReviewForm(){
 const day=localDate(),entry=dailyReviewRecords().find(x=>x.date===day)||{win:'',blocker:'',nextStep:''},intent=morningRecords584().find(x=>x.date===day);
 modal('Daily execution review','<form id="entity-form" data-entity="daily-review" data-day584="'+day+'"><p class="small muted">'+esc(longDate(localDate()))+' Â· Keep answers short and honest.</p>'+(intent?'<p class="life-prior581">Morning commitment: '+esc(intent.commitment)+'</p>':'')+'<div class="input-group"><label class="input-label">One win today</label><textarea class="field" name="win" maxlength="500" placeholder="What did I move forward?">'+esc(entry.win||'')+'</textarea></div><div class="input-group"><label class="input-label">What got in the way?</label><textarea class="field" name="blocker" maxlength="500" placeholder="What should I adjust?">'+esc(entry.blocker||'')+'</textarea></div><div class="input-group"><label class="input-label">First useful step tomorrow</label><textarea class="field" name="nextStep" maxlength="500" placeholder="Make the next action specific and small.">'+esc(entry.nextStep||'')+'</textarea></div><div class="input-group"><label class="input-label">How did the morning commitment go?</label><select class="field" name="outcome584">'+[['na','Not assessed'],['kept','Kept'],['partial','Partly kept'],['notyet','Not kept'],['changed','Adjusted my plan']].map(x=>option(...x,entry.outcome584||'na')).join('')+'</select></div><p class="small muted">This is a private planning note in local browser storage, not a cloud-synced journal.</p>'+footer('Save review')+'</form>');
}
function weeklyMiniPanel(){const w=weeklySummary();return '<section class="card upcoming-strip weekly-mini" id="weekly-mini"><div><strong>◷ Last 7 days — quick review</strong><p>'+w.routines+' routine check-offs · '+w.tasks+' tasks completed · '+money(w.net)+' recorded Grab net</p></div><button class="btn btn-small" data-act="nav" data-page="weekly">Open weekly review →</button></section>'}
function weekScore548(today=localDate()){
 const start=shiftDays(today,-((parseDate(today).getDay()+6)%7)),cal=data.settings.quota547?.calendar||{};
 const goal=Math.max(0,Math.round((Number(data.settings.dailyGrabGoal)||0)*100)),days=Array.from({length:7},(_,i)=>{
 const date=shiftDays(start,i),work=cal[date]??(i>=2),g=grabDaySummary(date);
 return {date,work,net:date<=today?Math.round(g.net*100):0,name:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i]}
 });
 const shifts=days.filter(x=>x.work),completed=shifts.filter(x=>x.date<today).length,remaining=shifts.length-completed;
 const net=days.reduce((s,x)=>s+x.net,0),target=goal*shifts.length,gap=Math.max(0,target-net),pace=completed*goal,diff=net-pace;
 const fmt=c=>money(c/100),pct=target?Math.max(0,Math.min(100,Math.floor(100*net/target))):0;
 const status=!goal?'Set a target':!shifts.length?'No shifts planned':net>=target?'Goal reached':diff>0?'Ahead':diff<0?'Behind':!completed?'Week starting':'On track';
 const message=!goal?'Set a daily net target to compare earnings.':!target?'Choose workdays in Finance.':!gap?'Weekly target covered.':!remaining?'No scheduled shifts left.':`${money(Math.ceil(gap/(100*remaining)))} more per remaining shift on average (${remaining}${shifts.some(x=>x.date===today)?', including today':''}).`;
 return `<section id="week548" class="fund546"><div class="flex-between"><div><span class="eyebrow">GRAB / MON &ndash; SUN</span><h2>Weekly financial scorecard</h2><small>${esc(shortDate(start))} &ndash; ${esc(shortDate(days[6].date))}</small></div><strong class="${status==='Behind'?'behind548':''}">${status}</strong></div>
 <div class="fund546-grid"><div>Recorded net<strong>${fmt(net)}</strong></div><div>Weekly target<strong>${target?fmt(target):'&mdash;'}</strong></div><div>Still needed<strong>${target?fmt(gap):'&mdash;'}</strong></div></div>
 ${target?`<progress aria-label="Weekly target completion" max="100" value="${pct}"></progress><p>${pct}% covered &middot; ${fmt(goal)} net &times; ${shifts.length} shifts</p><p>Expected through yesterday: ${fmt(pace)}. ${diff?fmt(Math.abs(diff))+(diff<0?' behind':' ahead'):'On pace'} including today&rsquo;s logged net.</p>`:''}
 <p>${message}</p><div class="days548">${days.map(x=>`<div ${x.date===today?'aria-current="date"':''}><b>${x.name}</b><small>${x.work?'Grab':'Off'}</small><span>${x.date>today?'&mdash;':fmt(x.net)}</span></div>`).join('')}</div>
 <small>Uses saved quota dates, otherwise Wed&ndash;Sun. Off-day earnings count. Missing records count as zero. Net excludes fuel and other logged Grab costs.</small>
 <div class="f544-fast"><button class="btn" data-act="edit-grab-goal">Daily net target</button><button class="btn" data-weekplan>Plan workdays</button></div></section>`
}
document.addEventListener('click',e=>{if(!e.target.closest('[data-weekplan]'))return;financeOpen.add('optional');financeOpen.add('quota');setPage('finance');document.getElementById('fin-quota')?.scrollIntoView({block:'start',behavior:'instant'})});
function productivity560(){
 const today=localDate(),dates=Array.from({length:7},(_,i)=>shiftDays(today,i-6));
 const checks=new Set(data.routineChecks.map(x=>x.date+'|'+x.routineId));
 let estimated=false;
 const cards=cats556.map(([key,label])=>{
 const tasks=data.tasks.filter(t=>(t.project||'personal')===key),open=tasks.filter(t=>t.status!=='done');
 const late=open.filter(t=>t.due&&t.due<today),due=open.filter(t=>t.due===today);
 const finished=tasks.filter(t=>t.status==='done'&&t.completedAt&&Number.isFinite(Date.parse(t.completedAt))).map(t=>localDate(new Date(t.completedAt)));
 const counts=dates.map(d=>finished.filter(x=>x===d).length);
 let hit=0,total=0;
 for(const r of data.routines){
 if((r.category==='Health'?'Health & Fitness':r.category||'Personal')!==label)continue;
 const s=streak559(r,today,checks);hit+=s.hit;total+=s.due;if(s.estimated&&s.due)estimated=true
 }
 return {key,label,previous:finished.filter(d=>d>=shiftDays(today,-13)&&d<dates[0]).length,open:open.length,late:late.length,due:due.length,counts,done:counts.reduce((a,b)=>a+b,0),hit,total}
 });
 const max=Math.max(1,...cards.flatMap(x=>x.counts));
 const extra=data.tasks.filter(t=>!cats556.some(([key])=>(t.project||'personal')===key)).length;
 return `<section class="product560"><span class="eyebrow">WEEKLY REVIEW</span><h2>Personal productivity</h2><p>${esc(shortDate(dates[0]))} &ndash; ${esc(shortDate(today))} &middot; Tap a day to see completed tasks.</p>
 <div class="cards560">${cards.map(x=>`<article class="card card-pad"><h3>${esc(x.label)}</h3><strong>${x.done} completed</strong><small class="compare607">${x.done===x.previous?"No change":(x.done>x.previous?"+":"")+(x.done-x.previous)} vs prior 7 days (${x.previous} completed)</small>
 <div class="bars560">${x.counts.map((n,i)=>`<button type="button" data-day607="${dates[i]}" data-cat607="${x.key}" aria-expanded="false" aria-label="${esc(x.label)}, ${esc(shortDate(dates[i]))}, ${n} completed"><span>${n}</span><i style="height:${Math.round(42*n/max)}px"></i><span>${['Su','Mo','Tu','We','Th','Fr','Sa'][parseDate(dates[i]).getDay()]}</span></button>`).join('')}</div><div class="result607" hidden aria-live="polite"></div>
 <div class="stat560"><span>Routine consistency</span><b>${x.total?Math.round(x.hit/x.total*100)+'%':'&mdash;'}</b></div>
 <small>${x.total?x.hit+' of '+x.total+' scheduled check-ins':'No scored check-ins yet'}</small>
 <div class="stat560"><span>Open now</span><b>${x.open}</b></div><small>${x.due} due today &middot; ${x.late} overdue</small>
 <button class="btn" data-open560="${x.key}">Open ${esc(x.label)} tasks</button></article>`).join('')}</div>
 <details><summary>How these numbers work</summary><p>Completed tasks use the date you checked them off. Open counts include all deadlines. Daily Plan items are separate. Routine scores count scheduled check-ins across the last seven days. Pending check-ins today, paused days and days off are skipped.${estimated?' Earlier schedules are estimated from the first available settings.':''} Only the three categories above are included.</p></details>
 ${extra?`<button class="btn btn-small" data-open560="">View all tasks including ${extra} in older categories</button>`:''}</section>`
}
function inspect607(e){
 const b=e.target.closest('[data-day607]');if(!b)return;
 const date=b.dataset.day607,key=b.dataset.cat607,card=b.closest('article'),panel=card.querySelector('.result607'),open=b.getAttribute('aria-expanded')!=='true';
 card.querySelectorAll('[data-day607]').forEach(x=>x.setAttribute('aria-expanded',String(open&&x===b)));
 panel.hidden=!open;if(!open)return;
 const rows=data.tasks.filter(t=>(t.project||'personal')===key&&t.status==='done'&&t.completedAt&&Number.isFinite(Date.parse(t.completedAt))&&localDate(new Date(t.completedAt))===date);
 panel.innerHTML=`<b>${esc(shortDate(date))}</b>${rows.length?`<ul>${rows.map(t=>`<li>${esc(t.title)}</li>`).join('')}</ul>`:'<p>No completed tasks recorded.</p>'}`
 }
document.addEventListener('click',inspect607);
function wire560(){
 document.addEventListener('click',e=>{
 const b=e.target.closest('[data-open560]');if(!b)return;
 query610='';active612='';filter556=b.dataset.open560;taskFilter=filter556?'open':'all';
 if(!draft555.title)draft555.project=filter556||'personal';
 setPage('tasks');document.getElementById('cat556')?.scrollIntoView({block:'center',behavior:'instant'})
 })
}
wire560();
let category561='';
function nextActions561(){
 const today=localDate(),end=shiftDays(today,7),rank={high:0,medium:1,low:2};
 const open=data.tasks.filter(t=>t.status!=='done'&&(!category561||(t.project||'personal')===category561));
 const sorted=items=>items.sort((a,b)=>byDate(a.due,b.due)||(rank[a.priority]??3)-(rank[b.priority]??3));
 const groups=[
  ['Overdue',sorted(open.filter(t=>t.due&&t.due<today)),'Review deadlines and reschedule if needed.'],
  ['Due today',sorted(open.filter(t=>t.due===today)),'Choose what you can finish today.'],
  ['Next 7 days',sorted(open.filter(t=>t.due>today&&t.due<=end)),'Upcoming deadlines through '+shortDate(end)+'.'],
  ['No deadline',sorted(open.filter(t=>!t.due)),'Decide whether these need a date.']
 ];
 const renderGroup=([label,items,hint],i)=>`<section class="action-group561" data-group561="${i}"><h3>${label} <span>${items.length}</span></h3><p>${esc(hint)}</p>${items.length?items.slice(0,5).map(taskRow).join('')+(items.length>5?`<details><summary>Show ${items.length-5} more</summary>${items.slice(5).map(taskRow).join('')}</details>`:''):'<p class="muted">Nothing to review.</p>'}</section>`;
 return `<section class="card card-pad actions561" id="actions561"><div class="flex-between"><div><span class="eyebrow">PLAN YOUR NEXT MOVE</span><h2>Weekly action list</h2></div><label>Category <select class="field" id="category561" aria-label="Filter weekly action list"><option value="">All categories</option>${catMenu556(category561)}</select></label></div><p class="small muted">Complete or edit checklist tasks here. No deadlines change automatically.</p><div class="action-grid561">${groups.map(renderGroup).join('')}</div><p class="small muted">Later deadlines are available in the full checklist. Daily Plan and habits remain separate.</p><button class="btn" data-open560="${esc(category561)}">Open full checklist</button></section>`
}
document.addEventListener('change',e=>{
 if(e.target.id!=='category561')return;
 category561=e.target.value;const old=document.getElementById('actions561');
 if(old){old.outerHTML=nextActions561();document.getElementById('category561')?.focus()}
});

function transformationPeriod588(start,end,length=7){
 const dates=Array.from({length:Math.min(90,Math.max(1,length))},(_,i)=>shiftDays(start,i)).filter(d=>d<=end),dateSet=new Set(dates),today=localDate(),checks=new Set(data.routineChecks.map(x=>x.date+'|'+x.routineId));
 let due=0,done=0,estimated=false;const daily=dates.map(date=>({date,due:0,done:0}));
 for(const r of data.routines){
 const history=schedule559(r,today).filter(x=>x&&Number.isFinite(parseDate(x.from).getTime())&&Array.isArray(x.days)).slice().sort((a,b)=>a.from.localeCompare(b.from));
 for(const row of daily){const rule=history.findLast(x=>x.from<=row.date);if(!rule||rule.active===false||!rule.days.includes(parseDate(row.date).getDay()))continue;due++;row.due++;if(rule.estimated)estimated=true;if(checks.has(row.date+'|'+r.id)){done++;row.done++}}
 }
 const seen=new Set(),sessions=focusHistory568().filter(x=>{if(!dateSet.has(x.date)||seen.has(x.id))return false;seen.add(x.id);return true});
 const minutes=k=>sessions.filter(x=>x.category===k).reduce((s,x)=>s+x.minutes,0);
 const completed=data.tasks.filter(x=>x.status==='done'&&x.completedAt&&Number.isFinite(Date.parse(x.completedAt))&&dateSet.has(localDate(new Date(x.completedAt)))).length;
 const morning=new Set(morningRecords584().filter(x=>dateSet.has(x.date)&&String(x.commitment||'').trim()).map(x=>x.date));
 const reviewMap=new Map();for(const r of dailyReviewRecords())if(dateSet.has(r.date)&&(String(r.win||'').trim()||String(r.blocker||'').trim()||String(r.nextStep||'').trim()||['kept','partial','notyet','changed'].includes(r.outcome584)))reviewMap.set(r.date,r);
 const reviews=[...reviewMap.values()],outcomes={kept:0,partial:0,notyet:0,changed:0};for(const r of reviews)if(morning.has(r.date)&&Object.hasOwn(outcomes,r.outcome584))outcomes[r.outcome584]++;
 const rows=new Map();for(const x of balance550().rows)if(dateSet.has(x.date)&&Number.isFinite(Number(x.total))&&Number(x.total)>=0&&!rows.has(x.date))rows.set(x.date,x);
 const balances=[...rows.values()].sort((a,b)=>a.date.localeCompare(b.date)),first=balances[0],last=balances.at(-1),change=balances.length>=2?(Math.round(Number(last.total)*100)-Math.round(Number(first.total)*100))/100:null;
 return {start,end,daily,done,due,rate:due?Math.round(done/due*100):null,estimated,va:minutes('va'),health:minutes('health'),personal:minutes('personal'),completed,morning:morning.size,evening:reviews.length,outcomes,balances:balances.length,first,last,change}
}
function transformReport588(){
 const today=localDate(),end=shiftDays(today,-1),start=shiftDays(end,-6),priorEnd=shiftDays(start,-1),priorStart=shiftDays(priorEnd,-6),a=transformationPeriod588(start,end),b=transformationPeriod588(priorStart,priorEnd);
 const signed=(n,suffix='')=>n===null?'No comparison':(n>0?'+':n<0?'−':'')+Math.abs(n)+suffix;
 const compare=(label,now,prev,detail,delta)=>`<div class="report-row588"><div><strong>${label}</strong><small>${detail}</small></div><div><small>Prior 7 days</small><b>${prev}</b></div><div><small>Latest 7 days</small><b>${now}</b><small class="report-delta588">${delta}</small></div></div>`;
 const rate=x=>x.rate===null?'No schedule':x.rate+'%';
 const duration=n=>goalDuration569(n);
 const amount=x=>x.change===null?'Insufficient logs':(x.change>0?'+':x.change<0?'−':'')+money(Math.abs(x.change));
 const span=x=>x.balances>=2?esc(shortDate(x.first.date))+' to '+esc(shortDate(x.last.date))+' ('+x.balances+'/7 logs)':x.balances+'/7 logged days';
 const audit=audits582().find(x=>x.week===week582()),focus=lifeAreas582.find(x=>x[0]===audit?.focus);
 return `<section id="transform588" class="card card-pad transform588" data-today588="${today}"><div class="flex-between"><div><span class="eyebrow">PERSONAL TRANSFORMATION</span><h3>Weekly evidence</h3></div><button class="btn btn-small" data-act="nav" data-page="life">Life Review</button></div><p class="small muted">Latest 7 completed days: ${esc(shortDate(start))} – ${esc(shortDate(end))}<br>Prior 7 days: ${esc(shortDate(priorStart))} – ${esc(shortDate(priorEnd))}. Today is excluded so unfinished days are not penalized.</p>
 <div class="report-rows588">
 ${compare('Habit consistency',rate(a),rate(b),a.done+'/'+a.due+' scheduled check-offs',signed(a.rate===null||b.rate===null?null:a.rate-b.rate,' pts'))}
 ${compare('VA focus',duration(a.va),duration(b.va),'Confirmed timer sessions only',signed(a.va-b.va,' min'))}
 ${compare('Health focus',duration(a.health),duration(b.health),'Confirmed timer sessions only',signed(a.health-b.health,' min'))}
 ${compare('Tasks completed',a.completed,b.completed,'Tasks with recorded completion dates',signed(a.completed-b.completed))}
 ${compare('Morning intentions',a.morning+'/7',b.morning+'/7','Days with saved commitments',signed(a.morning-b.morning,' days'))}
 ${compare('Evening reflections',a.evening+'/7',b.evening+'/7','Days with saved reflections',signed(a.evening-b.evening,' days'))}
 ${compare('Balance change',amount(a),amount(b),span(a),'Prior: '+span(b))}
 </div>
 <h4>Habit activity by day</h4><div class="report-days588">${a.daily.map(x=>`<div><small>${esc(parseDate(x.date).toLocaleDateString('en-PH',{weekday:'short'}))}</small><div class="report-bar588" title="${x.date}: ${x.done}/${x.due}"><i style="height:${x.due?100*x.done/x.due:0}%"></i></div><b>${x.due?x.done+'/'+x.due:'—'}</b></div>`).join('')}</div>
 <div class="report-outcomes588"><h4>Commitments assessed</h4><p>${a.outcomes.kept} kept · ${a.outcomes.partial} partly kept · ${a.outcomes.notyet} not kept · ${a.outcomes.changed} adjusted</p><small>Only days with both a morning commitment and an explicit evening outcome count.</small></div>
 <div class="report-next588"><span class="eyebrow">ONE NEXT STEP</span><p>${audit?.action?esc(audit.action):'Choose one area to improve in your weekly life check-in.'}</p>${focus?`<small>${esc(focus[1])}</small>`:''}<button class="btn btn-small" data-audit582>${audit?'Edit weekly check-in':'Set weekly commitment'}</button></div>
 <p class="small muted">No overall life score. Unlogged activity is not proof of failure. Habit rates use scheduled days, excluding rest and paused days.${a.estimated||b.estimated?' Some earlier habit schedules are estimated.':''} Balance change compares first and last saved balances within each period; it is not income or profit. Missing records limit comparisons. Deleted tasks or habits and retained history limits may change past totals.</p></section>`
}

let timelineDays589=30;
function timeline589(){
 const today=localDate(),n=timelineDays589,end=shiftDays(today,-1),start=shiftDays(today,-n),a=transformationPeriod588(start,end,n),blocks=Array.from({length:n/30},(_,i)=>{const from=shiftDays(start,i*30);return transformationPeriod588(from,shiftDays(from,29),30)});
 const balance=a.change===null?'Not enough logs':(a.change>0?'+':a.change<0?'−':'')+money(Math.abs(a.change)),rate=x=>x.rate===null?'No schedule':x.rate+'%',bar=x=>x.rate===null?'':`<i style="width:${x.rate}%"></i>`;
 const metrics=[['Habit consistency',rate(a),a.done+'/'+a.due+' scheduled check-offs'],['VA focus',goalDuration569(a.va),'Recorded timer sessions'],['Health focus',goalDuration569(a.health),'Recorded timer sessions'],['Tasks completed',a.completed,'Dated completions'],['Morning commitments',a.morning+'/'+n,'Days with intention'],['Evening reflections',a.evening+'/'+n,'Days with review']];
 return `<section id="timeline589" class="card card-pad timeline589" data-today589="${today}"><div class="flex-between"><div><span class="eyebrow">LONG-TERM TRANSFORMATION</span><h3>My progress timeline</h3></div><button class="btn btn-small" data-act="nav" data-page="life">Life Review</button></div><div class="timeline-range589" role="group" aria-label="Timeline period">${[30,60,90].map(x=>`<button class="btn" data-range589="${x}" aria-pressed="${n===x}">${x} days</button>`).join('')}</div><p class="small muted">${esc(shortDate(start))} – ${esc(shortDate(end))} · Completed days only</p>
 <div class="timeline-metrics589">${metrics.map(([label,value,note])=>`<div><small>${label}</small><strong>${value}</strong><small>${note}</small></div>`).join('')}</div>
 <div class="timeline-money589"><span class="eyebrow">MONEY BALANCE CHANGE</span><h3>${balance}</h3><p class="small muted">${a.balances>=2?esc(shortDate(a.first.date))+' to '+esc(shortDate(a.last.date)): 'At least two saved balances are needed.'} · ${a.balances}/${n} days logged. Not income or profit.</p></div>
 <h4>30-day chapters</h4><p class="small muted">Read from oldest to newest. Each chapter uses its own scheduled habit days.</p><div class="timeline-chapters589">${blocks.map((b,i)=>`<article><div class="flex-between"><b>Chapter ${i+1}</b><small>${esc(shortDate(b.start))} – ${esc(shortDate(b.end))}</small></div><div class="flex-between"><span>Habits</span><strong>${rate(b)}</strong></div><div class="timeline-bar589" aria-label="${rate(b)} habit consistency">${bar(b)}</div><small>${b.done}/${b.due} scheduled check-offs · ${goalDuration569(b.va)} VA focus · ${b.evening}/30 reflections</small></article>`).join('')}</div>
 <p class="small muted">These are your saved records, not a judgment of your life. Unlogged days are not evidence of inactivity. Morning and evening reflections now retain up to 180 entries each; previously discarded records cannot be recovered here. Focus history retains up to 1,000 sessions. ${a.estimated?'Some older schedules are estimated. ':''}Deleted habits or tasks can change past totals.</p></section>`
}
function refreshTimeline589(){const el=document.querySelector('#timeline589');if(el)el.outerHTML=timeline589()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-range589]');if(!b)return;const n=Number(b.dataset.range589);if(![30,60,90].includes(n))return;timelineDays589=n;refreshTimeline589();document.querySelector('[data-range589="'+n+'"]')?.focus({preventScroll:true})});

let achievementRange596='all',achievementType596='all',achievementCat596='all';
function achievements596(){
 const today=localDate(),result=[],undated=[];
 const dateOf=v=>typeof v==='string'&&v&&Number.isFinite(Date.parse(v))&&localDate(new Date(v))<=today&&Date.parse(v)<=Date.now()?localDate(new Date(v)):'';
 for(const g of dreamGoals594()){
  const completed=g.milestones.filter(m=>m.done);
  for(const m of completed){const date=dateOf(m.completedAt),entry={type:'milestone',title:m.title,goal:g.title,category:g.category,date};(date?result:undated).push(entry)}
  if(g.milestones.length&&completed.length===g.milestones.length){const dates=completed.map(m=>dateOf(m.completedAt)),date=dates.every(Boolean)?dates.sort().at(-1):'',entry={type:'goal',title:g.title,goal:'',category:g.category,date};(date?result:undated).push(entry)}
 }
 result.sort((a,b)=>b.date.localeCompare(a.date)||(a.type===b.type?0:a.type==='goal'?-1:1)||a.title.localeCompare(b.title));
 return {result,undated}
}
function achievementPanel596(){
 const {result,undated}=achievements596(),today=localDate(),start=achievementRange596==='all'?'':shiftDays(today,1-Number(achievementRange596)),matches=e=>(achievementType596==='all'||e.type===achievementType596)&&(achievementCat596==='all'||e.category===achievementCat596);
 const entries=result.filter(e=>matches(e)&&(!start||e.date>=start)),unknown=undated.filter(matches),shown=entries.slice(0,100),goals=entries.filter(x=>x.type==='goal').length,steps=entries.length-goals;
 const item=e=>`<article class="achievement-item596"><div class="achievement-mark596" aria-hidden="true">${e.type==='goal'?'&#9733;':'&#10003;'}</div><div><small>${e.type==='goal'?'All milestones complete':'Milestone complete'} · ${esc(photoLabel593({category593:e.category}))}</small><h4>${esc(e.title)}</h4>${e.goal?`<p class="small muted">${esc(e.goal)}</p>`:''}</div></article>`;
 return `<section id="achievement596" class="card card-pad achievement596" data-today596="${today}"><div class="flex-between"><div><span class="eyebrow">EVIDENCE / ACHIEVEMENTS</span><h3>Look how far you have come</h3></div><button class="btn btn-small" data-act="nav" data-page="motivation">Vision board</button></div><p class="small muted">Celebrate completed steps, not just future plans. Includes today. Based on currently saved dream goals and milestones.</p>
 <div class="achievement-ranges596" role="group" aria-label="Achievement period">${[['7','7 days'],['30','30 days'],['90','90 days'],['all','All time']].map(([k,l])=>`<button class="btn" data-achieve-range596="${k}" aria-pressed="${achievementRange596===k}">${l}</button>`).join('')}</div>
 <div class="achievement-filters596"><label>Type<select class="field" data-achieve-type596><option value="all">All achievements</option><option value="goal" ${achievementType596==='goal'?'selected':''}>Goals</option><option value="milestone" ${achievementType596==='milestone'?'selected':''}>Milestones</option></select></label><label>Category<select class="field" data-achieve-cat596><option value="all">All categories</option>${photoCats593.map(([k,l])=>`<option value="${k}" ${achievementCat596===k?'selected':''}>${esc(l)}</option>`).join('')}</select></label></div>
 <div class="achievement-stats596"><div><small>Goals with all steps complete</small><strong>${goals}</strong></div><div><small>Milestones completed</small><strong>${steps}</strong></div></div>
 <p class="small muted">${start?esc(shortDate(start))+' – '+esc(shortDate(today)):'All dated completions'} · ${entries.length} records</p>
 <div class="achievement-timeline596">${shown.length?shown.map((e,i)=>`${i===0||e.date!==shown[i-1].date?`<h4 class="achievement-date596">${esc(longDate(e.date))}</h4>`:''}${item(e)}`).join(''):'<p class="small muted">No dated completions in this view yet. Every achievable step counts.</p>'}</div>
 ${entries.length>shown.length?`<p class="small muted">Showing the latest ${shown.length} of ${entries.length} dated records. Narrow the filters to view a smaller set.</p>`:''}
 ${unknown.length?`<details><summary>Completed without a known date (${unknown.length})</summary><p class="small muted">Excluded from dated counts and period comparisons. No dates have been invented.</p>${unknown.slice(0,100).map(item).join('')}${unknown.length>100?'<p class="small muted">Showing 100 entries. Narrow the filters to view a smaller set.</p>':''}</details>`:''}
 <p class="small muted">This is a live view, not a permanent event log. Reopening or deleting a milestone changes this history. A goal date is the latest recorded completion date of its current milestones, and is shown only when every step has a valid date.</p></section>`
}
function refreshAchievement596(){const el=document.querySelector('#achievement596');if(el)el.outerHTML=achievementPanel596()}
function achievementSummary596(){const {result,undated}=achievements596(),latest=result[0];return `<section class="card card-pad achievement-summary596"><span class="eyebrow">REMEMBER YOUR PROGRESS</span><h3>Achievements</h3><p>${latest?'Latest: '+esc(latest.title)+' · '+esc(shortDate(latest.date)):undated.length?'You have completed steps without recorded dates.':'Your completed milestones will appear here.'}</p><button class="btn" data-achieve-open596>View achievement history</button></section>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-achieve-range596],[data-achieve-open596]');if(!b)return;if(b.hasAttribute('data-achieve-open596')){setPage('weekly');document.querySelector('#achievement596')?.scrollIntoView({block:'start',behavior:'instant'});return}const k=b.dataset.achieveRange596;if(!['7','30','90','all'].includes(k))return;achievementRange596=k;refreshAchievement596();document.querySelector('[data-achieve-range596="'+k+'"]')?.focus({preventScroll:true})});
document.addEventListener('change',e=>{const b=e.target;if(b.matches('[data-achieve-type596]')){achievementType596=['all','goal','milestone'].includes(b.value)?b.value:'all';refreshAchievement596();document.querySelector('[data-achieve-type596]')?.focus({preventScroll:true})}else if(b.matches('[data-achieve-cat596]')){achievementCat596=b.value==='all'||photoCats593.some(x=>x[0]===b.value)?b.value:'all';refreshAchievement596();document.querySelector('[data-achieve-cat596]')?.focus({preventScroll:true})}});

const resetFields602=[['win','One win from last week'],['lesson','One lesson or obstacle'],['priority','Main priority this week'],['va','VA work commitment'],['health','Health & fitness commitment'],['money','Financial commitment'],['rest','Rest / recovery commitment']];
function resetRecords602(){const raw=data.settings.weeklyReset602;if(!Array.isArray(raw))return [];const seen=new Set();return raw.filter(x=>x&&typeof x.week==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.week)&&Number.isFinite(parseDate(x.week).getTime())&&localDate(parseDate(x.week))===x.week&&parseDate(x.week).getDay()===1&&x.week<=shiftDays(week582(),7)&&!seen.has(x.week)&&seen.add(x.week)).map(x=>({week:x.week,...Object.fromEntries(resetFields602.map(([k])=>[k,typeof x[k]==='string'?x[k].trim().slice(0,500):''])),updatedAt:x.updatedAt})).filter(x=>resetFields602.some(([k])=>x[k])).sort((a,b)=>b.week.localeCompare(a.week)).slice(0,104)}
let resetOffset602=0;
function resetPanel602(){
 const current=week582(),week=shiftDays(current,resetOffset602*7),end=shiftDays(week,6),prior=shiftDays(week,-7),priorEnd=shiftDays(week,-1),today=localDate(),complete=priorEnd<today,records=resetRecords602(),r=records.find(x=>x.week===week),previous=records.find(x=>x.week===prior),a=complete?transformationPeriod588(prior,priorEnd):null;
 const rank={high:0,medium:1,low:2},tasks=data.tasks.filter(t=>t.status!=='done'&&t.due&&t.due>=week&&t.due<=end).sort((a,b)=>a.due.localeCompare(b.due)||(rank[a.priority]??3)-(rank[b.priority]??3)),overdue=data.tasks.filter(t=>t.status!=='done'&&t.due&&t.due<today).length;
 const moneyText=a?.change==null?'Insufficient logs':(a.change>0?'+':a.change<0?'−':'')+money(Math.abs(a.change));
 return `<section class="card card-pad reset602" id="reset602" data-day602="${today}"><div class="flex-between"><div><span class="eyebrow">PERSONAL WEEKLY RESET</span><h3>Start with intention</h3></div><button class="btn btn-primary btn-small" data-reset-edit602>${r?'Edit plan':'Plan week'}</button></div>
 <div class="reset-range602" role="group" aria-label="Planning week">${[[-1,'Last week'],[0,'This week'],[1,'Next week']].map(([n,l])=>`<button class="btn" data-reset-offset602="${n}" aria-pressed="${resetOffset602===n}">${l}</button>`).join('')}</div><p class="small muted">Plan: ${esc(shortDate(week))} – ${esc(shortDate(end))}</p>
 <h4>Review the prior week</h4><p class="small muted">${esc(shortDate(prior))} – ${esc(shortDate(priorEnd))}${complete?' · Completed week':' · Still in progress'}</p>
 ${a?`<div class="reset-facts602">${[['Habits',a.rate===null?'No schedule':a.rate+'%',a.done+'/'+a.due+' check-offs'],['Tasks completed',a.completed,'Dated tasks'],['VA focus',goalDuration569(a.va),'Timer records'],['Health focus',goalDuration569(a.health),'Timer records'],['Balance change',moneyText,a.balances+'/7 days logged'],['Evening reflection',a.evening+'/7','Days recorded']].map(([l,v,n])=>`<div><small>${l}</small><strong>${v}</strong><small>${n}</small></div>`).join('')}</div>${a.estimated?'<p class="small muted">Some older habit schedules are estimated.</p>':''}<p class="small muted">Balance change is not income. Focus totals count confirmed sessions only.</p>`:'<p class="small muted">Full prior-week evidence will be available after that week ends. You can still draft your next plan.</p>'}
 ${previous?.priority?`<div class="reset-prior602"><small>Prior week’s main priority</small><p>${esc(previous.priority)}</p></div>`:''}
 <h4>Your plan</h4>${r?`<div class="reset-plan602">${resetFields602.filter(([k])=>r[k]).map(([k,l])=>`<div><small>${l}</small><p>${esc(r[k])}</p></div>`).join('')}</div>`:'<p class="small muted">No plan saved. Choose a realistic priority and leave other commitments blank if needed.</p>'}
 <div class="reset-work602"><h4>Checklist for this plan week</h4><p class="small muted">${tasks.length} scheduled open tasks · ${overdue} overdue overall</p>${tasks.slice(0,4).map(t=>`<div class="flex-between"><span>${esc(t.title)}</span><small>${esc(shortDate(t.due))}</small></div>`).join('')}${tasks.length>4?'<p class="small muted">More tasks are available in the checklist.</p>':''}<div class="life-actions581"><button class="btn btn-small" data-act="nav" data-page="tasks">Checklist</button><button class="btn btn-small" data-act="nav" data-page="finance">Balances</button><button class="btn btn-small" data-act="nav" data-page="life">Life Review</button></div></div>
 <details><summary>Saved weekly plans (${records.length})</summary>${records.slice(0,12).map(x=>`<div class="reset-history602"><b>${esc(shortDate(x.week))} – ${esc(shortDate(shiftDays(x.week,6)))}</b><p>${esc(x.priority||x.win||resetFields602.map(([k])=>x[k]).find(Boolean)||'')}</p></div>`).join('')||'<p class="small muted">Nothing saved yet.</p>'}</details><p class="small muted">Plans are private notes, not automatic tasks, budgets or performance ratings. Up to 104 weekly plans are retained.</p></section>`
}
function editReset602(){
 const base=week582(),week=shiftDays(base,resetOffset602*7),existing=resetRecords602().find(x=>x.week===week),d=document.createElement('dialog');d.className='va-modal life-dialog581 reset-editor602';d.setAttribute('aria-label','Weekly reset plan');
 d.innerHTML=`<form><h2>Weekly reset</h2><p class="small muted">Plan for ${esc(shortDate(week))} – ${esc(shortDate(shiftDays(week,6)))}. Fill in only what matters.</p>${resetFields602.map(([k,l])=>`<label>${l}<textarea class="field" name="${k}" maxlength="500" rows="2">${esc(existing?.[k]||'')}</textarea></label>`).join('')}<p role="status" class="small muted"></p><div class="bar549"><button type="button" class="btn" data-reset-cancel602>Cancel</button><button type="submit" class="btn btn-primary">Save weekly plan</button></div></form>`;
 d.querySelector('[data-reset-cancel602]').onclick=()=>d.close();d.querySelector('form').onsubmit=e=>{e.preventDefault();const status=d.querySelector('[role=status]');if(base!==week582()){status.textContent='A new week started. Reopen the plan.';return}const fd=new FormData(e.target),fields=Object.fromEntries(resetFields602.map(([k])=>[k,String(fd.get(k)||'').trim().slice(0,500)]));if(!Object.values(fields).some(Boolean)){status.textContent='Write at least one reflection or commitment.';return}const old=data.settings.weeklyReset602;data.settings.weeklyReset602=[{week,...fields,updatedAt:new Date().toISOString()},...resetRecords602().filter(x=>x.week!==week)].sort((a,b)=>b.week.localeCompare(a.week)).slice(0,104);if(!save()){if(old===undefined)delete data.settings.weeklyReset602;else data.settings.weeklyReset602=old;status.textContent='Save failed. Previous plan retained.';return}d.close();render();notify('Weekly plan saved.')};d.onclose=()=>d.remove();document.body.append(d);d.showModal()
}
function resetHome602(){const week=week582(),r=resetRecords602().find(x=>x.week===week);return `<div class="reset-home602"><span class="eyebrow">THIS WEEK'S DIRECTION</span><p>${r?esc(r.priority||resetFields602.filter(([k])=>!['win','lesson'].includes(k)).map(([k])=>r[k]).find(Boolean)||'Reflection saved. Set a next priority when ready.'):'Choose a realistic weekly priority.'}</p><button class="btn btn-small" data-reset-open602>${r?'Review weekly plan':'Weekly reset'}</button></div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-reset-offset602],[data-reset-edit602],[data-reset-open602]');if(!b)return;if(b.hasAttribute('data-reset-edit602'))return editReset602();if(b.hasAttribute('data-reset-open602')){resetOffset602=0;setPage('weekly');document.querySelector('#reset602')?.scrollIntoView({block:'start',behavior:'instant'});return}const n=Number(b.dataset.resetOffset602);if(![-1,0,1].includes(n))return;resetOffset602=n;const el=document.querySelector('#reset602');if(el)el.outerHTML=resetPanel602();document.querySelector('[data-reset-offset602="'+n+'"]')?.focus({preventScroll:true})});

const monthFields603=[['win','Biggest win'],['lesson','Lesson learned'],['adjust','What to change'],['priority','Main priority next month'],['va','VA work direction'],['health','Health & recovery'],['money','Financial direction']];
let reviewMonth603='';
function monthRecords603(){const raw=data.settings.monthReview603;if(!Array.isArray(raw))return [];const seen=new Set(),now=localDate().slice(0,7);return raw.filter(x=>x&&typeof x.month==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(x.month)&&x.month<=now&&!seen.has(x.month)&&seen.add(x.month)).map(x=>({month:x.month,...Object.fromEntries(monthFields603.map(([k])=>[k,typeof x[k]==='string'?x[k].trim().slice(0,500):''])),updatedAt:x.updatedAt})).filter(x=>monthFields603.some(([k])=>x[k])).sort((a,b)=>b.month.localeCompare(a.month)).slice(0,36)}
function monthLabel603(m){return parseDate(m+'-01').toLocaleDateString('en-PH',{month:'long',year:'numeric'})}
function monthRange603(m,limit=31){const start=m+'-01',last=shiftDays(monthShift583(m,1)+'-01',-1),days=Math.min(Number(last.slice(8)),limit),end=shiftDays(start,days-1);return {start,end,days,a:days?transformationPeriod588(start,end,days):null}}
function monthPanel603(){
 const today=localDate(),current=today.slice(0,7),m=reviewMonth603||current,previous=monthShift583(m,-1),records=monthRecords603(),r=records.find(x=>x.month===m),live=m===current,days=live?Number(today.slice(8))-1:31,range=monthRange603(m,days),priorFull=monthRange603(previous,31),prior=monthRange603(previous,live?Math.min(days,priorFull.days):31),a=range.a,b=prior.a;
 const diff=(x,y,suffix='')=>x==null||y==null?'No comparison':(x-y>0?'+':'')+(x-y)+suffix,bal=x=>x?.change==null?'Insufficient logs':(x.change>0?'+':x.change<0?'−':'')+money(Math.abs(x.change));
 const rows=a?[['Habit consistency',a.rate===null?'No schedule':a.rate+'%',b?.rate==null?'No schedule':b.rate+'%',diff(a.rate,b?.rate,' pp'),a.done+'/'+a.due+' scheduled check-offs'],['Tasks completed',a.completed,b?.completed??'—',diff(a.completed,b?.completed),'Dated completions'],['VA focus',goalDuration569(a.va),b?goalDuration569(b.va):'—',diff(a.va,b?.va,' min'),'Confirmed timer sessions'],['Health focus',goalDuration569(a.health),b?goalDuration569(b.health):'—',diff(a.health,b?.health,' min'),'Confirmed timer sessions'],['Evening reflection',a.evening,b?.evening??'—',diff(a.evening,b?.evening),'Days logged'],['Morning intention',a.morning,b?.morning??'—',diff(a.morning,b?.morning),'Days logged']]:[];
 const achieved=achievements596().result.filter(e=>e.date>=range.start&&e.date<=range.end),goals=achieved.filter(e=>e.type==='goal').length;
 return `<section id="month-review603" class="card card-pad month-review603" data-day603="${today}"><div class="flex-between"><div><span class="eyebrow">MONTHLY LIFE REVIEW</span><h3>Learn from the month</h3></div><button class="btn btn-primary btn-small" data-month-edit603>${r?'Edit reflection':'Write reflection'}</button></div><div class="month-nav603"><button class="btn" data-month-shift603="-1" aria-label="Previous month" ${m<=monthShift583(current,-35)?'disabled':''}>&larr;</button><strong>${esc(monthLabel603(m))}</strong><button class="btn" data-month-shift603="1" aria-label="Next month" ${m>=current?'disabled':''}>&rarr;</button><button class="btn btn-small" data-month-now603>Current</button></div>
 <p class="small muted">${live?'Month to date · completed days only (today excluded)':'Completed calendar month'}${a?' · '+range.days+' days':''}. ${live?'Compared with the previous month through the same day number, or its last day if shorter.':'Compared with the previous calendar month.'}</p>
 ${a?`<div class="month-compare603"><div class="month-row603 month-head603"><span>Metric</span><b>${esc(monthLabel603(m))}</b><b>${esc(monthLabel603(previous))} · ${prior.days}d</b></div>${rows.map(([l,v,p,d,n])=>`<div class="month-row603"><div><b>${l}</b><small>${n}</small></div><strong>${v}</strong><div><b>${p}</b><small>Change: ${d}</small></div></div>`).join('')}</div><div class="month-balance603"><span class="eyebrow">BALANCE CHANGE · NOT INCOME</span><h3>${bal(a)}</h3><p class="small muted">${a.balances}/${range.days} days logged · prior period: ${bal(b)} (${b?.balances||0}/${prior.days} logged)</p></div><p class="small muted">${goals} goals with all milestones complete · ${achieved.length-goals} dated milestones in this period. ${a.estimated||b?.estimated?'Some historical habit schedules are estimated. ':''}Counts use currently saved records and can change after edits/deletion.</p>`:'<p class="small muted">No completed days yet this month. You can still write your reflection.</p>'}
 <h4>Reflection &amp; next month</h4>${r?`<div class="reset-plan602">${monthFields603.filter(([k])=>r[k]).map(([k,l])=>`<div><small>${l}</small><p>${esc(r[k])}</p></div>`).join('')}</div>`:'<p class="small muted">No reflection saved for this month. Choose a realistic next direction.</p>'}
 <details><summary>Saved monthly reflections (${records.length})</summary>${records.slice(0,12).map(x=>`<div class="reset-history602"><b>${esc(monthLabel603(x.month))}</b><p>${esc(x.priority||x.win||monthFields603.map(([k])=>x[k]).find(Boolean)||'')}</p></div>`).join('')||'<p class="small muted">Nothing saved yet.</p>'}</details><p class="small muted">No performance grade. Missing logs are not proof of inactivity. Reflections are notes, not scheduled tasks or budgets. Up to 36 months retained.</p></section>`
}
function editMonth603(){
 const base=localDate().slice(0,7),m=reviewMonth603||base,r=monthRecords603().find(x=>x.month===m),d=document.createElement('dialog');d.className='va-modal life-dialog581 month-editor603';d.setAttribute('aria-label','Monthly reflection');d.innerHTML=`<form><h2>Monthly reflection</h2><p class="small muted">${esc(monthLabel603(m))}. Leave fields blank if not relevant.</p>${monthFields603.map(([k,l])=>`<label>${l}<textarea class="field" name="${k}" rows="2" maxlength="500">${esc(r?.[k]||'')}</textarea></label>`).join('')}<p role="status" class="small muted"></p><div class="bar549"><button class="btn" type="button" data-month-cancel603>Cancel</button><button class="btn btn-primary" type="submit">Save reflection</button></div></form>`;
 d.querySelector('[data-month-cancel603]').onclick=()=>d.close();d.querySelector('form').onsubmit=e=>{e.preventDefault();const status=d.querySelector('[role=status]');if(base!==localDate().slice(0,7)){status.textContent='A new month started. Reopen the reflection.';return}const fd=new FormData(e.target),fields=Object.fromEntries(monthFields603.map(([k])=>[k,String(fd.get(k)||'').trim().slice(0,500)]));if(!Object.values(fields).some(Boolean)){status.textContent='Write at least one reflection or priority.';return}const old=data.settings.monthReview603;data.settings.monthReview603=[{month:m,...fields,updatedAt:new Date().toISOString()},...monthRecords603().filter(x=>x.month!==m)].sort((a,b)=>b.month.localeCompare(a.month)).slice(0,36);if(!save()){if(old===undefined)delete data.settings.monthReview603;else data.settings.monthReview603=old;status.textContent='Save failed. Previous reflection retained.';return}d.close();render();notify('Monthly reflection saved.')};d.onclose=()=>d.remove();document.body.append(d);d.showModal()
}
function monthSummary603(){const current=localDate().slice(0,7),prior=monthRecords603().find(x=>x.month===monthShift583(current,-1));return `<section class="card card-pad month-summary603"><span class="eyebrow">MONTHLY DIRECTION</span><h3>Monthly life review</h3><p>${prior?.priority?'This month: '+esc(prior.priority):'Review your progress and choose a direction for the next month.'}</p><button class="btn" data-month-open603>Open monthly review</button></section>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-month-shift603],[data-month-now603],[data-month-edit603],[data-month-open603]');if(!b||b.disabled)return;if(b.hasAttribute('data-month-edit603'))return editMonth603();const current=localDate().slice(0,7);if(b.hasAttribute('data-month-open603')){reviewMonth603='';setPage('weekly');document.querySelector('#month-review603')?.scrollIntoView({block:'start',behavior:'instant'});return}if(b.hasAttribute('data-month-now603'))reviewMonth603='';else{const n=Number(b.dataset.monthShift603);if(![-1,1].includes(n))return;const next=monthShift583(reviewMonth603||current,n);if(next>current||next<monthShift583(current,-35))return;reviewMonth603=next===current?'':next}const el=document.querySelector('#month-review603');if(el)el.outerHTML=monthPanel603()});

const annualFields604=[['win','Biggest wins'],['lesson','Lessons learned'],['change','What I will change'],['priority','Main direction next year'],['career','Career direction'],['health','Health & recovery'],['finance','Financial direction'],['family','Family & faith']];
let annualYear604=0;
function annualRecords604(){const raw=data.settings.annualReview604,current=Number(localDate().slice(0,4));if(!Array.isArray(raw))return [];const seen=new Set();return raw.filter(x=>x&&Number.isInteger(x.year)&&x.year>=1900&&x.year<=current&&!seen.has(x.year)&&seen.add(x.year)).map(x=>({year:x.year,...Object.fromEntries(annualFields604.map(([k])=>[k,typeof x[k]==='string'?x[k].trim().slice(0,800):''])),updatedAt:x.updatedAt})).filter(x=>annualFields604.some(([k])=>x[k])).sort((a,b)=>b.year-a.year).slice(0,10)}
function annualFacts604(year){
 const today=localDate(),current=today.slice(0,7),months=Array.from({length:12},(_,i)=>year+'-'+String(i+1).padStart(2,'0')).map(m=>{const range=monthRange603(m,m>current?0:m===current?Number(today.slice(8))-1:31);return {month:m,...range}});
 const active=months.filter(x=>x.a),sum=k=>active.reduce((n,x)=>n+(x.a[k]||0),0),due=sum('due'),done=sum('done'),days=active.reduce((n,x)=>n+x.days,0),balanceMonths=active.filter(x=>x.a.balances>0),first=balanceMonths[0]?.a.first,last=balanceMonths.at(-1)?.a.last,balances=sum('balances'),start=year+'-01-01',end=active.at(-1)?.end||'',events=achievements596().result.filter(e=>e.date>=start&&e.date<=end),goals=events.filter(e=>e.type==='goal').length;
 return {months,days,due,done,rate:due?Math.round(done/due*100):null,va:sum('va'),health:sum('health'),tasks:sum('completed'),morning:sum('morning'),evening:sum('evening'),balances,first,last,change:balances>=2&&first&&last?last.total-first.total:null,goals,steps:events.length-goals,estimated:active.some(x=>x.a.estimated)}
}
function annualPanel604(){
 const today=localDate(),current=Number(today.slice(0,4)),year=annualYear604||current,f=annualFacts604(year),r=annualRecords604().find(x=>x.year===year),fmt=x=>x==null?'No schedule':x+'%',moneyChange=x=>x==null?'Insufficient logs':(x>0?'+':x<0?'−':'')+money(Math.abs(x)),metric=(l,v,n)=>`<div><small>${l}</small><strong>${v}</strong><small>${n}</small></div>`;
 return `<section id="annual604" class="card card-pad annual604" data-day604="${today}"><div class="flex-between"><div><span class="eyebrow">ANNUAL LIFE DASHBOARD</span><h3>A year of becoming</h3></div><button class="btn btn-primary btn-small" data-annual-edit604>${r?'Edit reflection':'Reflect on year'}</button></div><div class="month-nav603"><button class="btn" data-annual-shift604="-1" aria-label="Previous year" ${year<=current-9?'disabled':''}>&larr;</button><strong>${year}</strong><button class="btn" data-annual-shift604="1" aria-label="Next year" ${year>=current?'disabled':''}>&rarr;</button><button class="btn btn-small" data-annual-now604>Current</button></div><p class="small muted">${year===current?'Year to date · completed days only, today excluded':'Completed calendar year'} · ${f.days} days. Derived from currently retained records.</p>
 <div class="reset-facts602">${metric('Habit consistency',fmt(f.rate),f.done+'/'+f.due+' scheduled check-offs')}${metric('Tasks completed',f.tasks,'Dated completions')}${metric('VA focus',goalDuration569(f.va),'Confirmed timer sessions')}${metric('Health focus',goalDuration569(f.health),'Confirmed timer sessions')}${metric('Dream goals',f.goals,'All milestones completed')}${metric('Milestones',f.steps,'Dated completions')}${metric('Morning intention',f.morning+'/'+f.days,'Days recorded')}${metric('Evening reflection',f.evening+'/'+f.days,'Days recorded')}</div>
 <div class="month-balance603"><span class="eyebrow">BALANCE CHANGE · NOT INCOME</span><h3>${moneyChange(f.change)}</h3><p class="small muted">${f.balances}/${f.days} days logged. ${f.change!==null?'First to last saved balance: '+esc(shortDate(f.first.date))+' – '+esc(shortDate(f.last.date)):'At least two dated balances required.'}</p></div>
 <h4>Month-by-month progress</h4><div class="annual-months604">${f.months.map(x=>{const a=x.a;return `<article class="annual-month604"><div class="flex-between"><b>${esc(parseDate(x.start).toLocaleDateString('en-PH',{month:'short'}))}</b><small>${a?x.days+' days':x.month>today.slice(0,7)?'Upcoming':'No completed days'}</small></div>${a?`<div class="flex-between"><span>Habits</span><strong>${fmt(a.rate)}</strong></div>${a.rate!==null?`<progress max="100" value="${a.rate}" aria-label="Habit consistency"></progress>`:''}<p class="small muted">${a.completed} tasks · ${goalDuration569(a.va)} VA · ${goalDuration569(a.health)} health</p><small>${a.balances}/${x.days} balance days logged</small>`:'<p class="small muted">Not included in totals.</p>'}</article>`}).join('')}</div>
 <h4>Yearly reflection &amp; next direction</h4>${r?`<div class="reset-plan602">${annualFields604.filter(([k])=>r[k]).map(([k,l])=>`<div><small>${l}</small><p>${esc(r[k])}</p></div>`).join('')}</div>`:'<p class="small muted">No yearly reflection saved. Choose what matters most for the coming year.</p>'}
 <p class="small muted">Habit rate is weighted by scheduled check-offs, not an average of monthly percentages. ${f.estimated?'Some older habit schedules are estimated. ':''}History is limited by retained records (1,000 focus sessions and 180 entries each for morning and evening reflections). Edits, deleted records and unlogged days affect totals. No performance grade. Up to 10 yearly reflections retained.</p></section>`
}
function editAnnual604(){
 const base=Number(localDate().slice(0,4)),year=annualYear604||base,r=annualRecords604().find(x=>x.year===year),d=document.createElement('dialog');d.className='va-modal life-dialog581 annual-editor604';d.setAttribute('aria-label','Yearly reflection');d.innerHTML=`<form><h2>Yearly reflection</h2><p class="small muted">${year}. Reflect on what matters to you.</p>${annualFields604.map(([k,l])=>`<label>${l}<textarea class="field" name="${k}" rows="2" maxlength="800">${esc(r?.[k]||'')}</textarea></label>`).join('')}<p role="status" class="small muted"></p><div class="bar549"><button type="button" class="btn" data-annual-cancel604>Cancel</button><button type="submit" class="btn btn-primary">Save reflection</button></div></form>`;
 d.querySelector('[data-annual-cancel604]').onclick=()=>d.close();d.querySelector('form').onsubmit=e=>{e.preventDefault();const status=d.querySelector('[role=status]');if(base!==Number(localDate().slice(0,4))){status.textContent='A new year started. Reopen the reflection.';return}const fd=new FormData(e.target),fields=Object.fromEntries(annualFields604.map(([k])=>[k,String(fd.get(k)||'').trim().slice(0,800)]));if(!Object.values(fields).some(Boolean)){status.textContent='Write at least one reflection or direction.';return}const old=data.settings.annualReview604;data.settings.annualReview604=[{year,...fields,updatedAt:new Date().toISOString()},...annualRecords604().filter(x=>x.year!==year)].sort((a,b)=>b.year-a.year).slice(0,10);if(!save()){if(old===undefined)delete data.settings.annualReview604;else data.settings.annualReview604=old;status.textContent='Save failed. Previous reflection retained.';return}d.close();render();notify('Yearly reflection saved.')};d.onclose=()=>d.remove();document.body.append(d);d.showModal()
}
function annualSummary604(){const current=Number(localDate().slice(0,4)),r=annualRecords604().find(x=>x.year===current-1);return `<section class="card card-pad annual-summary604"><span class="eyebrow">LONG-TERM DIRECTION</span><h3>Annual life dashboard</h3><p>${r?.priority?'This year: '+esc(r.priority):'See your progress month by month and reflect on the year.'}</p><button class="btn" data-annual-open604>Open annual dashboard</button></section>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-annual-shift604],[data-annual-now604],[data-annual-edit604],[data-annual-open604]');if(!b||b.disabled)return;if(b.hasAttribute('data-annual-edit604'))return editAnnual604();const current=Number(localDate().slice(0,4));if(b.hasAttribute('data-annual-open604')){annualYear604=0;setPage('weekly');document.querySelector('#annual604')?.scrollIntoView({block:'start',behavior:'instant'});return}if(b.hasAttribute('data-annual-now604'))annualYear604=0;else{const n=Number(b.dataset.annualShift604);if(![-1,1].includes(n))return;const next=(annualYear604||current)+n;if(next>current||next<current-9)return;annualYear604=next===current?0:next}const el=document.querySelector('#annual604');if(el)el.outerHTML=annualPanel604()});

let open621=false;
document.addEventListener('toggle',e=>{if(e.target.isConnected&&e.target.matches('.review621'))open621=e.target.open},true);
function review621(){
 const today=localDate(),start=shiftDays(today,-6),prior=shiftDays(start,-7);
 const rows=cats556.map(([key,label])=>{
 let n=0,prev=0,late=0;
 const days=new Set();
 for(const t of data.tasks){
 if((t.project||'personal')!==key)continue;
 if(t.status!=='done'){if(t.due&&t.due<today)late++;continue}
 if(!t.completedAt)continue;
 const dt=new Date(t.completedAt);if(isNaN(dt))continue;
 const day=localDate(dt);
 if(day>today||day<prior)continue;
 if(day<start){prev++;continue}
 days.add(day);n++;
 }
 return '<div class="row621"><strong>'+esc(label)+'</strong><b>'+n+' done</b><small>'+days.size+' active '+(days.size===1?'day':'days')+' &middot; '+prev+' done prior week</small>'+(late?'<span>'+late+' overdue now</span>':'')+'</div>'
 }).join('');
 return '<details class="review621" '+(open621?'open':'')+'><summary>Weekly Review &middot; Last 7 days</summary><p>'+esc(shortDate(start))+' &ndash; '+esc(shortDate(today))+' &middot; All lists</p>'+rows+'<p>Active days count days with a completed task. Compare with '+esc(shortDate(prior))+' &ndash; '+esc(shortDate(shiftDays(start,-1)))+'. Overdue includes all open tasks due before today.</p></details>'
}
function weeklyPage(){
 const w=weeklySummary(),max=Math.max(1,...w.days.map(d=>d.checkins));
 const bars=w.days.map(d=>'<div class="weekly-day"><div class="weekly-bar-track"><div class="weekly-bar" style="height:'+(d.checkins?Math.max(8,d.checkins/max*100):0)+'%"></div></div><span>'+esc(parseDate(d.date).toLocaleDateString("en-PH",{weekday:"short"}))+'</span><strong>'+d.checkins+'</strong></div>').join("");
 const rows=w.days.slice().reverse().map(d=>'<tr><td>'+esc(shortDate(d.date))+'</td><td>'+d.checkins+'</td><td>'+d.done+'</td><td class="'+(d.net<0?"money-negative":"money-positive")+'">'+money(d.net)+'</td></tr>').join("");
 return resetPanel602()+monthPanel603()+annualPanel604()+transformReport588()+timeline589()+achievementPanel596()+auditPanel582()+productivity560()+review621()+goalsPanel569()+nextActions561()+balanceReport551(true)+financeGroup('score','Optional Grab scorecard (logged transactions)',weekScore548())+'<div class="welcome"><div><h2>Last 7 days</h2><p>Routine and task activity. Grab figures use separate transaction logs.</p></div><button class="btn" data-act="nav" data-page="dashboard">Back to dashboard</button></div><p class="small muted">'+esc(shortDate(w.start))+" – "+esc(shortDate(w.end))+'</p>'
 +'<div class="stats-grid weekly-metrics" id="weekly-metrics">'+stat("◎",w.routines,"Routine check-offs")+stat("☑",w.tasks,"Tasks completed")+stat("₱",money(w.net),"Recorded Grab net",w.net<0?"red":"green")+stat("◷",w.days.filter(d=>d.checkins>0).length+"/7","Days with check-offs")+'</div>'
 +'<div class="weekly-columns"><section class="card card-pad" id="weekly-chart"><div class="card-head"><h3>Routine activity</h3></div><div class="weekly-bars" aria-label="Routine check-offs by day">'+bars+'</div><p class="small muted">Saved check-offs per day, not a completion percentage.</p></section><section class="card card-pad"><div class="card-head"><h3>Grab transaction logs</h3></div><div class="weekly-money"><div><span>Gross logged</span><strong>'+money(w.gross)+'</strong></div><div><span>Logged operating costs</span><strong>'+money(w.costs)+'</strong></div><div><span>Net recorded</span><strong>'+money(w.net)+'</strong></div></div><button class="btn btn-small" data-act="nav" data-page="finance">Finances →</button></section></div>'
 +'<section class="card card-pad weekly-detail"><h3>Daily breakdown</h3><div class="weekly-table-wrap"><table><thead><tr><th>Date</th><th>Routine checks</th><th>Tasks done</th><th>Grab net</th></tr></thead><tbody>'+rows+'</tbody></table></div></section>'
 +'<p class="note">Read-only summary of locally recorded data. Older tasks without a completion timestamp are excluded. Editing or deleting routines can affect historic counts. Grab net is not a bank balance. No cloud sync or push reminders.</p>';
}
function taskProgress(){const today=localDate();const todayTasks=data.tasks.filter(t=>t.due===today);const done=todayTasks.filter(t=>t.status==='done').length;return {done,total:todayTasks.length,pct:todayTasks.length?Math.round(done*100/todayTasks.length):0}}
function projectProgress(){const all=data.projectItems.length,done=data.projectItems.filter(p=>p.status==='done').length;return {all,done,pct:all?Math.round(done/all*100):0}}
function cleanText(s){return esc(s).replace(/\n/g,'<br>')}
function setPage(p){if(!NAV.some(([key])=>key===p))return;page=p;location.hash=p;render();window.scrollTo({top:0,behavior:'instant'});}
function mainSections(){
 return [['dashboard','Home'],['tasks','Planner','focus','calendar'],['habits','Habits'],['finance','Finance','savings','insights'],['weekly','Weekly Review'],['journal','Personal','life','bible','ideas','motivation'],['settings','Settings']]
}
function sectionOf(key){return mainSections().find(([id,label,...others])=>id===key||others.includes(key))||[key,key]}
function sectionLinks(inPlanner=false){if(page==="tasks"&&!inPlanner)return "";
 const [id,label,...others]=sectionOf(page);
 if(!others.length)return '';
 return `<nav class="section-tabs" aria-label="${label}">${[id,...others].map(key=>`<button data-act="nav" data-page="${key}" ${page===key?'aria-current="page"':''}>${NAV.find(x=>x[0]===key)[2]}</button>`).join('')}${id==='tasks'?'<button data-plan>Daily plan</button>':''}</nav>`
}
function renderNav(){
 const current=sectionOf(page)[0];
 const buttons=(list,desktop)=>list.map(([key,label])=>{
 const active=key==='more'?['journal','settings','weekly'].includes(current):current===key;
 const icon=navIcon572(key);
 return `<button type="button" class="${desktop?'nav-link':'mobile-nav-item'} ${active?'active':''}" data-act="${key==='more'?'more':'nav'}" ${key==='more'?'':`data-page="${key}"`} ${active?'aria-current="page"':''}><span class="nav-icon" aria-hidden="true">${icon}</span><span>${label}</span></button>`
 }).join('');
 $('#side-nav').innerHTML=buttons(mainSections(),true);$('#more-button').innerHTML=navIcon572('more');$('#more-button').setAttribute('aria-label','More sections');
 $('#bottom-nav').innerHTML=buttons([['dashboard','Home'],['tasks','Planner'],['habits','Habits'],['finance','Money'],['more','More']],false)
}
function navIcon572(key){
 const paths={life:'<path d="M12 21 3 12a5 5 0 0 1 9-6 5 5 0 0 1 9 6Z"/><path d="M6 12h3l2-3 2 6 2-3h3"/>',bible:'<rect x="5" y="3" width="15" height="18" rx="2"/><path d="M5 17h15M12 6v8m-3-5h6"/>',habits:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',"dashboard":"<path d=\"m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z\"/>","tasks":"<rect x=\"5\" y=\"3\" width=\"14\" height=\"18\" rx=\"3\"/><path d=\"m8 9 1.5 1.5L12 8m2 2h2m-8 6 1.5 1.5L12 15m2 2h2\"/>","finance":"<rect x=\"3\" y=\"5\" width=\"18\" height=\"15\" rx=\"3\"/><path d=\"M3 9h18m-6 4h6v4h-6a2 2 0 0 1 0-4Z\"/>","weekly":"<path d=\"M4 20h16M6 16v-5m6 5V5m6 11V8\"/>","more":"<circle cx=\"5\" cy=\"12\" r=\"1.4\" fill=\"currentColor\"/><circle cx=\"12\" cy=\"12\" r=\"1.4\" fill=\"currentColor\"/><circle cx=\"19\" cy=\"12\" r=\"1.4\" fill=\"currentColor\"/>","focus":"<circle cx=\"12\" cy=\"12\" r=\"8\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M12 2v2m0 16v2M2 12h2m16 0h2\"/>","calendar":"<rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"3\"/><path d=\"M7 3v4m10-4v4M3 10h18m-13 4h3m2 0h3m-8 3h3\"/>","journal":"<path d=\"M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2zm0 15h14M9 7h6m-6 4h6\"/>","ideas":"<path d=\"M9 18h6m-5 3h4M8 15c0-3-3-3-3-7a7 7 0 0 1 14 0c0 4-3 4-3 7\"/>","motivation":"<path d=\"m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-3-5.5 3 1-6.2L3 9.6l6.2-.9Z\"/>","settings":"<circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M10 3h4l.7 3 2 .9 2.7-1.5 2 3.4-2 2.4v2l2 2.4-2 3.4-2.7-1.5-2 .9-.7 3h-4l-.7-3-2-.9-2.7 1.5-2-3.4 2-2.4v-2l-2-2.4 2-3.4 2.7 1.5 2-.9z\"/>","savings":"<path d=\"M4 11a8 8 0 0 1 15-3l2 1v5h-3l-1 4h-3v-2H9v2H6l-1-5H3v-2Z\"/><path d=\"M9 7h5m3 3h.01\"/>","insights":"<path d=\"m4 17 5-6 4 3 7-9m-5 0h5v5M4 21h16\"/>"};
 return '<svg class="nav-svg572" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+(paths[key]||paths.more)+'</svg>'
}
function moreMenu(){
 const groups=[['Plan & review',['focus','calendar','weekly','insights']],['Personal',['journal','ideas','motivation','bible']],['Tools',['life','savings','settings']]];
 modal('More',`<div class="menu572 menu644">${groups.map(([title,keys])=>`<section><h3>${title}</h3><div>${keys.map(key=>{const name=key==='motivation'?'Vision Board':NAV.find(x=>x[0]===key)[2];return `<button type="button" class="menu-row572" data-act="nav" data-page="${key}" ${page===key?'aria-current="page"':''}>${navIcon572(key)}<span>${esc(name)}</span><span aria-hidden="true" class="chevron572">&#8250;</span></button>`}).join('')}</div></section>`).join('')}</div>`)
}

let photo637='',next637=0,timer637;
function move639(direction){
 const pics=visibleSlides585(),i=pics.findIndex(x=>x.id===photo637);
 if(pics.length<2||i<0)return;
 photo637=pics[(i+direction+pics.length)%pics.length].id;
 next637=Date.now()+60000;landscape637()
}
let drag639=null,block639=false;
document.addEventListener('pointerdown',e=>{
 block639=false;drag639=null;
 const frame=e.target.closest('#land637 .frame637');
 if(!frame||!e.isPrimary||e.button!==0)return;
 drag639={id:e.pointerId,x:e.clientX,y:e.clientY,frame,start:performance.now()};
 if(e.pointerType==='mouse')frame.setPointerCapture(e.pointerId)
});
document.addEventListener('pointercancel',()=>{drag639=null});
document.addEventListener('pointerup',e=>{
 const g=drag639;if(!g||e.pointerId!==g.id)return;
 drag639=null;
 const dx=e.clientX-g.x,dy=e.clientY-g.y;
 block639=Math.abs(dx)>12||Math.abs(dy)>12;
 if(!block639&&e.pointerType==='touch'&&performance.now()-g.start<550&&g.frame.isConnected){block639=true;g.frame.click();return}
 if(Math.abs(dx)>=48&&Math.abs(dx)>1.6*Math.abs(dy))move639(dx<0?1:-1)
});
window.addEventListener('click',e=>{
 if(block639&&e.detail&&e.target.closest('#land637 .frame637')){
 block639=false;e.preventDefault();e.stopImmediatePropagation()
 }
},true);
document.addEventListener('keydown',e=>{
 if(!e.target.closest('#land637 .frame637')||!['ArrowLeft','ArrowRight'].includes(e.key))return;
 e.preventDefault();move639(e.key==='ArrowRight'?1:-1)
});
function landscape637(){
 const host=document.getElementById('land637');if(!host)return;
 clearTimeout(timer637);
 const pics=visibleSlides585(),now=Date.now();
 if(!pics.length){
 photo637='';next637=0;host.hidden=page==='motivation';
 host.innerHTML='<button class="empty637" data-act="nav" data-page="motivation">'+(data.motivations.length?'Choose a Vision Board photo':'+ Add a landscape photo')+'</button>';return
 }
 let i=pics.findIndex(x=>x.id===photo637);
 if(i<0){i=0;next637=now+60000}
 if(now>=next637){const n=1+Math.floor((now-next637)/60000);i=(i+n)%pics.length;next637+=n*60000}
 const pic=pics[i];photo637=pic.id;host.hidden=false;
 let img=host.querySelector('img');
 if(!img){
 host.innerHTML='<button type="button" class="frame637" data-act="nav" data-page="motivation" aria-label="Open Vision Board"><img draggable="false" alt="" decoding="async"></button>';
 img=host.querySelector('img')
 }
 if(img.getAttribute('src')!==pic.image)img.src=pic.image;
 const frame=img.parentElement;
 if(page==='motivation'){frame.removeAttribute('data-act');frame.dataset.slideEdit585=pic.id;frame.setAttribute('aria-label','Edit current banner photo')}
 else{delete frame.dataset.slideEdit585;frame.dataset.act='nav';frame.setAttribute('aria-label','Open Vision Board')}
 img.style.objectPosition=position638(pic);img.alt=pic.slideTitle585||pic.caption||'Vision Board photo';
 if(pics.length>1&&!document.hidden)timer637=setTimeout(landscape637,Math.max(1,next637-Date.now()))
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(timer637);else if(document.getElementById('land637')?.childElementCount)landscape637()});
function render(){stopGlobe591();landscape637();applyAppearance573();renderNav();$('#page-title').textContent=NAV.find(x=>x[0]===page)[2];$('#today-date').textContent=longDate(localDate());$('#page').innerHTML=sectionLinks()+({dashboard:dashboardPage,focus:focusPage,tasks:tasksPage,habits:habitsPage640,finance:financePage,insights:insightsPage,weekly:weeklyPage,savings:savingsPage,ideas:ideasPage,velora:veloraPage,calendar:calendarPage,journal:journalPage,life:lifePage581,bible:biblePage586,motivation:motivationPage,settings:settingsPage})[page]();if(page==="finance")resume648();renderSaveStatus();syncTimer575();if(page==="motivation")bindGlobe590();if(page==="settings")inspectHealth577();}
const stat=(icon,value,label,tone='')=>`<article class="card stat ${tone}"><div class="stat-icon">${icon}</div><div class="value">${value}</div><div class="label">${label}</div></article>`;
const empty=(icon,msg)=>`<div class="empty"><span class="empty-emoji">${icon}</span>${msg}</div>`;
function taskRow(t){const link=dreamLink595(t);return `<div class="row-item"><input aria-label="Complete ${esc(t.title)}" class="check" type="checkbox" data-act="toggle-task" data-id="${esc(t.id)}" ${t.status==='done'?'checked':''}><div class="main-info"><div class="item-title ${t.status==='done'?'completed':''}">${esc(t.title)}</div><div class="item-sub">${link?`<span class="task-dream595">Dream: ${esc(link.g.title)}</span>`:''}${esc(catLabel556(t.project))} ${t.repeat&&t.repeat!=='none'?' • ↻ '+esc(t.repeat):''}${t.notes?' • '+esc(t.notes.slice(0,66)):''}</div></div><div class="item-actions">${t.status==='done'?'<span class="pill done">Done</span>':dueTag(t.due)}${t.status!=='done'&&t.priority==='high'?'<span class="pill high">High</span>':''}${quickDate562(t)}<button class="btn btn-small" data-act="edit-task" data-id="${esc(t.id)}" aria-label="Edit task">✎</button></div></div>`}
function billRow(b,compact=false){const due=billNextDate(b);return `<div class="row-item"><div class="stat-icon" style="font-size:20px;flex-shrink:0">▣</div><div class="main-info"><div class="item-title">${esc(b.name)}</div><div class="item-sub">${esc(b.cycle==='monthly'?'Monthly':b.cycle==='weekly'?'Every week':`Every ${b.intervalDays} days`)} • ${money(b.amount)} • Due ${esc(shortDate(due))}</div></div><div class="item-actions">${dueTag(due)}${compact?'':`<button class="btn btn-small btn-primary" data-act="pay-bill" data-id="${esc(b.id)}">Pay</button><button class="btn btn-small" data-act="edit-bill" data-id="${esc(b.id)}">✎</button>`}</div></div>`}
document.addEventListener('click',e=>{
 if(e.target.closest('[data-late643],.meters643 [data-page="tasks"]')){
 taskFilter=e.target.closest('[data-late643]')?'overdue':'today';active612='';filter556='';query610='';focus616=false;
 if(taskFilter==='overdue')setPage('tasks')
 }
},true);
function dashboard570(){
 const s=focusState565(),g=goalState569(),r=routineToday(),t=taskProgress(),done=s.priorities.filter(x=>x.status==='done').length,active=g.rows.filter(x=>x.target>0),met=active.filter(x=>x.done>=x.target).length;
 const todayMinutes=focusHistory568().filter(x=>x.date===s.day).reduce((n,x)=>n+x.minutes,0);
 const overdue=s.due.filter(x=>x.due<s.day).length;
 const pins=new Set(s.priorities.map(x=>x.id)),today=data.tasks.filter(x=>x.due===s.day||x.my610===s.day||pins.has(x.id)),checked=today.filter(x=>x.status==='done').length;
 const tile=(label,n,total,key)=>'<button type="button" data-act="nav" data-page="'+key+'"><span>'+label+'</span><strong>'+n+'<small> / '+total+'</small></strong><progress aria-label="'+label+'" max="'+(total||1)+'" value="'+n+'"></progress></button>';
 return `<section class="card overview570" id="overview570" data-day570="${s.day}"><div class="head643"><span class="eyebrow">TODAY &middot; ${esc(shortDate(s.day))}</span>${overdue?'<button class="btn btn-small" data-late643>'+overdue+' overdue</button>':''}</div>
 <div class="meters643">${tile('My Day',checked,today.length,'tasks')}${tile('Habits',r.done,r.list.length,'habits')}<button type="button" data-act="nav" data-page="focus"><span>Focus</span><strong>${goalDuration569(todayMinutes)}</strong><small>Open timer &#8599;</small></button></div>
 <details class="week643"><summary>Next task &amp; weekly goals</summary>
 <div class="overview-grid570"><div class="next570"><span class="eyebrow">NEXT FOCUS</span><h4>${s.main?esc(s.main.title):'No immediate task'}</h4><p class="small muted">${s.main?esc(catLabel556(s.main.project)):'Choose a task when ready.'}</p><button class="btn btn-primary" data-act="nav" data-page="focus">Open focus mode</button></div>
 <div class="week570"><div class="flex-between"><span class="eyebrow">WEEKLY GOALS</span><small>${active.length?met+'/'+active.length+' reached':'Optional'}</small></div>${g.rows.map(x=>`<div class="goal-mini570" data-mini570="${x.key}"><div><span>${esc(x.label)}</span><b>${goalDuration569(x.done)}${x.target?' / '+goalDuration569(x.target):''}</b></div>${x.target?`<progress max="${x.target}" value="${Math.min(x.done,x.target)}" aria-label="${esc(x.label)} goal progress"></progress>`:'<small>No target set</small>'}</div>`).join('')}<button class="btn btn-small" data-act="nav" data-page="weekly">Weekly review</button></div></div>
 <p class="small muted">Focus totals use confirmed timer sessions, not verified work hours. Goals follow Monday to Sunday.</p></details></section>`
}

function goalMinutes569(){
 const raw=data.settings.goals569||{};
 return Object.fromEntries(cats556.map(([k])=>[k,Number.isInteger(raw[k])&&raw[k]>=0&&raw[k]<=10080?raw[k]:0]))
}
function goalDuration569(n){return n>=60?Math.floor(n/60)+'h'+(n%60?' '+n%60+'m':''):n+'m'}
function goalState569(){
 const today=localDate(),start=shiftDays(today,-((parseDate(today).getDay()+6)%7)),end=shiftDays(start,6),goals=goalMinutes569(),seen=new Set();
 const sessions=focusHistory568().filter(x=>{if(x.date<start||x.date>today||seen.has(x.id))return false;seen.add(x.id);return true});
 return {today,start,end,rows:cats556.map(([key,label])=>({key,label,target:goals[key],done:sessions.filter(x=>x.category===key).reduce((sum,x)=>sum+x.minutes,0)}))}
}
function goalsPanel569(){
 const s=goalState569(),active=s.rows.filter(r=>r.target>0),met=active.filter(r=>r.done>=r.target).length;
 return `<section class="card goals569" id="goals569" data-week569="${s.start}"><div class="flex-between"><div><span class="eyebrow">MONDAY &ndash; SUNDAY / ${esc(shortDate(s.start))} &ndash; ${esc(shortDate(s.end))}</span><h3>Weekly focus goals</h3></div><button class="btn btn-small" data-edit569>${active.length?'Edit goals':'Set goals'}</button></div><p class="small muted">${active.length?met+' of '+active.length+' targets reached':'Choose your own weekly focus targets.'}</p><div class="goal-list569">${s.rows.map(r=>{const pct=r.target?Math.floor(r.done/r.target*100):0;return `<div class="goal-row569" data-category569="${r.key}"><div class="flex-between"><b>${esc(r.label)}</b><strong>${goalDuration569(r.done)}${r.target?' / '+goalDuration569(r.target):''}</strong></div>${r.target?`<progress aria-label="${esc(r.label)} weekly goal progress" max="${r.target}" value="${Math.min(r.done,r.target)}"></progress><small>${pct}% &middot; ${r.done>=r.target?'Goal reached':goalDuration569(r.target-r.done)+' remaining'}</small>`:'<small>No target set</small>'}</div>`}).join('')}</div><p class="small muted">Targets repeat each Monday; progress counts confirmed full timer sessions recorded this week only. Edit targets anytime. No tasks or sessions are changed.</p></section>`
}
function editGoals569(){
 const goals=goalMinutes569(),d=document.createElement('dialog');d.className='va-modal goal-modal569';d.setAttribute('aria-labelledby','goal-title569');
 d.innerHTML=`<form><h2 id="goal-title569">Set weekly focus goals</h2><p>Enter hours per week in 15-minute increments. Zero means no target.</p>${cats556.map(([k,label])=>`<label>${esc(label)} (hours)<input name="${k}" type="number" min="0" max="168" step="0.25" required value="${goals[k]/60}"></label>`).join('')}<p class="small muted" role="status">Choose realistic goals for your schedule.</p><div class="bar549"><button type="button" class="btn" data-cancel569>Cancel</button><button class="btn btn-primary" type="submit">Save goals</button></div></form>`;
 const f=d.querySelector('form'),status=d.querySelector('[role=status]');
 d.querySelector('[data-cancel569]').onclick=()=>d.close();
 f.onsubmit=e=>{e.preventDefault();const next={};for(const [k] of cats556){const n=f.elements[k].valueAsNumber*60;if(!Number.isInteger(n)||n<0||n>10080||n%15){status.textContent='Use valid hours in quarter-hour increments.';return}next[k]=n}
 if(Object.values(next).reduce((a,b)=>a+b,0)>10080){status.textContent='Combined goals cannot exceed 168 hours per week.';return}
 const old=data.settings.goals569;data.settings.goals569=next;if(!save()){if(old===undefined)delete data.settings.goals569;else data.settings.goals569=old;status.textContent='Could not save. No goals changed.';return}d.close();render();notify('Weekly focus goals saved.')};
 d.onclose=()=>d.remove();document.body.append(d);d.showModal()
}
document.addEventListener('click',e=>{if(e.target.closest('[data-edit569]'))editGoals569()});

function focusHistory568(){
 const raw=data.settings.focusHistory568;
 return Array.isArray(raw)?raw.filter(x=>x&&typeof x.id==='string'&&[15,25,45].includes(x.minutes)&&typeof x.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&typeof x.title==='string').slice(-1000):[]
}
function finishFocus568(v){
 if(!v||remaining566(v)>0)return;
 const t=data.tasks.find(x=>x.id===v.taskId),now=new Date(),sessionId=v.sessionId||id(),date=localDate(now);
 const history=focusHistory568(),previous=data.settings.focusHistory568,old=data.settings.timer566;
 if(!history.some(x=>x.id===sessionId))history.push({id:sessionId,taskId:v.taskId,title:String(v.taskTitle||t?.title||'Previous task').slice(0,140),category:String(v.category||t?.project||'other'),minutes:v.minutes,date,recordedAt:now.toISOString()});
 data.settings.focusHistory568=history.slice(-1000);delete data.settings.timer566;
 if(!save()){if(previous===undefined)delete data.settings.focusHistory568;else data.settings.focusHistory568=previous;data.settings.timer566=old;return}
 render();notify('Focus session recorded.')
}
let historyFilter568='';
function historyPanel568(){
 const today=localDate(),start=shiftDays(today,-6),all=focusHistory568(),week=all.filter(x=>x.date>=start&&x.date<=today),todayRows=week.filter(x=>x.date===today);
 const minutes=items=>items.reduce((sum,x)=>sum+x.minutes,0);
 const duration=n=>n>=60?Math.floor(n/60)+'h '+(n%60?n%60+'m':''):n+'m';
 const categories=[...cats556,['other','Other']];
 const category=x=>cats556.some(([k])=>k===x.category)?x.category:'other';
 const rows=all.filter(x=>!historyFilter568||category(x)===historyFilter568).slice().reverse().slice(0,10);
 return `<section class="card history568" id="history568"><div class="flex-between"><div><span class="eyebrow">FOCUS ACTIVITY</span><h3>Focus session history</h3></div><span class="pill">${week.length} sessions / 7 days</span></div>
 <div class="history-metrics568"><div><small>Today</small><strong>${duration(minutes(todayRows))}</strong></div><div><small>Last 7 days</small><strong>${duration(minutes(week))}</strong></div></div>
 <div class="category568">${categories.map(([k,label])=>{const n=minutes(week.filter(x=>category(x)===k));return `<div><span>${esc(label)}</span><b>${duration(n)}</b><progress max="${minutes(week)||1}" value="${n}" aria-label="${esc(label)} share of recorded session minutes"></progress></div>`}).join('')}</div>
 <details class="history-list568"><summary>Recent sessions (${all.length} saved)</summary><label>Category <select class="field" id="history-filter568"><option value="">All categories</option>${categories.map(x=>option(...x,historyFilter568)).join('')}</select></label><div>${rows.length?rows.map(x=>`<article><div><b>${esc(x.title)}</b><small>${esc(categories.find(([k])=>k===category(x))[1])} &middot; ${esc(shortDate(x.date))}</small></div><strong>${x.minutes} min</strong></article>`).join(''):'<p class="small muted">No recorded sessions in this view.</p>'}</div></details>
 <p class="small muted">Records only full timers you confirm with Finish session. Dates use the confirmation day. Timer time can include time away from the app; it is not verified work time. Reset sessions are excluded. Keeps the latest 1,000 records locally.</p></section>`
}
document.addEventListener('change',e=>{
 if(e.target.id!=='history-filter568')return;historyFilter568=e.target.value;
 const el=document.getElementById('history568');if(el){el.outerHTML=historyPanel568();document.querySelector('.history-list568').open=true;document.getElementById('history-filter568')?.focus()}
});

function timerState566(){
 const v=data.settings.timer566;
 if(!v||typeof v!=='object'||![15,25,45].includes(v.minutes)||typeof v.taskId!=='string'||!['running','paused'].includes(v.status))return null;
 if(v.status==='running'&&!Number.isFinite(v.endAt))return null;
 if(v.status==='paused'&&(!Number.isFinite(v.remaining)||v.remaining<0||v.remaining>v.minutes*60000))return null;
 return v
}
function remaining566(v,now=Date.now()){
 return Math.max(0,Math.min(v.minutes*60000,v.status==='running'?v.endAt-now:v.remaining))
}
function timerText566(ms){const seconds=Math.ceil(ms/1000);return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')}
function timer566(){
 const v=timerState566(),t=focusState565().main,left=v?remaining566(v):0,finished=v&&left===0;
 const task=v?data.tasks.find(x=>x.id===v.taskId):t;
 return `<section id="timer566" class="card timer566" data-state566="${finished?'finished':v?.status||'idle'}"><div class="flex-between"><div><span class="eyebrow">OPTIONAL FOCUS SESSION</span><h3>Focus timer</h3></div><span class="pill" data-timer-status566>${finished?'Session finished':v?.status==='running'?'Running':v?'Paused':'Ready'}</span></div>
 ${v?`<p class="small muted">Session task: ${esc(v.taskTitle||task?.title||'Previous task')}</p><div class="clock566" role="timer" aria-label="Time remaining" data-clock566>${timerText566(left)}</div><progress max="${v.minutes*60000}" value="${v.minutes*60000-left}" aria-label="Session elapsed" data-progress566></progress><div class="timer-actions566">${finished?'<button class="btn btn-primary" data-reset566>Finish session</button>':`<button class="btn btn-primary" data-toggle566>${v.status==='running'?'Pause':'Resume'}</button><button class="btn" data-reset566>Reset timer</button>`}</div>${t?.id!==v.taskId?'<p class="small muted">This session stays linked to its original task even if your focus changes.</p>':''}`:`<p class="small muted">${t?'Choose a session length for your current focus task.':'Choose an open focus task first.'}</p><div class="timer-actions566">${[15,25,45].map(n=>`<button class="btn" data-start566="${n}" ${t?'':'disabled'}>${n} min</button>`).join('')}</div>`}
 <p class="small muted">The timer uses real elapsed time, including while the app is closed. No background alarm or automatic task completion. Use only while safely parked.</p></section>`
}
function saveTimer566(next){
 const old=data.settings.timer566;
 if(next)data.settings.timer566=next;else delete data.settings.timer566;
 if(!save()){if(old===undefined)delete data.settings.timer566;else data.settings.timer566=old;return false}
 render();return true
}
function tick566(){
 const el=document.getElementById('timer566'),v=timerState566();if(!el||!v)return;
 const left=remaining566(v),state=left===0?'finished':v.status;
 if(el.dataset.state566!==state){el.outerHTML=timer566();return}
 const clock=el.querySelector('[data-clock566]'),progress=el.querySelector('[data-progress566]');
 if(clock)clock.textContent=timerText566(left);if(progress)progress.value=v.minutes*60000-left
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-start566],[data-toggle566],[data-reset566]');if(!b)return;
 const v=timerState566();
 if('start566'in b.dataset){const minutes=Number(b.dataset.start566),t=focusState565().main;if(v||!t||![15,25,45].includes(minutes))return;saveTimer566({minutes,taskId:t.id,sessionId:id(),taskTitle:t.title,category:t.project||'personal',status:'running',endAt:Date.now()+minutes*60000});return}
 if(!v)return;
 if('reset566'in b.dataset){if(remaining566(v)===0)return finishFocus568(v);if(!confirm('Reset this focus session?'))return;saveTimer566(null);return}
 const left=remaining566(v);if(!left){tick566();return}
 if(v.status==='running')saveTimer566({...v,status:'paused',remaining:left,endAt:null});else saveTimer566({...v,status:'running',endAt:Date.now()+left,remaining:null})
});
let timerWake575=null;
function syncTimer575(){
 if(timerWake575!==null){clearInterval(timerWake575);timerWake575=null}
 if(document.hidden||!document.getElementById('timer566'))return;
 tick566();
 const v=timerState566();
 if(v?.status==='running'&&remaining566(v)>0)timerWake575=setInterval(()=>{tick566();const current=timerState566();if(!current||current.status!=='running'||remaining566(current)===0){clearInterval(timerWake575);timerWake575=null}},1000)
}
window.addEventListener('focus',syncTimer575);document.addEventListener('visibilitychange',syncTimer575);


function focusState565(){
 const day=localDate(),open=data.tasks.filter(t=>t.status!=='done'),priorities=chosen557(),rank={high:0,medium:1,low:2};
 const sorted=[...open].sort((a,b)=>(rank[a.priority]??3)-(rank[b.priority]??3)||byDate(a.due,b.due));
 const due=sorted.filter(t=>t.due&&t.due<=day),undated=sorted.filter(t=>!t.due);
 const manual=open.find(t=>t.id===data.settings.focusTaskId);
 const main=manual||priorities.find(t=>t.status!=='done')||due[0]||undated[0]||null;
 return {day,open,priorities,sorted,due,main,manual}
}
function focusPage(){
 const s=focusState565(),t=s.main,completed=s.priorities.filter(x=>x.status==='done').length,source=s.manual?'Your selected task':s.priorities.includes(t)?'Today’s Top 3':t?.due?'Due or overdue task':'Undated task';
 return `<div class="focus565"><header class="focus-mode-intro"><span class="eyebrow">ONE STEP AT A TIME / ${esc(shortDate(s.day))}</span><h2>Focus on one task.</h2><p>Finish one thing before moving to the next.</p></header>
 <section class="card focus-main-priority main565" id="main565"><span class="eyebrow">CURRENT FOCUS</span>
 ${t?`<div class="tags565"><span class="pill">${esc(catLabel556(t.project))}</span>${dueTag(t.due)}<span class="pill">${esc(source)}</span></div><h3>${esc(t.title)}</h3><p>${esc(t.notes||'Start with the next small action.')}</p><div class="focus-priority-actions"><button class="btn btn-primary" data-act="toggle-task" data-id="${esc(t.id)}">Mark complete</button><button class="btn" data-switch565>Switch task</button><button class="btn btn-small" data-act="edit-task" data-id="${esc(t.id)}">Edit</button></div>`:`<h3>No immediate task</h3><p>No open priority, due task or undated task. Choose a future task if you want to work ahead.</p><div class="focus-priority-actions"><button class="btn btn-primary" data-act="new-task">+ New task</button>${s.open.length?'<button class="btn" data-switch565>Choose task</button>':''}</div>`}
 ${s.manual?'<button class="btn btn-ghost" data-auto565>Return to suggested focus</button>':''}</section>
 ${timer566()}${goalsPanel569()}${historyPanel568()}
 <div class="focus-today-summary"><div><strong>${completed}/${s.priorities.length}</strong><span>Top priorities done</span></div><div><strong>${s.due.length}</strong><span>Open due or overdue</span></div><div><strong>${s.open.length}</strong><span>All open tasks</span></div></div>
 <details class="card card-pad queue565"><summary>View Top 3 priorities <span>${completed}/${s.priorities.length}</span></summary>${s.priorities.length?s.priorities.map(x=>taskRow(x)).join(''):'<p class="small muted">No priorities chosen today.</p>'}<button class="btn btn-small" data-pick557>Choose priorities</button></details>
 <div class="focus-links565"><button class="btn" data-act="nav" data-page="tasks">Full checklist</button><button class="btn" data-act="nav" data-page="finance">Money tracker</button></div>
 <p class="small muted">Focus changes do not change deadlines. Complete tasks only when finished. Use the app while safely parked.</p></div>`
}
function switch565(){
 const s=focusState565(),d=document.createElement('dialog');
 d.className='va-modal switch565';d.setAttribute('aria-labelledby','switch-title565');
 d.innerHTML='<h2 id="switch-title565">Choose one task</h2><p>Choose any open checklist task, including future deadlines.</p><input type="search" placeholder="Search task or category" aria-label="Search focus tasks"><div class="switch-list565"></div><button class="btn" type="button" data-cancel565>Cancel</button>';
 const input=d.querySelector('input'),list=d.querySelector('.switch-list565');
 const draw=()=>{const q=input.value.trim().toLowerCase();list.innerHTML=s.sorted.filter(t=>(t.title+' '+catLabel556(t.project)).toLowerCase().includes(q)).map(t=>`<button type="button" data-choose565="${esc(t.id)}">${esc(t.title)}<small>${esc(catLabel556(t.project))} &middot; ${t.due?esc(shortDate(t.due)):'No deadline'}${t.id===s.main?.id?' &middot; Current focus':''}</small></button>`).join('')||'<p>No matching open tasks.</p>'};
 input.oninput=draw;d.onclick=e=>{const b=e.target.closest('button');if(!b)return;if('cancel565'in b.dataset)return d.close();if(!('choose565'in b.dataset))return;const t=data.tasks.find(t=>t.id===b.dataset.choose565&&t.status!=='done');if(!t){draw();return}const old=data.settings.focusTaskId;data.settings.focusTaskId=t.id;if(!save()){if(old===undefined)delete data.settings.focusTaskId;else data.settings.focusTaskId=old;return}d.close();render();notify('Focus task updated.')};d.onclose=()=>d.remove();document.body.append(d);draw();d.showModal()
}
document.addEventListener('click',e=>{if(e.target.closest('[data-switch565]'))return switch565();if(!e.target.closest('[data-auto565]'))return;const old=data.settings.focusTaskId;delete data.settings.focusTaskId;if(!save()){data.settings.focusTaskId=old;return}render();notify('Using suggested focus.')});

function dashboardPage(){const t=taskProgress(),ft=financeTotals(),bill=orderedBills(),open=openTasks().sort((a,b)=>byDate(a.due,b.due)).slice(0,5),p=projectProgress(),over=openTasks().filter(x=>x.due&&x.due<localDate()).length+bill.filter(x=>billNextDate(x)<localDate()).length;return `<div class="welcome"><div><h2>Good ${new Date().getHours()<12?'morning':new Date().getHours()<18?'afternoon':'evening'}, ${esc(data.settings.name||'Boss')} 👋</h2><p>Your daily mission control. Small steps, clear priorities.</p></div><button class="btn" data-act="go-calendar">▦ Calendar</button></div><section class="card focus-card"><div class="focus-heading"><div><span class="eyebrow">TODAY'S FOCUS</span><h3>Your top priorities</h3><p>Start with urgent and high-priority tasks. Mark one done to move forward.</p></div><button class="btn btn-primary btn-small" data-act="new-priority">＋ Priority</button></div><div class="focus-items">${focusTasks().length?focusTasks().map(taskRow).join(''):empty('☑','No urgent tasks right now. Add a top priority for today.')}</div></section>${routinePanel()}${dailyScorecardPanel()}${dailyReviewPanel()}${dailyReviewHistoryPanel()}${weeklyReflectionInsightsPanel()}${weeklyMiniPanel()}${dailyMoneyPanel()}${saveReviewPanel()}<div class="stats-grid">${stat('☑',`${t.done}/${t.total}`,'Tasks due today')}${stat('↗',money(ft.income),'Income recorded this month','green')}${stat('↘',money(ft.expense),'Expenses recorded this month','red')}${stat('◷',over,'Overdue tasks & bills',over?'amber':'green')}</div><div class="section-head"><h2 class="section-title">Today at a glance</h2></div><div class="cols-2"><section class="card card-pad"><div class="card-head"><h3>☑ Priority checklist</h3><button class="btn btn-ghost" data-act="nav" data-page="tasks">All tasks →</button></div>${open.length?open.map(taskRow).join(''):empty('☑','Your checklist is clear. Add your first task to get started.')}<button class="btn btn-primary" style="margin-top:14px" data-act="new-task">＋ Add task</button></section><div style="display:grid;gap:16px"><section class="card card-pad"><div class="card-head"><h3>₱ Next payments</h3><button class="btn btn-ghost" data-act="nav" data-page="finance">View bills →</button></div>${bill.length?bill.slice(0,3).map(b=>billRow(b,true)).join(''):empty('₱','No bills yet. Add due dates so nothing slips.')}</section><section class="card panel-hero"><h3>◈ Velora game plan</h3><p>${esc(data.strategy.focus||'Define your current focus.')}</p><div class="flex-between"><span class="small">${p.done} of ${p.all} milestones completed</span><strong>${p.pct}%</strong></div><div class="meter" style="margin:10px 0 14px"><div style="width:${p.pct}%"></div></div></section></div></div><section class="card upcoming-strip"><div><strong>▣ Bills due in next 7 days</strong><p>${weekBillSummary().upcoming.length} projected payments • ${money(weekBillSummary().dueAmount)} expected</p></div><div class="upcoming-end">${weekBillSummary().overdue.length?`<span class="pill overdue">${weekBillSummary().overdue.length} overdue bill(s)</span>`:'<span class="pill done">No overdue bills</span>'}<button class="btn btn-small" data-act="nav" data-page="finance">View payments →</button></div></section>${budgetMiniPanel()}${savingsMiniPanel()}${insightsMiniPanel()}<div class="section-head"><h2 class="section-title">Quick capture</h2></div><div class="quick-grid" style="max-width:620px"><button class="btn" data-act="new-transaction">₱ Record money</button><button class="btn" data-act="new-idea">✦ Capture idea</button><button class="btn" data-act="new-bill">▣ Add bill</button></div><p class="note" style="margin-top:21px">🔒 <strong>Privacy:</strong> This version saves information in this browser only. Export backups regularly under Settings. It does not sync between devices.</p>`}
const cats556=[['personal','Personal'],['va','VA Work'],['health','Health & Fitness']];
let filter556='';
function catLabel556(key){return cats556.find(x=>x[0]===key)?.[1]||key||'Personal'}
function catMenu556(key){return cats556.map(x=>option(...x,key)).join('')}
let draft555={title:'',when:'0',high:false};
function chosen557(){
 const p=data.settings.priority557;
 return p?.date===localDate()&&Array.isArray(p.ids)?[...new Set(p.ids)].map(k=>data.tasks.find(t=>t.id===k)).filter(Boolean).slice(0,3):[]
}
function panel557(){
 const list=chosen557();
 return `<section class="top557 card" data-date557="${localDate()}"><div class="flex-between"><div><span class="eyebrow">TODAY / ${esc(shortDate(localDate()))}</span><h3>Top 3 priorities</h3></div><button class="btn btn-small" data-pick557>${list.length?'Change priorities':'Choose tasks'}</button></div>
 ${list.length?list.map((t,i)=>`<label><input class="check" type="checkbox" data-act="toggle-task" data-id="${esc(t.id)}" ${t.status==='done'?'checked':''}><span class="rank557">${i+1}</span><span class="${t.status==='done'?'completed':''}">${esc(t.title)}<small>${esc(catLabel556(t.project))}</small></span></label>`).join('')+`<small>${list.filter(t=>t.status==='done').length} of ${list.length} done</small>`:'<small>Choose up to three checklist tasks for today.</small>'}</section>`
}
function pick557(){
 const date=localDate(),selected=chosen557(),available=data.tasks.filter(t=>t.status!=='done'||selected.includes(t)).sort((a,b)=>byDate(a.due,b.due));
 const d=document.createElement('dialog');d.className='va-modal pick557';
 d.innerHTML=`<h2>Today's priorities</h2><p>Choose up to three tasks in order. Your list resets tomorrow. Task deadlines stay the same.</p><div class="picked557"></div><input class="field" type="search" placeholder="Find a task or category" aria-label="Find a task or category"><div class="options557"></div><p role="status"></p><div class="bar549"><button class="btn" data-cancel557>Cancel</button><button class="btn btn-primary" data-save557>Save</button></div>`;
 const search=d.querySelector('input'),notice=d.querySelector('[role=status]');
 function draw(){
 const q=search.value.toLowerCase().trim();
 d.querySelector('.picked557').innerHTML=selected.map((t,i)=>`<div><span>${i+1}. ${esc(t.title)}</span><button class="btn" data-remove557="${i}" aria-label="Remove ${esc(t.title)}">Remove</button></div>`).join('');
 const choices=available.filter(t=>!selected.includes(t)&&t.status!=='done'&&(t.title+' '+catLabel556(t.project)).toLowerCase().includes(q));
 d.querySelector('.options557').innerHTML=choices.map(t=>`<button type="button" data-add557="${available.indexOf(t)}" ${selected.length===3?'disabled':''}>${esc(t.title)}<small>${esc(catLabel556(t.project))} &middot; ${esc(t.due||'No deadline')}</small></button>`).join('')||(q?'No matches.':available.length?'No other open tasks.':'<button data-new557>Add a checklist task</button>');
 notice.textContent=selected.length===3?'3 of 3 selected. Remove one to swap it.':selected.length+' of 3 selected'
 }
 search.oninput=draw;
 d.onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 const x=b.dataset;
 if('new557'in x){d.close();taskForm();return}if('cancel557'in x)return d.close();
 if('add557'in x&&selected.length<3){selected.push(available[Number(x.add557)]);search.value='';draw()}
 if('remove557'in x){selected.splice(Number(x.remove557),1);draw()}
 if('save557'in x){
 if(date!==localDate()){notice.textContent='The date changed. Close and choose again.';return}
 const prev=data.settings.priority557;data.settings.priority557={date,ids:selected.map(t=>t.id)};
 if(!save()){data.settings.priority557=prev;notice.textContent='Unable to save. Check Settings.';return}
 d.close();render()
 }
 };
 d.onclose=()=>d.remove();document.body.append(d);draw();d.showModal()
}
function bind557(){
 document.addEventListener('click',e=>{if(e.target.closest('[data-pick557]'))pick557()});
 const refresh=()=>{const annual=document.querySelector('#annual604');if(annual&&annual.dataset.day604!==localDate())annual.outerHTML=annualPanel604();const month=document.querySelector('#month-review603');if(month&&month.dataset.day603!==localDate())month.outerHTML=monthPanel603();const reset=document.querySelector('#reset602');if(reset&&reset.dataset.day602!==localDate())reset.outerHTML=resetPanel602();const achievements=document.querySelector('#achievement596');if(achievements&&achievements.dataset.today596!==localDate())refreshAchievement596();const timeline=document.querySelector('#timeline589');if(timeline&&timeline.dataset.today589!==localDate())refreshTimeline589();const report=document.querySelector('#transform588');if(report&&report.dataset.today588!==localDate())report.outerHTML=transformReport588();const mind=document.querySelector('#mindset584');if(mind&&mind.dataset.day584!==localDate())mind.outerHTML=mindset584();const heat=document.querySelector('#heat583');if(heat&&heat.dataset.today583&&heat.dataset.today583!==localDate())refreshHeat583();const life=document.querySelector('#life-home581');if(life&&life.dataset.day581!==localDate())life.outerHTML=lifeHome581();const overview=document.querySelector('#overview570');if(overview&&overview.dataset.day570!==localDate())overview.outerHTML=dashboard570();const morning=document.querySelector('#morning564');if(morning&&morning.dataset.day564!==localDate())morning.outerHTML=morning564();const end=document.querySelector('#close563');if(end&&end.dataset.day563!==localDate())end.outerHTML=endDay563();const habits=document.querySelector('.habits558');if(habits&&habits.dataset.day558!==localDate())habits.outerHTML=habits558();const el=document.querySelector('.top557');if(el&&el.dataset.date557!==localDate())el.outerHTML=panel557()};
 setInterval(refresh,30000);window.addEventListener('focus',refresh)
}
bind557();
function quickDate562(t){
 return (page==='tasks'||page==='weekly')&&t.status!=='done'&&(!t.repeat||t.repeat==='none')?`<button type="button" class="btn btn-small reschedule562" data-reschedule562="${esc(t.id)}" aria-label="Reschedule ${esc(t.title)}">Reschedule</button>`:''
}
function reschedule562(task){
 if(!task||task.status==='done'||(task.repeat&&task.repeat!=='none'))return;
 const d=document.createElement('dialog'),today=localDate();
 d.className='va-modal date562';d.setAttribute('aria-labelledby','title562');
 d.innerHTML=`<form><h2 id="title562">Reschedule task</h2><p class="small muted">${esc(task.title)}</p><p>Current deadline: ${task.due?esc(shortDate(task.due)):'No deadline'}</p><div class="presets562"><button type="button" class="btn" data-preset562="0">Today</button><button type="button" class="btn" data-preset562="1">Tomorrow</button><button type="button" class="btn" data-preset562="7">In 7 days</button><button type="button" class="btn" data-preset562="">No deadline</button></div><label>Due date (optional)<input type="date" name="due" value="${esc(task.due||'')}"></label><p class="small muted" role="status">Choose a date, then save. Nothing changes until you save.</p><div class="bar549"><button class="btn" type="button" data-cancel562>Cancel</button><button class="btn btn-primary" type="submit">Save deadline</button></div></form>`;
 const input=d.querySelector('input'),status=d.querySelector('[role=status]');
 d.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if('cancel562'in b.dataset)return d.close();
 if('preset562'in b.dataset){const n=b.dataset.preset562;input.value=n===''?'':shiftDays(localDate(),Number(n));status.textContent=input.value?'Selected: '+shortDate(input.value):'Selected: No deadline'}
 });
 input.addEventListener('input',()=>{status.textContent=input.value?'Selected: '+shortDate(input.value):'Selected: No deadline'});
 d.querySelector('form').onsubmit=e=>{
 e.preventDefault();
 const next=input.value,live=data.tasks.find(t=>t.id===task.id);
 if(!live||live.status==='done'||(live.repeat&&live.repeat!=='none')){status.textContent='This task changed. Close and try again.';return}
 if(next&&(!/^\d{4}-\d{2}-\d{2}$/.test(next)||!Number.isFinite(Date.parse(next))||localDate(parseDate(next))!==next)){status.textContent='Choose a valid date.';return}
 if(live.due===next){d.close();return}
 const old={...live};live.due=next;live.editedAt=new Date().toISOString();
 if(!save()){Object.keys(live).forEach(k=>delete live[k]);Object.assign(live,old);status.textContent='Could not save. Check Settings and try again.';return}
 d.close();render();notify(next?'Deadline moved to '+shortDate(next)+'.':'Deadline removed.')
 };
 d.onclose=()=>d.remove();document.body.append(d);d.showModal()
}
function tomorrow562(){
 const day=shiftDays(localDate(),1),all=data.tasks.filter(t=>t.due===day),open=all.filter(t=>t.status!=='done');
 const rank={high:0,medium:1,low:2};
 const preview=[...open].sort((a,b)=>(rank[a.priority]??3)-(rank[b.priority]??3)).slice(0,3);
 return `<section class="card tomorrow562" id="tomorrow562"><div class="flex-between"><div><span class="eyebrow">PREPARE AHEAD / ${esc(shortDate(day))}</span><h3>Tomorrow's plan</h3><p class="small muted">${open.length} open &middot; ${all.length-open.length} completed</p></div><button class="btn btn-small" data-add562>+ Tomorrow task</button></div><div class="counts562">${cats556.map(([k,label])=>`<span>${esc(label)} <b>${open.filter(t=>(t.project||'personal')===k).length}</b></span>`).join('')}</div>${preview.length?`<ul>${preview.map(t=>`<li>${esc(t.title)}${t.priority==='high'?' <span class="pill high">High</span>':''}</li>`).join('')}</ul>`:'<p class="small muted">No open tasks planned for tomorrow.</p>'}<button class="btn btn-small" data-tomorrow562>View tomorrow's checklist</button><p class="small muted">This is your dated checklist, not the timed Daily Plan. Use Reschedule on one-time tasks; edit repeating tasks in the full form.</p></section>`
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-reschedule562],[data-add562],[data-tomorrow562]');if(!b)return;
 if('reschedule562'in b.dataset)return reschedule562(data.tasks.find(t=>t.id===b.dataset.reschedule562));
 if('add562'in b.dataset){draft555.when='1';render();const input=document.querySelector('#quick555 input[name=title]');input?.scrollIntoView({block:'center',behavior:'instant'});input?.focus();return}
 active612='';filter556='';taskFilter='tomorrow';if(!draft555.title)draft555.project='personal';render();document.getElementById('task-results')?.scrollIntoView({block:'start',behavior:'instant'})
});
function endDayStats563(){
 const day=localDate(),due=data.tasks.filter(t=>t.due===day),done=due.filter(t=>t.status==='done');
 const unfinished=data.tasks.filter(t=>t.status!=='done'&&t.due&&t.due<=day);
 const completed=data.tasks.filter(t=>t.status==='done'&&t.completedAt&&Number.isFinite(Date.parse(t.completedAt))&&localDate(new Date(t.completedAt))===day);
 const plan=Array.isArray(data.settings.missionDays?.[day])?data.settings.missionDays[day]:[];
 const review=dailyReviewRecords().find(r=>r.date===day);
 return {day,due,done,unfinished,completed,plan,review}
}
function endDay563(){
 const s=endDayStats563(),late=s.unfinished.filter(t=>t.due<s.day).length,eligible=s.unfinished.filter(t=>!t.repeat||t.repeat==='none').length;
 const tomorrow=shiftDays(s.day,1),next=data.tasks.filter(t=>t.status!=='done'&&t.due===tomorrow).length;
 return `<section class="card close563" id="close563" data-day563="${s.day}"><div class="flex-between"><div><span class="eyebrow">WRAP UP / ${esc(shortDate(s.day))}</span><h3>End-of-day review</h3></div><span class="pill ${s.review?'done':''}">${s.review?'Reflection saved':'Reflection pending'}</span></div>
 <div class="metrics563"><div><b>${s.completed.length}</b><small>Tasks checked off today</small></div><div><b>${s.done.length}/${s.due.length}</b><small>Today's due tasks done</small></div><div><b>${s.plan.filter(x=>x.done).length}/${s.plan.length}</b><small>Daily Plan done</small></div></div>
 <p><strong>${s.unfinished.length} unfinished</strong> &middot; ${late} overdue &middot; ${next} open tomorrow</p>
 <div class="actions563"><button class="btn" data-carry563 ${eligible?'':'disabled'}>Review unfinished tasks${eligible?' ('+eligible+')':''}</button><button class="btn btn-primary" data-act="daily-review-edit">${s.review?'Edit reflection':'Write reflection'}</button></div>
 ${s.unfinished.length>eligible?'<p class="small muted">Repeating tasks stay on their existing schedule. Use the full edit form for those.</p>':''}
 <p class="small muted">Only tasks you select will move to tomorrow. Reflection uses your existing private daily review; no new record type is required.</p></section>`
}
function carry563(){
 const s=endDayStats563(),day=s.day,tomorrow=shiftDays(day,1);
 const candidates=s.unfinished.filter(t=>!t.repeat||t.repeat==='none').sort((a,b)=>byDate(a.due,b.due));
 if(!candidates.length)return;
 const d=document.createElement('dialog');d.className='va-modal carry563';d.setAttribute('aria-labelledby','carry-title563');
 d.innerHTML=`<form><h2 id="carry-title563">Plan unfinished tasks</h2><p>Select tasks to move to ${esc(shortDate(tomorrow))}. Unselected tasks keep their current dates.</p><div class="carry-list563">${candidates.map((t,i)=>`<label><input type="checkbox" name="pick" value="${i}"><span>${esc(t.title)}<small>${esc(catLabel556(t.project))} &middot; ${esc(shortDate(t.due))}</small></span></label>`).join('')}</div><p role="status">0 selected</p><div class="bar549"><button class="btn" type="button" data-cancel563>Cancel</button><button class="btn btn-primary" type="submit" disabled>Move selected</button></div></form>`;
 const form=d.querySelector('form'),status=d.querySelector('[role=status]'),submit=form.querySelector('[type=submit]');
 const selected=()=>[...form.querySelectorAll('input:checked')].map(e=>candidates[Number(e.value)]);
 form.onchange=()=>{const n=selected().length;status.textContent=n+' selected';submit.disabled=!n};
 d.querySelector('[data-cancel563]').onclick=()=>d.close();
 form.onsubmit=e=>{
 e.preventDefault();if(day!==localDate()){status.textContent='The date changed. Close and review again.';return}
 const picked=selected();if(!picked.length)return;
 const live=picked.map(t=>data.tasks.find(x=>x.id===t.id));
 if(live.some(t=>!t||t.status==='done'||!t.due||t.due>day||(t.repeat&&t.repeat!=='none'))){status.textContent='A task changed. Close and review again.';return}
 const before=live.map(t=>({...t})),now=new Date().toISOString();
 live.forEach(t=>{t.due=tomorrow;t.editedAt=now});
 if(!save()){live.forEach((t,i)=>{Object.keys(t).forEach(k=>delete t[k]);Object.assign(t,before[i])});status.textContent='Could not save. No deadlines moved.';return}
 d.close();render();notify(live.length+' task'+(live.length===1?'':'s')+' moved to tomorrow.')
 };
 d.onclose=()=>d.remove();document.body.append(d);d.showModal()
}
document.addEventListener('click',e=>{if(e.target.closest('[data-carry563]'))carry563()});

function morning564(){
 const day=localDate(),priorities=chosen557(),timed=Array.isArray(data.settings.missionDays?.[day])?data.settings.missionDays[day]:[];
 const open=data.tasks.filter(t=>t.status!=='done'),due=open.filter(t=>t.due===day),late=open.filter(t=>t.due&&t.due<day);
 const previous=dailyReviewRecords().find(r=>r.date===shiftDays(day,-1));
 const ready=data.settings.morning564===day;
 const step=(n,title,desc,action,label)=>`<div class="morning-step564"><span class="step564">${n}</span><div><b>${title}</b><small>${desc}</small></div><button type="button" class="btn btn-small" ${action}>${label}</button></div>`;
 return `<section class="card morning564" id="morning564" data-day564="${day}"><div class="flex-between"><div><span class="eyebrow">START THE DAY / ${esc(shortDate(day))}</span><h3>Morning planning</h3></div><span class="pill ${ready?'done':''}">${ready?'Plan reviewed':'Not reviewed yet'}</span></div>
 <p class="small muted">Review your workload, choose what matters, then start your day.</p>
 ${previous?.nextStep?`<div class="yesterday564"><small>Yesterday's reflection &middot; first step</small><p>${esc(previous.nextStep)}</p></div>`:''}
 ${step('1','Review today&rsquo;s tasks',due.length+' due today &middot; '+late.length+' overdue','data-review564','Review')}
 <div class="categories564">${cats556.map(([key,label])=>`<span>${esc(label)} <b>${due.filter(t=>(t.project||'personal')===key).length}</b></span>`).join('')}</div>
 ${step('2','Choose your priorities',priorities.length?priorities.filter(t=>t.status==='done').length+' of '+priorities.length+' done':'Choose up to 3 tasks','data-pick557',priorities.length?'Change':'Choose')}
 ${step('3','Plan your schedule',timed.length?timed.filter(t=>t.done).length+' of '+timed.length+' scheduled items done':'No timed plan yet','data-plan','Daily plan')}

 <div class="morning-bottom564"><button class="btn ${ready?'':'btn-primary'}" data-ready564>${ready?'Undo review':'Mark plan reviewed'}</button><small>This marks planning only. It never completes tasks or changes deadlines.</small></div></section>`
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-review564],[data-ready564]');if(!b)return;
 if('review564'in b.dataset){active612='';filter556='';taskFilter='attention';render();document.getElementById('task-results')?.scrollIntoView({block:'start',behavior:'instant'});return}

 const day=localDate(),old=data.settings.morning564;
 if(old===day)delete data.settings.morning564;else data.settings.morning564=day;
 if(!save()){if(old===undefined)delete data.settings.morning564;else data.settings.morning564=old;return}
 render();notify(old===day?'Planning review reset.':'Morning plan reviewed.')
});

let query610='',showDone610=false,tools610=false;const expanded610=new Set();
let active612='';
function lists612(){return Array.isArray(data.settings.lists612)?data.settings.lists612.filter(x=>x&&typeof x.id==='string'&&typeof x.name==='string'):[]}
function selected612(){return lists612().find(x=>x.id===active612)}
function menu612(){
 const lists=lists612(),current=selected612();
 if(!current)active612='';
 return `<div class="lists612">${lists.length?`<select aria-label="Custom list" id="list612"><option value="">All lists</option>${lists.map(x=>option(x.id,x.name+' ('+data.tasks.filter(t=>t.list612===x.id&&t.status!=='done').length+')',active612)).join('')}</select>`:'<small>My lists</small>'}${current?'<button data-list612="edit">Manage</button>':''}<button data-list612="new">+ List</button></div>`
}
function field612(t){
 const lists=lists612(),chosen=t.id?t.list612:page==='tasks'?active612:'';
 return lists.length?`<label>List<select name="list612" class="field"><option value="">No list</option>${lists.map(x=>option(x.id,x.name,chosen)).join('')}</select></label>`:''
}
function manage612(current){
 const d=document.createElement('dialog');d.className='va-modal manage612';d.setAttribute('aria-labelledby','heading612');
 d.innerHTML=`<form><h2 id="heading612">${current?'Manage list':'New list'}</h2><label>List name<input name="title" type="text" maxlength="48" placeholder="e.g. Client Projects" required value="${esc(current?.name||'')}"></label><p role="alert"></p><div class="actions611"><button class="btn" type="button" data-cancel612>Cancel</button><button class="btn btn-primary">${current?'Save':'Create'}</button></div>${current?'<hr><p>Removing the list keeps all tasks, steps and deadlines in All tasks.</p><button type="button" class="btn btn-danger" data-remove612>Remove list</button>':''}</form>`;
 const form=d.querySelector('form'),msg=d.querySelector('[role=alert]');
 function commit(list,remove){
 const settings=data.settings,before=settings.lists612,tasks=data.tasks;
 settings.lists612=remove?lists612().filter(x=>x.id!==list.id):current?lists612().map(x=>x.id===list.id?list:x):[...lists612(),list];
 if(remove)data.tasks=tasks.map(t=>t.list612===list.id?{...t,list612:''}:t);
 if(!save()){settings.lists612=before;data.tasks=tasks;msg.textContent='Save failed. Check device storage.';return}
 d.close();active612=remove?'':list.id;
 if(!current||remove){taskFilter='open';query610='';filter556=''}
 render()
 }
 form.onsubmit=e=>{
 e.preventDefault();const name=form.elements.title.value.trim().replace(/\s+/g,' ');
 if(!name||lists612().some(x=>x.id!==current?.id&&x.name.toLowerCase()===name.toLowerCase())){msg.textContent=name?'That list already exists.':'Enter a name.';return}
 commit({id:current?.id||id(),name},false)
 };
 d.querySelector('[data-cancel612]').onclick=()=>d.close();
 if(current)d.querySelector('[data-remove612]').onclick=()=>{if(confirm('Remove this list? All tasks will be kept.'))commit(current,true)};
 d.onclose=()=>d.remove();document.body.append(d);d.showModal();form.elements.title.focus()
}
function wire612(){
 document.addEventListener('click',e=>{const b=e.target.closest('[data-list612]');if(b)manage612(b.dataset.list612==='edit'?selected612():null)});
 document.addEventListener('change',e=>{if(e.target.id!=='list612')return;active612=e.target.value;taskFilter='open';query610='';filter556='';render()})
}
wire612();
let sort619='smart';
try{if(localStorage.getItem('enal.sort619')==='date')sort619='date'}catch{}
function urgency619(t,day,now){
 if(!t.due)return '';
 if(t.due<day)return 'Overdue';
 if(t.due!==day||!t.time613)return '';
 const [h,m]=t.time613.split(':').map(Number),delta=h*60+m-now.getHours()*60-now.getMinutes();
 return delta<0?'Overdue':delta===0?'Due now':delta<=30?'Due soon':''
}
function order619(day,picks,now){
 const rank=t=>urgency619(t,day,now)?0:picks.has(t.id)?1:t.priority==='high'?2:t.due===day&&t.time613?3:t.due===day?4:t.due?5:6;
 const date=t=>(t.due||'9999-99-99')+' '+(t.time613||'99:99');
 return (a,b)=>(sort619==='smart'?rank(a)-rank(b):0)||date(a).localeCompare(date(b))||Number(picks.has(b.id))-Number(picks.has(a.id))||Number(b.priority==='high')-Number(a.priority==='high')
}
document.addEventListener('change',e=>{
 if(e.target.id!=='sort619')return;
 sort619=e.target.value;
 try{localStorage.setItem('enal.sort619',sort619)}catch{}
 document.getElementById('task-results').innerHTML=list610()
});
let minute619='';
function refresh619(){
 const box=document.getElementById('task-results');
 if(!box||document.hidden||document.querySelector('dialog[open],.actions617,[data-drag617]')||box.contains(document.activeElement)||box.matches(':active')||minute619===new Date().toString().slice(0,21))return;
 const next=list610(),tmp=document.createElement('div');tmp.innerHTML=next;
 const signature=el=>Array.from(el.querySelectorAll('section .title610'),b=>[b.dataset.id,b.textContent]);
 if(JSON.stringify(signature(tmp))!==JSON.stringify(signature(box)))box.innerHTML=next
}
setInterval(refresh619,15000);
document.addEventListener('visibilitychange',refresh619);
function row610(t){
 const id=esc(t.id),done=t.status==='done',star=t.priority==='high',steps=Array.isArray(t.steps610)?t.steps610:[],today=localDate(),link=dreamLink595(t);
 const sub=[done?'':urgency619(t,today,new Date()),catLabel556(t.project),lists612().find(x=>x.id===t.list612)?.name,t.due?(t.due===today?(taskFilter==='today'&&!query610?'':'Today'):shortDate(t.due)):'',t.due?clock613(t.time613):'',t.repeat&&t.repeat!=='none'?repeats615[t.repeat]||'Repeats':'',link?'Dream: '+link.g.title:'',t.notes?'Notes':''].filter(Boolean).map(esc).join(' &middot; ');
 return `<article class="row-item line610">
 <button class="tick610" data-act="toggle-task" data-id="${id}" aria-pressed="${done}" aria-label="${done?'Reopen':'Complete'} ${esc(t.title)}"><span>${done?'&#10003;':''}</span></button>
 <button class="title610" aria-label="Edit ${esc(t.title)}" data-act="edit-task" data-id="${id}"><b class="${done?'completed':''}">${esc(t.title)}</b><small>${sub}</small></button>
 <button class="star610" aria-label="Important ${esc(t.title)}" aria-pressed="${star}" data-star610="${id}">${star?'&#9733;':'&#9734;'}</button>
 ${steps.length?`<details class="steps610" ${expanded610.has(t.id)?'open':''} data-stepgroup="${id}"><summary>${steps.filter(x=>x.done).length}/${steps.length} steps</summary>${steps.map((s,i)=>`<label><input type="checkbox" data-step610="${i}" data-key610="${id}" ${s.done?'checked':''}>${esc(s.title)}</label>`).join('')}</details>`:''}</article>`
}
let focus616=false;
document.addEventListener('click',e=>{
 if(e.target.closest('[data-act="task-filter"]'))focus616=false;
 if(!e.target.closest('[data-focus616]'))return;
 focus616=!focus616;
 const box=document.getElementById('task-results');
 box.innerHTML=list610();
 box.querySelector('[data-focus616]')?.focus({preventScroll:true})
},true);
function daily620(tasks){
 if(!tasks.length&&!filter556)return '';
 return '<div class="daily620" role="group" aria-label="My Day by category">'+cats556.map(([key,label])=>{
 const part=tasks.filter(t=>(t.project||'personal')===key),done=part.filter(t=>t.status==='done').length;
 return '<button type="button" data-cat620="'+key+'" aria-pressed="'+(filter556===key)+'" aria-label="'+esc(label)+' '+done+' of '+part.length+' done"><span>'+esc(label)+'</span><b>'+done+' / '+part.length+'</b></button>'
 }).join('')+'</div>'
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-cat620]');if(!b)return;
 const select=document.getElementById('cat556');
 select.value=filter556===b.dataset.cat620?'':b.dataset.cat620;
 const panel=select.closest('details'),wasOpen=panel.open;
 select.dispatchEvent(new Event('change',{bubbles:true}));
 document.querySelector('.filters618').open=wasOpen;
 document.querySelector('[data-cat620="'+b.dataset.cat620+'"]')?.focus({preventScroll:true})
});
function list610(){minute619=new Date().toString().slice(0,21);
 const today=localDate(),tomorrow=shiftDays(today,1),picks=new Set(chosen557().map(x=>x.id));
 const my=t=>t.due===today||t.my610===today||picks.has(t.id),late=t=>t.due&&t.due<today;
 const scoped620=data.tasks.filter(t=>!active612||t.list612===active612),categories=scoped620.filter(t=>!filter556||(t.project||'personal')===filter556);
 const views={today:['My Day',my],important:['Important',t=>t.priority==='high'],planned:['Planned',t=>!!t.due],open:['All tasks',()=>true],overdue:['Overdue',late],attention:['Needs attention',t=>late(t)||my(t)],tomorrow:['Tomorrow',t=>t.due===tomorrow],done:['Completed',()=>true],all:['All tasks',()=>true]};
 const [label,match]=views[taskFilter]||views.open;
 const q=query610.trim().toLowerCase();
 const rows=categories.filter(t=>(q?[t.title,t.notes,...(t.steps610||[]).map(s=>s.title)].join(' ').toLowerCase().includes(q):match(t)));
 const pending=rows.filter(t=>t.status!=='done'&&taskFilter!=='done').sort(order619(today,picks,new Date()));
 const done=rows.filter(t=>t.status==='done').sort((a,b)=>String(b.completedAt).localeCompare(String(a.completedAt)));
 const lateCount=categories.filter(t=>late(t)&&t.status!=='done').length;
 const day616=taskFilter==='today'&&!q,total616=pending.length+done.length;
 const single616=day616&&focus616&&pending.length>0;
 const visible616=single616?pending.slice(0,1):pending;
 const groups=taskFilter==='planned'&&!q?[['Overdue',late],['Today',t=>t.due===today],['Tomorrow',t=>t.due===tomorrow],['Later',t=>t.due>tomorrow]]:[['',()=>true]];
 return `<div class="count610"><b>${day616&&total616?done.length+' of '+total616+' done':(q?'Search results':label)+' &middot; '+pending.length+' open'}</b>${lateCount&&!q&&taskFilter!=='overdue'?`<button data-act="task-filter" data-value="overdue">${lateCount} overdue</button>`:''}</div>
 ${day616&&total616?`<div class="progress616"><progress aria-label="My Day progress" max="${total616}" value="${done.length}"></progress>${pending.length>1||single616?'<button type="button" class="btn btn-small" data-focus616 aria-pressed="'+single616+'">'+(single616?'Show all ('+pending.length+')':'Focus')+'</button>':''}</div>${!pending.length?(filter556||active612?'<p class="small">All done in this view.</p>':'<p class="small">All done for today.</p>'):''}`:''}
 ${day616&&!single616?daily620(scoped620.filter(my)):''}
 ${groups.map(([name,fn])=>{const part=visible616.filter(fn);return part.length?`<section>${name?`<h3>${name}</h3>`:''}${part.map(row610).join('')}</section>`:''}).join('')}
 ${!pending.length&&!done.length?`<p class="empty610">${q?'No matching tasks.':taskFilter==='today'&&filter556?'No tasks in this category today.':taskFilter==='today'?'Your day is clear. Add a task or pick one from All tasks.':'No tasks here yet.'}</p>`:''}
 ${done.length?`<details class="done610" ${q||showDone610||taskFilter==='done'?'open':''}><summary>Completed (${done.length})</summary>${done.map(row610).join('')}</details>`:''}`
}
function choices611(){
 const day=localDate(),picked=new Set(chosen557().map(t=>t.id)),list=data.tasks.filter(t=>t.status!=='done'&&t.due!==day&&!picked.has(t.id)&&(!active612||t.list612===active612)&&(!filter556||(t.project||'personal')===filter556));
 const selected=new Set(list.filter(t=>t.my610===day).map(t=>t.id));
 const rank=t=>selected.has(t.id)?0:t.due&&t.due<day?1:t.priority==='high'?2:t.due===shiftDays(day,1)?3:4;
 list.sort((a,b)=>rank(a)-rank(b)||byDate(a.due,b.due));
 const d=document.createElement('dialog');d.className='va-modal suggest611';d.setAttribute('aria-labelledby','title611');
 d.innerHTML=`<h2 id="title611">Suggestions</h2><p>${filter556?esc(catLabel556(filter556)):'All categories'} &middot; Pick tasks for today. Deadlines stay the same.</p><input type="search" placeholder="Find a task" aria-label="Search suggestions"><div class="suggestions611"></div><small>Tasks due today and Top 3 priorities already appear in My Day.</small><div class="actions611"><button class="btn" data-skip611>Cancel</button><button class="btn btn-primary" data-save611>Save</button></div>`;
 const box=d.querySelector('.suggestions611'),find=d.querySelector('input'),saveBtn=d.querySelector('[data-save611]');
 const update=()=>saveBtn.textContent='Save ('+selected.size+')';
 function draw(){
 const q=find.value.trim().toLowerCase();
 box.innerHTML=list.map((t,i)=>{
 if(!(t.title+' '+catLabel556(t.project)).toLowerCase().includes(q))return '';
 const due=t.due?(t.due<day?'Overdue - ':'')+shortDate(t.due):'No deadline';
 return `<label><input type="checkbox" data-sel611="${i}" ${selected.has(t.id)?'checked':''}><span>${esc(t.title)}<small>${t.priority==='high'?'&#9733; Important &middot; ':''}${esc(catLabel556(t.project))} &middot; ${esc(due)}</small></span></label>`
 }).join('')||`<p>${q?'No matching tasks.':'No other open tasks in this view.'}</p>`;
 update()
 }
 find.oninput=draw;box.onchange=e=>{const t=list[Number(e.target.dataset.sel611)];if(t){selected[e.target.checked?'add':'delete'](t.id);update()}};
 d.querySelector('[data-skip611]').onclick=()=>d.close();
 saveBtn.onclick=()=>{
 if(localDate()!==day){d.close();render();return notify('Day changed. Open Suggestions again.')}
 const changes=list.filter(t=>selected.has(t.id)!==(t.my610===day)),old=data.tasks;
 const ids=new Set(changes.map(t=>t.id));
 data.tasks=old.map(t=>ids.has(t.id)?{...t,my610:selected.has(t.id)?day:'',editedAt:new Date().toISOString()}:t);
 if(changes.length&&!save()){data.tasks=old;saveBtn.textContent='Retry save';return}
 d.close();query610='';taskFilter='today';render()
 };
 d.onclose=()=>d.remove();draw();document.body.append(d);d.showModal();d.querySelector('[data-skip611]').focus({preventScroll:true})
}
function undo611(task){
 const id=task.id,stamp=task.completedAt,el=$('#toast');
 clearTimeout(toastTimer);el.textContent='';el.className='toast-visible undo611';
 const label=document.createElement('span'),button=document.createElement('button');
 const next615=data.tasks.find(x=>x.id===task.nextOccurrenceId&&x.status==='todo');label.textContent=next615?'Completed. Next: '+shortDate(next615.due):task.until633?'Series complete':'Completed '+task.title;button.textContent='Undo';button.type='button';el.append(label,button);
 const dismiss=()=>{el.className='';el.textContent=''};
 button.onclick=()=>{
 const current=data.tasks.find(t=>t.id===id&&t.status==='done'&&t.completedAt===stamp);
 clearTimeout(toastTimer);dismiss();if(current)toggleTask(current)
 };
 toastTimer=setTimeout(dismiss,8500)
}
document.addEventListener('click',e=>{if(e.target.closest('[data-suggest611]'))choices611()});
function bind610(){
 document.addEventListener('click',e=>{const b=e.target.closest('[data-due610]');if(b)b.form.elements.due.value=b.dataset.due610===''?'':shiftDays(localDate(),Number(b.dataset.due610))});
 document.addEventListener('input',e=>{if(e.target.id==='search610'){query610=e.target.value;$('#task-results').innerHTML=list610()}});
 document.addEventListener('toggle',e=>{const d=e.target;if(!d.isConnected)return;if(d.matches('.done610'))showDone610=d.open;if(d.matches('[data-stepgroup]'))expanded610[d.open?'add':'delete'](d.dataset.stepgroup);if(d.matches('.tools610'))tools610=d.open},true);
 document.addEventListener('click',e=>{
 if(e.target.closest('[data-act=task-filter]'))query610='';
 const b=e.target.closest('[data-star610],[data-step610]');if(!b)return;
 const t=data.tasks.find(x=>x.id===(b.dataset.star610||b.dataset.key610));if(!t)return;
 const old=JSON.stringify(t);
 if('star610'in b.dataset){if(t.priority==='high')t.priority=t.beforeStar610==='low'?'low':'medium';else{t.beforeStar610=t.priority;t.priority='high'}}
 else t.steps610[Number(b.dataset.step610)].done=b.checked;
 t.editedAt=new Date().toISOString();if(!save())data.tasks[data.tasks.indexOf(t)]=JSON.parse(old);
 $('#task-results').innerHTML=list610()
 },true)
}
bind610();
const nav618=document.getElementById('bottom-nav');
if(nav618&&window.ResizeObserver)new ResizeObserver(()=>document.documentElement.style.setProperty('--nav618',nav618.offsetHeight+'px')).observe(nav618);
document.addEventListener('click',e=>{
 if(!e.target.closest('[data-add618]'))return;
 const field=document.querySelector('#quick555 input[name=title]');
 field.focus({preventScroll:true});field.scrollIntoView({block:'center',behavior:'instant'})
});
(function(){
let g;
function reset(){if(g)delete g.row.dataset.drag617;g=null}
document.addEventListener('touchstart',e=>{
 reset();
 const title=e.target.closest('#task-results .title610');
 if(!title||e.touches.length!==1)return;
 const p=e.touches[0],row=title.closest('.line610');
 if(p.clientX<25||p.clientX>innerWidth-25||row.querySelector('.tick610').ariaPressed==='true')return;
 g={row,title,x:p.clientX,y:p.clientY}
},{passive:true});
document.addEventListener('touchcancel',reset);
document.addEventListener('touchmove',e=>{
 if(!g)return;
 const p=e.touches[0],x=p.clientX-g.x,y=p.clientY-g.y;
 if(Math.abs(y)>10&&Math.abs(y)*1.5>Math.abs(x))return reset();
 if(Math.abs(x)<12&&!g.drag)return;
 g.drag=true;
 g.row.dataset.drag617=Math.abs(x)<68?'Keep swiping':x>0?'Release to complete':'Release for options'
},{passive:true});
document.addEventListener('touchend',e=>{
 if(!g)return;
 const {title,row,x,y,drag}=g,p=e.changedTouches[0],dx=p.clientX-x;
 reset();if(!drag)return;
 if(e.cancelable)e.preventDefault();
 if(!row.isConnected||Math.abs(dx)<68||Math.abs(dx)<1.8*Math.abs(p.clientY-y))return;
 if(dx>0)return row.querySelector('.tick610').click();
 document.querySelector('.actions617')?.remove();
 const box=document.createElement('div'),star=row.querySelector('.star610');
 box.className='actions617';
 function add(label,fn){const b=document.createElement('button');b.type='button';b.className='btn btn-small';b.textContent=label;b.onclick=()=>{box.remove();fn()};box.append(b)}
 add(star.getAttribute('aria-pressed')==='true'?'Unstar':'Important',()=>star.click());
 add('Reschedule',()=>{const t=data.tasks.find(t=>t.id===title.dataset.id);if(t){if(t.time613||t.repeat&&t.repeat!=='none')taskForm(t);else reschedule562(t)}});
 add('Close',()=>title.focus());
 row.append(box)
},{passive:false});
})();
function network622(){
 const badge=document.getElementById('network622');
 if(badge)badge.hidden=navigator.onLine
}
window.addEventListener('online',network622);
window.addEventListener('offline',network622);
window.addEventListener('pageshow',network622);
const key623='enal.quickDraft623';
let read623=false,restored623=false,stamp623='';
function save623(){
 try{
 if(!draft555.title.trim()){
 if(stamp623&&localStorage.getItem(key623)===stamp623)localStorage.removeItem(key623);
 stamp623='';restored623=false;document.querySelector('#restored623')?.remove();return
 }
 stamp623=JSON.stringify({...draft555,list:active612,at:Date.now()});
 localStorage.setItem(key623,stamp623)
 }catch{}
}
function restore623(){
 if(read623)return;read623=true;
 try{
 stamp623=localStorage.getItem(key623);
 const d=JSON.parse(stamp623);
 if(!d)return;
 if(!Number.isFinite(d.at)||Date.now()-d.at>86400000){localStorage.removeItem(key623);return}
 if(typeof d.title!=='string'||!d.title.trim()||draft555.title)return;
 draft555={title:d.title.slice(0,140),project:cats556.some(x=>x[0]===d.project)?d.project:'personal',when:['','0','1'].includes(d.when)?d.when:'0',repeat:['none','daily','weekdays','weekly','monthly'].includes(d.repeat)?d.repeat:'none',high:!!d.high,off613:!!d.off613};
 active612=lists612().some(x=>x.id===d.list)?d.list:'';
 restored623=true
 }catch{}
}

document.addEventListener('click',e=>{

 if(!e.target.closest('[data-discard623]'))return;
 draft555={title:'',when:'0',high:false};save623();render()
});
function templates624(){return Array.isArray(data.settings.templates624)?data.settings.templates624.filter(x=>x&&typeof x.title==='string'&&Array.isArray(x.steps)):[]}
let show624=false;
document.addEventListener('toggle',e=>{if(e.target.isConnected&&e.target.id==='templates624')show624=e.target.open},true);
function edit625(i){
 const original=templates624()[i],x=original||{title:'',project:filter556||'personal',priority:'medium',notes:'',steps:[]};
 modal(original?'Edit template':'New template',`<form id="template625">
 <label>Title<input class="field" name="title" required maxlength="140" value="${esc(x.title)}"></label>
 <label>Category<select class="field" name="project">${catMenu556(x.project)}</select></label>
 <label>Priority<select class="field" name="priority">${['high','medium','low'].map(k=>option(k,k[0].toUpperCase()+k.slice(1),x.priority)).join('')}</select></label>
 <label>Notes<textarea class="field" name="notes" maxlength="2000">${esc(x.notes||'')}</textarea></label>
 <label>Steps (one per line)<textarea class="field" name="steps" rows="4" maxlength="4000">${esc(x.steps.join('\n'))}</textarea></label>
 <p class="small" role="status">Existing tasks stay unchanged.</p>${footer('Save template')}</form>`);
 const form=document.querySelector('#template625');
 form.onsubmit=e=>{
 e.preventDefault();e.stopPropagation();
 const fd=new FormData(form),status=form.querySelector('[role=status]'),list=templates624();
 const item={title:fd.get('title').trim(),project:fd.get('project'),priority:fd.get('priority'),notes:fd.get('notes').trim(),steps:fd.get('steps').split('\n').map(s=>s.trim()).filter(Boolean)};
 if(!item.title){status.textContent='Enter a title.';return}
 if(original&&list[i]!==original){status.textContent='Template changed. Reopen it to edit.';return}
 if(list.some((t,j)=>j!==i&&t.project===item.project&&t.title.trim().toLowerCase()===item.title.toLowerCase()&&JSON.stringify(t.steps)===JSON.stringify(item.steps)&&t.notes===item.notes&&t.priority===item.priority)){status.textContent='This template already exists.';return}
 if(original)list[i]=item;else list.push(item);
 const old=data.settings.templates624;data.settings.templates624=list;
 if(!save()){data.settings.templates624=old;status.textContent='Save failed. Try again.';return}
 show624=true;close();render();notify('Template saved')
 }
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-edit625]');if(b)edit625(Number(b.dataset.edit625))});
function panel624(){
 return '<details id="templates624" '+(show624?'open':'')+'><summary>Task templates</summary><p class="small">Tap a title to add it for today in the current list.</p><button type="button" class="btn btn-small" data-edit625="-1">+ New template</button>'+templates624().map((t,i)=>'<div><button class="btn" data-use624="'+i+'">'+esc(t.title)+'<small>'+esc(catLabel556(t.project))+' &middot; Add today</small></button><button class="btn" data-edit625="'+i+'" aria-label="Edit template '+esc(t.title)+'">Edit</button><button class="btn" data-remove624="'+i+'" aria-label="Remove template '+esc(t.title)+'">Remove</button></div>').join('')+'</details>'
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-use624],[data-remove624]');if(!b)return;
 const list=templates624(),i=Number(b.dataset.use624??b.dataset.remove624),x=list[i];if(!x)return;
 if(b.hasAttribute('data-remove624')){
 if(!confirm('Remove this template? Existing tasks will stay.'))return;
 const old=data.settings.templates624;list.splice(i,1);data.settings.templates624=list;
 if(!save()){data.settings.templates624=old;return}
 render();return
 }
 const due=localDate();
 if(data.tasks.some(t=>t.status!=='done'&&t.due===due&&t.title===x.title&&t.project===x.project&&(t.list612||'')===active612))return notify('Already on your list for today.');
 const item={id:id(),title:x.title,notes:x.notes||'',priority:x.priority,project:x.project,due,list612:active612,status:'todo',repeat:'none',steps610:x.steps.map(title=>({title,done:false})),createdAt:new Date().toISOString()};
 data.tasks.push(item);if(!save()){data.tasks.pop();return}
 if(filter556!==item.project)filter556='';
 taskFilter='today';query610='';focus616=false;render();notify('Added to My Day')
});
function voice627(){
 const supported=window.isSecureContext&&(window.SpeechRecognition||window.webkitSpeechRecognition);
 return '<details id="voice627"><summary>Voice</summary>'+(supported?'<small>Try: Workout araw-araw ng alas sais ng umaga. Use while parked. Your browser may send audio to its speech service. Internet may be needed.</small><div><select aria-label="Speech language"><option value="fil-PH">Filipino</option><option value="en-PH">English</option></select><button class="btn" type="button" data-mic627>Start dictation</button></div><small role="status"></small>':'<small>Voice unavailable here. Try your keyboard microphone or type instead.</small>')+'</details>'
}
let cancel627=null;
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-mic627]');if(!button)return;
 if(cancel627){cancel627();return}
 const panel=button.closest('details'),field=button.form.elements.title,status=panel.querySelector('[role=status]');
 let rec,timer,finished=false;
 function finish(message){
 if(finished)return;
 finished=true;cancel627=null;clearTimeout(timer);observer.disconnect();
 panel.removeEventListener('toggle',fold);button.textContent='Start dictation';status.textContent=message;
 try{rec?.abort()}catch{}
 }
 function fold(){if(!panel.open)finish('Cancelled.')}
 const observer=new MutationObserver(()=>{if(!panel.isConnected)finish('Cancelled.')});
 observer.observe(document.body,{childList:true,subtree:true});
 cancel627=()=>finish('Cancelled.');panel.addEventListener('toggle',fold);
 try{
 rec=new (window.SpeechRecognition||window.webkitSpeechRecognition)();
 rec.lang=panel.querySelector('select').value;rec.continuous=false;rec.interimResults=false;
 rec.onresult=event=>{
 if(finished||!field.isConnected||!panel.open)return;
 const text=event.results[0][0].transcript.trim();
 if(!text)return finish('No speech detected. Try again.');
 const next=[field.value.trim(),text].filter(Boolean).join(' ');
 if(next.length>field.maxLength)return finish('Too long. Try a shorter phrase. Your draft is unchanged.');
 field.value=next;field.dispatchEvent(new Event('input',{bubbles:true}));
 finish('Check the title and date, then tap Add.')
 };
 rec.onerror=e=>finish(({'not-allowed':'Microphone access denied.','network':'Speech service unavailable.','language-not-supported':'Try another language.','no-speech':'No speech detected.'})[e.error]||'Dictation unavailable. Try typing.');
 rec.onend=()=>finish('No speech detected. Try again.');
 button.textContent='Cancel';status.textContent='Waiting for microphone...';
 rec.onstart=()=>{if(!finished)status.textContent='Listening...'};
 timer=setTimeout(()=>finish('Timed out. Tap Start to retry.'),30000);rec.start()
 }catch{finish('Dictation unavailable. Try typing.')}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel627?.()});
window.addEventListener('pagehide',()=>cancel627?.());
function habitsPage640(){return `<div class="habitpage640"><div class="welcome"><h2>Habits</h2></div>${habits558()}<details class="history640"><summary>Habit calendar</summary>${habitHeat583()}</details><details class="history640"><summary>Habit ideas</summary> <section class="card card-pad"><h3>Build your habits</h3><p class="small muted">Choose a suggestion or create your own. Set the days and time that fit your real schedule.</p><div class="life-templates581">${habitTemplates581.map(([title,cat,time],i)=>`<button class="btn" data-habit581="${i}">+ ${esc(title)}</button>`).join('')}</div><button class="btn btn-primary" data-act="routine-new">+ Create custom habit</button></section></details></div>`}
function tasksPage(){
 restore623();
 if(active612&&!selected612())active612='';
 if(stamp623&&draft555.title.trim()){
 try{
 const stored=JSON.parse(stamp623);
 if(stored.list!==active612&&localStorage.getItem(key623)===stamp623){
 const updated=JSON.stringify({...stored,list:active612});
 localStorage.setItem(key623,updated);stamp623=updated
 }
 }catch{notify('Could not save the draft list. Check it before adding.')}
 }
 const today=localDate(),missions=data.settings.missionDays?.[today]||[];
 const tabs=[['today','My Day'],['important','Important'],['planned','Planned'],['open','All tasks']];
 const schedule=missions.length?`<section class="card sched555"><h3>Today's schedule</h3>${missions.map((m,i)=>`<label><input class="check" type="checkbox" data-m555="${i}" data-date555="${today}" ${m.done?'checked':''}><time>${esc(m.time)}</time><span>${esc(m.title)}</span></label>`).join('')}</section>`:'';
 const when=draft555.title?draft555.when:taskFilter==='tomorrow'?'1':taskFilter==='open'?'':'0';
 return `<div id="todo555" class="simple610">
 <div class="views610">${tabs.map(([k,v])=>`<button data-act="task-filter" data-value="${k}" aria-pressed="${taskFilter===k||k==='open'&&taskFilter==='all'}">${v}</button>`).join('')}<button type="button" data-add618 aria-label="Quick add task">+</button></div>
 <div class="head610"><div><small>${esc(parseDate(today).toLocaleDateString('en-PH',{weekday:'long',month:'short',day:'numeric'}))}</small><h2>${tabs.find(x=>x[0]===taskFilter)?.[1]||esc(taskFilter==='attention'?'Needs attention':taskFilter[0].toUpperCase()+taskFilter.slice(1))}</h2></div><div class="act611"><button class="btn btn-small" data-suggest611>Suggestions</button><button class="btn btn-small" data-act="new-task" aria-label="New task with details">+</button></div></div>
 <div id="network622" role="status" ${navigator.onLine?"hidden":""}>Offline &middot; This device only</div>${restored623?'<div id="restored623" class="small">Draft restored. Check the date and list. <button type="button" class="btn btn-small" data-discard623>Discard</button></div>':""}<form id="quick555">${active612?'<small class="target626">Add to '+esc(selected612().name)+'</small>':''}<input required maxlength="140" autocomplete="off" name="title" aria-label="Task title" value="${esc(draft555.title)}" placeholder="${active612?esc('Add to '+selected612().name):'Task, e.g. Workout bukas 6am'}"><button class="btn btn-primary" type="submit">Add</button>
 ${voice627()}<div id="preview613" aria-live="polite">${preview613(draft555.title,when,draft555.off613)}</div><details><summary>Options</summary><div class="options610"><select name="project" aria-label="Task category">${catMenu556(draft555.project||filter556||'personal')}</select><select name="when" aria-label="Due date">${[['0','Today'],['1','Tomorrow'],['','No deadline']].map(x=>option(...x,when)).join('')}</select><select name="repeat" aria-label="Repeat task">${menu615(draft555.repeat)}</select><label><input type="checkbox" name="priority" ${draft555.high||(!draft555.title&&taskFilter==='important')?'checked':''}> Important</label></div></details></form>
 ${panel624()}<details class="filters618" ${active612||query610||filter556?"open":""}><summary>Search &amp; lists${filter556?" &middot; "+esc(catLabel556(filter556)):""}${active612?" &middot; "+esc(selected612().name):""}</summary>${menu612()}<div class="find610"><select id="cat556" aria-label="Filter category"><option value="">All categories</option>${catMenu556(filter556)}</select><input type="search" id="search610" aria-label="Search all task lists" placeholder="Search tasks" value="${esc(query610)}"></div><label class="sort619">Sort by<select class="field" id="sort619">${option("smart","Smart",sort619)}${option("date","Due date",sort619)}</select></label></details>
 <div id="task-results">${list610()}</div>
 ${review621()}<details class="tools610" ${tools610?'open':''}><summary>Planning tools</summary>${sectionLinks(true)}${panel557()}${schedule}${morning564()}${tomorrow562()}${endDay563()}</details></div>`
}
function wire555(){
 document.addEventListener('change',e=>{if(e.target.id==='cat556'){filter556=e.target.value;if(!draft555.title)draft555.project=filter556||'personal';render()}});
 document.addEventListener('input',e=>{const f=e.target.closest('#quick555');if(f)draft555={repeat:f.elements.repeat.value,off613:draft555.off613,project:f.elements.project.value,title:f.elements.title.value,when:f.elements.when.value,high:f.elements.priority.checked};if(f)save623()});
 document.addEventListener('submit',e=>{
 if(e.target.id!=='quick555')return;
 e.preventDefault();
 const f=new FormData(e.target),raw=f.get('title').trim(),smart=draft555.off613?null:parse613(raw,f.get('when')),title=smart?.title||raw,when=smart?.when??f.get('when');
 if(!title)return notify('Enter a task title.');
 const due=when===''?'':shiftDays(localDate(),Number(when));
 if(smart?.error)return notify(smart.error);if(smart?.repeat&&f.get('repeat')!=='none'&&smart.repeat!==f.get('repeat'))return notify('Repeat settings differ. Choose Does not repeat to use the phrase, or Keep text to use Options.');if(!due&&(smart?.repeat||f.get('repeat'))!=='none')return notify('Select a start date to repeat this task.');const t={id:id(),title,due,time613:smart?.time||"",list612:active612,priority:f.has('priority')?'high':'medium',status:'todo',notes:'',repeat:smart?.repeat||f.get('repeat'),repeatDay:smart?.repeatDay,until633:smart?.until633||"",project:f.get('project'),createdAt:new Date().toISOString()};
 data.tasks.push(t);if(!save()){data.tasks.pop();return}
 if(filter556)filter556=t.project;draft555={title:'',when:'0',high:false};save623();query610='';taskFilter=taskFilter==='important'&&t.priority==='high'?'important':when==='0'?'today':when!==''?'planned':'open';render();$('#quick555 input[name=title]')?.focus({preventScroll:true})
 });
 document.addEventListener('change',e=>{
 const el=e.target;if(!el.matches('[data-m555]'))return;
 const day=el.dataset.date555,item=data.settings.missionDays?.[day]?.[Number(el.dataset.m555)];
 if(item&&day===localDate()){const old=item.done;item.done=el.checked;if(!save())item.done=old}
 render()
 });
 document.addEventListener('input',e=>{
 if(e.target.id!=='task-search')return;
 const q=e.target.value.trim().toLowerCase();let any=false;
 for(const section of document.querySelectorAll('#task-results .group555')){
 let found=false;
 for(const row of section.querySelectorAll('.row-item')){
 const match=row.textContent.toLowerCase().includes(q);row.style.display=match?'':'none';if(match)found=true
 }
 section.hidden=!found;if(found)any=true
 }
 $('#empty555').hidden=any
 });
 window.addEventListener('plan555',()=>{if(page==='tasks')render()})
}
function delay614(t){return [0,5,10,15,30,60,-1].includes(t.alert614)?t.alert614:10}
function controls614(t){
 return `<label>Reminder for timed tasks<select class="field" name="alert614">${[[-1,'Off'],[0,'At start'],[5,'5 minutes before'],[10,'10 minutes before'],[15,'15 minutes before'],[30,'30 minutes before'],[60,'1 hour before']].map(x=>option(...x,delay614(t))).join('')}</select></label><small>Alerts run while the app is active. For closed-app reminders, save the task and import its calendar file.</small><div class="links614">${t.id?'<button type="button" class="btn btn-small" data-calendar614>Add to calendar</button>':''}<button type="button" class="btn btn-small" data-browser614>${localStorage.getItem('enal614notify')==='on'?'Disable browser alerts':'Enable browser alerts'}</button></div><small id="feedback614" role="status"></small>`
}
function export614(form){
 const f=new FormData(form),date=f.get('due'),time=f.get('time613'),delay=Number(f.get('alert614')),title=f.get('title').trim();
 if(!date||!time||!title||!form.reportValidity())return $('#feedback614').textContent='Enter a task name, date and time first.';
 const escape=s=>String(s).replace(/\\/g,'\\\\').replace(/[\r\n]+/g,'\\n').replace(/[;,]/g,'\\$&');
 function fold(s){let line='',n=0;for(const ch of s){const size=new TextEncoder().encode(ch).length;if(n+size>73){line+='\r\n ';n=1}line+=ch;n+=size}return line}
 const stamp=new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//LOCK IN//Planner//EN','BEGIN:VEVENT','UID:'+encodeURIComponent(form.dataset.id)+'@enal-os.local','DTSTAMP:'+stamp,'DTSTART:'+date.replaceAll('-','')+'T'+time.replaceAll(':','')+'00','DURATION:PT15M','SUMMARY:'+escape(title)];
 if(delay>=0)lines.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+escape(title),'TRIGGER:'+(delay?'-PT'+delay+'M':'PT0M'),'END:VALARM');
 lines.push('END:VEVENT','END:VCALENDAR');
 downloadText('LOCK-IN-'+date+'.ics',lines.map(fold).join('\r\n')+'\r\n','text/calendar;charset=utf-8');
 $('#feedback614').textContent='Open the file in Calendar and check the alert. This exports one occurrence. Later edits do not sync.'
}
function bind614(){
 const key='enal614seen',notifyKey='enal614notify';let shown='',seen={};
 try{seen=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
 const card=document.createElement('aside');card.className='alert614';card.hidden=true;card.setAttribute('aria-live','polite');document.body.append(card);
 function scan(){
 const now=Date.now();
 const alerts=data.tasks.filter(t=>t.status!=='done'&&t.due&&t.time613&&delay614(t)>=0).map(t=>{
 const at=new Date(t.due+'T'+t.time613).getTime(),token=JSON.stringify([t.id,t.due,t.time613,delay614(t)]);
 return {t,at,token,start:at-delay614(t)*60000}
 }).filter(x=>x.start<=now&&now<x.at+3600000&&!seen[x.token]?.closed).sort((a,b)=>b.start-a.start);const next=alerts[0];
 if(!next){card.hidden=true;shown='';return}
 const {t,at,token}=next,remaining=Math.ceil((at-now)/60000),label=remaining>0?'In '+remaining+' min':remaining===0?'Due now':'Past due';
 const display=JSON.stringify([token,label,t.title,alerts.length]);
 if(shown!==display){
 shown=display;card.hidden=false;card.innerHTML=`<small>${label} &middot; ${clock613(t.time613)}</small><strong>${esc(t.title)}</strong><div><button class="btn btn-small" data-act="edit-task" data-id="${esc(t.id)}">View task</button><button class="btn btn-small" data-dismiss614>Dismiss${alerts.length>1?' ('+alerts.length+')':''}</button></div>`;
 card.querySelector('[data-dismiss614]').onclick=()=>{seen[token]={closed:true,at};persist();scan()}
 }
 for(const {t,at,token} of alerts)if(!seen[token]&&localStorage.getItem(notifyKey)==='on'&&window.Notification?.permission==='granted'&&navigator.serviceWorker?.controller){
 seen[token]={at};persist();
 navigator.serviceWorker.ready.then(r=>r.showNotification('LOCK IN', {body:'Scheduled task at '+clock613(t.time613),tag:'enal-task-'+t.id,data:{planner614:true}})).catch(()=>{})
 }
 }
 function persist(){try{localStorage.setItem(key,JSON.stringify(Object.fromEntries(Object.entries(seen).filter(([,v])=>v?.at>Date.now()-86400000))))}catch{}}
 document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-browser614],[data-calendar614]');if(!b)return;
 if(b.hasAttribute('data-calendar614'))return export614(b.form);
 const msg=$('#feedback614');
 if(localStorage.getItem(notifyKey)==='on'){localStorage.removeItem(notifyKey);b.textContent='Enable browser alerts';msg.textContent='Browser alerts disabled. In-app alerts remain available.';return}
 if(!window.Notification||!navigator.serviceWorker?.controller){msg.textContent='Browser alerts need a supported installed or HTTPS app. Use the calendar file here.';return}
 try{if(await Notification.requestPermission()==='granted'){localStorage.setItem(notifyKey,'on');b.textContent='Disable browser alerts';msg.textContent='Browser alerts enabled for this device while LOCK IN runs.';scan()}else msg.textContent='Permission not granted. In-app alerts still work.'}catch{msg.textContent='Browser alerts unavailable. Use Add to calendar.'}
 });
 setInterval(scan,15000);window.addEventListener('focus',scan);document.addEventListener('visibilitychange',scan);
 new MutationObserver(scan).observe($('#page'),{childList:true});scan()
}

wire555();
queueMicrotask(bind614);
function clock613(v){
 if(!/^\d\d:\d\d$/.test(v||''))return '';
 const h=Number(v.slice(0,2));return (h%12||12)+v.slice(2)+(h<12?' AM':' PM')
}
function spoken628(raw){
 const words={una:1,dos:2,tres:3,kuwatro:4,kwatro:4,singko:5,sais:6,seis:6,siyete:7,syete:7,otso:8,nuebe:9,nwebe:9,diyes:10,dyis:10,onse:11,dose:12};
 const m=raw.match(/\s+(?:(?:ng|nang)\s+)?(?:ala[s]?[\s-]+)?([a-z]+|0?[1-9]|1[0-2])(?:(?:\s+y\s+(medya|media))|:([0-5]\d))?\s+(?:(?:ng|nang|sa)\s+)?(umaga|madaling[\s-]?araw|tanghali|hapon|gabi|hatinggabi|hating gabi|[ap]\.?m\.?)[.!?]?$/i);
 if(!m)return raw;
 const hour=Number(m[1])||words[m[1].toLowerCase()],period=m[4].toLowerCase();
 if(!Number.isInteger(hour))return raw;
 const pm=/^(p|hapon|gabi|tanghali)/.test(period);
 return raw.slice(0,m.index)+' '+hour+':'+(m[2]?'30':m[3]||'00')+(pm?'pm':'am')
}
function month632(day,now=new Date()){
 const y=now.getFullYear(),m=now.getMonth(),last=new Date(y,m+1,0).getDate();
 const target=Math.min(day,last);
 return String(target>=now.getDate()?target-now.getDate():last-now.getDate()+Math.min(day,new Date(y,m+2,0).getDate()))
}
function parse613(raw,fallback){
 const end=raw.trim().match(/^(.+?)\s+(?:hanggang|until)\b(.*)$/i);
 if(!end)return schedule634(raw,fallback);
 const plan=schedule634(end[1].trim(),fallback);
 if(!plan?.repeat)return schedule634(raw,fallback);
 const months='january february march april may june july august september october november december enero pebrero marso abril mayo hunyo hulyo agosto setyembre oktubre nobyembre disyembre'.split(' ');
 const s=end[2].trim().toLowerCase().replace(/[.!?]$/,'').replace(/,/g,' ').replace(/\s+/g,' ');
 const iso=s.match(/^(\d{4})-(\d\d)-(\d\d)$/),md=s.match(/^([a-z]+) (\d{1,2})(?:st|nd|rd|th)? (\d{4})$/),dm=s.match(/^(\d{1,2}) ([a-z]+) (\d{4})$/);
 const y=Number(iso?.[1]||md?.[3]||dm?.[3]),m=iso?Number(iso[2]):months.indexOf(md?.[1]||dm?.[2])%12+1,d=Number(iso?.[3]||md?.[2]||dm?.[1]);
 if(!(y>=1000&&m>=1&&m<=12&&d>=1&&d<=new Date(y,m,0).getDate()))return {error:'Check the end date. Try Agosto 26, 2027 or 2027-08-26.'};
 const until633=y+'-'+pad(m)+'-'+pad(d);
 if(until633<shiftDays(localDate(),+plan.when))return {error:'End date must be on or after the first task.'};
 return {...plan,until633}
}
function schedule634(raw,fallback){
 const text=raw.trim();
 const monthly=text.match(/\b(?:tuwing\s+(?:ika[- ]?)?(\d{1,2})\s+ng\s+(?:bawat\s+)?buwan|(?:every|on the)\s+(\d{1,2})(?:st|nd|rd|th)?\s+of\s+(?:the|each|every)\s+month)\b/i);
 if(monthly){
 const repeatDay=Number(monthly[1]||monthly[2]);
 if(!repeatDay||repeatDay>31)return null;
 const left=text.slice(0,monthly.index).trim().replace(/,$/,'').trim(),right=text.slice(monthly.index+monthly[0].length).replace(/^[,\s]+|[.!?]+$/g,'').trim();
 const rest=[left,right].filter(Boolean).join(' ');
 if(!rest)return null;
 const parsed=once630(rest,'');
 if(left&&right&&(!parsed?.time||parsed.title!==left))return null;
 if(parsed&&(!parsed.time||parsed.when!=='0'))return null;
 return {title:parsed?.title||rest,time:parsed?.time||'',when:month632(repeatDay),repeat:'monthly',repeatDay}
 }
 const m=text.match(/\b(?:araw[- ]araw|every day|every weekday|linggo[- ]linggo|every week|(?:tuwing|every)\s+(sunday|monday|tuesday|wednesday|thursday|friday|saturday|lunes|martes|miyerkules|huwebes|biyernes|sabado|linggo))\b/i);
 if(!m)return once630(raw,fallback);
 const left=text.slice(0,m.index).trim().replace(/,$/,'').trim(),right=text.slice(m.index+m[0].length).replace(/^[,\s]+|[.!?]+$/g,'').trim();
 const rest=[left,right].filter(Boolean).join(' ');
 if(!rest)return null;
 const parsed=once630(rest,'');
 if(left&&right&&(!parsed?.time||parsed.title!==left))return null;
 if(parsed&&(!parsed.time||parsed.when!=='0'))return null;
 const repeat=m[1]||/^(linggo|every week$)/i.test(m[0])?'weekly':m[0].toLowerCase()==='every weekday'?'weekdays':'daily';
 let when=m[1]?tail629('Task '+m[1],'0').when:fallback||'0';
 if(repeat==='weekdays'){
 const d=(new Date().getDay()+Number(when))%7;
 if(d===6||d===0)when=String(Number(when)+(d===6?2:1))
 }
 return {title:parsed?.title||rest,time:parsed?.time||'',when,repeat}
}
function once630(raw,fallback){
 const text=raw.trim();
 // Only consume a leading schedule if it contains an explicit time.
 for(const gap of [...text.matchAll(/,?\s+/g)].reverse()){
  if(gap.index>85)continue;
  const prefix=text.slice(0,gap.index);
  if(!/(?:[ap]\.?m\.?|umaga|araw|tanghali|hapon|gabi|:\d\d)[.!?]?$/i.test(prefix))continue;
  const plan=tail629('Task '+prefix.replace(/,\s+/g,' '),fallback);
  if(!plan?.time||plan.title!=='Task')continue;
  const title=text.slice(gap.index+gap[0].length).trim();
  if(!title||/^(?:[ap]\.?m\.?|ng umaga|ng gabi|ng hapon)(?:\s|$)/i.test(title))continue;
  if(tail629(title,fallback)?.time)return null;
  return {...plan,title}
 }
 return tail629(text,fallback)
}
function tail629(raw,fallback){
 let title=spoken628(raw.trim()),time='',when=fallback;
 const tm=title.match(/\s+(?:(?:at|ng|nang|alas)\s+)?(?:(0?[1-9]|1[0-2])(?::([0-5]\d))?\s*([ap])\.?m\.?|([01]?\d|2[0-3]):([0-5]\d))$/i);
 if(tm){
 time=pad(tm[4]!==undefined?Number(tm[4]):Number(tm[1])%12+(tm[3].toLowerCase()==='p'?12:0))+':'+(tm[2]||tm[5]||'00');
 title=title.slice(0,tm.index).trim();if(when==='')when='0'
 }
 const date=title.match(/\s+(?:(?:on|sa)\s+)?(today|ngayon|mamaya|tomorrow|bukas|monday|tuesday|wednesday|thursday|friday|saturday|sunday|lunes|martes|miyerkules|huwebes|biyernes|sabado|linggo)$/i);
 if(date){
 const word=date[1].toLowerCase(),week=['sunday','monday','tuesday','wednesday','thursday','friday','saturday','linggo','lunes','martes','miyerkules','huwebes','biyernes','sabado'],i=week.indexOf(word);
 when=i>=0?String((i%7-new Date().getDay()+7)%7):['bukas','tomorrow'].includes(word)?'1':'0';
 title=title.slice(0,date.index).trim()
 }
 if(!title||(!date&&!tm))return null;
 return {title,when,time}
}
function dates635(p){
 const first=p.first||shiftDays(localDate(),Number(p.when)),end=p.until633;
 const days=(Date.parse(end)-Date.parse(first))/86400000;
 let count=days+1,last=end;
 if(p.repeat==='weekly'){
 count=Math.floor(days/7)+1;last=shiftDays(first,(count-1)*7)
 }else if(p.repeat==='weekdays'){
 count=Math.floor((days+1)/7)*5;
 const start=parseDate(first).getDay();
 for(let i=0;i<(days+1)%7;i++){const day=(start+i)%7;if(day>0&&day<6)count++}
 if(start===0||start===6)count++;const finalDay=parseDate(end).getDay();
 if(finalDay===0||finalDay===6)last=shiftDays(end,finalDay===0?-2:-1);if(last<first)last=first
 }else if(p.repeat==='monthly'){
 const a=parseDate(first),b=parseDate(end),target=p.repeatDay||a.getDate();
 let m=b.getMonth(),y=b.getFullYear();
 const due=()=>new Date(y,m,Math.min(target,new Date(y,m+1,0).getDate()));
 if(due().getDate()>b.getDate())m--;
 last=localDate(due());count=(y-a.getFullYear())*12+m-a.getMonth()+1
 }
 return '<small class="dates635">'+count+' scheduled '+(count===1?'date':'dates')+' &middot; Last '+esc(parseDate(last).toLocaleDateString('en-PH',{month:'short',day:'numeric',year:'numeric'}))+'</small>'
}
function preview613(title,when,off){
 const p=parse613(title,when);if(p?.error)return off?'<span>Keeping original text</span><button type="button" data-toggle613>Use schedule</button>':'<span role="alert">'+esc(p.error)+'</span><button type="button" data-toggle613>Keep text</button>';
 if(!p)return '';
 return `<span>${off?'Keeping original text':esc(p.title)+' &middot; '+(p.repeat==='weekly'?parseDate(shiftDays(localDate(),+p.when)).toLocaleDateString('en-PH',{weekday:'short'})+', ':'')+esc(shortDate(shiftDays(localDate(),+p.when)))+' '+clock613(p.time)+(p.repeat?' &middot; '+repeats615[p.repeat]+(p.repeatDay?' on day '+p.repeatDay+(p.repeatDay>28?' (last day if shorter)':''):''):'')+(p.until633?' &middot; Until '+esc(p.until633):'')+(p.time?' &middot; 10 min alert':'')+(p.until633?dates635(p):'')}</span><button type="button" data-toggle613>${off?'Use schedule':'Keep text'}</button>`
}
function bind613(){
 document.addEventListener('input',e=>{
 const f=e.target.closest('#quick555');if(!f)return;
 if(e.target.name==='title'||e.target.name==='when')draft555.off613=e.target.name==='when';save623();
 $('#preview613').innerHTML=preview613(f.elements.title.value,f.elements.when.value,draft555.off613)
 });
 document.addEventListener('click',e=>{
 if(!e.target.closest('[data-toggle613]'))return;
 const f=$('#quick555');draft555.off613=!draft555.off613;save623();
 $('#preview613').innerHTML=preview613(f.elements.title.value,f.elements.when.value,draft555.off613)
 })
}
bind613();


function fund546(grab,cash,target,change,pending){
 const inputs=[grab,cash,target,change,pending];
 if(inputs.some(x=>x==null||String(x).trim()===''||!Number.isFinite(+x)||+x<0||+x>1e9||Math.abs(+x*100-Math.round(+x*100))>0.0001))return '<p>Enter valid Grab and cash balances and reserve amounts to calculate.</p>';
 const [g,c,t,m,p]=inputs.map(x=>Math.round(+x*100));
 if(!t||m>t||p>c)return '<p>Use a positive target. Minimum change cannot exceed the target. Pending cash cannot exceed cash on hand.</p>';
 const available=c-p,total=g+available,keep=Math.max(m,t-g),extra=Math.max(0,available-keep),gap=Math.max(0,t-total),short=Math.max(0,m-available),fmt=n=>money(n/100);
 return `<div class="fund546-grid"><div>Operating fund<strong>${fmt(total)}</strong></div><div>Keep in cash<strong>${fmt(keep)}</strong></div><div>Cash above reserve<strong>${fmt(extra)}</strong></div></div><p>${gap?fmt(gap)+' below target.':'Combined target met.'} ${short?fmt(short)+' short on change.': 'Change covered.'} ${Math.max(0,t-g-m)?'Cash held toward top-up: '+fmt(Math.min(Math.max(0,available-m),t-g-m))+'.':''}</p><small>Excludes GCash and ${fmt(p)} pending cash. Excess is physical cash only, before other bills and expenses.</small>`
}
function fundFields546(current,vals){
 const target=data.settings.fundGoal546??5000,change=data.settings.change546??1500,pending=current?.pending546??0;
 const field=(name,label,value,min)=>`<label class="input-label">${label}<input class="field" type="number" name="${name}" min="${min}" max="1000000000" step="0.01" required value="${esc(value)}"></label>`;
 return `<section class="fund546"><span class="eyebrow">GRAB / OPERATING CASH</span><h3>Daily reserve</h3><div class="fund546-grid">${field('fundGoal','Combined target (PHP)',target,0.01)}${field('changeMin','Minimum change (PHP)',change,0)}${field('pendingCash','Unsettled cash (PHP)',pending,0)}</div><p>Enter only COD or other cash still owed and included in your cash balance. Skip amounts already settled through Grab.</p><div id="fund546-result" aria-live="polite">${fund546(vals.grab,vals.cash,target,change,pending)}</div><p id="fund546-status">${current?'Saved today':'Preview only'} &middot; Save balances to keep these values.</p></section>`
}
function wire546(){
 document.addEventListener('input',e=>{
 const form=e.target.closest('#daily-accounts-form');if(!form)return;
 const {grab,cash,fundGoal,changeMin,pendingCash}=form.elements;
 $('#fund546-result').innerHTML=fund546(grab.value,cash.value,fundGoal.value,changeMin.value,pendingCash.value);
 $('#fund546-status').textContent='Unsaved preview';
 })
}
function balance550(){
 const day=localDate(),rows=(Array.isArray(data.settings.dailyAccountHistory)?data.settings.dailyAccountHistory:[]).filter(x=>x&&/^\d{4}-\d\d-\d\d$/.test(x.date)&&x.date<=day&&Number.isFinite(+x.total)).sort((a,b)=>b.date.localeCompare(a.date));
 return {day,rows,current:rows.find(x=>x.date===day),prev:rows.find(x=>x.date<day)}
}
function difference550(total,prev){
 if(!prev)return 'First entry';
 const n=Math.round(total*100)-Math.round(prev.total*100);
 return n?`<span class="${n>0?'money-positive':'money-negative'}">${n>0?'+':'&minus;'}${money(Math.abs(n)/100)}</span>`:'No change'
}
function figures550(total,prev,day){
 const label=prev?(day===localDate()&&prev.date===shiftDays(day,-1)?'vs yesterday':'vs '+esc(prev.date)):'First entry';
 return `<div><small>${day===localDate()?'Total today':'Total on '+esc(day)}</small><strong>${total==null?'&mdash;':money(total)}</strong></div><div><small>Change ${prev?label:''}</small><strong>${total==null?'&mdash;':difference550(total,prev)}</strong>${prev?`<small>Previous total &middot; ${money(prev.total)}</small>`:''}</div>`
}
function summary554(entries,start,end,first){
 if(!end)return '<p class="summary554-empty">No balances saved this month.</p>';
 const values=new Map(entries.map(r=>[r.date,Math.round(r.total*100)]));
 values.set(start.date,Math.round(start.total*100));
 let peak=0,dates=[],pairs=0;
 for(const row of entries){
 const prev=values.get(shiftDays(row.date,-1));
 if(prev===undefined)continue;
 pairs++;
 const gain=values.get(row.date)-prev;
 if(gain>peak){peak=gain;dates=[row.date]}
 else if(gain===peak&&gain>0)dates.push(row.date)
 }
 const card=(title,value,caption)=>`<div><small>${title}</small><strong>${value}</strong><small>${caption}</small></div>`;
 const comparable=start.date!==end.date;
 const best=peak?`<div><small>Best daily increase</small><strong class="money-positive">+${money(peak/100)}</strong>${dates.reverse().map(d=>`<button type="button" data-day553="${d}">${esc(shortDate(d))}</button>`).join(' ')}</div>`:card('Best daily increase','&mdash;',pairs?'No daily increase':'No consecutive entries');
 return `<section aria-label="Monthly financial summary" class="summary554">
 ${card(start.date<first?'Opening balance':'First saved balance',money(start.total),esc(shortDate(start.date)))}
 ${card('Latest balance',money(end.total),esc(shortDate(end.date)))}
 ${card('Balance change',comparable?difference550(end.total,start):'&mdash;',comparable?'Between shown dates':'One more entry needed')}
 ${best}</section><p class="hint554">Best day compares consecutive dates only. Balance changes include spending and other transfers.</p>`
}
function calendar553(selected=localDate()){
 const {day,rows}=balance550(),month=selected.slice(0,7),first=month+'-01',dt=parseDate(first),next=localDate(new Date(dt.getFullYear(),dt.getMonth()+1,1)),last=shiftDays(next,-1);
 const oldest=[shiftDays(day,-364),rows.at(-1)?.date||day].sort()[0],lookup=new Map(rows.map((x,i)=>[x.date,i]));
 const entries=rows.filter(r=>r.date.startsWith(month)),end=entries[0],start=rows.find(r=>r.date===shiftDays(first,-1))||entries.at(-1);
 const cells=['Mo','Tu','We','Th','Fr','Sa','Su'].map(x=>`<small>${x}</small>`).join('')+'<i></i>'.repeat((dt.getDay()+6)%7);
 let html=cells;
 for(let n=1;n<=Number(last.slice(8));n++){
 const d=month+'-'+pad(n),i=lookup.get(d),r=rows[i],prev=rows[i+1],delta=r&&prev?Math.round(r.total*100)-Math.round(prev.total*100):0;
 const tag=d>day?'':!r?'&middot;':!prev?'Start':delta>0?'+':delta<0?'&minus;':'=';
 const desc=!r?'No entry':!prev?'First entry':delta>0?'Increase':delta<0?'Decrease':'No change';
 html+=`<button type="button" data-day553="${d}" aria-label="${d} ${desc}" aria-pressed="${d===selected}" class="${delta>0?'gain':delta<0?'loss':r?'flat':''}" ${d>day?'disabled':''} ${d===day?'aria-current="date"':''}>${n}<b>${tag}</b></button>`
 }
 const i=lookup.get(selected),r=rows[i],prev=rows[i+1];
 return `<section id="money553" class="card card-pad"><span class="eyebrow">MONEY CALENDAR</span><div class="month553"><button class="btn" aria-label="Previous month" data-day553="${shiftDays(first,-1)}" ${first<=oldest?'disabled':''}>&larr;</button><h3>${dt.toLocaleDateString('en-PH',{month:'long',year:'numeric'})}</h3><button class="btn" aria-label="Next month" data-day553="${next<=day?next:day}" ${next>day?'disabled':''}>&rarr;</button></div>
 <div class="month553"><small>${entries.length} days saved</small><button class="btn btn-small" data-day553="${day}">Today</button></div>
 ${summary554(entries,start,end,first)}
 <div class="grid553">${html}</div><p class="legend553">+ Increase &nbsp; &minus; Decrease &nbsp; = Same &nbsp; &middot; No entry</p>
 <div class="info553" aria-live="polite"><b>${esc(shortDate(selected))} &middot; ${r?money(r.total):'No entry'}</b>
 ${r?`<p>${difference550(r.total,prev)} ${prev?'vs '+esc(shortDate(prev.date)):''}</p><small>Cash ${money(r.cash)} &middot; GCash ${money(r.gcash)} &middot; Grab ${money(r.grab)}</small>`:''}
 ${selected>=shiftDays(day,-364)?`<button class="btn" data-edit553="${selected}">${r?'Edit':'Add'} balance</button>`:''}</div></section>`
}
function bind553(){
 document.addEventListener('click',e=>{
 const b=e.target.closest('#money553 button');if(!b)return;
 const {day553,edit553}=b.dataset;
 if(day553){
 const old=$('#money553'),top=old.getBoundingClientRect().top;
 old.outerHTML=calendar553(day553);
 const next=$('#money553');window.scrollBy({top:next.getBoundingClientRect().top-top,behavior:'instant'});
 next.querySelector('.grid553 [aria-pressed=true]')?.focus({preventScroll:true})
 }
 if(edit553){switch552(edit553);if($('#daily-accounts-form').dataset.day===edit553)$('#daily-accounts-panel').scrollIntoView({behavior:'instant',block:'start'})}
 })
}
bind553();
function delta646(value,previous){
 if(previous==null||!Number.isFinite(+previous))return '';
 if(value==null||value===''||!Number.isFinite(+value))return 'Prev '+money(previous);
 return difference550(+value,{total:+previous})
}
function compare646(prev){
 return prev?'Compared with '+esc(shortDate(prev.date)):'First entry &middot; no earlier balance'
}
const accounts647=['cash','gcash','grab'];
function valid647(n){return n!=null&&String(n).trim()!==''&&Number.isFinite(+n)&&+n>=0&&+n<=1e9}
function blanks647(f,prev){
 return accounts647.filter(k=>valid647(prev?.[k])&&f.elements[k].value===''&&!f.elements[k].validity.badInput)
}
function copied647(f){return accounts647.filter(k=>f.elements[k].dataset.copied647!==undefined)}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-fill647]');if(!b)return;
 const f=b.form,prev=balance550().rows.find(x=>x.date<f.dataset.day);
 const copied=copied647(f),undo=copied.length>0,keys=undo?copied:blanks647(f,prev);
 if(!keys.length)return;
 const clean=!f.dataset.dirty;
 for(const k of keys){
 const el=f.elements[k];
 if(undo){if(el.value===el.dataset.copied647)el.value='';delete el.dataset.copied647}
 else{el.value=String(Math.round(+prev[k]*100)/100);el.dataset.copied647=el.value}
 }
 if(!undo&&clean)f.dataset.clean647='1';
 f.dispatchEvent(new Event('input',{bubbles:true}));
 if(undo&&f.dataset.clean647){delete f.dataset.dirty;delete f.dataset.clean647}
 $('#status550').textContent=undo?'Copied amounts cleared.':'Check copied amounts before saving.'
});
function refresh646(f,prev){
 const b=f.querySelector('[data-fill647]'),copied=copied647(f);
 b.hidden=!copied.length&&!blanks647(f,prev).length;
 b.textContent=copied.length?'Undo fill':'Fill blanks from last entry';
 f.querySelector('.compare646').innerHTML=compare646(prev);
 for(const k of ['cash','gcash','grab']){
 const el=f.elements[k];
 f.querySelector('[data-change646="'+k+'"]').innerHTML=delta646(el.validity.valid?el.value:null,prev?.[k])
 }
}
function dailyAccountsPanel(){
 const {day,rows,current,prev}=balance550();
 const field=(name,label)=>`<label><span class="head646">${label}<small data-change646="${name}">${delta646(current?.[name],prev?.[name])}</small></span><input class="field" name="${name}" type="number" inputmode="decimal" min="0" max="1000000000" step="0.01" required placeholder="0.00" value="${esc(current?.[name]??'')}"></label>`;
 return `<section class="card card-pad" id="daily-accounts-panel"><span class="eyebrow">DAILY BALANCE</span><h2 id="title552">Today&rsquo;s money</h2><div class="date552"><input class="field" id="date552" type="date" aria-label="Balance date" min="${shiftDays(day,-364)}" max="${day}" value="${day}"><button type="button" class="btn" data-switch552="${shiftDays(day,-1)}">Yesterday</button><button type="button" class="btn" data-switch552="${day}">Today</button></div>
 <form id="daily-accounts-form" data-day="${day}"><p class="compare646 small muted">${compare646(prev)}</p><button type="button" class="btn btn-small" data-fill647 ${!current&&accounts647.some(k=>valid647(prev?.[k]))?"":"hidden"}>Fill blanks from last entry</button><div class="fields550">${field('cash','Cash on hand')}${field('gcash','GCash')}${field('grab','Grab balance')}</div>
 <div id="fig550" aria-live="polite">${figures550(current?.total,prev,day)}</div>
 <button class="btn btn-primary" type="submit">${current?'Update today':'Save today'}</button> <small id="status550" role="status">${current?'Saved today':'Enter all three balances in PHP.'}</small><button type="button" class="btn btn-small" data-discard648 hidden>Discard draft</button></form><div id="next649"></div>
 <p class="small muted">Transfers between accounts leave your total unchanged.</p></section>
 <details class="history646"><summary>Calendar &amp; balance history</summary>${calendar553()}<div class="f544-head"><h3>Balance history</h3><button class="btn btn-small" data-act="daily-accounts-export">Export CSV</button></div>
 ${rows.length?rows.slice(0,30).map((r,i)=>`<details class="hist550"><summary><span>${esc(r.date)}</span><b>${money(r.total)}</b><span>${difference550(r.total,rows[i+1])}</span></summary><p>Cash ${money(r.cash)} &middot; GCash ${money(r.gcash)} &middot; Grab ${money(r.grab)}</p>${rows[i+1]?`<small>Compared with ${esc(rows[i+1].date)}</small>`:''}${r.date>=shiftDays(day,-364)?`<button class="btn btn-small" data-switch552="${esc(r.date)}">Edit balance</button>`:''}</details>`).join(''):'<p>Save a balance today to start tracking changes.</p>'}</details>`
}
function pulse550(){
 const {current,prev,day}=balance550();
 return `<section class="shift-pulse"><div><span class="eyebrow">TOTAL BALANCE / TODAY</span><h3>${current?money(current.total):'No entry yet'}</h3><small>${current?difference550(current.total,prev)+(prev?' vs '+esc(prev.date):''):prev?'Last saved '+esc(prev.date)+' &middot; '+money(prev.total):'Cash + GCash + Grab'}</small></div><div class="shift-actions"><button class="btn btn-primary" data-act="nav" data-page="finance">${current?'Update balances':'Enter balances'}</button></div></section>`
}
function next649(day,total){
 const slot=document.getElementById('next649');
 if(!slot)return;
 slot.replaceChildren();
 if(total==null||day===localDate())return;
 const next=balance550().rows.filter(r=>r.date>day).at(-1);
 if(!next)return;
 slot.innerHTML='<div><small>Next saved balance</small><strong>'+money(next.total)+'</strong><small>'+difference550(next.total,{total})+' vs '+esc(shortDate(day))+'</small></div><button type="button" class="btn btn-small" data-switch552="'+esc(next.date)+'">View '+esc(shortDate(next.date))+' &#8594;</button>'
}
function switch552(day){
 const f=$('#daily-accounts-form'),picker=$('#date552');
 if(!f||!picker)return;
 const today=localDate(),restore=()=>picker.value=f.dataset.day;
 if(!/^\d{4}-\d\d-\d\d$/.test(day)||day>today||day<shiftDays(today,-364)||localDate(parseDate(day))!==day){restore();return}
 if(f.dataset.day===day){restore();return}
 if(f.dataset.dirty&&!confirm('Discard the unsaved balance changes and switch dates?')){restore();return}
 const {rows}=balance550(),saved=rows.find(x=>x.date===day),prev=rows.find(x=>x.date<day);
 clear648();f.querySelector('[data-discard648]').hidden=true;picker.value=day;f.dataset.day=day;delete f.dataset.dirty;delete f.dataset.clean647;for(const k of accounts647)delete f.elements[k].dataset.copied647;
 for(const k of ['cash','gcash','grab'])f.elements[k].value=saved?.[k]??'';
 refresh646(f,prev);next649(day,saved?.total);$('#fig550').innerHTML=figures550(saved?.total,prev,day);
 $('#status550').textContent=saved?'Saved entry':'Enter all three balances in PHP.';
 f.querySelector('button[type=submit]').textContent=(saved?'Update ':'Save ')+(day===today?'today':day);
 $('#title552').textContent=day===today?'Today\u2019s money':'Balance for '+day;
 $('#daily-accounts-panel').scrollIntoView({block:'start',behavior:'instant'})
}
function bind552(){
 document.addEventListener('change',e=>{if(e.target.id==='date552')switch552(e.target.value)});
 document.addEventListener('click',e=>{const b=e.target.closest('[data-switch552]');if(b)switch552(b.dataset.switch552)})
}
bind552();
const draftKey648='lockin.money.draft';
let temp648=null;
function base648(day){
 const row=balance550().rows.find(x=>x.date===day);
 return JSON.stringify(row?accounts647.map(k=>String(row[k])):null)
}
function clear648(){
 temp648=null;
 try{sessionStorage.removeItem(draftKey648)}catch{}
}
function keep648(f){
 const day=f.dataset.day,values=accounts647.map(k=>f.elements[k].value);
 const base=base648(day),same=base==='null'?values.every(v=>v===''):base===JSON.stringify(values);
 const discard=f.querySelector('[data-discard648]');
 discard.hidden=same;
 if(same){clear648();delete f.dataset.dirty;return}
 temp648={day,base,values,copied:copied647(f)};
 try{sessionStorage.setItem(draftKey648,JSON.stringify(temp648))}catch{}
}
function resume648(){
 const f=$('#daily-accounts-form');if(!f)return;
 let d=temp648;
 try{if(!d)d=JSON.parse(sessionStorage.getItem(draftKey648))}catch{}
 if(!d)return;
 if(typeof d.day!=='string'||d.day>localDate()||d.day<shiftDays(localDate(),-364)||d.base!==base648(d.day)||!Array.isArray(d.values)||d.values.length!==3){clear648();return}
 if(f.dataset.day!==d.day)switch552(d.day);
 if(f.dataset.day!==d.day)return;
 accounts647.forEach((k,i)=>{const input=f.elements[k];input.value=d.values[i];if(d.copied?.includes(k))input.dataset.copied647=input.value});
 f.dispatchEvent(new Event('input',{bubbles:true}));
 $('#status550').textContent='Draft restored for '+d.day+'. Review before saving.'
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-discard648]');if(!b||!confirm('Discard these unsaved amounts? Saved balances will stay unchanged.'))return;
 const day=b.form.dataset.day;clear648();render();if(day!==localDate())switch552(day)
});
function wire550(){
 document.addEventListener('input',e=>{
 const f=e.target.closest('#daily-accounts-form');if(!f)return;
 if(e.target!==f){delete e.target.dataset.copied647;delete f.dataset.clean647}f.dataset.dirty='1';const day=f.dataset.day,prev=balance550().rows.find(x=>x.date<day),fields=[...f.querySelectorAll('input')];
 const total=fields.every(x=>x.validity.valid)?fields.reduce((n,x)=>n+Math.round(x.valueAsNumber*100),0)/100:null;
 refresh646(f,prev);next649(day,total);$('#fig550').innerHTML=figures550(total,prev,day);$('#status550').textContent='Unsaved preview';keep648(f)
 })
}
wire550();
function cashOnHandPanel(){
 const hasBalance=data.settings.cashOnHand!==undefined&&data.settings.cashOnHand!==null&&data.settings.cashOnHand!==''&&Number.isFinite(Number(data.settings.cashOnHand))&&Number(data.settings.cashOnHand)>=0;
 const updated=String(data.settings.cashOnHandUpdatedAt||'');
 const history=Array.isArray(data.settings.cashOnHandHistory)?data.settings.cashOnHandHistory.filter(x=>x&&Number.isFinite(Number(x.amount))&&Number(x.amount)>=0&&typeof x.date==='string').slice(-7).reverse():[];
 const historyHtml=history.length?'<div class="section-head" style="margin-top:16px"><h4 class="section-title">Recent check-ins</h4></div><div class="list-card">'+history.map(x=>'<div class="row-item"><div class="main-info"><div class="item-title">'+money(Number(x.amount))+'</div><div class="item-sub">'+esc(shortDate(x.date))+(x.time?' · '+esc(x.time):'')+'</div></div></div>').join('')+'</div>':'<p class="small muted" style="margin-top:12px">Your saved check-ins will appear here after you record a balance.</p>';
 const changeHtml=history.length>1?(()=>{const delta=Number(history[0].amount)-Number(history[1].amount);return '<div class="week-finance" style="margin-top:10px"><div><span class="eyebrow">CHANGE SINCE PREVIOUS CHECK-IN</span><strong class="'+(delta<0?'money-negative':'money-positive')+'">'+(delta>0?'+':delta<0?'−':'')+money(Math.abs(delta))+'</strong><span class="small muted">Balance difference only — not income or spending attribution.</span></div></div>'})():'';
 return '<section class="card card-pad" id="cash-on-hand-panel"><div class="card-head"><div><span class="eyebrow">MANUAL BALANCE SNAPSHOT</span><h3>Cash on Hand Check-in</h3><p class="small muted">Record the money you actually have across cash, bank, and e-wallets.</p><div class="section-actions"><button class="btn btn-small" data-act="cash-history-export">Export history CSV</button></div></div></div><div class="week-finance"><div><span class="eyebrow">LAST CONFIRMED BALANCE</span><strong>'+ (hasBalance?money(Number(data.settings.cashOnHand)):'Not recorded') +'</strong><span class="small muted">'+(hasBalance&&parseDate(updated).toString()!=='Invalid Date'?'Updated '+esc(shortDate(updated)):'Enter a balance below to start')+'</span></div></div>'+changeHtml+'<form id="cash-check-form" style="margin-top:14px"><div class="input-group"><label class="input-label" for="cash-on-hand-input">Actual available balance (₱)</label><input class="field" id="cash-on-hand-input" name="cashOnHand" type="number" min="0" max="1000000000" step="0.01" required inputmode="decimal" placeholder="e.g. 1250" value="'+(hasBalance?esc(Number(data.settings.cashOnHand)):'')+'"></div><button class="btn btn-primary" type="submit">Save balance snapshot</button></form>'+historyHtml+'<p class="small muted">This is a manual snapshot, not an automatic bank or GCash connection. It does not change when you record transactions. Update it after checking your real balances. Your weekly recorded net is separate.</p></section>';
}
function billPressurePanel(){
 const hasBalance=data.settings.cashOnHand!==undefined&&data.settings.cashOnHand!==null&&data.settings.cashOnHand!==''&&Number.isFinite(Number(data.settings.cashOnHand))&&Number(data.settings.cashOnHand)>=0;
 const snapshotDate=String(data.settings.cashOnHandUpdatedAt||''),snapshotParsed=parseDate(snapshotDate),todayParsed=parseDate(localDate());
 const ageDays=!snapshotDate||isNaN(snapshotParsed)||isNaN(todayParsed)?null:Math.floor((todayParsed-snapshotParsed)/86400000);
 const stale=ageDays===null||ageDays<0||ageDays>7;
 const bills=weekBillSummary(),obligations=bills.dueAmount+bills.overdueAmount;
 const remaining=hasBalance?Number(data.settings.cashOnHand)-obligations:null;
 const result=hasBalance?'<div class="week-finance" style="margin-top:12px"><div><span class="eyebrow">LATEST CASH SNAPSHOT</span><strong>'+money(Number(data.settings.cashOnHand))+'</strong><span class="small muted">'+(snapshotDate?'Updated '+esc(shortDate(snapshotDate)):'Date not recorded')+'</span></div><div><span class="eyebrow">SAVED BILL OBLIGATIONS</span><strong>'+money(obligations)+'</strong><span class="small muted">'+bills.overdue.length+' overdue bill(s) + '+bills.upcoming.length+' due in next 7 days</span></div><div><span class="eyebrow">'+(remaining<0?'POTENTIAL SHORTFALL':'ESTIMATED REMAINING')+'</span><strong class="'+(remaining<0?'money-negative':'money-positive')+'">'+(remaining<0?'−':'')+money(Math.abs(remaining))+'</strong></div></div>':'<p class="small muted" style="margin-top:10px">Record your actual balance in Cash on Hand Check-in above to calculate this estimate.</p>';
 return '<section class="card card-pad" id="bill-pressure-panel"><div class="card-head"><div><span class="eyebrow">BILL PRESSURE CHECK</span><h3>Estimated Cash After Saved Bills</h3><p class="small muted">A planning estimate using your manual balance snapshot and saved unpaid bill schedules.</p></div></div>'+result+(stale?'<p class="note warn" style="margin-top:12px">'+(hasBalance?'Your cash snapshot is more than 7 days old or has no valid date. Update it before relying on this estimate.':'No recent cash snapshot is available yet.')+'</p>':'')+'<p class="small muted">This is not a safe-to-spend amount. It subtracts only saved overdue bills and bills due within 7 days. It excludes food, fuel, daily living costs, unrecorded expenses, and income you have not received. Check whether bills were already paid outside LOCK IN before relying on the estimate.</p></section>';
}
function weeklyMoneyOverview(){
 const end=localDate(),start=shiftDays(end,-6),records=data.transactions.filter(t=>t&&typeof t.date==="string"&&t.date>=start&&t.date<=end&&["income","expense"].includes(t.type)&&Number.isFinite(Number(t.amount))&&Number(t.amount)>0);
 const totals=financeTotals(records),net=totals.income-totals.expense;
 const previousEnd=shiftDays(start,-1),previousStart=shiftDays(start,-7);
 const previousRecords=data.transactions.filter(t=>t&&typeof t.date==="string"&&t.date>=previousStart&&t.date<=previousEnd&&["income","expense"].includes(t.type)&&Number.isFinite(Number(t.amount))&&Number(t.amount)>0);
 const previousTotals=financeTotals(previousRecords),previousNet=previousTotals.income-previousTotals.expense;
 const deltaLabel=(current,previous)=>{const difference=current-previous;return (difference>0?'+':difference<0?'−':'')+money(Math.abs(difference))};
 const grab=Array.from({length:7},(_,i)=>grabDaySummary(shiftDays(start,i)));
 const rows=Array.from({length:7},(_,i)=>{const day=shiftDays(start,i),tx=records.filter(t=>t.date===day),daily=financeTotals(tx),dailyNet=daily.income-daily.expense,g=grabDaySummary(day);return '<tr><td>'+esc(shortDate(day))+'</td><td>'+money(daily.income)+'</td><td>'+money(daily.expense)+'</td><td class="'+(dailyNet<0?'money-negative':'money-positive')+'">'+money(dailyNet)+'</td><td>'+money(g.net)+'</td></tr>'}).reverse().join('');
 const grabGross=grab.reduce((s,d)=>s+d.gross,0),grabCosts=grab.reduce((s,d)=>s+d.fuel+d.other,0),grabNet=grab.reduce((s,d)=>s+d.net,0);
 const daysWithRecords=new Set(records.map(t=>t.date)).size,daysWithoutRecords=7-daysWithRecords;
 const dailyTarget=Math.max(0,Number(data.settings.dailyGrabGoal)||0),weeklyTarget=dailyTarget*6,weeklyTargetPct=weeklyTarget?Math.min(100,Math.round(Math.max(0,grabNet)/weeklyTarget*100)):0;
 return '<section class="card card-pad" id="weekly-money-overview"><div class="card-head"><div><span class="eyebrow">LAST 7 CALENDAR DAYS</span><h3>Weekly Money Overview</h3><p class="small muted">All recorded transactions, plus a separate Grab operating breakdown.</p><div class="section-actions"><button class="btn btn-small" data-act="weekly-money-export">↓ Export weekly CSV</button></div></div></div><div class="stats-grid">'+stat('↗',money(totals.income),'All recorded income','green')+stat('↘',money(totals.expense),'All recorded expenses','red')+stat('≈',money(net),'Overall recorded net',net<0?'red':'green')+'</div><div class="week-compare" aria-label="Comparison with previous seven days"><div><span class="eyebrow">INCOME CHANGE</span><strong class="'+(totals.income>=previousTotals.income?'money-positive':'money-negative')+'">'+deltaLabel(totals.income,previousTotals.income)+'</strong><span class="small muted">Previous: '+money(previousTotals.income)+'</span></div><div><span class="eyebrow">EXPENSE CHANGE</span><strong class="'+(totals.expense<=previousTotals.expense?'money-positive':'money-negative')+'">'+deltaLabel(totals.expense,previousTotals.expense)+'</strong><span class="small muted">Previous: '+money(previousTotals.expense)+'</span></div><div><span class="eyebrow">NET CHANGE</span><strong class="'+(net>=previousNet?'money-positive':'money-negative')+'">'+deltaLabel(net,previousNet)+'</strong><span class="small muted">Previous net: '+money(previousNet)+'</span></div></div><p class="small muted" style="margin-top:8px">Changes compare the last 7 calendar days with the 7 days before that. They reflect recorded entries only.</p><p class="small muted" id="weekly-data-coverage" style="margin-top:8px">Data coverage: <strong>'+daysWithRecords+'/7 days</strong> have at least one recorded transaction. '+(daysWithoutRecords?daysWithoutRecords+' day(s) have no entries; that does not mean income was zero.':'Every day has at least one entry.')+'</p><div class="week-finance" style="margin-top:14px"><div><span class="eyebrow">GRAB INCOME</span><strong>'+money(grabGross)+'</strong></div><div><span class="eyebrow">GRAB COSTS</span><strong>'+money(grabCosts)+'</strong></div><div><span class="eyebrow">GRAB NET</span><strong class="'+(grabNet<0?'money-negative':'money-positive')+'">'+money(grabNet)+'</strong></div></div>'+(weeklyTarget?'<section class="card card-pad" id="weekly-grab-target" style="margin-top:14px"><div class="flex-between"><div><span class="eyebrow">WEEKLY GRAB NET TARGET · 6 WORKDAYS</span><h3 style="margin:6px 0">'+money(grabNet)+' / '+money(weeklyTarget)+'</h3></div><strong>'+weeklyTargetPct+'%</strong></div><div class="meter" style="margin-top:10px"><div style="width:'+weeklyTargetPct+'%"></div></div><p class="small muted" style="margin-top:8px">'+money(Math.max(0,weeklyTarget-grabNet))+' remaining. Weekly target = your saved daily net target × 6 workdays.</p></section>':'<p class="small muted" id="weekly-grab-target" style="margin-top:14px">Set a daily Grab net target to see your 6-day weekly goal.</p>')+'<details class="grab-history" style="margin-top:14px"><summary>Daily breakdown — latest first</summary><div class="grab-table-wrap"><table><thead><tr><th>Date</th><th>Income</th><th>Expenses</th><th>Overall net</th><th>Grab net</th></tr></thead><tbody>'+rows+'</tbody></table></div></details><p class="small muted">Transactions are included by their saved dates. Bill payments logged by LOCK IN count as expenses. Grab net excludes generic non-Grab categories except Fuel/Grab Fuel, which are treated as Grab fuel. Monthly net is not cash on hand; expenses may be missing or already deducted from payouts.</p></section>'
}
function financeOverview(ft){
 const day=localDate(),hist=data.settings.dailyAccountHistory,saved=Array.isArray(hist)&&hist.find(x=>x?.date===day);
 const g=grabDaySummary(day),goal=Math.max(0,Number(data.settings.dailyGrabGoal)||0),bs=weekBillSummary();
 const tile=(label,value,line,link,action,tone='')=>`<button type="button" class="f544-tile ${tone}" data-fjump="${link}"><span>${label}</span><strong>${value}</strong><small>${line}</small><b>${action} &rarr;</b></button>`;
 return `<header class="f544-head"><div><span class="eyebrow">FINANCE / ${day}</span><h2>Money overview</h2></div><button class="btn btn-primary" data-act="new-transaction">+ Add record</button></header>
 <div class="f544-grid">
 ${tile('Balances today',saved?money(['grab','gcash','cash'].reduce((s,k)=>s+(Number(saved[k])||0),0)):'No entry',saved?`Grab ${money(saved.grab)} &middot; GCash ${money(saved.gcash)} &middot; Cash ${money(saved.cash)}`:'Enter Grab, GCash and cash balances.','accounts','Update balances')}
 ${tile('Grab net today',money(g.net),goal?(g.net>=goal?'Target reached':money(goal-g.net)+' to target'):'Income less fuel and Grab costs','grab','Grab details',g.net<0?'loss':'mint')}
 ${tile('Bills due in 7 days',money(bs.dueAmount),bs.overdue.length?money(bs.overdueAmount)+' overdue separately':bs.upcoming.length+' scheduled &middot; None overdue','records','Bills & records',bs.overdue.length?'loss':'')}
 ${tile('Monthly net',money(ft.income-ft.expense),`In ${money(ft.income)} &middot; Out ${money(ft.expense)}`,'budget','Budget & goals',ft.income<ft.expense?'loss':'mint')}
 </div><div class="f544-fast"><button class="btn" data-act="grab-income">+ Grab income</button><button class="btn" data-act="grab-fuel">+ Fuel</button><button class="btn" data-act="new-bill">+ Bill</button></div>`
}
const financeOpen=new Set();
function financeGroup(id,title,html){
 return `<details class="f544-group" id="fin-${id}" ${financeOpen.has(id)?'open':''}><summary>${title}</summary>${html}</details>`
}
(function financeEvents(){
document.addEventListener('toggle',e=>{
 if(e.target.matches?.('.f544-group'))financeOpen[e.target.open?'add':'delete'](e.target.id.slice(4))
},true);
document.addEventListener('click',e=>{
 const key=e.target.closest('[data-fjump]')?.dataset.fjump;
 if(!key)return;
 const target=document.getElementById('fin-'+key);
 target.open=true;financeOpen.add(key);target.querySelector('summary').focus({preventScroll:true});target.scrollIntoView({block:'start',behavior:'instant'})
})
})();
function debts545(){return Array.isArray(data.settings.debts545)?data.settings.debts545:[]}
function remaining545(d){return d.start-d.moves.reduce((s,m)=>s+m.cents,0)}
function debtPanel545(){
 const rows=debts545(),active=rows.filter(d=>remaining545(d)>0),left=active.reduce((s,d)=>s+remaining545(d),0);
 const target=active.length?active.every(d=>d.target)?active.map(d=>d.target).sort().pop():'Set a date for each active debt':rows.length?'All tracked balances cleared':'No debts entered';
 const cards=rows.map((d,i)=>{
 const balance=remaining545(d),pct=balance?Math.floor((d.start-balance)*100/d.start):100;
 return `<article class="card card-pad debt545"><div class="flex-between"><h3>${esc(d.name)}</h3><button class="btn btn-small" data-dedit="${i}">Edit</button></div><strong>${money(balance/100)} remaining</strong><progress value="${pct}" max="100" aria-label="Paid percentage"></progress><p>${pct}% paid &middot; ${money((d.start-balance)/100)} of ${money(d.start/100)}</p><p>${!balance?'Cleared':d.target?(d.target<localDate()?'Past target &middot; ':'Target &middot; ')+esc(d.target):'No target date'}</p>
 ${balance?`<button class="btn btn-primary" data-dpay="${i}">Record principal payment</button>`:''}
 ${d.moves.length?`<details><summary>Payment history (${d.moves.length})</summary>${d.moves.map((m,j)=>`<p>${esc(m.date)} &middot; ${money(m.cents/100)} <button class="btn btn-small" data-dundo="${i},${j}">Undo</button></p>`).reverse().join('')}</details>`:''}</article>`
 }).join('');
 return financeGroup('debts','Debts & savings'+(rows.length?' &middot; '+money(left/100)+' owed':''),`<div class="debt545"><div class="flex-between"><h3>${money(left/100)} outstanding</h3><button class="btn btn-primary" data-dedit="new">+ Debt</button></div><p>Debt-free target &middot; ${esc(target)}</p><small>Based on dates you set. Payments here reduce principal only. Log the actual expense once in Bills or Transactions.</small></div>${cards}${savingsMiniPanel()}`)
}
function debtActions545(){
 document.addEventListener('click',e=>{
 const summary=e.target.closest('#fin-debts > summary');
 if(summary&&!summary.parentElement.open&&window.innerWidth<=760)requestAnimationFrame(()=>summary.parentElement?.scrollIntoView({block:'start',behavior:'instant'}))
 });
 function commit(rows){
 const old=data.settings.debts545;data.settings.debts545=rows;
 if(!save()){data.settings.debts545=old;return}
 close();financeOpen.add('debts');$('#fin-debts').outerHTML=debtPanel545()
 }
 document.addEventListener('click',e=>{
 const b=e.target.closest('#fin-debts button');if(!b)return;
 const {dedit,dpay,dundo}=b.dataset,rows=debts545().slice();
 if(dundo!==undefined){const [i,j]=dundo.split(',').map(Number);if(confirm('Undo this principal payment? Expense records stay unchanged.')){rows[i]={...rows[i],moves:rows[i].moves.filter((_,k)=>k!==j)};commit(rows)}return}
 if(dedit===undefined&&dpay===undefined)return;
 const pay=dpay!==undefined,i=dedit==='new'?rows.length:Number(dedit??dpay),d=rows[i]||{name:'',start:0,moves:[]};
 const min=pay?1:Math.max(1,d.start-remaining545(d));
 modal(pay?'Principal payment':rows[i]?'Edit debt':'Add debt',`<form id="debt545-form">${pay?`<p>${esc(d.name)} &middot; ${money(remaining545(d)/100)} remaining</p><p>Exclude interest and renewal fees. This will not create an expense.</p>`:`<label>Debt name<input class="field" name="title" required maxlength="80" pattern=".*\\S.*" value="${esc(d.name)}"></label>`}
 <label>${pay?'Principal paid':'Starting balance before tracked payments'} (PHP)<input class="field" type="number" name="amount" required step="0.01" min="${min/100}" max="${pay?remaining545(d)/100:999999999}" value="${pay||!d.start?'':d.start/100}"></label>
 <label>${pay?'Payment date':'Target payoff date (optional)'}<input class="field" name="day" type="date" ${pay?`required max="${localDate()}" value="${localDate()}"`:`value="${esc(d.target||'')}"`}></label>
 <button class="btn btn-primary">Save</button>${!pay&&rows[i]?'<button type="button" class="btn" data-dremove>Remove debt</button>':''}</form>`);
 const form=$('#debt545-form');
 form.onsubmit=ev=>{ev.preventDefault();const f=new FormData(form),cents=Math.round(Number(f.get('amount'))*100),date=f.get('day');
 rows[i]=pay?{...d,moves:[...d.moves,{date,cents}]}:{...d,start:cents,name:f.get('title').trim(),target:date};commit(rows)};
 const remove=form.querySelector('[data-dremove]');if(remove)remove.onclick=()=>{if(confirm('Remove this debt and its payment history?')){rows.splice(i,1);commit(rows)}}
 })
}
debtActions545();
function quotaDates547(p){
 return Array.from({length:30},(_,i)=>shiftDays(p.start,i))
}
function quota547(p,v){
 const days=v.days.length, cents=n=>Math.round(Number(n)*100);
 const bills=[...p.overdue,...p.upcoming],total=bills.reduce((s,b)=>s+cents(b.amount),0);
 const gap=Math.max(0,total+cents(v.debt)+cents(v.savings)+cents(v.other)-cents(v.cash));
 const net=days?Math.ceil(gap/(100*days)):null;
 let due=0,warning='';
 for(const b of bills){
 due+=cents(b.amount);
 const before=v.days.filter(d=>d<b.due).length;
 const missing=due-cents(v.cash)-before*(net||0)*100;
 if(missing>0){warning=`${money(missing/100)} short before ${esc(b.due)} at this pace. Check payment timing.`;break}
 }
 return `<div class="fund546-grid"><div>Still needed<strong>${money(gap/100)}</strong></div><div>Net / Grab day<strong>${days?money(net):'&mdash;'}</strong></div><div>Gross / Grab day<strong>${days?money(net+cents(v.cost)/100):'&mdash;'}</strong></div></div><p>${days?`${days} workdays &middot; Net rounded up to whole pesos. Gross includes daily Grab costs.`:'Select at least one Grab day.'}</p>${warning?`<p class="q547-alert">${warning}</p>`:''}`
}
function quotaPanel547(){
 const p=budgetForecast(30),s=data.settings.quota547||{},dates=quotaDates547(p);
 const v={debt:s.debt||0,savings:s.savings||0,other:s.other||0,cash:s.asOf===p.start?s.cash:0,cost:s.cost||0,days:dates.filter(d=>s.calendar?.[d]??![1,2].includes(parseDate(d).getDay()))};
 const inputs=[['debt','Extra debt payments'],['savings','Savings to set aside'],['other','Other living costs'],['cash','Available cash today'],['cost','Grab costs per workday']];
 const list=[...p.overdue,...p.upcoming].map(b=>`<p>${esc(b.due)} &middot; ${esc(b.name)} &middot; ${money(b.amount)}</p>`).join('');
 return financeGroup('quota','Daily quota calculator',`<form class="fund546" id="quota547" data-start="${p.start}"><span class="eyebrow">30 DAYS / ${p.start} &ndash; ${p.end}</span><h3>Grab income plan</h3>
 <details><summary>Bills &middot; ${money(p.total)} including ${money(p.overdueAmount)} overdue</summary>${list||'<p>No scheduled payments.</p>'}</details>
 ${p.overdue.length?'<p class="q547-alert">Each overdue bill appears once. Check for additional missed or upcoming installments.</p>':''}
 <p>Enter 30-day amounts in PHP. Exclude payments already listed above. Use only available cash outside your Grab reserve and unsettled COD. Cash resets daily.</p>
 <div class="fund546-grid">${inputs.map(([k,t])=>`<label class="input-label">${t}<input name="${k}" class="field" type="number" min="0" max="1000000000" step="0.01" required value="${esc(v[k])}"></label>`).join('')}</div>
 <p>Grab days &middot; Tap dates to change. New dates default to Wed&ndash;Sun.</p><div class="q547-days">${dates.map(d=>`<label><input type="checkbox" name="work" value="${d}" ${v.days.includes(d)?'checked':''}><span>${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][parseDate(d).getDay()]}<br>${d.slice(5)}</span></label>`).join('')}</div>
 <div id="quota547-result" aria-live="polite">${quota547(p,v)}</div><button class="btn btn-primary" type="submit">Save plan</button><p id="quota547-note">Planning only. Your daily Grab goal and transaction records stay unchanged.</p></form>`)
}
function bindQuota547(){
 function recalc(e){
 const f=e.target.closest('#quota547');if(!f)return;
 const saving=e.type==='submit';if(saving)e.preventDefault();
 const note=$('#quota547-note'),result=$('#quota547-result');
 if(f.dataset.start!==localDate()){result.textContent='Reload Finance for the new day.';return}
 const fd=new FormData(f),days=fd.getAll('work'),v={days};
 for(const k of ['debt','savings','other','cash','cost']){
 if(!f.elements[k].validity.valid){result.textContent='Complete all amounts with non-negative values.';note.textContent='Unsaved';return}
 v[k]=Number(fd.get(k))
 }
 const p=budgetForecast(30);result.innerHTML=quota547(p,v);note.textContent='Unsaved preview';
 if(!saving||!days.length)return;
 const old=data.settings.quota547;
 data.settings.quota547={...v,asOf:p.start,calendar:Object.fromEntries([...Object.entries(old?.calendar||{}).filter(([d])=>d>=shiftDays(p.start,-6)&&d<p.start),...quotaDates547(p).map(d=>[d,days.includes(d)])])};
 if(!save()){data.settings.quota547=old;note.textContent='Save failed.';return}
 note.textContent='Plan saved. Your daily Grab goal is unchanged.'
 }
 document.addEventListener('input',recalc);document.addEventListener('submit',recalc)
}
bindQuota547();
function financePage(){const ft=financeTotals(),net=ft.income-ft.expense,goal=Math.max(0,Number(data.settings.monthlyGoal)||0),bills=orderedBills(),payments=[...data.billPayments].sort((a,b)=>byDate(b.date,a.date)).slice(0,5);let tx=[...data.transactions].sort((a,b)=>byDate(b.date,a.date));if(transactionFilter==='month')tx=tx.filter(x=>monthKey(x.date)===monthKey(localDate()));else if(transactionFilter==='income'||transactionFilter==='expense')tx=tx.filter(x=>x.type===transactionFilter);return dailyAccountsPanel()+financeGroup('optional','Optional tools & previous records',quotaPanel547()+debtPanel545()+financeGroup('grab','Grab earnings & costs',grabFinancePanel())+financeGroup('records','Bills, transactions & payments',`<div class="finance-split" style="margin-top:18px"><section class="card card-pad"><div class="card-head"><h3>▣ Bills & due dates</h3><button class="btn btn-primary btn-small" data-act="new-bill">＋ Add bill</button></div>${bills.length?bills.map(billRow).join(''):empty('▣','Add motorcycle, feeds, electric, phone, Wi-Fi, or any recurring bill.')}</section><section class="card card-pad"><div class="card-head"><h3>Recent money records</h3><select class="select-chip" id="transaction-filter" aria-label="Filter records"><option value="month" ${transactionFilter==='month'?'selected':''}>This month</option><option value="all" ${transactionFilter==='all'?'selected':''}>All time</option><option value="income" ${transactionFilter==='income'?'selected':''}>Income</option><option value="expense" ${transactionFilter==='expense'?'selected':''}>Expenses</option></select></div>${tx.length?tx.slice(0,35).map(t=>`<div class="row-item"><div class="main-info"><div class="item-title">${esc(t.category||'Other')}${t.note?' • '+esc(t.note.slice(0,60)):''}</div><div class="item-sub">${esc(shortDate(t.date))}${t.billPaymentId?' • Bill payment':''}</div></div><div class="item-actions"><strong class="small money-display ${t.type==='income'?'money-positive':'money-negative'}">${t.type==='income'?'+':'−'}${money(t.amount)}</strong>${t.billPaymentId?'':`<button class="btn btn-small" data-act="edit-transaction" data-id="${esc(t.id)}">✎</button>`}</div></div>`).join(''):empty('₱','No money records yet. Start with your first Grab earning or expense.')}</section></div><div class="section-head"><h2 class="section-title">Payment history</h2></div><section class="card list-card">${payments.length?payments.map(p=>`<div class="row-item"><div class="main-info"><div class="item-title">${esc(p.billName||'Bill')} • ${money(p.amount)}</div><div class="item-sub">Paid ${shortDate(p.date)} • Scheduled ${shortDate(p.dueDate)}</div></div><button class="btn btn-small" data-act="undo-bill" data-id="${esc(p.id)}">Undo</button></div>`).join(''):empty('✓','Your paid bills will appear here.')}</section><p class="note warn" style="margin-top:15px"><strong>Financial note:</strong> Monthly net is income minus logged expenses, not your bank or GCash balance. When you tap Pay on a bill, its amount is automatically logged as an expense. Don't add that payment twice.</p>`)+financeGroup('budget','Monthly target & budget',`<section class="card card-pad" style="margin-top:18px"><div class="flex-between"><h3 style="margin:0;font-size:16px">Monthly income target</h3><button class="btn btn-small" data-act="edit-goal">✎ Set target</button></div><div class="flex-between" style="margin:12px 0 9px"><strong>${money(ft.income)} <span class="muted small">of ${goal?money(goal):'no target set'}</span></strong><span class="pill">${goal?Math.min(100,Math.round(ft.income/goal*100))+'%':'—'}</span></div><div class="meter"><div style="width:${goal?Math.min(100,ft.income/goal*100):0}%"></div></div>${goal?`<div class="small muted" style="margin-top:9px">${money(Math.max(0,goal-ft.income))} remaining to target</div>`:''}</section>`+smartBudgetPanel())+financeGroup('week','Weekly cash flow & bill forecast',weeklyMoneyOverview()+billPressurePanel())+`<button class="btn" data-act="new-transaction">Add transaction</button>`)}
function ideasPage(){const ideas=[...data.ideas].filter(i=>ideaFilter==='all'||i.status===ideaFilter).sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));return `<div class="welcome"><div><h2>Idea Vault</h2><p>Capture now, organize later. Turn ideas into real action.</p></div><button class="btn btn-primary" data-act="new-idea">＋ Capture idea</button></div><div class="toolbar">${[['all','All'],['inbox','Inbox'],['planned','Planned'],['actioned','Actioned']].map(([k,v])=>`<button class="btn btn-filter btn-small" data-act="idea-filter" data-value="${k}" aria-pressed="${ideaFilter===k}">${v}</button>`).join('')}</div><div class="idea-grid">${ideas.length?ideas.map(i=>`<section class="card idea-card"><div class="flex-between"><span class="pill ${i.status==='actioned'?'done':''}">${esc(i.status||'inbox')}</span><span class="muted small">${esc(i.category||'General')}</span></div><h3>${esc(i.title)}</h3><p>${esc(i.details||'No details yet.')}</p><div class="foot"><button class="btn btn-small" data-act="edit-idea" data-id="${esc(i.id)}">✎ Edit</button><button class="btn btn-small" data-act="idea-task" data-id="${esc(i.id)}">☑ To task</button></div></section>`).join(''):empty('✦','Your next big idea starts here. Capture anything — Grab, business, or personal plans.')}</div>`}
function veloraPage(){const p=projectProgress(),items=[...data.projectItems].filter(x=>projectFilter==='all'||x.status===projectFilter).sort((a,b)=>byDate(a.due,b.due));return `<div class="welcome"><div><h2>Velora — strategy & execution</h2><p>A personal roadmap and action list, kept separate from the real project repository.</p></div></div><section class="card project-hero"><div class="flex-between"><div><span class="eyebrow" style="color:#bdcbff">AUTOMOTIVE PROJECT</span><h2>One clear next move at a time.</h2></div><strong style="font-size:26px">${p.pct}%</strong></div><p>${p.done} / ${p.all} tracked items completed. This is your personal checklist, not verified Git/GitHub status.</p><div class="meter" style="margin-top:15px"><div style="width:${p.pct}%"></div></div></section><div class="section-head"><h2 class="section-title">Strategic game plan</h2><button class="btn" data-act="edit-strategy">✎ Edit strategy</button></div><div class="strategy-grid">${[['vision','Vision'],['focus','Current focus'],['next','Next move'],['risk','Guardrails / risks']].map(([key,label])=>`<div class="strategy-box"><div class="heading">${label}</div><div class="body">${cleanText(data.strategy[key]||'Not set')}</div></div>`).join('')}</div><section class="card card-pad" style="margin-top:18px"><div class="card-head"><h3>↗ Next Velora actions</h3><span class="pill velora">Manual project tracking</span></div>${veloraNextActions().length?veloraNextActions().map(item=>`<div class="row-item"><div class="main-info"><div class="item-title">${esc(item.title)}</div><div class="item-sub">${item.due?`Target ${esc(shortDate(item.due))}`:'No target date yet'}</div></div><div class="item-actions"><span class="pill ${esc(item.status)}">${esc(item.status)}</span><button class="btn btn-small" data-act="edit-project" data-id="${esc(item.id)}">Edit</button></div></div>`).join(''):empty('◈','No active milestones yet. Add a verified next action before you start work.')}</section><div class="section-head"><h2 class="section-title">Roadmap & milestones</h2></div><div class="toolbar">${[['all','All'],['planned','Planned'],['doing','In progress'],['blocked','Blocked'],['done','Done']].map(([k,v])=>`<button class="btn btn-filter btn-small" data-act="project-filter" data-value="${k}" aria-pressed="${projectFilter===k}">${v}</button>`).join('')}</div><section class="card list-card">${items.length?items.map(p=>`<div class="row-item"><div class="main-info"><div class="item-title">${esc(p.title)}</div><div class="item-sub">${p.due?shortDate(p.due):'No target date'}${p.notes?' • '+esc(p.notes.slice(0,90)):''}</div></div><div class="item-actions"><span class="pill ${esc(p.status)}">${esc(p.status)}</span><button class="btn btn-small" data-act="edit-project" data-id="${esc(p.id)}">✎</button></div></div>`).join(''):empty('◈','Add milestones like validation, automotive UI, release checklist, or deployment planning.')}</section><p class="note" style="margin-top:15px"><strong>Safety rule:</strong> A milestone marked “Done” here is only a personal update. Code reviews, tenant isolation, tests, approvals, and actual deployment must be verified separately in Velora.</p>`}
function calEvents(day){return [...data.tasks.filter(t=>t.due===day).map(t=>({kind:'task',label:[clock613(t.time613),t.title].filter(Boolean).join(' - '),done:t.status==='done'})),...orderedBills().filter(b=>billNextDate(b)===day).map(b=>({kind:'bill',label:`${b.name} • ${money(b.amount)}`}))]}
function calendarPage(){const [yr,mo]=calMonth.split('-').map(Number),first=new Date(yr,mo-1,1),days=new Date(yr,mo,0).getDate(),offset=(first.getDay()+6)%7;const cells=[];for(let i=0;i<offset;i++)cells.push('<div class="cal-day blank"></div>');for(let d=1;d<=days;d++){const date=`${yr}-${pad(mo)}-${pad(d)}`,e=calEvents(date);cells.push(`<button class="cal-day ${date===localDate()?'today':''} ${selectedCalDate===date?'selected':''}" data-act="cal-day" data-date="${date}" aria-label="${shortDate(date)} ${e.length} items">${d}<div class="dots">${e.slice(0,4).map(x=>`<span class="dot ${x.kind==='bill'?'bills':''}"></span>`).join('')}</div></button>`)}const ev=calEvents(selectedCalDate);return `<div class="welcome"><div><h2>Calendar & deadlines</h2><p>See tasks and payments together.</p></div><button class="btn btn-primary" data-act="new-task">＋ Plan task</button></div><div class="calendar-wrap"><section class="card calendar-card"><div class="calendar-header"><button class="btn btn-small" data-act="cal-prev" aria-label="Previous month">←</button><strong>${first.toLocaleDateString('en-PH',{month:'long',year:'numeric'})}</strong><button class="btn btn-small" data-act="cal-next" aria-label="Next month">→</button></div><div class="calendar-grid">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(x=>`<div class="cal-weekday">${x}</div>`).join('')}${cells.join('')}</div></section><section class="card card-pad"><div class="card-head"><h3>${shortDate(selectedCalDate)}</h3><button class="btn btn-small" data-act="cal-today">Today</button></div>${ev.length?ev.map(x=>`<div class="row-item"><span class="pill ${x.kind==='bill'?'soon':x.done?'done':'velora'}">${esc(x.kind)}</span><div class="item-title">${esc(x.label)}</div></div>`).join(''):empty('▦','No scheduled items on this date.')}</section></div><p class="note" style="margin-top:15px">Reminders in version 1 appear inside the dashboard and calendar. Background push notifications and phone alarms are not yet supported.</p>`}
function journalPage(){
 const entries=[...data.journals].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||String(b.updatedAt||'').localeCompare(String(a.updatedAt||'')));
 return '<div class="welcome"><div><h2>Personal Journal</h2><p>Write what is on your mind, what you learned, and your next step.</p></div><button class="btn btn-primary" data-act="journal-new">+ New entry</button></div><section class="card card-pad"><p class="small muted">Your journal is private to this browser. Write freely, but avoid storing passwords or highly sensitive information.</p></section><div class="journal-list">'+(entries.length?entries.map(e=>'<article class="card journal-entry"><div class="journal-entry-head"><div><span class="eyebrow">'+esc(shortDate(e.date||localDate()))+'</span><h3>'+esc(e.title||'Daily thoughts')+'</h3></div><div class="item-actions"><button class="btn btn-small" data-act="journal-edit" data-id="'+esc(e.id)+'">Edit</button><button class="btn btn-small btn-danger" data-act="journal-delete" data-id="'+esc(e.id)+'">Delete</button></div></div><p>'+cleanText(e.content||'')+'</p></article>').join(''):empty('📓','Your journal starts here. Save your first entry when you are ready.') )+'</div>';
}
function journalForm(entry){
 const e=entry||{title:'',date:localDate(),content:''};
 modal(entry?'Edit journal entry':'New journal entry','<form id="entity-form" data-entity="journal" data-id="'+esc(e.id||'')+'"><div class="input-group"><label class="input-label">Title</label><input class="field" name="title" maxlength="100" placeholder="Today I learned..." value="'+esc(e.title||'')+'"></div><div class="input-group"><label class="input-label">Date *</label><input class="field" name="date" type="date" required value="'+esc(e.date||localDate())+'"></div><div class="input-group"><label class="input-label">Your thoughts *</label><textarea class="field journal-textarea" name="content" rows="8" maxlength="6000" required placeholder="What went well? What was difficult? What did you learn? What is one next step?">'+esc(e.content||'')+'</textarea></div><p class="small muted">Up to 6,000 characters. Save entries regularly and export a backup from Settings.</p>'+footer('Save journal')+'</form>');
}
let slideId585='';
const photoCats593=[['family','Family'],['faith','Faith'],['career','Career'],['finance','Financial Freedom'],['health','Health'],['dreams','Future Dreams'],['other','Other'],['uncategorized','Uncategorized']];
let photoFilter593='all';
function photoCategory593(x){return photoCats593.some(([k])=>k===x?.category593)?x.category593:'uncategorized'}
function photoLabel593(x){return photoCats593.find(([k])=>k===photoCategory593(x))[1]}
function filteredPics593(){const all=slidePics585();return photoFilter593==='all'?all:all.filter(x=>photoCategory593(x)===photoFilter593)}
function photoCategories593(all){return `<section class="card card-pad vision-board593"><div class="flex-between"><div><span class="eyebrow">MY VISION BOARD</span><h3>What I am working for</h3></div><small>${all.length} photos</small></div><p class="small muted">Explore one part of your vision or see everything together.</p><div class="vision-cats593" role="group" aria-label="Photo categories">${[['all','All photos'],...photoCats593].map(([k,label])=>{const count=k==='all'?all.length:all.filter(x=>photoCategory593(x)===k).length;return `<button type="button" class="btn vision-cat593" data-photo-filter593="${k}" aria-pressed="${photoFilter593===k}"><span>${esc(label)}</span><b>${count}</b></button>`}).join('')}</div></section>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-photo-filter593]');if(!b)return;const k=b.dataset.photoFilter593;if(k!=='all'&&!photoCats593.some(x=>x[0]===k))return;photoFilter593=k;globeYaw590=0;globePitch590=0;globeZoom591=1;render();document.querySelector('[data-photo-filter593="'+k+'"]')?.focus({preventScroll:true})});

function slidePics585(){
 const pics=data.motivations.filter(x=>x&&typeof x.id==='string'&&typeof x.image==='string'&&/^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(x.image));
 const order=Array.isArray(data.settings.slideOrder585)?data.settings.slideOrder585:[],rank=x=>{const n=order.indexOf(x.id);return n<0?100000:n};
 return pics.slice().sort((a,b)=>rank(a)-rank(b)||String(b.createdAt||'').localeCompare(String(a.createdAt||'')))
}
function visibleSlides585(){const p=slidePics585().filter(x=>x.slideHidden585!==true),pin=data.settings.slidePin585;return p.sort((a,b)=>Number(b.id===pin)-Number(a.id===pin))}
function slider585(){
 const pics=visibleSlides585(),i=Math.max(0,pics.findIndex(x=>x.id===slideId585)),x=pics[i];
 return `<section class="card slider585" id="slider585" aria-label="Why I work"><div class="flex-between"><div><span class="eyebrow">PURPOSE / MY REASON</span><h3>Why I work</h3></div><button class="btn btn-small" data-act="nav" data-page="motivation">Edit slides</button></div>${x?`<div class="slide-photo585"><img src="${esc(x.image)}" alt="${esc(x.slideTitle585||x.caption||'My motivation')}" decoding="async"></div><div class="slide-caption585"><span class="photo-category593">${esc(photoLabel593(x))}</span> <button class="btn btn-small" data-globe-open590="${esc(x.id)}">View full photo</button><h3>${esc(x.slideTitle585||'My reason')}</h3><p>${esc(x.caption||'Remember why you started.')}</p></div><div class="slide-controls585"><button class="btn" data-slide-step585="-1" aria-label="Previous photo" ${pics.length<2?'disabled':''}>&lsaquo;</button><div class="slide-dots585">${pics.map((p,j)=>`<button data-slide-index585="${j}" aria-label="Photo ${j+1} of ${pics.length}" aria-current="${j===i?'true':'false'}"></button>`).join('')}</div><small aria-live="polite">${i+1}/${pics.length}</small><button class="btn" data-slide-step585="1" aria-label="Next photo" ${pics.length<2?'disabled':''}>&rsaquo;</button></div>`:`<div class="slide-empty585"><h3>Remember your reasons.</h3><p>Add a picture of your family, goals or the life you are building.</p><button class="btn btn-primary" data-act="nav" data-page="motivation">Add or show photos</button></div>`}</section>`
}
function refreshSlider585(){const el=document.querySelector('#slider585');if(el)el.outerHTML=slider585()}
function percent638(n){return Number.isFinite(n)?Math.max(0,Math.min(100,n)):50}
function position638(p){return percent638(p.x638)+'% '+percent638(p.y638)+'%'}
function editSlide585(key){
 const x=data.motivations.find(p=>p.id===key);if(!x)return;
 const d=document.createElement('dialog');d.className='va-modal life-dialog581';d.setAttribute('aria-labelledby','slide-title585');
 d.innerHTML=`<form><h2 id="slide-title585">Edit motivation photo</h2><div class="crop638"><strong>Landscape preview</strong><img alt="Banner preview"><label><span>Photo position</span><input type="range" min="0" max="100" step="1" value="50" disabled></label><button class="btn btn-small" type="button">Center</button></div><label>Title<input class="field" name="title" maxlength="80" value="${esc(x.slideTitle585||'')}" placeholder="My reason"></label><label>Vision category<select class="field" name="category593">${photoCats593.map(([k,label])=>`<option value="${k}" ${k===photoCategory593(x)?'selected':''}>${esc(label)}</option>`).join('')}</select></label><label>Why this matters<textarea class="field" name="caption" rows="3" maxlength="180">${esc(x.caption||'')}</textarea></label><label><input type="checkbox" name="show" ${x.slideHidden585!==true?'checked':''}> Show in landscape banner</label><label><input type="checkbox" name="pin" ${data.settings.slidePin585===key?'checked':''}> Show first when opening LOCK IN</label><p role="status" class="small muted"></p><div class="bar549"><button type="button" class="btn" data-cancel585>Cancel</button><button class="btn btn-primary" type="submit">Save photo</button></div></form>`;
 const box=d.querySelector('.crop638'),preview=box.querySelector('img'),range=box.querySelector('input'),pos={x638:percent638(x.x638),y638:percent638(x.y638)};
 let axis='y638';
 function layout638(){
 const live=document.querySelector('#land637 .frame637');
 const ratio=live?.clientHeight?live.clientWidth/live.clientHeight:Math.max(1,(innerWidth-32)/Math.max(94,Math.min(186,innerHeight*.16)));
 preview.style.aspectRatio=String(ratio);
 if(!preview.naturalWidth)return;
 const diff=preview.naturalWidth/preview.naturalHeight-ratio;
 axis=diff>0?'x638':'y638';
 range.disabled=false;range.value=pos[axis];box.querySelector('span').textContent=diff>0?'Left to right':'Top to bottom';
 preview.style.objectPosition=position638(pos)
 }
 preview.onload=layout638;preview.src=x.image;
 range.oninput=()=>{pos[axis]=Number(range.value);preview.style.objectPosition=position638(pos)};
 box.querySelector('button').onclick=()=>{pos.x638=pos.y638=50;layout638()};
 const watcher638=new ResizeObserver(layout638);watcher638.observe(box);d.addEventListener('close',()=>watcher638.disconnect(),{once:true});
 d.querySelector('[data-cancel585]').onclick=()=>d.close();d.querySelector('form').onsubmit=e=>{e.preventDefault();const current=data.motivations.find(p=>p.id===key);if(!current)return d.close();const fd=new FormData(e.target),old=data.motivations,oldPin=data.settings.slidePin585,show=fd.has('show');data.motivations=old.map(p=>p.id===key?{...p,slideTitle585:String(fd.get('title')||'').trim().slice(0,80),caption:String(fd.get('caption')||'').trim().slice(0,180),slideHidden585:!show,...pos,category593:photoCategory593({category593:fd.get("category593")})}:p);if(show&&fd.has('pin'))data.settings.slidePin585=key;else if(oldPin===key)delete data.settings.slidePin585;
 if(!save()){data.motivations=old;if(oldPin===undefined)delete data.settings.slidePin585;else data.settings.slidePin585=oldPin;d.querySelector('[role=status]').textContent='Save failed. No changes applied.';return}slideId585='';d.close();render();notify('Motivation updated.')};d.onclose=()=>d.remove();document.body.append(d);d.showModal()
}
function moveSlide585(key,delta){const pics=slidePics585(),i=pics.findIndex(x=>x.id===key),j=i+delta;if(i<0||j<0||j>=pics.length)return;const old=data.settings.slideOrder585,order=pics.map(p=>p.id);[order[i],order[j]]=[order[j],order[i]];data.settings.slideOrder585=order;if(!save()){if(old===undefined)delete data.settings.slideOrder585;else data.settings.slideOrder585=old;return}render()}
function deleteSlide585(key){if(!data.motivations.some(x=>x.id===key)||!confirm('Remove this picture from the gallery and slider?'))return;const old=data.motivations,oldOrder=data.settings.slideOrder585,oldPin=data.settings.slidePin585;data.motivations=old.filter(x=>x.id!==key);if(Array.isArray(oldOrder))data.settings.slideOrder585=oldOrder.filter(x=>x!==key);if(oldPin===key)delete data.settings.slidePin585;if(!save()){data.motivations=old;if(oldOrder===undefined)delete data.settings.slideOrder585;else data.settings.slideOrder585=oldOrder;if(oldPin===undefined)delete data.settings.slidePin585;else data.settings.slidePin585=oldPin;return}slideId585='';render();notify('Picture removed.')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-slide-step585],[data-slide-index585],[data-slide-edit585],[data-slide-move585],[data-slide-delete585]');if(!b||b.disabled)return;if(b.hasAttribute('data-slide-edit585'))return editSlide585(b.dataset.slideEdit585);if(b.hasAttribute('data-slide-move585'))return moveSlide585(b.dataset.id,Number(b.dataset.slideMove585));if(b.hasAttribute('data-slide-delete585'))return deleteSlide585(b.dataset.slideDelete585);const pics=visibleSlides585();if(!pics.length)return;const i=Math.max(0,pics.findIndex(x=>x.id===slideId585)),next=b.hasAttribute('data-slide-index585')?Number(b.dataset.slideIndex585):(i+Number(b.dataset.slideStep585)+pics.length)%pics.length;if(!pics[next])return;slideId585=pics[next].id;refreshSlider585();document.querySelector(b.hasAttribute('data-slide-step585')?'[data-slide-step585="'+b.dataset.slideStep585+'"]':'[data-slide-index585="'+next+'"]')?.focus({preventScroll:true})});
const verseCats586=['Faith','Strength','Discipline','Work','Patience','Peace','Healing','Gratitude','Direction','Other'];
function verses586(){const raw=data.settings.verses586;if(!Array.isArray(raw))return [];const seen=new Set();return raw.filter(v=>v&&typeof v.id==='string'&&typeof v.reference==='string'&&typeof v.text==='string'&&!seen.has(v.id)&&seen.add(v.id)).slice(0,200)}
function pinned586(){return verses586().find(v=>v.id===data.settings.versePin586)}
function verseBody586(v){return `<div class="verse-body586"><span class="eyebrow">${esc(v.category||'Faith')}</span><h3>${esc(v.reference)}${v.translation?' <small>('+esc(v.translation)+')</small>':''}</h3><blockquote>${esc(v.text)}</blockquote>${v.reflection?`<div class="verse-note586"><small>Why I saved this</small><p>${esc(v.reflection)}</p></div>`:''}</div>`}
function biblePreview586(){const v=pinned586();return `<section id="bible-preview586" class="card card-pad bible-preview586"><div class="flex-between"><div><span class="eyebrow">FAITH / DAILY ANCHOR</span><h3>Bible Space</h3></div><button class="btn btn-small" data-act="nav" data-page="bible">Verse library</button></div>${v?verseBody586(v):'<p>Save and pin a verse that reminds you how to live and work.</p>'}</section>`}
let bibleFilter586='all';
function biblePage586(){const all=verses586(),pin=pinned586(),list=all.filter(v=>bibleFilter586==='all'||v.category===bibleFilter586);return `<div class="life581 bible586"><div class="welcome"><div><span class="eyebrow">FAITH / PURPOSE</span><h2>Bible Space</h2><p>A quiet place for Scripture and personal reflections.</p></div><button class="btn btn-primary" data-verse-new586 ${all.length>=200?'disabled':''}>+ Verse</button></div>${pin?`<section class="card card-pad verse-pinned586"><span class="eyebrow">PINNED VERSE</span>${verseBody586(pin)}</section>`:''}<section class="card card-pad"><div class="flex-between"><h3>My saved verses</h3><small>${all.length}/200</small></div><label class="heat-select583">Category<select class="field" data-verse-filter586><option value="all">All verses</option>${verseCats586.map(c=>`<option ${c===bibleFilter586?'selected':''}>${esc(c)}</option>`).join('')}</select></label><div class="verse-list586">${list.length?list.map(v=>`<article class="verse-card586">${verseBody586(v)}<div class="life-actions581"><button class="btn btn-small" data-verse-pin586="${esc(v.id)}">${pin?.id===v.id?'Unpin':'Pin verse'}</button><button class="btn btn-small" data-verse-edit586="${esc(v.id)}">Edit</button><button class="btn btn-small btn-danger" data-verse-delete586="${esc(v.id)}">Delete</button></div></article>`).join(''):'<p class="small muted">No verses in this view. Add your favorite passage and its meaning to you.</p>'}</div><p class="small muted">Enter the exact verse from your preferred Bible translation. Saved locally on this device; included in your regular JSON backup. No online Bible lookup.</p></section></div>`}
function editVerse586(key){
 const old=verses586().find(v=>v.id===key),v=old||{};if(!old&&verses586().length>=200)return notify('Verse limit reached.');const d=document.createElement('dialog');d.className='va-modal life-dialog581';d.setAttribute('aria-labelledby','verse-title586');
 d.innerHTML=`<form><h2 id="verse-title586">${old?'Edit verse':'Save favorite verse'}</h2><label>Reference *<input class="field" name="reference" maxlength="100" required placeholder="Colossians 3:23" value="${esc(v.reference||'')}"></label><label>Translation (optional)<input class="field" name="translation" maxlength="40" placeholder="KJV, NIV, etc." value="${esc(v.translation||'')}"></label><label>Verse text *<textarea class="field" name="text" required maxlength="2000" rows="4" placeholder="Paste or write the verse...">${esc(v.text||'')}</textarea></label><label>Category<select class="field" name="category">${verseCats586.map(c=>`<option ${c===(v.category||'Faith')?'selected':''}>${esc(c)}</option>`).join('')}</select></label><label>Personal reflection<textarea class="field" name="reflection" rows="3" maxlength="1000" placeholder="What does this remind me to do?">${esc(v.reflection||'')}</textarea></label><p role="status" class="small muted"></p><div class="bar549"><button type="button" class="btn" data-verse-cancel586>Cancel</button><button type="submit" class="btn btn-primary">Save verse</button></div></form>`;
 d.querySelector('[data-verse-cancel586]').onclick=()=>d.close();d.querySelector('form').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target),get=k=>String(f.get(k)||'').trim(),reference=get('reference').slice(0,100),text=get('text').slice(0,2000),category=verseCats586.includes(get('category'))?get('category'):'Faith',status=d.querySelector('[role=status]');if(!reference||!text){status.textContent='Reference and verse text are required.';return}const prev=data.settings.verses586,list=verses586(),item={id:old?.id||id(),reference,text,translation:get('translation').slice(0,40),category,reflection:get('reflection').slice(0,1000),createdAt:old?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};data.settings.verses586=old?list.map(x=>x.id===old.id?item:x):[item,...list];if(!save()){if(prev===undefined)delete data.settings.verses586;else data.settings.verses586=prev;status.textContent='Save failed. No changes applied.';return}bibleFilter586='all';d.close();render();notify('Verse saved.')};d.onclose=()=>d.remove();document.body.append(d);d.showModal()
}
function changePin586(key){if(!verses586().some(v=>v.id===key))return;const old=data.settings.versePin586;if(old===key)delete data.settings.versePin586;else data.settings.versePin586=key;if(!save()){if(old===undefined)delete data.settings.versePin586;else data.settings.versePin586=old;return}render()}
function deleteVerse586(key){if(!verses586().some(v=>v.id===key)||!confirm('Delete this saved verse and reflection?'))return;const old=data.settings.verses586,pin=data.settings.versePin586;data.settings.verses586=verses586().filter(v=>v.id!==key);if(pin===key)delete data.settings.versePin586;if(!save()){data.settings.verses586=old;if(pin===undefined)delete data.settings.versePin586;else data.settings.versePin586=pin;return}render()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-verse-new586],[data-verse-edit586],[data-verse-pin586],[data-verse-delete586]');if(!b||b.disabled)return;if(b.hasAttribute('data-verse-new586'))return editVerse586();if(b.hasAttribute('data-verse-edit586'))return editVerse586(b.dataset.verseEdit586);if(b.hasAttribute('data-verse-pin586'))return changePin586(b.dataset.versePin586);deleteVerse586(b.dataset.verseDelete586)});
document.addEventListener('change',e=>{if(e.target.matches('[data-verse-filter586]')){bibleFilter586=e.target.value;render();document.querySelector('[data-verse-filter586]')?.focus({preventScroll:true})}});
let galleryView590='globe',globeYaw590=0,globePitch590=0,globeZoom591=1,globeFrame591=0;
function globe590(pics){
 if(!pics.length)return '<section class="card card-pad"><h3>Your world of motivation</h3><p>No photos in this category yet.</p><button class="btn btn-primary" data-act="motivation-upload" '+(data.motivations.length>=12?'disabled':'')+'>+ Add picture</button> <button class="btn" data-photo-filter593="all">See all photos</button></section>';
 return `<section class="card globe-card590"><div class="flex-between"><div><span class="eyebrow">MY WORLD / MY REASONS</span><h3>Your world of motivation</h3></div><span class="pill">${pics.length} photos</span></div><p class="small muted">Swipe to rotate, zoom in or out, and tap a photo to open it.</p><div class="globe-stage590" id="globe-stage590" tabindex="0" role="group" aria-label="Rotatable photo globe. Use arrow keys to rotate."><div class="globe-ball590" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>${pics.map((x,i)=>`<button type="button" class="globe-photo590" data-globe-index590="${i}" data-globe-open590="${esc(x.id)}" aria-label="Open ${esc(x.slideTitle585||x.caption||'photo '+(i+1))}"><img src="${esc(x.image)}" alt="" draggable="false"></button>`).join('')}</div><div class="globe-controls590" role="group" aria-label="Rotate globe"><button class="btn" data-globe-turn590="left" aria-label="Rotate left">&larr;</button><button class="btn" data-globe-turn590="up" aria-label="Rotate up">&uarr;</button><button class="btn" data-globe-turn590="down" aria-label="Rotate down">&darr;</button><button class="btn" data-globe-turn590="right" aria-label="Rotate right">&rarr;</button><button class="btn" data-globe-turn590="reset">Reset</button></div><div class="globe-zoom591" role="group" aria-label="Photo globe zoom"><button class="btn" data-globe-zoom591="-0.1" aria-label="Zoom out">&minus;</button><output id="globe-zoom591" aria-live="polite">100%</output><button class="btn" data-globe-zoom591="0.1" aria-label="Zoom in">+</button></div><p class="small muted">Explore the selected category. Photos hidden from Home are still available here. Switch to Grid to manage photos.</p></section>`
}
function drawGlobe590(){
 const stage=document.querySelector('#globe-stage590');if(!stage)return;
 const label=document.querySelector('#globe-zoom591');if(label)label.textContent=Math.round(globeZoom591*100)+'%';stage.style.setProperty('--globe-zoom591',globeZoom591);document.querySelectorAll('[data-globe-zoom591]').forEach(b=>{b.disabled=Number(b.dataset.globeZoom591)<0?globeZoom591<=.8:globeZoom591>=1.2});
 const tiles=[...stage.querySelectorAll('[data-globe-index590]')],n=tiles.length,c=Math.cos(globeYaw590),s=Math.sin(globeYaw590),cp=Math.cos(globePitch590),sp=Math.sin(globePitch590);
 for(const [i,t] of tiles.entries()){
 const y=n===1?0:1-2*(i+.5)/n,r=Math.sqrt(Math.max(0,1-y*y)),angle=i*Math.PI*(3-Math.sqrt(5)),x=r*Math.sin(angle),z=r*Math.cos(angle),xx=x*c+z*s,zz=z*c-x*s,yy=y*cp-zz*sp,depth=y*sp+zz*cp;
 const scale=n===1?1:(.56+.44*(depth+1)/2),front=n===1||depth>-.12;
 t.style.left=(n===1?50:50+xx*32*globeZoom591)+'%';t.style.top=(n===1?50:50-yy*32*globeZoom591)+'%';t.style.width=((n===1?58:n===2?34:n<=5?29:23)*globeZoom591)+'%';t.style.transform='translate(-50%,-50%) scale('+scale+')';t.style.opacity=n===1?'1':front?String(.7+.3*Math.max(0,depth)):'0.13';t.style.zIndex=String(Math.round((depth+1)*100)+2);t.style.pointerEvents=front?'auto':'none';t.tabIndex=front?0:-1;t.setAttribute('aria-hidden',String(!front));t.dataset.depth590=depth.toFixed(3)
 }
}
function turnGlobe590(dir){stopGlobe591();const step=.45;if(dir==='reset'){globeYaw590=0;globePitch590=0;globeZoom591=1}else if(dir==='left')globeYaw590-=step;else if(dir==='right')globeYaw590+=step;else if(dir==='up')globePitch590-=step;else if(dir==='down')globePitch590+=step;globeYaw590%=Math.PI*2;globePitch590=Math.max(-Math.PI/2,Math.min(Math.PI/2,globePitch590));drawGlobe590()}
function stopGlobe591(){if(globeFrame591)cancelAnimationFrame(globeFrame591);globeFrame591=0}
function zoomGlobe591(step){stopGlobe591();globeZoom591=Math.max(.8,Math.min(1.2,Math.round((globeZoom591+step)*100)/100));drawGlobe590()}
function coastGlobe591(stage,vx,vy){
 stopGlobe591();if(matchMedia('(prefers-reduced-motion: reduce)').matches||Math.hypot(vx,vy)<.001||document.hidden)return;
 let last=performance.now(),start=last;const tick=now=>{globeFrame591=0;if(!stage.isConnected||stage.closest('[hidden]')||document.hidden||document.querySelector('dialog[open]')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const dt=Math.min(40,Math.max(0,now-last));last=now;globeYaw590=(globeYaw590+vx*dt)%(Math.PI*2);globePitch590=Math.max(-Math.PI/2,Math.min(Math.PI/2,globePitch590+vy*dt));vx*=Math.exp(-dt/145);vy*=Math.exp(-dt/145);drawGlobe590();if(now-start<750&&Math.hypot(vx,vy)>.00035)globeFrame591=requestAnimationFrame(tick)};globeFrame591=requestAnimationFrame(tick)
}
function bindGlobe590(){
 stopGlobe591();const stage=document.querySelector('#globe-stage590');if(!stage||stage.closest('[hidden]'))return;drawGlobe590();let drag=null,suppress=false;
 stage.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;stopGlobe591();suppress=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:globeYaw590,pitch:globePitch590,moved:false,lastX:e.clientX,lastY:e.clientY,lastTime:performance.now(),vx:0,vy:0}});
 stage.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<6)return;if(!drag.moved){drag.moved=true;stage.setPointerCapture(e.pointerId);stage.classList.add('dragging590')}suppress=true;const now=performance.now(),dt=Math.max(8,now-drag.lastTime),clamp=v=>Math.max(-.014,Math.min(.014,v));drag.vx=clamp((e.clientX-drag.lastX)*.012/dt);drag.vy=clamp((e.clientY-drag.lastY)*.012/dt);drag.lastX=e.clientX;drag.lastY=e.clientY;drag.lastTime=now;globeYaw590=(drag.yaw+dx*.012)%(Math.PI*2);globePitch590=Math.max(-Math.PI/2,Math.min(Math.PI/2,drag.pitch+dy*.012));drawGlobe590()});
 const finish=e=>{if(!drag||e.pointerId!==drag.id)return;const old=drag;drag=null;stage.classList.remove('dragging590');if(stage.hasPointerCapture(e.pointerId))stage.releasePointerCapture(e.pointerId);if(e.type==='pointerup'&&old.moved&&performance.now()-old.lastTime<100)coastGlobe591(stage,old.vx,old.vy)};
 stage.addEventListener('pointerup',finish);stage.addEventListener('pointercancel',finish);stage.addEventListener('lostpointercapture',finish);stage.addEventListener('pointerleave',e=>{if(drag&&!drag.moved)finish(e)});
 stage.addEventListener('click',e=>{if(suppress&&e.detail!==0){e.preventDefault();e.stopPropagation();suppress=false}},true);
 stage.addEventListener('keydown',e=>{const dir={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',Home:'reset'}[e.key];if(dir){e.preventDefault();turnGlobe590(dir)}else if(['+','=','-'].includes(e.key)){e.preventDefault();zoomGlobe591(e.key==='-'?-.1:.1)}});
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopGlobe591()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-globe-zoom591]');if(!b||b.disabled)return;zoomGlobe591(Number(b.dataset.globeZoom591))});
function openGlobePhoto590(key,fromHome=false){
 stopGlobe591();
 const pics=fromHome?visibleSlides585():filteredPics593(),i=pics.findIndex(x=>x.id===key);if(i<0||document.querySelector('.immersive592[open]'))return;
 const d=document.createElement('dialog');d.className='va-modal globe-viewer590 immersive592';d.setAttribute('aria-label','Motivation photo viewer');
 let index=i,playing=false,timer=0,gesture=null;
 const clear=()=>{if(timer)clearTimeout(timer);timer=0};
 const sync=()=>{const b=d.querySelector('[data-photo-play592]');if(b){b.textContent=playing?'Pause slideshow':'Play slideshow';b.setAttribute('aria-pressed',String(playing))}};
 const schedule=()=>{clear();if(!playing||!d.open||document.hidden||pics.length<2)return;timer=setTimeout(()=>{timer=0;if(d.open&&playing&&!document.hidden)move(1)},6000)};
 const pause=()=>{playing=false;clear();sync()};
 const paint=()=>{
  const x=pics[index],content=d.querySelector('.immersive-content592'),img=d.querySelector('.globe-full590');
  img.src=x.image;img.alt=x.slideTitle585||x.caption||'Personal motivation photo';
  d.querySelector('[data-count592]').textContent=(index+1)+' / '+pics.length;
  d.querySelector('[data-title592]').textContent=x.slideTitle585||'My reason';d.querySelector('[data-category593]').textContent=photoLabel593(x);
  d.querySelector('[data-caption592]').textContent=x.caption||'Remember why you started.';d.querySelector('[data-dream-view594]').innerHTML=dreamViewer594(x);
  d.querySelectorAll('[data-jump592]').forEach((b,j)=>b.setAttribute('aria-current',String(j===index)));
  content.classList.remove('photo-enter592');void content.offsetWidth;content.classList.add('photo-enter592')
 };
 const move=step=>{index=(index+step+pics.length)%pics.length;paint();schedule()};
 d.innerHTML=`<div class="immersive-top592"><div><span class="eyebrow">MY WORLD / MY PURPOSE</span><strong data-count592 aria-live="polite"></strong></div><button type="button" class="btn" data-photo-close590 aria-label="Close photo viewer">Close</button></div><div class="immersive-content592"><div class="immersive-image592"><img class="globe-full590" alt="" draggable="false"></div><div class="immersive-message592"><span class="eyebrow">REMEMBER WHY YOU STARTED</span><div><span class="photo-category593" data-category593></span></div><h2 data-title592></h2><p data-caption592></p><div class="dream-viewer594" data-dream-view594></div></div></div><div class="immersive-bottom592"><div class="immersive-dots592" role="group" aria-label="Choose photo">${pics.map((x,j)=>`<button type="button" data-jump592="${j}" aria-label="Photo ${j+1}"></button>`).join('')}</div><div class="immersive-controls592"><button type="button" class="btn" data-photo-prev590 ${pics.length<2?'disabled':''} aria-label="Previous photo">&larr; Previous</button><button type="button" class="btn" data-photo-play592 aria-pressed="false" ${pics.length<2?'disabled':''}>Play slideshow</button><button type="button" class="btn" data-photo-next590 ${pics.length<2?'disabled':''} aria-label="Next photo">Next &rarr;</button></div><button type="button" class="btn immersive-edit592" data-photo-edit590>Edit photo</button> <button type="button" class="btn immersive-edit592" data-photo-goal594>Create linked goal</button><p class="small muted">Swipe left or right to explore. Slideshow is optional.</p></div>`;
 const imageArea=d.querySelector('.immersive-image592');
 imageArea.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY};imageArea.setPointerCapture(e.pointerId)});
 imageArea.addEventListener('pointerup',e=>{if(!gesture||e.pointerId!==gesture.id)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;gesture=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3&&pics.length>1){pause();move(dx<0?1:-1)}});
 imageArea.addEventListener('pointercancel',()=>gesture=null);imageArea.addEventListener('lostpointercapture',()=>gesture=null);
 d.querySelector('[data-photo-close590]').onclick=()=>d.close();
 d.querySelector('[data-photo-prev590]').onclick=()=>{pause();move(-1)};
 d.querySelector('[data-photo-next590]').onclick=()=>{pause();move(1)};
 d.querySelector('[data-photo-play592]').onclick=()=>{if(playing)pause();else if(pics.length>1){playing=true;sync();schedule()}};
 d.querySelectorAll('[data-jump592]').forEach(b=>b.onclick=()=>{pause();index=Number(b.dataset.jump592);paint()});
 d.querySelector('[data-photo-edit590]').onclick=()=>{const key=pics[index].id;d.close();editSlide585(key)};d.querySelector('[data-photo-goal594]').onclick=()=>{const key=pics[index].id;d.close();dreamEdit594('',key)};
 d.addEventListener('keydown',e=>{if(pics.length<2)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();pause();move(e.key==='ArrowLeft'?-1:1)}});
 const hide=()=>{if(document.hidden)pause()};document.addEventListener('visibilitychange',hide);
 d.addEventListener('cancel',pause);d.addEventListener('close',()=>{pause();document.removeEventListener('visibilitychange',hide);d.remove()},{once:true});
 document.body.append(d);paint();d.showModal();d.querySelector('[data-photo-close590]').focus()
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-gallery-view590],[data-globe-turn590],[data-globe-open590]');if(!b)return;if(b.hasAttribute('data-gallery-view590')){galleryView590=b.dataset.galleryView590==='grid'?'grid':'globe';render();return}if(b.hasAttribute('data-globe-turn590'))return turnGlobe590(b.dataset.globeTurn590);openGlobePhoto590(b.dataset.globeOpen590,!!b.closest('#slider585'))});

function dreamTask595(g,m){return m.taskId595?data.tasks.find(t=>t.id===m.taskId595):null}
function dreamLink595(task){if(!task?.id)return null;const raw=data.settings.dreamGoals594;if(!Array.isArray(raw)||!raw.some(g=>Array.isArray(g?.milestones)&&g.milestones.some(m=>m?.taskId595===task.id)))return null;for(const g of dreamGoals594())for(const m of g.milestones)if(m.taskId595===task.id)return {g,m};return null}
function dreamSchedule595(gid,mid){
 const g=dreamGoals594().find(x=>x.id===gid),m=g?.milestones.find(x=>x.id===mid);if(!m||m.done)return;
 const linked=dreamTask595(g,m);if(linked){taskForm(linked);return}
 const d=document.createElement('dialog');d.className='va-modal life-dialog581 dream-schedule595';d.setAttribute('aria-label','Schedule milestone');
 const category=g.category==='career'?'va':g.category==='health'?'health':'personal';
 d.innerHTML=`<form><h2>Schedule milestone</h2><p>${esc(g.title)} — ${esc(m.title)}</p><label>Due date<input class="field" type="date" name="due" required value="${localDate()}"></label><label>Checklist category<select class="field" name="project">${catMenu556(category)}</select></label><p class="small muted">One checklist task will be linked to this milestone. Completing either updates both.</p><p role="status" class="small muted"></p><div class="bar549"><button type="button" class="btn" data-schedule-cancel595>Cancel</button><button type="submit" class="btn btn-primary">Add to checklist</button></div></form>`;
 d.querySelector('[data-schedule-cancel595]').onclick=()=>d.close();d.querySelector('form').onsubmit=e=>{e.preventDefault();const fd=new FormData(e.target),due=String(fd.get('due')||''),project=String(fd.get('project')||''),status=d.querySelector('[role=status]'),live=dreamGoals594(),goal=live.find(x=>x.id===gid),step=goal?.milestones.find(x=>x.id===mid);if(!step||step.done||dreamTask595(goal,step)){status.textContent='This milestone is already scheduled or completed.';return}if(!/^\d{4}-\d{2}-\d{2}$/.test(due)||!Number.isFinite(parseDate(due).getTime())||localDate(parseDate(due))!==due||!cats556.some(x=>x[0]===project)){status.textContent='Choose a valid date and category.';return}if(data.tasks.length>=10000){status.textContent='Checklist limit reached.';return}
 const old=data.settings.dreamGoals594,oldTasks=data.tasks,now=new Date().toISOString(),task={id:id(),title:step.title,notes:('Dream goal: '+goal.title).slice(0,2000),due,project,priority:'medium',repeat:'none',status:'todo',createdAt:now};
 data.tasks=[...oldTasks,task];data.settings.dreamGoals594=live.map(x=>x.id===gid?{...x,updatedAt:now,milestones:x.milestones.map(y=>y.id===mid?{...y,taskId595:task.id}:y)}:x);
 if(!save()){data.tasks=oldTasks;data.settings.dreamGoals594=old;status.textContent='Save failed. No task was added.';return}
 d.close();render();notify('Milestone added to checklist.')
 };d.onclose=()=>d.remove();document.body.append(d);d.showModal()
}
function dreamTaskLabel595(g,m){const t=dreamTask595(g,m);return t?`<div class="dream-tasklink595"><small>Checklist · ${t.status==='done'?'Completed':t.due?'Due '+esc(shortDate(t.due)):'No date'}</small><button class="btn btn-small" data-act="edit-task" data-id="${esc(t.id)}">Open task</button></div>`:m.done?'':`<div class="dream-tasklink595"><button class="btn btn-small" data-dream-schedule595="${esc(m.id)}" data-goal-id595="${esc(g.id)}">Schedule action</button></div>`}
function deleteTask595(key){
 const t=data.tasks.find(x=>x.id===key);if(!t)return;const link=dreamLink595(t);
 if(!confirm(link?'Delete this checklist task? The milestone will remain with its current completion status.':'Delete this task? This cannot be undone unless you exported a backup.'))return;
 const oldTasks=data.tasks,oldGoals=data.settings.dreamGoals594;
 if(link){data.settings.dreamGoals594=dreamGoals594().map(g=>g.id===link.g.id?{...g,milestones:g.milestones.map(m=>m.id===link.m.id?{...m,taskId595:''}:m)}:g)}
 data.tasks=oldTasks.filter(x=>x.id!==key);if(!save()){data.tasks=oldTasks;if(oldGoals===undefined)delete data.settings.dreamGoals594;else data.settings.dreamGoals594=oldGoals;render();return}close();render();notify('Task deleted.')
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-dream-schedule595]');if(b)dreamSchedule595(b.dataset.goalId595,b.dataset.dreamSchedule595)});

function dreamGoals594(){
 const raw=data.settings.dreamGoals594;if(!Array.isArray(raw))return [];
 const tasksById=new Map(data.tasks.map(t=>[t.id,t]));const seen=new Set();return raw.filter(g=>g&&typeof g.id==='string'&&g.id&&!seen.has(g.id)&&seen.add(g.id)&&typeof g.title==='string'&&g.title.trim()).slice(0,50).map(g=>{
 const ids=new Set(),milestones=(Array.isArray(g.milestones)?g.milestones:[]).filter(m=>m&&typeof m.id==='string'&&m.id&&!ids.has(m.id)&&ids.add(m.id)&&typeof m.title==='string'&&m.title.trim()).slice(0,12).map(m=>{const taskId595=typeof m.taskId595==='string'?m.taskId595:'',t=tasksById.get(taskId595);return {...m,title:m.title.slice(0,140),taskId595,done:t?t.status==='done':m.done===true,completedAt:t?(t.status==='done'?t.completedAt||'':''):m.completedAt||''}});
 return {...g,title:g.title.slice(0,100),note:typeof g.note==='string'?g.note.slice(0,500):'',photoId:typeof g.photoId==='string'?g.photoId:'',category:photoCategory593({category593:g.category}),target:typeof g.target==='string'&&Number.isFinite(parseDate(g.target).getTime())?g.target:'',milestones}
 })
}
function dreamProgress594(g){const total=g.milestones.length,done=g.milestones.filter(m=>m.done).length;return {total,done,pct:total?Math.round(100*done/total):null}}
function dreamPhoto594(g){return slidePics585().find(x=>x.id===g.photoId)}
function dreamSummary594(){
 const goals=dreamGoals594(),complete=goals.filter(g=>dreamProgress594(g).pct===100).length;
 return `<section class="card card-pad dream-summary594"><span class="eyebrow">VISION INTO ACTION</span><h3>Dream goals</h3><p>${goals.length?complete+' of '+goals.length+' goals have all milestones checked.':'Turn your photos into meaningful, achievable goals.'}</p><button class="btn" data-act="nav" data-page="motivation">Open vision board</button></section>`
}
function dreamPanel594(){
 const all=dreamGoals594(),goals=all.filter(g=>photoFilter593==='all'||g.category===photoFilter593),pics=slidePics585(),today=localDate();
 return `<section class="card card-pad dream-panel594" id="dream-panel594"><div class="flex-between"><div><span class="eyebrow">DREAMS / MILESTONES</span><h3>Turn vision into action</h3></div><button class="btn btn-primary" data-dream-new594 ${all.length>=50?'disabled':''}>+ Goal</button></div><p class="small muted">${all.length}/50 goals. Link a photo if you want. Progress counts checked milestones, not money saved or a guarantee of success.</p><div class="dream-list594">${goals.length?goals.map(g=>{const p=dreamProgress594(g),pic=pics.find(x=>x.id===g.photoId),next=g.milestones.find(m=>!m.done),label=photoLabel593({category593:g.category});return `<article class="dream-goal594" data-goal594="${esc(g.id)}"><div class="dream-head594">${pic?`<img src="${esc(pic.image)}" alt="" loading="lazy">`:''}<div><span class="photo-category593">${esc(label)}</span><h4>${esc(g.title)}</h4><small>${g.target?'Target: '+esc(shortDate(g.target))+(g.target<today&&p.pct!==100?' · Review target':''):'No target date'}</small></div></div>${g.photoId&&!pic?'<p class="small muted">Linked photo no longer exists. Goal retained.</p>':''}${g.note?`<p class="dream-note594">${esc(g.note)}</p>`:''}<div class="flex-between"><b>${p.total?p.done+'/'+p.total+' milestones':'No milestones yet'}</b><strong>${p.pct===null?'—':p.pct+'%'}</strong></div>${p.total?`<progress max="${p.total}" value="${p.done}" aria-label="Milestone completion"></progress>`:''}${next?`<p class="small muted">Next: ${esc(next.title)}</p>`:''}<div class="dream-milestones594">${g.milestones.map(m=>`<div class="dream-milestone595"><label><input type="checkbox" data-dream-toggle594="${esc(m.id)}" data-goal-id594="${esc(g.id)}" ${m.done?'checked':''}><span>${esc(m.title)}</span></label>${dreamTaskLabel595(g,m)}</div>`).join('')}</div><div class="life-actions581"><button class="btn btn-small" data-dream-edit594="${esc(g.id)}">Edit goal</button><button class="btn btn-small btn-danger" data-dream-delete594="${esc(g.id)}">Delete</button></div></article>`}).join(''):'<p class="small muted">No goals in this view. Create one small, achievable next goal.</p>'}</div></section>`
}
function dreamEdit594(key='',photoId=''){
 const goals=dreamGoals594(),existing=goals.find(g=>g.id===key);if(key&&!existing)return;if(!existing&&goals.length>=50)return notify('Goal limit reached.');
 const pics=slidePics585(),pic=pics.find(x=>x.id===photoId),g=existing||{title:pic?.slideTitle585||'',note:'',category:pic?photoCategory593(pic):photoFilter593==='all'?'uncategorized':photoFilter593,target:'',photoId:pic?.id||'',milestones:[]};
 const d=document.createElement('dialog');d.className='va-modal life-dialog581 dream-editor594';d.setAttribute('aria-labelledby','dream-title594');
 d.innerHTML=`<form><h2 id="dream-title594">${existing?'Edit dream goal':'Create dream goal'}</h2><label>Goal title<input class="field" name="title" maxlength="100" required value="${esc(g.title)}" placeholder="Complete my VA portfolio"></label><label>Category<select class="field" name="category">${photoCats593.map(([k,l])=>`<option value="${k}" ${g.category===k?'selected':''}>${esc(l)}</option>`).join('')}</select></label><label>Link a photo<select class="field" name="photo"><option value="">No photo</option>${pics.map(x=>`<option value="${esc(x.id)}" ${g.photoId===x.id?'selected':''}>${esc(x.slideTitle585||x.caption||'Motivation photo')}</option>`).join('')}${g.photoId&&!pics.some(x=>x.id===g.photoId)?`<option value="${esc(g.photoId)}" selected>Removed photo (unlink or replace)</option>`:''}</select></label><label>Target date (optional)<input class="field" name="target" type="date" value="${esc(g.target)}"></label><label>Why this goal matters<textarea class="field" name="note" rows="3" maxlength="500">${esc(g.note)}</textarea></label><h3>Milestones</h3><p class="small muted">Break the goal into up to 12 steps. Each checked step counts equally. Linked task completion is controlled in the checklist or goal card.</p><div data-dream-steps594></div><button type="button" class="btn" data-dream-addstep594>+ Milestone</button><p role="status" class="small muted"></p><div class="bar549"><button type="button" class="btn" data-dream-cancel594>Cancel</button><button type="submit" class="btn btn-primary">Save goal</button></div></form>`;
 const list=d.querySelector('[data-dream-steps594]'),add=d.querySelector('[data-dream-addstep594]');
 const sync=()=>{add.disabled=list.children.length>=12};
 const row=m=>{const e=document.createElement('div');e.className='dream-step594';e.dataset.milestoneId=m?.id||id();e.dataset.initialTitle=m?.title||'';e.dataset.completedAt=m?.completedAt||'';e.dataset.taskId595=m?.taskId595||'';const linked=m&&dreamTask595(g,m);e.innerHTML=`<input class="field" name="step" maxlength="140" value="${esc(m?.title||'')}" placeholder="Next achievable step" aria-label="Milestone title"><label><input type="checkbox" name="done" ${m?.done?'checked':''} ${linked?'disabled':''}> Done</label><button type="button" class="btn btn-small" aria-label="Remove milestone">Remove</button>${linked?'<small class="linked-note595">Linked checklist task. Removing this step keeps the task.</small>':''}`;e.querySelector('button').onclick=()=>{e.remove();sync()};list.append(e);sync()};
 g.milestones.forEach(row);if(!g.milestones.length)row();add.onclick=()=>{if(list.children.length<12){row();list.lastElementChild.querySelector('input').focus()}};
 d.querySelector('[data-dream-cancel594]').onclick=()=>d.close();
 d.querySelector('form').onsubmit=e=>{e.preventDefault();const fd=new FormData(e.target),get=k=>String(fd.get(k)||'').trim(),status=d.querySelector('[role=status]'),title=get('title').slice(0,100),target=get('target'),photo=get('photo'),now=new Date().toISOString();if(!title){status.textContent='Enter a goal title.';return}if(target&&!Number.isFinite(parseDate(target).getTime())){status.textContent='Enter a valid date.';return}
 const milestones=[...list.children].map(r=>{const title=r.querySelector('[name=step]').value.trim().slice(0,140),done=r.querySelector('[name=done]').checked;return {id:r.dataset.milestoneId,title,taskId595:r.dataset.taskId595||'',done,completedAt:done?(r.dataset.completedAt&&r.dataset.initialTitle===title?r.dataset.completedAt:now):''}}).filter(m=>m.title);
 const old=data.settings.dreamGoals594,live=dreamGoals594();if(existing&&!live.some(x=>x.id===existing.id)){status.textContent='Goal no longer exists.';return}if(!existing&&live.length>=50){status.textContent='Goal limit reached.';return}
 const item={id:existing?.id||id(),title,category:photoCategory593({category593:get('category')}),photoId:pics.some(x=>x.id===photo)||photo===g.photoId?photo:'',target,note:get('note').slice(0,500),milestones,createdAt:existing?.createdAt||now,updatedAt:now};
 data.settings.dreamGoals594=existing?live.map(x=>x.id===existing.id?item:x):[item,...live];
 if(!save()){if(old===undefined)delete data.settings.dreamGoals594;else data.settings.dreamGoals594=old;status.textContent='Save failed. No changes applied.';return}d.close();render();notify('Dream goal saved.')
 };
 d.onclose=()=>d.remove();document.body.append(d);d.showModal()
}
function dreamToggle594(key,mid,checked){
 const old=data.settings.dreamGoals594,goals=dreamGoals594(),g=goals.find(x=>x.id===key),m=g?.milestones.find(x=>x.id===mid);if(!m)return;const linked=dreamTask595(g,m);if(linked){if((linked.status==='done')!==checked)toggleTask(linked);else render();return}const now=new Date().toISOString();data.settings.dreamGoals594=goals.map(x=>x.id===key?{...x,updatedAt:now,milestones:x.milestones.map(y=>y.id===mid?{...y,done:checked,completedAt:checked?now:''}:y)}:x);if(!save())data.settings.dreamGoals594=old;render()
}
function dreamDelete594(key){if(!dreamGoals594().some(g=>g.id===key)||!confirm('Delete this goal and its milestones? Your photo and checklist tasks will remain.'))return;const old=data.settings.dreamGoals594;data.settings.dreamGoals594=dreamGoals594().filter(g=>g.id!==key);if(!save())data.settings.dreamGoals594=old;render()}
function dreamViewer594(x){const goals=dreamGoals594().filter(g=>g.photoId===x.id);return goals.length?goals.map(g=>{const p=dreamProgress594(g);return `<div class="dream-viewline594"><strong>${esc(g.title)}</strong><small>${p.total?p.done+'/'+p.total+' milestones · '+p.pct+'%':'No milestones yet'}</small></div>`}).join(''): '<p class="small muted">Turn this photo into an actionable goal.</p>'}
document.addEventListener('click',e=>{const b=e.target.closest('[data-dream-new594],[data-dream-edit594],[data-dream-delete594]');if(!b||b.disabled)return;if(b.hasAttribute('data-dream-new594'))return dreamEdit594();if(b.hasAttribute('data-dream-edit594'))return dreamEdit594(b.dataset.dreamEdit594);dreamDelete594(b.dataset.dreamDelete594)});
document.addEventListener('change',e=>{const b=e.target;if(b.matches('[data-dream-toggle594]'))dreamToggle594(b.dataset.goalId594,b.dataset.dreamToggle594,b.checked)});

function motivationPage(){
 const all=slidePics585(),pics=filteredPics593();
 return `<div class="welcome"><div><h2>Vision Board</h2><p>Tap the banner above to adjust the current photo.</p></div><button class="btn btn-primary" data-act="motivation-upload" ${data.motivations.length>=12?'disabled':''}>+ Add picture</button></div><input id="motivation-file" type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden><div class="motivation-note"><strong>${data.motivations.length}/12 pictures</strong><span>Private device storage. Reorder and edit your dashboard photos.</span></div>${photoCategories593(all)}<div class="gallery-switch590" role="group" aria-label="Photo view"><button class="btn" data-gallery-view590="globe" aria-pressed="${galleryView590==='globe'}">Photo Globe</button><button class="btn" data-gallery-view590="grid" aria-pressed="${galleryView590==='grid'}">Grid / Manage</button></div><div class="globe-section590" ${galleryView590==='grid'?'hidden':''}>${globe590(pics)}</div><div class="filter-note593 small muted" ${galleryView590==='globe'||photoFilter593==='all'?'hidden':''}>Switch to All photos to change the overall slide order.</div><div class="motivation-grid" ${galleryView590==='globe'?'hidden':''}>${pics.length?pics.map((x,i)=>`<article class="card motivation-card"><img src="${esc(x.image)}" alt="${esc(x.slideTitle585||x.caption||'Personal motivation picture')}" loading="lazy"><div class="motivation-caption"><span class="photo-category593">${esc(photoLabel593(x))}</span><h3>${esc(x.slideTitle585||'My reason')}</h3><p>${esc(x.caption||'A reminder to keep going.')}</p><small>${x.slideHidden585===true?'Hidden from Home':data.settings.slidePin585===x.id?'First slide':'Shown on Home'}</small><div class="life-actions581"><button class="btn btn-small" data-slide-edit585="${esc(x.id)}">Edit</button><button class="btn btn-small" data-slide-move585="-1" data-id="${esc(x.id)}" aria-label="Move earlier" ${photoFilter593!=='all'||i===0?'disabled':''}>&uarr;</button><button class="btn btn-small" data-slide-move585="1" data-id="${esc(x.id)}" aria-label="Move later" ${photoFilter593!=='all'||i===pics.length-1?'disabled':''}>&darr;</button><button class="btn btn-small btn-danger" data-slide-delete585="${esc(x.id)}">Remove</button></div></div></article>`).join(''):empty('','Add your first photo of a reason, goal or dream.')}</div>${dreamPanel594()}<p class="note">Photos are resized before saving. Export a JSON backup before changing devices. The slider is manual so you control the pace.</p>`
}
async function prepareMotivationImage(file){
 if(!file||!/^image\/(jpeg|png|webp|gif)$/.test(file.type))return notify('Choose a JPG, PNG, WebP, or GIF image.');
 if(file.size>10*1024*1024)return notify('Choose an image smaller than 10 MB.');
 if(data.motivations.length>=12)return notify('Gallery limit reached: 12 pictures.');
 try{
  const img=await createImageBitmap(file),scale=Math.min(1,1000/Math.max(img.width,img.height)),canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
  const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,canvas.width,canvas.height);img.close();
  const image=canvas.toDataURL('image/jpeg',0.68);
  if(image.length>420000)return notify('This picture is still too large. Try a smaller photo.');
  const total=data.motivations.reduce((n,x)=>n+String(x.image||'').length,0);
  if(total+image.length>2200000)return notify('Gallery storage limit reached. Remove an older picture before adding another.');
  const caption=prompt('Why is this picture your motivation? (Optional)','A reminder of why I keep going.');
  if(caption===null)return;
  if(data.motivations.length>=12||data.motivations.reduce((n,x)=>n+String(x.image||'').length,0)+image.length>2200000)return notify('Gallery limit reached.');
  const old=data.motivations;data.motivations=[...old,{id:id(),image,caption:String(caption).trim().slice(0,180),category593:photoFilter593==='all'?'uncategorized':photoFilter593,createdAt:new Date().toISOString()}];
  if(!save()){data.motivations=old;return}render();notify('Motivation picture saved on this device.');
 }catch(e){console.error(e);notify('Could not process this picture. Try another image format.')}
}
function appearance573(){const choice=data.settings.appearance573;return ['light','dark','system'].includes(choice)?choice:'dark'}
function applyAppearance573(){
 const choice=appearance573(),light=choice==='light'||(choice==='system'&&window.matchMedia('(prefers-color-scheme: light)').matches);
 document.documentElement.dataset.theme573=light?'light':'dark';
 document.querySelector('meta[name="theme-color"]')?.setAttribute('content',light?'#f2f4ee':'#101416')
}
function appearancePanel573(){
 const current=appearance573();
 return `<section class="card settings-card appearance573"><h3>Appearance</h3><p>Choose how LOCK IN looks on this device.</p><fieldset><legend class="input-label">Color theme</legend>${[['light','Light','White and olive'],['dark','Dark','Graphite and lime'],['system','System','Follow your device']].map(([key,title,desc])=>`<label><input type="radio" name="appearance573" value="${key}" ${current===key?'checked':''}><span class="preview573 ${key}"><i></i><b></b><b></b></span><span><strong>${title}</strong><small>${desc}</small></span></label>`).join('')}</fieldset><p class="small muted">Saved on this device. Your records stay unchanged.</p></section>`
}
document.addEventListener('change',e=>{
 if(e.target.name!=='appearance573'||!['light','dark','system'].includes(e.target.value))return;
 const old=data.settings.appearance573;data.settings.appearance573=e.target.value;
 if(!save()){if(old===undefined)delete data.settings.appearance573;else data.settings.appearance573=old;render();return}
 applyAppearance573();notify('Appearance updated.')
});
window.matchMedia('(prefers-color-scheme: light)').addEventListener('change',()=>{if(appearance573()==='system')applyAppearance573()});

function healthPanel577(){
 const meta=readSaveMeta(),cp=readCheckpoint576(),recovery=getRecovery();
 let bytes=0,readable=true;
 try{for(const key of [KEY,RECOVERY_KEY,CHECKPOINT576,SAVE_META_KEY]){const val=localStorage.getItem(key);if(val!==null)bytes+=new Blob([val]).size}}catch{readable=false}
 const storage=readable?(bytes>=1048576?(bytes/1048576).toFixed(2)+' MB':(bytes/1024).toFixed(1)+' KB'):'Unavailable';
 const row=(label,value,detail)=>`<div class="health-row577"><div><strong>${label}</strong><small>${detail}</small></div><b>${esc(value)}</b></div>`;
 const last=meta.lastBackupRequestedAt,age=Number.isFinite(Date.parse(last))?Math.max(0,Math.floor((Date.now()-Date.parse(last))/86400000)):null;
 return `<section id="health577" class="card settings-card health577"><div class="flex-between"><div><span class="eyebrow">SYSTEM HEALTH</span><h3>Device status</h3></div><span class="pill">v6.4.9</span></div>
 ${row('Local records',storageIssue?'Needs recovery':writeFailed?'Save failed':readable?'Readable':'Unavailable','Current browser storage')}
 ${row('Record size',storage,'Approximate UTF-8 size, including local copies')}
 ${row('Last saved',saveTimeLabel(meta.lastSavedAt),'Latest successful save recorded')}
 ${row('Backup export',last&&age!==null?saveTimeLabel(last):'Not recorded',age===null?'Export a separate JSON file':age+' day(s) since export requested; file not verified')}
 ${row('Local checkpoint',cp?saveTimeLabel(cp.createdAt):'None','Same device only')}
 ${row('Pre-change recovery',recovery?saveTimeLabel(recovery.createdAt):'None','Before reset, import or restore')}
 <div class="health-row577"><div><strong>Connection</strong><small>Browser signal, not a server test</small></div><b data-online577>Checking...</b></div>
 <div class="health-row577"><div><strong>Offline readiness</strong><small>Current version cache and service worker</small></div><b data-cache577>Checking...</b></div>
 <div class="section-actions"><button class="btn" data-refresh577>Check again</button><button class="btn" data-update577>Check for app update</button></div><p class="small muted" data-health-message577 role="status"></p>
 <p class="small muted">No cloud sync. Local records are not encrypted. Offline readiness does not guarantee that the browser will retain cached files.</p></section>`
}
async function inspectHealth577(){
 const el=document.getElementById('health577');if(!el)return;
 el.querySelector('[data-online577]').textContent=navigator.onLine?'Online signal':'Offline';
 const label=el.querySelector('[data-cache577]');
 label.textContent='Checking...';
 try{
 if(!('serviceWorker'in navigator)||!('caches'in window)){label.textContent='Not supported';return}
 const cacheName='enal-os-app-shell-v6.4.9-20261217';
 if(!(await caches.keys()).includes(cacheName)){label.textContent='Not cached yet';return}
 const cache=await caches.open(cacheName),files=['index.html','app.js?v=6.4.9','styles.css?v=6.4.9','manifest.webmanifest','icons/lock-in-192.png','icons/lock-in-512.png'];
 const complete=(await Promise.all(files.map(f=>cache.match(new URL(f,location.href))))).every(Boolean);
 if(!complete){label.textContent='Incomplete cache';return}
 const controller=navigator.serviceWorker.controller;if(!controller){label.textContent='Awaiting activation';return}
 const version=await new Promise(resolve=>{const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();resolve(null)},1000);channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data)};try{controller.postMessage('ENAL_VERSION',[channel.port2])}catch{clearTimeout(timer);channel.port1.close();resolve(null)}});
 label.textContent=version==='6.4.9'?'Ready':version?'Reopen to align versions':'Controller version unverified'
 }catch{label.textContent='Check unavailable'}
}
document.addEventListener('click',async e=>{
 if(e.target.closest('[data-refresh577]')){render();return}
 const b=e.target.closest('[data-update577]');if(!b)return;
 const status=document.querySelector('[data-health-message577]');if(!status)return;
 if(!navigator.onLine){status.textContent='Offline. Connect to the internet before checking for updates.';return}
 b.disabled=true;status.textContent='Checking installed service worker...';
 try{
 const reg=await navigator.serviceWorker?.getRegistration();if(!reg){status.textContent='No registered service worker yet.';return}
 await reg.update();status.textContent=reg.installing||reg.waiting?'Update detected. Reopen the app after installation.':'Check completed. Reopen the app if a newer version is available.'
 }catch{status.textContent='Update check failed. Try again when connected.'}finally{b.disabled=false;inspectHealth577()}
});
window.addEventListener('online',inspectHealth577);window.addEventListener('offline',inspectHealth577);
navigator.serviceWorker?.addEventListener('controllerchange',inspectHealth577);

function settingsPage(){return `<div class="welcome"><div><h2>Settings & data</h2><p>LOCK IN v6.4.9 &middot; Records are stored on this device. Export a backup before switching devices.</p></div></div><div class="settings-grid">${healthPanel577()}${appearancePanel573()}${backupStatusPanel()}${checkpointPanel576()}<section class="card settings-card"><h3>◉ Profile</h3><p>How should the dashboard greet you?</p><form id="profile-form"><div class="input-group"><label class="input-label" for="display-name">Display name</label><input class="field" id="display-name" name="name" maxlength="50" required value="${esc(data.settings.name||'Boss')}"></div><div class="input-group"><label class="input-label" for="monthly-goal">Monthly income goal (₱)</label><input class="field" id="monthly-goal" name="monthlyGoal" type="number" min="0" step="0.01" value="${Number(data.settings.monthlyGoal)||0}"></div><div class="input-group"><label class="input-label" for="daily-grab-goal">Daily Grab net target (PHP)</label><input class="field" id="daily-grab-goal" name="dailyGrabGoal" type="number" min="0" max="10000000" step="0.01" value="${Number(data.settings.dailyGrabGoal)||0}"></div><button class="btn btn-primary" type="submit">Save settings</button></form></section><section class="card settings-card"><h3>⇩ Backup & restore</h3><p>Your data is saved only on this browser/device. Export JSON to a secure location, especially before clearing app storage or changing phones. A local recovery snapshot alone is not an external backup. LOCK IN records when a backup download is requested, but cannot verify you kept the file.</p><div class="section-actions"><button class="btn btn-primary" data-act="export">↓ Export backup</button><button class="btn" data-act="import">↑ Restore backup</button></div><input id="backup-import" type="file" accept=".json,application/json" style="display:none"></section><section class="card settings-card"><h3>🔒 Privacy & storage</h3><p>No account and no cloud sync. GitHub Pages hosts the app code, but your entries remain stored locally on the device in the browser. This is not encrypted storage; use a device screen lock.</p><p>Offline loading works after the app has been opened on a secure website and the app files have been cached.</p></section><section class="card settings-card"><h3>⚠ Reset workspace</h3><p>Erase all tasks, income/expenses, bills, savings goals, ideas, and milestones from this browser. Export a backup first; a local recovery copy is kept if storage allows.</p><button class="btn btn-danger" data-act="reset">Delete local data</button></section></div>`}
function modal(title,content){$('#dialog-root').innerHTML=`<div class="dialog-overlay" data-act="overlay"><div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><div class="dialog-head"><h2 id="dialog-title">${esc(title)}</h2><button class="dialog-close" type="button" data-act="close" aria-label="Close dialog">✕</button></div><div class="dialog-body">${content}</div></div></div>`;setTimeout(()=>$('#dialog-root .field')?.focus(),30)}
const footer=(button='Save')=>`<div class="dialog-foot"><button class="btn" type="button" data-act="close">Cancel</button><button class="btn btn-primary" type="submit">${esc(button)}</button></div>`;
const option=(v,label,selected)=>`<option value="${esc(v)}" ${String(selected)===String(v)?'selected':''}>${esc(label)}</option>`;
document.addEventListener('change',e=>{
 if(e.target.matches('#entity-form[data-entity="task"] select[name="repeat"]'))document.getElementById('end633').hidden=e.target.value==='none'
});
function bind636(t){
 const f=document.querySelector('#entity-form[data-entity="task"]'),out=document.getElementById('plan636');
 if(!f||!out)return;
 function refresh(){
 const first=f.elements.due.value,repeat=f.elements.repeat.value,until633=f.elements.until633.value;
 out.textContent='';
 if(!repeat||repeat==='none'||f.elements.repeat.disabled)return;
 if(!first||until633&&until633<first){out.textContent=first?'End date is before the due date.':'Choose a start date.';return}
 const repeatDay=t.due===first&&t.repeat===repeat&&t.repeatDay||Number(first.slice(8));
 if(until633)out.innerHTML=dates635({first,repeat,repeatDay,until633});
 else out.textContent='Next after completion: '+shortDate(advanceTask(first,repeat,repeatDay));
 if(first<localDate()&&until633)out.append(' Includes past dates. Missed repeats are skipped on completion.');
 }
 for(const event of ['input','change'])f.addEventListener(event,e=>{if(['due','repeat','until633'].includes(e.target.name))refresh()});
 f.addEventListener('click',e=>{if(e.target.closest('[data-due610]'))setTimeout(refresh,0)});
 refresh()
}
function taskForm(t){t=t||{title:'',notes:'',due:localDate(),priority:'medium',project:filter556||'personal',repeat:'none'};modal(t.id?'Edit task':'New checklist task',`<form id="entity-form" data-entity="task" data-id="${esc(t.id||'')}"><div class="input-group"><label class="input-label">Task title *</label><input class="field" name="title" required maxlength="140" placeholder="e.g. Plan tomorrow" value="${esc(t.title)}"></div><div class="form-grid"><div class="input-group"><label class="input-label">Due date</label><input class="field" name="due" type="date" value="${esc(t.due||'')}"><div class="presets562"><button type="button" class="btn btn-small" data-due610="0">Today</button><button type="button" class="btn btn-small" data-due610="1">Tomorrow</button><button type="button" class="btn btn-small" data-due610="7">In 7 days</button><button type="button" class="btn btn-small" data-due610="">No deadline</button></div></div><div class="input-group"><label class="input-label">Priority</label><select class="field" name="priority">${[['high','High'],['medium','Medium'],['low','Low']].map(x=>option(...x,t.priority)).join('')}</select></div><div class="input-group"><label class="input-label">Category</label><select class="field" name="project">${(t.id&&t.project&&!cats556.some(x=>x[0]===t.project)?option(t.project,'Keep existing: '+t.project,t.project):'')+catMenu556(t.project)}</select></div><div class="input-group"><label class="input-label">Repeats</label><select class="field" name="repeat" ${dreamLink595(t)?'disabled':''}>${menu615(t.repeat)}</select></div><div class="input-group full" id="end633" ${!t.repeat||t.repeat==="none"||dreamLink595(t)?"hidden":""}><label class="input-label" for="until633">Repeat until (optional)</label><input type="date" class="field" id="until633" name="until633" value="${esc(t.until633||"")}"><small>Includes this date if scheduled. Leave blank to keep repeating.</small><div id="plan636" role="status"></div></div><div class="input-group full"><label class="input-label">Notes (optional)</label><textarea class="field" name="notes" maxlength="2000" placeholder="Extra context">${esc(t.notes)}</textarea></div></div><div class="extra610"><label>Scheduled time (optional)<input type="time" class="field" name="time613" value="${esc(t.time613||'')}"></label>${controls614(t)}${field612(t)}<label><input type="checkbox" name="my610" ${t.my610===localDate()?"checked":""}> Pin to My Day without changing the deadline</label><label>Steps (one per line)<textarea class="field" name="steps610" maxlength="4000" placeholder="Draft caption&#10;Design graphic&#10;Schedule post">${esc((t.steps610||[]).map(s=>s.title).join("\n"))}</textarea></label><label><input type="checkbox" name="template624"> Save as a reusable template</label><small>Copies the title, category, priority, notes and steps. Schedule and reminders stay with this task.</small></div>${t.id?`<button class="btn btn-danger btn-small" type="button" data-act="delete-task" data-id="${esc(t.id)}">Delete task</button>`:''}${footer()}</form>`);bind636(t)}
function transactionForm(t){t=t||{type:'income',amount:'',date:localDate(),category:'Grab',note:''};modal(t.id?'Edit money record':'Record income or expense',`<form id="entity-form" data-entity="transaction" data-id="${esc(t.id||'')}"><div class="form-grid"><div class="input-group"><label class="input-label">Type</label><select class="field" name="type">${[['income','Income (+)'],['expense','Expense (−)']].map(x=>option(...x,t.type)).join('')}</select></div><div class="input-group"><label class="input-label">Amount in ₱ *</label><input class="field" type="number" name="amount" required min="0.01" step="0.01" placeholder="1500" value="${esc(t.amount)}"></div><div class="input-group"><label class="input-label">Date</label><input class="field" type="date" name="date" required value="${esc(t.date)}"></div><div class="input-group"><label class="input-label">Category</label><select class="field" name="category">${['Grab','BYD','Other income','Fuel','Grab Fuel','Grab expense','Food','Pigs Feed','Motor','Bills','Load','Personal','Velora','Other'].map(x=>option(x,x,t.category)).join('')}</select></div><div class="input-group full"><label class="input-label">Notes (optional)</label><textarea class="field" name="note" maxlength="500" placeholder="e.g. net Grab earnings; Gixxer fuel">${esc(t.note)}</textarea></div></div>${t.id?`<button type="button" class="btn btn-danger btn-small" data-act="delete-transaction" data-id="${esc(t.id)}">Delete record</button>`:''}${footer()}</form>`)}
function billForm(b){b=b||{name:'',amount:'',nextDue:localDate(),cycle:'monthly',intervalDays:4,category:'Bills',active:true};modal(b.id?'Edit recurring bill':'Add recurring bill',`<form id="entity-form" data-entity="bill" data-id="${esc(b.id||'')}"><div class="form-grid"><div class="input-group full"><label class="input-label">Bill name *</label><input class="field" name="name" maxlength="100" required value="${esc(b.name)}" placeholder="e.g. Motor installment / Pigs feed"></div><div class="input-group"><label class="input-label">Amount in ₱ *</label><input class="field" type="number" name="amount" min="0.01" step="0.01" required value="${esc(b.amount)}"></div><div class="input-group"><label class="input-label">Next scheduled due date *</label><input class="field" type="date" name="nextDue" required value="${esc(b.nextDue)}"></div><div class="input-group"><label class="input-label">Repeats</label><select class="field" name="cycle">${[['monthly','Monthly'],['weekly','Every 7 days'],['interval','Every N days']].map(x=>option(...x,b.cycle)).join('')}</select></div><div class="input-group"><label class="input-label">N days (if applicable)</label><input class="field" type="number" name="intervalDays" min="1" max="365" value="${esc(b.intervalDays||4)}"></div><div class="input-group full"><label class="input-label">Expense category</label><select class="field" name="category">${['Bills','Pigs Feed','Motor','Fuel','Food','Load','Personal','Velora','Other'].map(x=>option(x,x,b.category)).join('')}</select></div></div><p class="small muted">The next due date moves forward only when you record a payment. Overdue scheduled payments stay visible.</p>${b.id?`<button class="btn btn-danger btn-small" type="button" data-act="delete-bill" data-id="${esc(b.id)}">Delete bill</button>`:''}${footer()}</form>`)}
function ideaForm(i){i=i||{title:'',details:'',category:'General',status:'inbox'};modal(i.id?'Edit idea':'Capture an idea',`<form id="entity-form" data-entity="idea" data-id="${esc(i.id||'')}"><div class="input-group"><label class="input-label">Idea title *</label><input class="field" name="title" maxlength="120" required value="${esc(i.title)}" placeholder="e.g. Voice note for Grab trips"></div><div class="form-grid"><div class="input-group"><label class="input-label">Category</label><select class="field" name="category">${['General','Velora','Grab','Business','Personal','Finance','App feature'].map(x=>option(x,x,i.category)).join('')}</select></div><div class="input-group"><label class="input-label">Status</label><select class="field" name="status">${[['inbox','Inbox'],['planned','Planned'],['actioned','Actioned']].map(x=>option(...x,i.status)).join('')}</select></div><div class="input-group full"><label class="input-label">Describe the idea</label><textarea class="field" name="details" maxlength="4000" placeholder="What is the idea? How can it help you?">${esc(i.details)}</textarea></div></div>${i.id?`<button type="button" class="btn btn-danger btn-small" data-act="delete-idea" data-id="${esc(i.id)}">Delete idea</button>`:''}${footer()}</form>`)}
function projectForm(p){p=p||{title:'',due:'',status:'planned',notes:''};modal(p.id?'Edit Velora milestone':'Add Velora milestone',`<form id="entity-form" data-entity="project" data-id="${esc(p.id||'')}"><div class="input-group"><label class="input-label">Milestone / next action *</label><input class="field" name="title" maxlength="150" required value="${esc(p.title)}" placeholder="e.g. Verify Automotive tenant isolation tests"></div><div class="form-grid"><div class="input-group"><label class="input-label">Status</label><select class="field" name="status">${[['planned','Planned'],['doing','In progress'],['blocked','Blocked'],['done','Done']].map(x=>option(...x,p.status)).join('')}</select></div><div class="input-group"><label class="input-label">Target date</label><input class="field" type="date" name="due" value="${esc(p.due||'')}"></div><div class="input-group full"><label class="input-label">Notes / acceptance evidence</label><textarea class="field" name="notes" maxlength="4000" placeholder="What will count as done? Any blockers?">${esc(p.notes)}</textarea></div></div>${p.id?`<button type="button" class="btn btn-danger btn-small" data-act="delete-project" data-id="${esc(p.id)}">Delete milestone</button>`:''}${footer()}</form>`)}
function strategyForm(){modal('Edit Velora game plan',`<form id="entity-form" data-entity="strategy">${[['vision','Vision / destination'],['focus','Current focus'],['next','Next verified action'],['risk','Guardrails / risks']].map(([k,v])=>`<div class="input-group"><label class="input-label">${v}</label><textarea class="field" name="${k}" maxlength="2000">${esc(data.strategy[k]||'')}</textarea></div>`).join('')}${footer()}</form>`)}
function goalForm(){modal('Set monthly income target',`<form id="entity-form" data-entity="goal"><div class="input-group"><label class="input-label">Monthly income target (₱)</label><input class="field" type="number" min="0" step="0.01" name="monthlyGoal" required value="${Number(data.settings.monthlyGoal)||0}"></div>${footer()}</form>`)}
function quickMenu(){modal('Quick capture',`<div class="quick-grid mobile-quick-grid"><button class="btn btn-primary" data-act="grab-income">＋ Grab income</button><button class="btn" data-act="grab-fuel">＋ Grab fuel</button><button class="btn" data-act="grab-cost">＋ Grab expense</button><button class="btn" data-act="grab-food">+ Food / personal</button><button class="btn" data-act="new-transaction">₱ Other money</button><button class="btn" data-act="new-task">☑ New task</button><button class="btn" data-act="new-bill">▣ Recurring bill</button><button class="btn" data-act="new-idea">✦ New idea</button><button class="btn" data-act="savings-new">◎ Savings goal</button><button class="btn" data-act="edit-strategy">✎ Game plan</button></div><p class="small muted" style="margin:12px 0 0">Record entries only while parked or stationary. Your information stays on this device.</p>`)}

function close(){if($('#dialog-root'))$('#dialog-root').innerHTML=''}
function checkForm(form){if(!form.reportValidity())return false;return true}
function formSave(form){if(!checkForm(form))return;let before;try{before=JSON.stringify(data)}catch(e){notify('Cannot safely prepare this save. No changes were made.');console.error(e);return}const fd=new FormData(form),type=form.dataset.entity,editId=form.dataset.id,now=new Date().toISOString(),get=(k)=>String(fd.get(k)||'').trim();if(type==='daily-review'){
 const clean=k=>get(k).slice(0,500),win=clean('win'),blocker=clean('blocker'),nextStep=clean('nextStep'),date=localDate();
 if(!data.settings||typeof data.settings!=="object")data.settings={};
 let records=dailyReviewRecords().filter(x=>x.date!==date);
 if(form.dataset.day584&&form.dataset.day584!==date)return notify('The date changed. Reopen the review.');
 const outcome584=['na','kept','partial','notyet','changed'].includes(get('outcome584'))?get('outcome584'):'na';
 if(!win&&!blocker&&!nextStep&&outcome584==='na')return notify('Write a reflection or choose a commitment outcome.');
 records.push({date,win,blocker,nextStep,outcome584,updatedAt:now});
 data.settings.dailyReviews=records.sort((a,b)=>a.date.localeCompare(b.date)).slice(-180);
}else if(type==='journal'){const title=get('title').slice(0,100),date=get('date'),content=get('content');if(!date||isNaN(parseDate(date))||!content)return notify('Add a valid date and journal entry.');const prev=data.journals.find(x=>x.id===editId);const item={...prev,id:prev?.id||id(),title:title||'Daily thoughts',date,content:content.slice(0,6000),createdAt:prev?.createdAt||now,updatedAt:now};if(prev)Object.assign(prev,item);else data.journals.push(item)}else if(type==='routine'){const title=get('title'),time=get('time'),category=get('category'),active=get('active')==='yes';if(!title||title.length>100||(time&&!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(time)))return notify('Invalid routine name or time.');const weekdays=fd.getAll('weekday558').map(Number);if(!weekdays.length){const field=form.querySelector('[name=weekday558]');field.setCustomValidity('Choose at least one day.');field.reportValidity();form.querySelector('.days558').onchange=()=>field.setCustomValidity('');return}const previous=data.routines.find(x=>x.id===editId);const value={...previous,id:previous?.id||id(),title,category,time,active,days558:weekdays,schedule559:record559(previous,weekdays,active),createdAt:previous?.createdAt||now};if(previous)Object.assign(previous,value);else data.routines.push(value)}else if(type==='savings-goal'){
 const title=get('title'),target=Number(get('target'));if(!title||!Number.isFinite(target)||target<=0||target>100000000)return notify('Invalid savings goal.');
 const prev=data.savingsGoals.find(g=>g.id===editId);const item={...prev,id:prev?.id||id(),title:title.slice(0,90),target,deadline:get('deadline'),notes:get('notes').slice(0,500),archived:prev?.archived||false,createdAt:prev?.createdAt||now};
 if(prev)Object.assign(prev,item);else data.savingsGoals.push(item);
}else if(type==='savings-entry'){
 const goal=data.savingsGoals.find(g=>g.id===editId),amount=Math.round(Number(get('amount'))*100)/100,movement=form.dataset.move;
 if(!goal||goal.archived||!['deposit','withdraw'].includes(movement)||!Number.isFinite(amount)||amount<=0||amount>100000000)return notify('Invalid savings amount.');
 if(movement==='withdraw'&&amount>savingBalance(goal.id))return notify('Withdrawal exceeds saved amount.');
 if(isNaN(parseDate(get('date'))))return notify('Invalid savings date.');
 data.savingsMoves.push({id:id(),goalId:goal.id,type:movement,amount,date:get('date'),note:get('note').slice(0,180),createdAt:now});
}else if(type==='task'){const prev=data.tasks.find(x=>x.id===editId);const item={...prev,id:prev?.id||id(),title:get('title'),due:get('due'),priority:get('priority'),project:get('project'),repeat:dreamLink595(prev)?'none':get('repeat'),notes:get('notes'),status:prev?.status||'todo',createdAt:prev?.createdAt||now,editedAt:prev?now:undefined};if(item.repeat!=='none'&&!item.due)return notify('Select a start date to repeat this task.');item.until633=item.repeat==='none'?'':get('until633');if(item.until633&&item.until633<item.due){const el=document.getElementById('until633');el.setCustomValidity('Choose the due date or a later date.');el.reportValidity();el.setCustomValidity('');return}if(item.due!==prev?.due||item.repeat!==prev?.repeat)delete item.repeatDay;if(get('time613')&&!item.due)return notify('Select a date for the scheduled time.');item.time613=get('time613');item.alert614=Number(get('alert614'));item.list612=fd.has('list612')?get('list612'):prev?.list612||'';item.my610=fd.has('my610')?localDate():'';const prior610=[...(prev?.steps610||[])];item.steps610=get('steps610').split(/\r?\n/).map(s=>s.trim()).filter(Boolean).map(title=>{const i=prior610.findIndex(s=>s.title===title);return i<0?{title,done:false}:prior610.splice(i,1)[0]});if(!item.title)return notify('Please enter a task title.');if(fd.has('template624')){
 const x={title:item.title,project:item.project,priority:item.priority,notes:item.notes,steps:item.steps610.map(s=>s.title)};
 const list=templates624();if(!list.some(t=>JSON.stringify(t)===JSON.stringify(x)))data.settings.templates624=[...list,x];show624=true
}if(prev)Object.assign(prev,item);else data.tasks.push(item);if(page==="tasks"&&!prev){query610="";taskFilter=item.my610||item.due===localDate()?"today":item.due?"planned":"open"}if(filter556&&filter556!==item.project)filter556="";if(page==="tasks"&&active612&&item.list612!==active612){active612=item.list612;taskFilter="open";query610=""}}else if(type==='transaction'){const amount=Number(get('amount'));if(!Number.isFinite(amount)||amount<=0)return notify('Enter an amount above zero.');const prev=data.transactions.find(x=>x.id===editId);if(!prev){const date=get('date'),txType=get('type'),category=get('category'),note=get('note'),rounded=Math.round(amount*100)/100;const duplicate=data.transactions.find(x=>x.date===date&&x.type===txType&&Math.round((Number(x.amount)||0)*100)/100===rounded&&String(x.category||'')===category&&String(x.note||'').trim().toLowerCase()===note.trim().toLowerCase());if(duplicate&&!confirm('Possible duplicate money record found: '+txType+' '+money(rounded)+' on '+shortDate(date)+' ('+category+'). Save this record anyway? Choose Cancel to avoid a possible duplicate.'))return;}const item={...prev,id:prev?.id||id(),type:get('type'),amount,date:get('date'),category:get('category'),note:get('note'),createdAt:prev?.createdAt||now};if(prev)Object.assign(prev,item);else data.transactions.push(item)}else if(type==='bill'){const amount=Number(get('amount'));if(!Number.isFinite(amount)||amount<=0)return notify('Enter a valid bill amount.');const prev=data.bills.find(x=>x.id===editId);const due=get('nextDue'),intervalDays=Number(get('intervalDays'));if(!Number.isFinite(intervalDays)||intervalDays<1||intervalDays>365)return notify('Repeat interval must be 1–365 days.');const item={...prev,id:prev?.id||id(),name:get('name'),amount,nextDue:due,dueDay:prev?.dueDay||Number(due.slice(8)),cycle:get('cycle'),intervalDays,category:get('category'),active:true,createdAt:prev?.createdAt||now};if(prev){if(due!==prev.nextDue)item.dueDay=Number(due.slice(8));Object.assign(prev,item)}else data.bills.push(item)}else if(type==='idea'){const prev=data.ideas.find(x=>x.id===editId);const item={...prev,id:prev?.id||id(),title:get('title'),details:get('details'),category:get('category'),status:get('status'),createdAt:prev?.createdAt||now};if(prev)Object.assign(prev,item);else data.ideas.push(item)}else if(type==='project'){const prev=data.projectItems.find(x=>x.id===editId);const item={...prev,id:prev?.id||id(),title:get('title'),status:get('status'),due:get('due'),notes:get('notes'),createdAt:prev?.createdAt||now};if(prev)Object.assign(prev,item);else data.projectItems.push(item)}else if(type==='strategy'){for(const key of ['vision','focus','next','risk'])data.strategy[key]=get(key)}else if(type==='budget-settings'){const raw=get('planningCash'),n=Number(get('workdaysPerWeek'));if(raw!==''&&(!Number.isFinite(Number(raw))||Number(raw)<0||Number(raw)>100000000))return notify('Enter a valid available budget.');if(!Number.isInteger(n)||n<1||n>7)return notify('Choose workdays from 1 to 7.');data.settings.planningCash=raw===''?null:Number(raw);data.settings.workdaysPerWeek=n}else if(type==='grab-goal'){const v=Number(get('dailyGrabGoal'));if(!Number.isFinite(v)||v<0||v>10000000)return notify('Enter a valid daily target.');data.settings.dailyGrabGoal=v}else if(type==='goal'){data.settings.monthlyGoal=Math.max(0,Number(get('monthlyGoal'))||0)}if(!save()){try{data=JSON.parse(before)}catch(e){console.error('Could not roll back in-memory form changes:',e)}return}close();render();notify('Saved successfully ✓')}
const repeats615={none:'Does not repeat',daily:'Daily',weekdays:'Weekdays',weekly:'Weekly',monthly:'Monthly'};
function menu615(v){return Object.entries(repeats615).map(([k,label])=>option(k,label,v||'none')).join('')}
function advanceTask(s,repeat,repeatDay){const today=localDate();if(!s)s=today;const targetDay=Number(repeatDay||s.slice(8));let next=s;for(let attempts=0;attempts<25000;attempts++){const dt=parseDate(next);if(repeat==='daily')next=shiftDays(next,1);else if(repeat==='weekdays'){do{next=shiftDays(next,1)}while([0,6].includes(parseDate(next).getDay()))}else if(repeat==='weekly')next=shiftDays(next,7);else{const y=dt.getFullYear(),m=dt.getMonth()+1;next=localDate(new Date(y,m,Math.min(targetDay,new Date(y,m+1,0).getDate())))}if(next>today)return next}return shiftDays(today,1)}
function toggleTask(task){
 const before=JSON.stringify(data.tasks);
 if(task.status==='done'){
  task.status='todo';delete task.completedAt;
  const auto=data.tasks.find(x=>x.id===task.nextOccurrenceId);
  if(auto&&auto.status==='todo'&&auto.createdFrom===task.id&&!auto.editedAt){data.tasks=data.tasks.filter(x=>x.id!==auto.id);delete task.nextOccurrenceId;}
  if(!save())data.tasks=JSON.parse(before);render();return;
 }
 task.status='done';task.completedAt=new Date().toISOString();
 if(!dreamLink595(task)&&task.repeat&&task.repeat!=='none'&&!data.tasks.some(x=>x.id===task.nextOccurrenceId)){
  const repeatDay=task.repeatDay||Number((task.due||localDate()).slice(8));
  const newDue=advanceTask(task.due,task.repeat,repeatDay);if(!task.until633||newDue<=task.until633){
  const next={...task,editedAt:undefined,steps610:task.steps610?.map(s=>({...s,done:false})),my610:'',id:id(),status:'todo',due:newDue,repeatDay,createdFrom:task.id,nextOccurrenceId:null,completedAt:null,createdAt:new Date().toISOString()};
  task.nextOccurrenceId=next.id;data.tasks.push(next);}
 }
 if(!save()){data.tasks=JSON.parse(before);render();return}render();if(page==='tasks')return undo611(task);notify(task.nextOccurrenceId?'Completed! Next recurring task added.':'Task completed ✓')}

function payBill(b){const amount=Number(b.amount)||0,oldDue=billNextDate(b);if(!confirm(`Record payment of ${money(amount)} for "${b.name}" due ${shortDate(oldDue)}?\n\nThis adds an expense record automatically.`))return;const newDue=nextBillDue(b),payId=id(),txnId=id();data.billPayments.push({id:payId,billId:b.id,billName:b.name,amount,date:localDate(),dueDate:oldDue,newDue,txnId});data.transactions.push({id:txnId,billPaymentId:payId,type:'expense',amount,date:localDate(),category:b.category||'Bills',note:`Payment: ${b.name} (due ${oldDue})`,createdAt:new Date().toISOString()});b.nextDue=newDue;save();render();notify(`Paid ${money(amount)}. Next due ${shortDate(newDue)}.`)}
function undoBill(p){const b=data.bills.find(x=>x.id===p.billId),later=data.billPayments.some(x=>x.billId===p.billId&&x.date===p.date&&x.id!==p.id&&x.dueDate>=p.newDue);if(!b||b.nextDue!==p.newDue||later)return notify('Only the latest payment of an unchanged bill can be undone.');if(!confirm(`Undo payment of ${money(p.amount)} for ${p.billName}? The linked expense will also be removed.`))return;b.nextDue=p.dueDate;data.billPayments=data.billPayments.filter(x=>x.id!==p.id);data.transactions=data.transactions.filter(x=>x.id!==p.txnId);save();render();notify('Payment undone.');}
function removeFrom(collection,key,label){if(!confirm(`Delete this ${label}? This cannot be undone unless you exported a backup.`))return;data[collection]=data[collection].filter(x=>x.id!==key);save();close();render();notify(`${label} deleted.`)}
/* LOCK IN V1.6 — backup and local recovery safeguards. */
function snapshotCounts(d){return {tasks:d.tasks.length,money:d.transactions.length,bills:d.bills.length,savingsGoals:d.savingsGoals.length,savingsEntries:d.savingsMoves.length,routines:d.routines.length,ideas:d.ideas.length,velora:d.projectItems.length,journal:(d.journals||[]).length,motivationPictures:(d.motivations||[]).length,bibleVerses:Array.isArray(d.settings?.verses586)?d.settings.verses586.length:0,dreamGoals:Array.isArray(d.settings?.dreamGoals594)?d.settings.dreamGoals594.length:0,morningIntentions:Array.isArray(d.settings?.morningIntent584)?d.settings.morningIntent584.length:0,eveningReflections:Array.isArray(d.settings?.dailyReviews)?d.settings.dailyReviews.length:0,weeklyPlans:Array.isArray(d.settings?.weeklyReset602)?d.settings.weeklyReset602.length:0,monthlyReflections:Array.isArray(d.settings?.monthReview603)?d.settings.monthReview603.length:0,annualReflections:Array.isArray(d.settings?.annualReview604)?d.settings.annualReview604.length:0,futureLetters:Array.isArray(d.settings?.futureLetters605)?d.settings.futureLetters605.length:0}}
function downloadText(name,contents,mime){const blob=new Blob([contents],{type:mime}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)}
function getRecovery(){try{const text=localStorage.getItem(RECOVERY_KEY);if(!text)return null;const copy=JSON.parse(text);if(!copy||copy.format!==1)return null;return {...copy,data:normalize(copy.data)}}catch(e){console.warn("Invalid local recovery:",e);return null}}
const CHECKPOINT576='enal_os_v1_checkpoint576';
function readCheckpoint576(){
 try{const x=JSON.parse(localStorage.getItem(CHECKPOINT576)||'null');if(!x||x.format!==1||!Number.isFinite(Date.parse(x.createdAt)))return null;return {...x,data:validateImport(x.data)}}catch{return null}
}
function writeCheckpoint576(raw,reason){
 try{const parsed=validateImport(JSON.parse(raw));localStorage.setItem(CHECKPOINT576,JSON.stringify({format:1,createdAt:new Date().toISOString(),day:localDate(),reason,data:parsed}));return true}catch(e){console.warn('Checkpoint could not be saved:',e);return false}
}
function autoCheckpoint576(previous){
 if(!previous)return;
 try{const old=readCheckpoint576();if(old?.day===localDate())return;writeCheckpoint576(previous,'automatic: before first changed save')}catch(e){console.warn('Automatic checkpoint unavailable:',e)}
}
function checkpointPanel576(){
 const cp=readCheckpoint576(),c=cp?snapshotCounts(cp.data):null,balances=cp&&Array.isArray(cp.data.settings.dailyAccountHistory)?cp.data.settings.dailyAccountHistory.length:0;
 return `<section class="card settings-card checkpoint576" id="checkpoint576"><span class="eyebrow">DEVICE RECOVERY</span><h3>Local checkpoint</h3><p>${cp?'Latest checkpoint: '+esc(saveTimeLabel(cp.createdAt))+' ('+esc(cp.reason)+')':'No checkpoint yet.'}</p>
 ${cp?`<div class="counts576"><span><b>${c.tasks}</b> Tasks</span><span><b>${balances}</b> Balance days</span><span><b>${c.journal}</b> Journal entries</span><span><b>${c.ideas}</b> Ideas</span></div>`:''}
 <div class="section-actions"><button class="btn btn-primary" data-create576 ${storageIssue?'disabled':''}>Create checkpoint</button><button class="btn" data-restore576 ${cp?'':'disabled'}>Review &amp; restore</button><button class="btn" data-export576 ${cp?'':'disabled'}>Export checkpoint</button></div>
 <p class="small muted">One automatic checkpoint is attempted before the first changed save each day, using the previously saved data. Creating a checkpoint replaces this copy. This is separate from the pre-reset/import recovery copy. All local copies are lost if browser storage is cleared. Export JSON to a secure location. Records are not encrypted.</p></section>`
}
function restoreCheckpoint576(){
 const cp=readCheckpoint576();if(!cp)return notify('No valid checkpoint found.');
 const d=document.createElement('dialog');d.className='va-modal checkpoint-dialog576';d.setAttribute('aria-labelledby','checkpoint-title576');const counts=snapshotCounts(cp.data),balances=Array.isArray(cp.data.settings.dailyAccountHistory)?cp.data.settings.dailyAccountHistory.length:0;
 d.innerHTML=`<h2 id="checkpoint-title576">Restore local checkpoint</h2><p>Saved ${esc(saveTimeLabel(cp.createdAt))}. Restoring replaces all current records, not just selected items.</p><div class="counts576">${Object.entries({...counts,balanceDays:balances}).map(([k,n])=>`<span><b>${n}</b> ${esc(k)}</span>`).join('')}</div><p>${storageIssue?'Current storage is damaged. Download the raw data before restoring.':'A separate recovery copy of your current records will be required before restoring.'}</p><label class="confirm576"><input type="checkbox" data-confirm576> I understand that current records will be replaced.</label><div class="bar549"><button type="button" class="btn" data-cancel576>Cancel</button><button type="button" class="btn btn-primary" data-apply576 disabled>Restore checkpoint</button></div><p class="small muted" role="status"></p>`;
 const cb=d.querySelector('[data-confirm576]'),apply=d.querySelector('[data-apply576]'),status=d.querySelector('[role=status]');
 cb.onchange=()=>apply.disabled=!cb.checked;d.querySelector('[data-cancel576]').onclick=()=>d.close();
 apply.onclick=()=>{if(!cb.checked)return;const live=readCheckpoint576();if(!live||live.createdAt!==cp.createdAt){status.textContent='Checkpoint changed. Close and reopen this preview.';return}
 try{if(storageIssue){if(!confirm('Replace unreadable current data? Download the damaged raw data first.'))return}
 else if(!saveRecovery('before checkpoint restore')){status.textContent='Recovery copy could not be saved. Export a backup first.';return}
 localStorage.setItem(KEY,JSON.stringify(live.data));data=live.data;storageIssue=false;writeFailed=false;recordSaveMeta('lastSavedAt');d.close();render();notify('Checkpoint restored.')}catch(e){status.textContent='Restore failed. Current stored records were not replaced.';console.error(e)}};
 d.onclose=()=>d.remove();document.body.append(d);d.showModal()
}
document.addEventListener('click',e=>{
 if(e.target.closest('[data-create576]')){
 if(storageIssue)return;const existing=readCheckpoint576();if(existing&&!confirm('Replace the existing local checkpoint with current records?'))return;
 const raw=localStorage.getItem(KEY);if(!raw)return notify('Save a record first.');
 if(writeCheckpoint576(raw,'manual')){render();notify('Local checkpoint created.')}else notify('Checkpoint could not be saved. Export JSON instead.');return}
 if(e.target.closest('[data-restore576]'))return restoreCheckpoint576();
 if(e.target.closest('[data-export576]')){const cp=readCheckpoint576();if(!cp)return notify('No valid checkpoint found.');downloadText('LOCK-IN-checkpoint-'+cp.day+'.json',JSON.stringify({...cp.data,exportedAt:new Date().toISOString(),release:'6.4.9'},null,2),'application/json;charset=utf-8');notify('Checkpoint export requested. Keep the file private.')}
});

function saveRecovery(reason){try{if(storageIssue)throw Error("Current storage requires repair.");localStorage.setItem(RECOVERY_KEY,JSON.stringify({format:1,createdAt:new Date().toISOString(),reason,data}));return true}catch(e){notify("Local recovery snapshot failed. Export a JSON backup first.");console.error(e);return false}}
function validateImport(raw){
 if(!raw||typeof raw!=="object"||Array.isArray(raw)||raw.version!==1)throw Error("Not an LOCK IN v1 backup.");
 const next=normalize(raw);
 for(const t of next.transactions){if(!["income","expense"].includes(t.type)||!Number.isFinite(Number(t.amount))||Number(t.amount)<=0)throw Error("Invalid type or amount in a money record.");}
 for(const b of next.bills){if(!Number.isFinite(Number(b.amount))||Number(b.amount)<=0)throw Error("Invalid amount in a recurring bill.");}
 for(const m of next.savingsMoves){if(!["deposit","withdraw"].includes(m.type)||!Number.isFinite(Number(m.amount))||Number(m.amount)<=0)throw Error("Invalid savings entry.");}
 return next;
}
function recoverPrevious(){
 if(storageIssue)return notify("Export damaged raw data and restore from a valid backup first.");
 const recovery=getRecovery();if(!recovery)return notify("No usable local recovery snapshot.");
 if(!confirm("Restore the previous local snapshot from "+new Date(recovery.createdAt).toLocaleString("en-PH")+"? Current records will be replaced. Export a JSON backup first."))return;
 try{
  const replacement=JSON.stringify(recovery.data),newSnapshot=JSON.stringify({format:1,createdAt:new Date().toISOString(),reason:"before recovery",data});
  localStorage.setItem(RECOVERY_KEY,newSnapshot);
  try{localStorage.setItem(KEY,replacement)}catch(e){localStorage.setItem(RECOVERY_KEY,JSON.stringify(recovery));throw e}
  data=recovery.data;writeFailed=false;recordSaveMeta('lastSavedAt');render();notify("Previous local records restored.");
 }catch(e){console.error("Recovery error:",e);notify("Recovery failed; current records were not replaced.")}
}
function downloadDamaged(){let raw;try{raw=localStorage.getItem(KEY)}catch(e){return notify("Cannot read damaged device storage.")}if(raw===null)return notify("No damaged raw data found.");downloadText("LOCK-IN-damaged-"+localDate()+".txt",raw,"text/plain;charset=utf-8");notify("Raw data download requested; keep the file private.")}
function resetWorkspace(){
 if(storageIssue)return notify("Invalid data is protected. Export the raw data and restore a valid JSON backup.");
 if(!confirm("ERASE ALL LOCAL DATA on this browser? Export a backup first. One local recovery copy will be kept if space allows."))return;
 if(prompt("Type DELETE to confirm")!=="DELETE")return;
 if(!saveRecovery("before reset"))return;
 try{const empty=blank();localStorage.setItem(KEY,JSON.stringify(empty));data=empty;writeFailed=false;recordSaveMeta('lastSavedAt');setPage("dashboard");notify("Workspace reset. Previous records are available under Settings while browser storage remains.")}catch(e){console.error(e);notify("Reset failed; current records were not erased.")}
}
function backupStatusPanel(){
 const copy=getRecovery(),c=snapshotCounts(data);
 return '<section class="card settings-card backup-health" id="backup-health"><h3>◈ Backup Safety & Recovery</h3>'+(storageIssue?'<p class="note warn">⚠ Stored data could not be loaded. Saving is blocked to protect the original data. Download raw data, then restore a valid JSON backup. Reset is disabled.</p><button class="btn btn-danger" data-act="export-raw">Download damaged raw data</button>':'<p class="small muted">Current records: '+c.tasks+' tasks · '+c.money+' money entries · '+c.bills+' bills · '+c.savingsGoals+' savings goals.</p><p class="small muted">Personal records: '+c.motivationPictures+' photos, '+c.bibleVerses+' verses, '+c.dreamGoals+' dream goals, '+c.morningIntentions+' morning intentions, '+c.eveningReflections+' evening reflections.</p>')+'<p class="small muted">'+(copy?"Latest local recovery: "+esc(new Date(copy.createdAt).toLocaleString("en-PH"))+" ("+esc(copy.reason)+").":"No local recovery copy yet. A copy is made before restoring a backup or resetting your workspace.")+'</p><button class="btn btn-small" data-act="recover-previous" '+(!copy||storageIssue?"disabled":"")+'>Restore previous local records</button><p class="small muted">Local recovery is stored in the same browser as your app. Clearing app storage removes both current data and recovery. Export a separate JSON file regularly.</p></section>';
}
function downloadBackup(){
 if(storageIssue)return downloadDamaged();
 const payload={...data,exportedAt:new Date().toISOString(),release:"6.4.9",recordCounts:snapshotCounts(data)};
 downloadText("LOCK-IN-backup-"+localDate()+".json",JSON.stringify(payload,null,2),"application/json;charset=utf-8");recordSaveMeta('lastBackupRequestedAt');renderSaveStatus();
 notify("JSON backup download requested. Confirm the file was saved securely.");
}
async function restoreBackup(file){
 if(!file)return;
 if(file.size>5*1024*1024)return notify("Backup file is too large (limit 5 MB).");
 try{
  const next=validateImport(JSON.parse(await file.text()));
  const totals=snapshotCounts(next),summary=Object.entries(totals).map(([k,v])=>k+": "+v).join("\n");
  if(!confirm("Backup contents preview:\n\n"+summary+"\n\nThese records will REPLACE current data. A local recovery snapshot will be created if current data is valid. Export a separate backup before proceeding. Continue?"))return;
  if(storageIssue){if(!confirm("The current records could not be read correctly. Download the damaged raw data before replacing it. Continue restoring this backup?"))return;}
  else if(!saveRecovery("before import"))return;
  localStorage.setItem(KEY,JSON.stringify(next));data=next;storageIssue=false;writeFailed=false;recordSaveMeta('lastSavedAt');render();
  notify("Backup restored successfully. Recovery copy saved when possible.");
 }catch(e){console.error("Import failed:",e);notify("Restore failed: "+e.message)}
}
// Event delegation keeps behavior working even after the page re-renders.
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el)return;const act=el.dataset.act,k=el.dataset.id;if(act==='overlay'){if(e.target===el)close();return}if(act==='close')return close();if(act==='nav'){close();return setPage(el.dataset.page)}if(act==='go-calendar')return setPage('calendar');if(act==='quick-add')return quickMenu();if(act==='more')return moreMenu();if(act==='savings-new')return savingsGoalForm();if(act==='edit-savings-goal')return savingsGoalForm(data.savingsGoals.find(x=>x.id===k));if(act==='savings-add'||act==='savings-withdraw'){const g=data.savingsGoals.find(x=>x.id===k);if(!g||g.archived)return;return savingsEntryForm(g,act==='savings-add'?'deposit':'withdraw')}if(act==='savings-archive'){const g=data.savingsGoals.find(x=>x.id===k);if(!g)return;if(!confirm((g.archived?'Restore':'Archive')+' this goal? Its entries will be kept.'))return;g.archived=!g.archived;save();render();return}if(act==='insight-export')return exportInsightCSV();if(act==='weekly-money-export')return exportWeeklyMoneyCSV();if(act==='cash-history-export')return exportCashHistoryCSV();if(act==='daily-accounts-export')return exportDailyAccountsCSV();if(act==='insight-period'){insightPeriod=el.dataset.value;return render()}if(act==='focus-set'){const t=data.tasks.find(x=>x.id===k&&x.status!=='done');if(!t)return notify('Choose an open task.');data.settings.focusTaskId=t.id;if(!save())return;render();return notify('Main priority updated.')}if(act==='daily-review-edit')return dailyReviewForm();if(act==='journal-new')return journalForm();if(act==='journal-edit')return journalForm(data.journals.find(x=>x.id===k));if(act==='journal-delete')return removeFrom('journals',k,'journal entry');if(act==='motivation-upload')return $('#motivation-file')?.click();if(act==='motivation-delete')return removeFrom('motivations',k,'motivation picture');if(act==='daily-review-to-task'){const reviewDate=el.dataset.date,entry=dailyReviewRecords().find(x=>x.date===reviewDate),title=String(entry?.nextStep||'').trim();if(!title)return notify('No saved next step found.');const existing=data.tasks.find(t=>t.due===localDate()&&String(t.title||'').trim().toLowerCase()===title.toLowerCase());if(existing){setPage('tasks');return notify('A matching task is already on todayâ€™s checklist.');}data.tasks.push({id:id(),title:title.slice(0,140),notes:'Created from daily reflection dated '+reviewDate, due:localDate(),priority:'medium',project:'personal',repeat:'none',status:'todo',createdAt:new Date().toISOString()});if(!save())return;setPage('tasks');return notify('Next step added to todayâ€™s checklist âœ“');}if(act==='routine-new')return routineForm();if(act==='routine-edit')return routineForm(data.routines.find(x=>x.id===k));if(act==='routine-toggle')return routineToggle(k);if(act==='routine-delete'){const r=data.routines.find(x=>x.id===k);if(!r||!confirm('Delete this routine and its check-off history?'))return;data.routines=data.routines.filter(x=>x.id!==k);data.routineChecks=data.routineChecks.filter(x=>x.routineId!==k);if(!save())return;close();render();return}if(act==='new-task')return taskForm();if(act==='new-priority')return taskForm({title:'',notes:'',due:localDate(),priority:'high',project:'personal',repeat:'none'});if(act==='new-transaction')return transactionForm();if(act==='grab-income')return transactionForm({type:'income',amount:'',date:localDate(),category:'Grab',note:''});if(act==='grab-fuel')return transactionForm({type:'expense',amount:'',date:localDate(),category:'Grab Fuel',note:''});if(act==='grab-cost')return transactionForm({type:'expense',amount:'',date:localDate(),category:'Grab expense',note:''});if(act==='grab-food')return transactionForm({type:'expense',amount:'',date:localDate(),category:'Food',note:'Daily food / personal'});if(act==='edit-grab-goal')return grabGoalForm();if(act==='edit-budget')return budgetSettingsForm();if(act==='open-budget')return setPage('finance');if(act==='new-bill')return billForm();if(act==='new-idea')return ideaForm();if(act==='new-project')return projectForm();if(act==='edit-strategy')return strategyForm();if(act==='edit-goal')return goalForm();if(act==='edit-task')return taskForm(data.tasks.find(x=>x.id===k));if(act==='edit-transaction')return transactionForm(data.transactions.find(x=>x.id===k));if(act==='edit-bill')return billForm(data.bills.find(x=>x.id===k));if(act==='edit-idea')return ideaForm(data.ideas.find(x=>x.id===k));if(act==='edit-project')return projectForm(data.projectItems.find(x=>x.id===k));if(act==='toggle-task')return toggleTask(data.tasks.find(x=>x.id===k));if(act==='pay-bill')return payBill(data.bills.find(x=>x.id===k));if(act==='undo-bill')return undoBill(data.billPayments.find(x=>x.id===k));if(act==='delete-task')return deleteTask595(k);if(act==='delete-transaction')return removeFrom('transactions',k,'money record');if(act==='delete-bill')return removeFrom('bills',k,'bill');if(act==='delete-idea')return removeFrom('ideas',k,'idea');if(act==='delete-project')return removeFrom('projectItems',k,'milestone');if(act==='task-filter'){taskFilter=el.dataset.value;return render()}if(act==='idea-filter'){ideaFilter=el.dataset.value;return render()}if(act==='project-filter'){projectFilter=el.dataset.value;return render()}if(act==='idea-task'){const idea=data.ideas.find(x=>x.id===k);data.tasks.push({id:id(),title:idea.title,notes:idea.details,due:localDate(),priority:'medium',project:filter556||'personal',repeat:'none',status:'todo',createdAt:new Date().toISOString()});idea.status='actioned';save();setPage('tasks');return notify('Idea converted to a task ✓')}if(act==='cal-day'){selectedCalDate=el.dataset.date;return render()}if(act==='cal-today'){selectedCalDate=localDate();calMonth=selectedCalDate.slice(0,7);return render()}if(act==='cal-prev'||act==='cal-next'){const [y,m]=calMonth.split('-').map(Number);const d=new Date(y,m-1+(act==='cal-prev'?-1:1),1);calMonth=`${d.getFullYear()}-${pad(d.getMonth()+1)}`;selectedCalDate=`${calMonth}-01`;return render()}if(act==='export')return downloadBackup();if(act==='export-raw')return downloadDamaged();if(act==='recover-previous')return recoverPrevious();if(act==='import')return $('#backup-import')?.click();if(act==='reset')return resetWorkspace();});
document.addEventListener('submit',e=>{if(e.target.id==='entity-form'){e.preventDefault();formSave(e.target)}if(e.target.id==='daily-accounts-form'){e.preventDefault();const fd=new FormData(e.target),day=e.target.dataset.day,keys=['grab','gcash','cash'],vals={};for(const k of keys){const raw=String(fd.get(k)??'').trim(),v=Number(raw);if(!raw||!Number.isFinite(v)||v<0||v>1000000000){notify('Enter valid non-negative balances for all three accounts.');return}vals[k]=Math.round(v*100)/100}if(!day||day>localDate()||day<shiftDays(localDate(),-364)||localDate(parseDate(day))!==day){notify('Check the balance date.');return}if(day!==localDate()&&data.settings.dailyAccountHistory?.some(x=>x.date===day)&&!confirm('Replace the saved balances for '+day+'?'))return;const previous546={...data.settings};data.settings.dailyAccountHistory=[...(data.settings.dailyAccountHistory||[])];const total=Math.round((vals.grab+vals.gcash+vals.cash)*100)/100;data.settings.dailyAccountHistory=Array.isArray(data.settings.dailyAccountHistory)?data.settings.dailyAccountHistory:[];const record={...data.settings.dailyAccountHistory.find(x=>x.date===day),date:day,...vals,total,updatedAt:new Date().toISOString()};const idx=data.settings.dailyAccountHistory.findIndex(x=>x&&x.date===day);if(idx>=0)data.settings.dailyAccountHistory[idx]=record;else data.settings.dailyAccountHistory.push(record);data.settings.dailyAccountHistory.sort((a,b)=>a.date.localeCompare(b.date));const last552=data.settings.dailyAccountHistory.at(-1);data.settings.cashOnHand=last552.total;data.settings.cashOnHandUpdatedAt=last552.date;if(!save()){data.settings=previous546;return}clear648();render();if(day!==localDate())switch552(day);$('#status550').textContent='Saved '+money(total)+' for '+shortDate(day)}if(e.target.id==='profile-form'){e.preventDefault();const fd=new FormData(e.target);data.settings.name=String(fd.get('name')||'Boss').trim().slice(0,50)||'Boss';data.settings.monthlyGoal=Math.max(0,Number(fd.get('monthlyGoal'))||0);data.settings.dailyGrabGoal=Math.max(0,Number(fd.get('dailyGrabGoal'))||0);save();render();notify('Profile saved ✓')}});
document.addEventListener('change',e=>{if(e.target.id==='transaction-filter'){transactionFilter=e.target.value;render()}if(e.target.id==='backup-import'){restoreBackup(e.target.files?.[0]);e.target.value=''}if(e.target.id==='motivation-file'){prepareMotivationImage(e.target.files?.[0]);e.target.value=''}});
document.addEventListener('input',e=>{});
document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
window.addEventListener('hashchange',()=>{const incoming=location.hash.slice(1);if(NAV.some(([k])=>k===incoming)&&incoming!==page){page=incoming;render()}});
$('#mobile-capture').dataset.act='quick-add';$('#quick-add').dataset.act='quick-add';$('#more-button').dataset.act='more';
let boot575=true;
window.__enalOS={get data(){return data},dashboard570,slider585,faithHome587,lifeHome581,habits558,panel557,pulse550,grabDaySummary,localDate,taskProgress,financeTotals,projectProgress,weekBillSummary,focusTasks,openTasks,byDate,stat,money,esc,taskRow,empty,save,newTask:()=>taskForm(),setDashboard(fn){dashboardPage=fn;if(!boot575&&page==='dashboard')render()}};
render();
queueMicrotask(()=>{boot575=false;if(page==='dashboard')render()});
if('serviceWorker'in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(e=>console.warn('Offline cache unavailable:',e));}
})();


/* LOCK IN v3.0 — Home command-center override */
function dashboardPage(){
 const {data,taskProgress,financeTotals,projectProgress,weekBillSummary,focusTasks,openTasks,byDate,stat,money,esc,taskRow,empty}=window.__enalOS;
 const t=taskProgress(),ft=financeTotals(),p=projectProgress(),bs=weekBillSummary(),focus=focusTasks(),open=openTasks().filter(x=>x.status!=='done').sort((a,b)=>byDate(a.due,b.due)).slice(0,4);
 const net=ft.income-ft.expense;
 return '<div class="command-page">'
 +'<section class="command-hero"><div><span class="eyebrow">LOCK IN · AI COMMAND CENTER</span><h2>Good '+(new Date().getHours()<12?'morning':new Date().getHours()<18?'afternoon':'evening')+', '+esc(data.settings.name||'Boss')+'.</h2><div class="command-actions"><button class="command-input" data-act="quick-add">⌕ &nbsp; Commands</button><button class="btn btn-primary" data-act="new-task">＋ New task</button></div></div><div class="system-orb"><strong>SYSTEM</strong><span>ONLINE</span></div></section>'
 +'<section class="command-metrics">'+stat('☑',t.done+'/'+t.total,'Tasks today')+stat('◷',bs.upcoming.length,'Bills next 7 days',bs.upcoming.length?'amber':'green')+stat('&#10003;',openTasks().length,'Open tasks','green')+'</section>'
 +'<div class="action-slot"></div><details class="home-brief"><summary>AI Briefing<span>Priorities, shortcuts and command history</span></summary><div class="briefing-stack"></div></details><section class="command-grid"><main class="command-main">'
 +'<section class="mission-card"><div class="mission-head"><div><span class="eyebrow">PRIMARY MISSION</span><h3>'+(focus.length?esc(focus[0].title):'Choose your next mission')+'</h3><p>'+(focus.length?'Start here. Everything else can wait.':'Your command center is ready. Add one clear task to begin.')+'</p></div><span class="status-chip active">'+(focus.length?'READY':'STANDBY')+'</span></div><div class="mission-actions">'+(focus.length?'<button class="btn btn-primary" data-act="toggle-task" data-id="'+esc(focus[0].id)+'">✓ Complete mission</button><button class="btn" data-act="edit-task" data-id="'+esc(focus[0].id)+'">Edit</button>':'<button class="btn btn-primary" data-act="new-priority">＋ Set primary mission</button>')+'<button class="btn btn-ghost" data-act="nav" data-page="focus">Open Focus Mode →</button></div></section>'
 +'<section class="command-panel"><div class="command-panel-head"><div><span class="eyebrow">ACTIVE TASKS</span><h3>Execution queue</h3></div><button class="btn btn-small" data-act="nav" data-page="tasks">View all →</button></div>'+(open.length?open.map(taskRow).join(''):empty('✓','Execution queue clear.'))+'</section>'
 +'</main><aside class="command-side">'

 +'<section class="command-panel"><div class="command-panel-head"><div><span class="eyebrow">SYSTEM MODULES</span><h3>Control deck</h3></div></div><div class="module-grid"><button data-act="nav" data-page="tasks"><b>☑</b><span>Tasks</span></button><button data-act="nav" data-page="finance"><b>₱</b><span>Finance</span></button><button data-act="nav" data-page="insights"><b>▤</b><span>Insights</span></button><button data-act="nav" data-page="calendar"><b>▦</b><span>Calendar</span></button><button data-act="nav" data-page="journal"><b>📓</b><span>Journal</span></button></div></section>'
 +'</aside></section>'
 +'<section class="command-footer"><div><span class="eyebrow">SYSTEM STATUS</span><p><span class="live-dot"></span> Local-first · Data stays on this device</p></div><button class="btn btn-small" data-act="nav" data-page="settings">Settings & backup →</button></section></div>';
}


/* LOCK IN v3.4 — command launcher */
function openCommandLauncher(){
 const existing=document.getElementById('command-launcher');
 if(existing){existing.remove();return}
 const items=[
  ['new-task','＋','New mission','Create a task for today'],
  ['focus','🎯','Focus Mode','Open your priority workspace'],
  ['tasks','☑','Checklist','Review active tasks'],
  ['finance','₱','Finances','Open money and bills'],
  ['insights','▤','Insights','Review trends and numbers'],
  ['weekly','◷','Weekly Review','Plan the next week'],
  ['savings','◎','Savings','Track savings goals'],
  ['ideas','✦','Idea Vault','Capture and review ideas'],

  ['calendar','▦','Calendar','Open your schedule'],
  ['journal','📓','Journal','Write or review entries'],
  ['motivation','🌄','Motivation','Open motivation board'],
  ['settings','⚙','Settings','Backup and system controls']
 ];
 const overlay=document.createElement('div');
 overlay.id='command-launcher';
 overlay.className='command-launcher-backdrop';
 overlay.innerHTML='<section class="command-launcher" role="dialog" aria-modal="true" aria-label="LOCK IN command launcher">'
  +'<div class="command-launcher-head"><div><span class="eyebrow">LOCK IN · COMMAND LINK</span><h3>What do you want to execute?</h3></div><button class="btn btn-small" data-command-close>ESC</button></div>'
  +'<input id="command-search" class="command-search" autocomplete="off" placeholder="Search module or action..." aria-label="Search command">'
  +'<div class="command-list">'+items.map(x=>'<button class="command-item" data-command="'+esc(x[0])+'"><b>'+x[1]+'</b><span><strong>'+esc(x[2])+'</strong><small>'+esc(x[3])+'</small></span><i>→</i></button>').join('')+'</div>'
  +'<p class="command-hint">Tip: type a module name, then tap an action. <span>Local-first</span></p>'
  +'</section>';
 document.body.appendChild(overlay);
 const search=overlay.querySelector('#command-search');
 const list=overlay.querySelector('.command-list');
 const filter=()=>{const q=search.value.trim().toLowerCase();list.querySelectorAll('.command-item').forEach(b=>{b.style.display=b.textContent.toLowerCase().includes(q)?'':'none'})};
 search.addEventListener('input',filter);
 overlay.addEventListener('click',e=>{
  if(e.target===overlay||e.target.closest('[data-command-close]'))return overlay.remove();
  const btn=e.target.closest('[data-command]');
  if(!btn)return;
  const cmd=btn.dataset.command;
  overlay.remove();
  if(cmd==='new-task'){document.querySelector('[data-act="new-task"]')?.click();return}
  location.hash=cmd;
 });
 search.focus();
}
function dashboardPage(){
 const {data,taskProgress,financeTotals,projectProgress,weekBillSummary,focusTasks,openTasks,byDate,stat,money,esc,taskRow,empty}=window.__enalOS;
 const t=taskProgress(),ft=financeTotals(),p=projectProgress(),bs=weekBillSummary(),focus=focusTasks(),open=openTasks().filter(x=>x.status!=='done').sort((a,b)=>byDate(a.due,b.due)).slice(0,4);
 const net=ft.income-ft.expense;
 return '<div class="command-page">'
 +'<section class="command-hero"><div><span class="eyebrow">LOCK IN · AI COMMAND CENTER</span><h2>Good '+(new Date().getHours()<12?'morning':new Date().getHours()<18?'afternoon':'evening')+', '+esc(data.settings.name||'Boss')+'.</h2><div class="command-actions"><button class="command-input" data-command-launcher>⌕ &nbsp; Commands</button><button class="btn btn-primary" data-act="new-task">＋ New task</button></div></div><div class="system-orb"><strong>SYSTEM</strong><span>ONLINE</span></div></section>'
 +'<section class="command-metrics">'+stat('☑',t.done+'/'+t.total,'Tasks today')+stat('◷',bs.upcoming.length,'Bills next 7 days',bs.upcoming.length?'amber':'green')+stat('&#10003;',openTasks().length,'Open tasks','green')+'</section>'
 +'<div class="action-slot"></div><details class="home-brief"><summary>AI Briefing<span>Priorities, shortcuts and command history</span></summary><div class="briefing-stack"></div></details><section class="command-grid"><main class="command-main">'
 +'<section class="mission-card"><div class="mission-head"><div><span class="eyebrow">PRIMARY MISSION</span><h3>'+(focus.length?esc(focus[0].title):'Choose your next mission')+'</h3><p>'+(focus.length?'Start here. Everything else can wait.':'Your command center is ready. Add one clear task to begin.')+'</p></div><span class="status-chip active">'+(focus.length?'READY':'STANDBY')+'</span></div><div class="mission-actions">'+(focus.length?'<button class="btn btn-primary" data-act="toggle-task" data-id="'+esc(focus[0].id)+'">✓ Complete mission</button><button class="btn" data-act="edit-task" data-id="'+esc(focus[0].id)+'">Edit</button>':'<button class="btn btn-primary" data-act="new-priority">＋ Set primary mission</button>')+'<button class="btn btn-ghost" data-act="nav" data-page="focus">Open Focus Mode →</button></div></section>'
 +'<section class="command-panel"><div class="command-panel-head"><div><span class="eyebrow">ACTIVE TASKS</span><h3>Execution queue</h3></div><button class="btn btn-small" data-act="nav" data-page="tasks">View all →</button></div>'+(open.length?open.map(taskRow).join(''):empty('✓','Execution queue clear.'))+'</section>'
 +'</main><aside class="command-side">'

 +'<section class="command-panel"><div class="command-panel-head"><div><span class="eyebrow">SYSTEM MODULES</span><h3>Control deck</h3></div></div><div class="module-grid"><button data-act="nav" data-page="tasks"><b>☑</b><span>Tasks</span></button><button data-act="nav" data-page="finance"><b>₱</b><span>Finance</span></button><button data-act="nav" data-page="insights"><b>▤</b><span>Insights</span></button><button data-act="nav" data-page="calendar"><b>▦</b><span>Calendar</span></button><button data-act="nav" data-page="journal"><b>📓</b><span>Journal</span></button></div></section>'
 +'</aside></section>'
 +'<section class="command-footer"><div><span class="eyebrow">SYSTEM STATUS</span><p><span class="live-dot"></span> Local-first · Data stays on this device</p></div><button class="btn btn-small" data-act="nav" data-page="settings">Settings & backup →</button></section></div>';
}
document.addEventListener('click',e=>{if(e.target.closest('[data-command-launcher]'))openCommandLauncher()});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openCommandLauncher()}});


/* LOCK IN v3.5 — executable command system */
function runEnalCommand(raw){
 const q=String(raw||'').trim().toLowerCase().replace(/[!?.,]+$/,'').replace(/\\s+/g,' ');
 if(!q)return false;
 const aliases={
  home:'dashboard',dashboard:'dashboard',today:'dashboard','go home':'dashboard','show home':'dashboard',
  focus:'focus','focus mode':'focus','start focus':'focus',
  habits:'habits',habit:'habits','open habits':'habits',planner:'tasks',tasks:'tasks',task:'tasks',checklist:'tasks','to do':'tasks','todo':'tasks','open tasks':'tasks','show tasks':'tasks',
  finance:'finance',finances:'finance',money:'finance','open finance':'finance','open finances':'finance',bills:'finance',
  insights:'insights',insight:'insights',weekly:'weekly','weekly review':'weekly',review:'weekly',
  savings:'savings','savings goals':'savings',ideas:'ideas','idea vault':'ideas',
  calendar:'calendar',journal:'journal',motivation:'motivation',settings:'settings','backup':'settings'
 };
 const direct=aliases[q];
 const cleaned=q.replace(/^(open|show|go to|go|view|launch|start)\\s+/,'');
 const target=direct||aliases[cleaned];
 if(target){location.hash=target;return true}
 if(/^(new|add|create)\\s+(task|mission|todo)$/.test(q)||q==='new task'||q==='new mission'||q==='add task'){
  document.querySelector('[data-act="new-task"]')?.click();return true;
 }
 return false;
}

function openCommandLauncher(){
 const existing=document.getElementById('command-launcher');
 if(existing){existing.remove();return}
 const {esc}=window.__enalOS;
 const items=[
  ['new-task','＋','New mission','Create a task for today'],['focus','🎯','Focus Mode','Open your priority workspace'],['tasks','☑','Checklist','Review active tasks'],
  ['finance','₱','Finances','Open money and bills'],['insights','▤','Insights','Review trends and numbers'],['weekly','◷','Weekly Review','Plan the next week'],['savings','◎','Savings','Track savings goals'],
  ['ideas','✦','Idea Vault','Capture and review ideas'],['calendar','▦','Calendar','Open your schedule'],['journal','📓','Journal','Write or review entries'],['motivation','🌄','Motivation','Open motivation board'],['settings','⚙','Settings','Backup and system controls']
 ];
 const overlay=document.createElement('div');overlay.id='command-launcher';overlay.className='command-launcher-backdrop';
 overlay.innerHTML='<section class="command-launcher" role="dialog" aria-modal="true" aria-label="LOCK IN command launcher">'
  +'<div class="command-launcher-head"><div><span class="eyebrow">LOCK IN · COMMAND LINK</span><h3>Execute a command</h3></div><button class="btn btn-small" data-command-close>ESC</button></div>'
  +'<input id="command-search" class="command-search" autocomplete="off" placeholder="Try: today · focus · tasks · finance · new task" aria-label="Command input">'
  +'<div class="command-quick"><button class="btn btn-small" data-quick-command="today">Today</button><button class="btn btn-small" data-quick-command="focus">Focus</button><button class="btn btn-small" data-quick-command="tasks">Tasks</button><button class="btn btn-small" data-quick-command="finance">Finance</button><button class="btn btn-small" data-quick-command="new task">New task</button></div>'
  +'<div class="command-feedback" id="command-feedback" aria-live="polite">Type a command or choose an action.</div>'
  +'<div class="command-list">'+items.map(x=>'<button class="command-item" data-command="'+esc(x[0])+'"><b>'+x[1]+'</b><span><strong>'+esc(x[2])+'</strong><small>'+esc(x[3])+'</small></span><i>→</i></button>').join('')+'</div>'
  +'<p class="command-hint">Enter executes · Esc closes · Local-first</p></section>';
 document.body.appendChild(overlay);
 const search=overlay.querySelector('#command-search'),list=overlay.querySelector('.command-list'),feedback=overlay.querySelector('#command-feedback');
 const filter=()=>{const q=search.value.trim().toLowerCase();list.querySelectorAll('.command-item').forEach(b=>{b.style.display=b.textContent.toLowerCase().includes(q)?'':'none'})};
 search.addEventListener('input',()=>{filter();feedback.textContent=search.value.trim()?('Ready: '+search.value.trim()+' · press Enter'): 'Type a command or choose an action.'});
 search.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const raw=search.value;overlay.remove();if(!runEnalCommand(raw)){openCommandLauncher();const f=document.getElementById('command-feedback');if(f)f.textContent='No command matched. Try: today, focus, tasks, finance, new task.';}}});
 overlay.addEventListener('click',e=>{
  if(e.target===overlay||e.target.closest('[data-command-close]'))return overlay.remove();
  const quick=e.target.closest('[data-quick-command]');if(quick){overlay.remove();runEnalCommand(quick.dataset.quickCommand);return}
  const btn=e.target.closest('[data-command]');if(!btn)return;const cmd=btn.dataset.command;overlay.remove();if(cmd==='new-task'){document.querySelector('[data-act="new-task"]')?.click();return}location.hash=cmd;
 });
 search.focus();
}

document.addEventListener('click',e=>{if(e.target.closest('[data-command-launcher]'))openCommandLauncher()});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openCommandLauncher()}});


/* LOCK IN v3.6 — intent layer */
function enalIntent(raw){
 const q=String(raw||'').trim().toLowerCase().replace(/[!?.,]+/g,'').replace(/\\s+/g,' ');
 if(!q)return null;
 const rules=[
  {re:/\\b(new|add|create)\\b.*\\b(task|mission|todo)\\b/,action:'new-task',label:'New mission'},
  {re:/\\b(today|daily|what do i need to do|what should i do)\\b/,action:'dashboard',label:'Today'},
  {re:/\\b(focus|concentrate|deep work)\\b/,action:'focus',label:'Focus Mode'},
  {re:/\\b(task|tasks|checklist|todo|to do)\\b/,action:'tasks',label:'Tasks'},
  {re:/\\b(finance|finances|money|cash|bills|expenses|income)\\b/,action:'finance',label:'Finances'},
  {re:/\\b(insight|insights|numbers|stats|analytics)\\b/,action:'insights',label:'Insights'},
  {re:/\\b(week|weekly|review|plan next week)\\b/,action:'weekly',label:'Weekly Review'},
  {re:/\\b(save|savings|saving goal)\\b/,action:'savings',label:'Savings'},
  {re:/\\b(idea|ideas|brainstorm)\\b/,action:'ideas',label:'Idea Vault'},

  {re:/\\b(calendar|schedule|appointment)\\b/,action:'calendar',label:'Calendar'},
  {re:/\\b(journal|journal entry|write)\\b/,action:'journal',label:'Journal'},
  {re:/\\b(motivation|motivational|inspiration)\\b/,action:'motivation',label:'Motivation'},
  {re:/\\b(settings|backup|restore)\\b/,action:'settings',label:'Settings'}
 ];
 return rules.find(r=>r.re.test(q))||null;
}
function runEnalCommand(raw){
 const q=String(raw||'').trim().toLowerCase().replace(/[!?.,]+$/,'').replace(/\\s+/g,' ');
 if(!q)return false;
 const aliases={home:'dashboard',dashboard:'dashboard',today:'dashboard','go home':'dashboard','show home':'dashboard',focus:'focus','focus mode':'focus',habits:'habits',habit:'habits','open habits':'habits',planner:'tasks',tasks:'tasks',task:'tasks',checklist:'tasks','to do':'tasks',todo:'tasks',finance:'finance',finances:'finance',money:'finance',bills:'finance',insights:'insights',weekly:'weekly','weekly review':'weekly',review:'weekly',savings:'savings',ideas:'ideas','idea vault':'ideas',calendar:'calendar',journal:'journal',motivation:'motivation',settings:'settings',backup:'settings'};
 const direct=aliases[q],cleaned=q.replace(/^(open|show|go to|go|view|launch|start)\\s+/,'');
 const target=direct||aliases[cleaned]||enalIntent(q)?.action;
 if(target==='new-task'){window.__enalOS?.newTask?.();return true}
 if(target){location.hash=target;return true}
 return false;
}

function openCommandLauncher(){
 const existing=document.getElementById('command-launcher');
 if(existing){existing.remove();return}
 const {esc}=window.__enalOS;
 const items=[['new-task','＋','New mission','Create a task for today'],['focus','🎯','Focus Mode','Open your priority workspace'],['tasks','☑','Checklist','Review active tasks'],['finance','₱','Finances','Open money and bills'],['insights','▤','Insights','Review trends and numbers'],['weekly','◷','Weekly Review','Plan the next week'],['savings','◎','Savings','Track savings goals'],['ideas','✦','Idea Vault','Capture and review ideas'],['calendar','▦','Calendar','Open your schedule'],['journal','📓','Journal','Write or review entries'],['motivation','🌄','Motivation','Open motivation board'],['settings','⚙','Settings','Backup and system controls']];
 const overlay=document.createElement('div');overlay.id='command-launcher';overlay.className='command-launcher-backdrop';
 overlay.innerHTML='<section class="command-launcher" role="dialog" aria-modal="true" aria-label="LOCK IN command launcher">'+
 '<div class="command-launcher-head"><div><span class="eyebrow">LOCK IN · AI COMMAND LINK</span><h3>Tell LOCK IN what you need</h3></div><button class="btn btn-small" data-command-close>ESC</button></div>'+
 '<input id="command-search" class="command-search" autocomplete="off" placeholder="Try: what should I do today?" aria-label="Command input">'+
 '<div class="command-quick"><button class="btn btn-small" data-quick-command="today">Today</button><button class="btn btn-small" data-quick-command="focus">Focus</button><button class="btn btn-small" data-quick-command="tasks">Tasks</button><button class="btn btn-small" data-quick-command="finance">Finance</button><button class="btn btn-small" data-quick-command="new task">New task</button></div>'+
 '<div class="command-feedback" id="command-feedback" aria-live="polite">Ready for your command.</div>'+
 '<div class="command-list">'+items.map(x=>'<button class="command-item" data-command="'+esc(x[0])+'"><b>'+x[1]+'</b><span><strong>'+esc(x[2])+'</strong><small>'+esc(x[3])+'</small></span><i>→</i></button>').join('')+'</div>'+
 '<p class="command-hint">Natural language · Enter executes · Esc closes · Local-first</p></section>';
 document.body.appendChild(overlay);
 const search=overlay.querySelector('#command-search'),list=overlay.querySelector('.command-list'),feedback=overlay.querySelector('#command-feedback');
 const filter=()=>{const q=search.value.trim().toLowerCase();list.querySelectorAll('.command-item').forEach(b=>b.style.display=b.textContent.toLowerCase().includes(q)?'':'none')};
 search.addEventListener('input',()=>{filter();const intent=enalIntent(search.value);feedback.textContent=search.value.trim()?(intent?'Ready: '+intent.label+' · press Enter':'Type a command or choose an action.'):'Ready for your command.'});
 search.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const raw=search.value;const intent=enalIntent(raw);overlay.remove();if(!runEnalCommand(raw)){openCommandLauncher();const f=document.getElementById('command-feedback');if(f)f.textContent='No command matched. Try: today, focus, tasks, finance, or new task.'}}});
 overlay.addEventListener('click',e=>{if(e.target===overlay||e.target.closest('[data-command-close]'))return overlay.remove();const quick=e.target.closest('[data-quick-command]');if(quick){overlay.remove();runEnalCommand(quick.dataset.quickCommand);return}const btn=e.target.closest('[data-command]');if(!btn)return;const cmd=btn.dataset.command;overlay.remove();runEnalCommand(cmd)});
 search.focus();
}
document.addEventListener('click',e=>{if(e.target.closest('[data-command-launcher]'))openCommandLauncher()});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openCommandLauncher()}});


/* LOCK IN v3.7 — command center intelligence */
function enalPrioritySnapshot(){
 const api=window.__enalOS; if(!api||!api.data)return {headline:'System ready',items:[]};
 const {data,openTasks,weekBillSummary,projectProgress}=api;
 const tasks=typeof openTasks==='function'?openTasks():[];
 const bills=typeof weekBillSummary==='function'?weekBillSummary():[];
 const projects=[];
 const overdue=tasks.filter(t=>t&&t.due&&new Date(t.due+'T23:59:59')<new Date()).length;
 const dueToday=tasks.filter(t=>t&&t.due&&t.due===new Date().toISOString().slice(0,10)).length;
 const billCount=Array.isArray(bills)?bills.length:0;
 const activeProjects=projects.filter(p=>p&&p.status!=='done'&&p.status!=='completed').length;
 let headline='System ready';
 if(overdue)headline='Clear overdue work first'; else if(dueToday)headline='Finish today’s commitments'; else if(billCount)headline='Review upcoming bills'; else if(activeProjects)headline='Move one project forward'; else headline='Build momentum today';
 const items=[];
 if(overdue)items.push({icon:'!',title:overdue+' overdue task'+(overdue>1?'s':''),sub:'Clear these before adding more work.',cmd:'tasks',tone:'danger'});
 if(dueToday)items.push({icon:'✓',title:dueToday+' task'+(dueToday>1?'s':'')+' due today',sub:'Keep today’s execution queue moving.',cmd:'tasks',tone:'cyan'});
 if(billCount)items.push({icon:'₱',title:billCount+' upcoming bill item'+(billCount>1?'s':''),sub:'Check Finance before spending.',cmd:'finance',tone:'amber'});
 if(activeProjects)items.push({icon:'◈',title:activeProjects+' active project'+(activeProjects>1?'s':''),sub:'Choose one milestone to advance.',cmd:'velora',tone:'cyan'});
 if(!items.length)items.push({icon:'→',title:'No urgent blockers detected',sub:'Use Focus Mode for the next meaningful task.',cmd:'focus',tone:'green'});
 return {headline,items:items.slice(0,4)};
}
function commandCenterIntelligence(){
 const old=document.getElementById('command-intelligence'); if(old)old.remove();
 const snap=enalPrioritySnapshot();
 const el=document.createElement('section');el.id='command-intelligence';el.className='command-intelligence';
 el.innerHTML='<div class="intel-head"><div><span class="eyebrow">AI PRIORITY SIGNAL</span><h3>'+snap.headline+'</h3></div><span class="intel-live">● LIVE</span></div><div class="intel-grid">'+snap.items.map(i=>'<button class="intel-item '+i.tone+'" data-intel-command="'+i.cmd+'"><b>'+i.icon+'</b><span><strong>'+i.title+'</strong><small>'+i.sub+'</small></span><i>→</i></button>').join('')+'</div>';
 const host=document.querySelector('.briefing-stack');
 if(host){const anchor=host.querySelector('.command-mission')||host.querySelector('.command-panels');if(anchor&&anchor.parentElement===host)host.insertBefore(el,anchor);else host.prepend(el)}
 el.addEventListener('click',e=>{const b=e.target.closest('[data-intel-command]');if(b)runEnalCommand(b.dataset.intelCommand)});
}
const __enalDashboardBase=dashboardPage;
dashboardPage=function(){const html=__enalDashboardBase();setTimeout(commandCenterIntelligence,0);return html};


/* LOCK IN v3.8 — daily mission engine */
function enalDailyMission(){
 const api=window.__enalOS;if(!api||!api.data)return null;
 const {data,openTasks}=api;const tasks=typeof openTasks==='function'?openTasks():[];
 const today=new Date().toISOString().slice(0,10);
 const overdue=tasks.filter(t=>t&&t.due&&t.due<today).sort((a,b)=>(a.due||'').localeCompare(b.due||''));
 const dueToday=tasks.filter(t=>t&&t.due===today);
 const priority=overdue[0]||dueToday[0]||tasks.find(t=>t&&((t.priority||'').toLowerCase()==='high'))||tasks[0];
 if(priority)return {title:priority.title||priority.name||'Complete your next task',sub:overdue.length?'Overdue — clear the oldest commitment first':dueToday.length?'Due today — protect this commitment':'Best next move from your current queue',cmd:'tasks'};
 const projects=[];const active=projects.find(p=>p&&p.status!=='done'&&p.status!=='completed');
 if(active)return {title:'Advance '+(active.name||active.title||'your active project'),sub:'No urgent task detected — move one project milestone forward',cmd:'velora'};
 return {title:'Start a focused work block',sub:'No urgent blockers detected — choose one meaningful outcome',cmd:'focus'};
}
function dailyMissionCard(){
 const old=document.getElementById('daily-mission');if(old)old.remove();const m=enalDailyMission();if(!m)return;
 const el=document.createElement('section');el.id='daily-mission';el.className='daily-mission';el.innerHTML='<div class="mission-orb">◉</div><div class="daily-mission-copy"><span class="eyebrow">TODAY’S MISSION</span><h2>'+window.__enalOS.esc(m.title)+'</h2><p>'+window.__enalOS.esc(m.sub)+'</p></div><button class="btn btn-primary" data-mission-command="'+m.cmd+'">EXECUTE →</button>';
 const host=document.querySelector('.briefing-stack');if(host){const anchor=document.getElementById('command-intelligence');if(anchor&&anchor.parentElement===host)host.insertBefore(el,anchor);else host.prepend(el)}
 el.addEventListener('click',e=>{const b=e.target.closest('[data-mission-command]');if(b)runEnalCommand(b.dataset.missionCommand)});
}
const __enalDashboardV38Base=dashboardPage;
dashboardPage=function(){const html=__enalDashboardV38Base();setTimeout(dailyMissionCard,0);return html};


/* LOCK IN v3.9 — AI execution mode */
function openExecutionMode(){
 const api=window.__enalOS;if(!api||!api.data)return;
 const {data,openTasks}=api;const tasks=typeof openTasks==='function'?openTasks():[];const today=new Date().toISOString().slice(0,10);
 const task=tasks.find(t=>t&&t.due&&t.due<today)||tasks.find(t=>t&&t.due===today)||tasks.find(t=>((t.priority||'').toLowerCase()==='high'))||tasks[0];
 const title=task?(task.title||task.name||'Current task'):'Focused work block';
 const desc=task?(task.notes||task.description||'Execute this task without switching context.'):'Choose one meaningful outcome and work on it without distractions.';
 const id='execution-mode';document.getElementById(id)?.remove();
 const el=document.createElement('div');el.id=id;el.className='execution-backdrop';
 el.innerHTML='<section class="execution-panel" role="dialog" aria-modal="true"><button class="execution-close" data-exec-close aria-label="Close">×</button><span class="eyebrow">LOCK IN · EXECUTION MODE</span><div class="execution-status"><span class="execution-dot"></span><span>FOCUS CHANNEL ACTIVE</span></div><h2>'+api.esc(title)+'</h2><p class="execution-desc">'+api.esc(desc)+'</p><div class="execution-clock" id="execution-clock">25:00</div><div class="execution-actions"><button class="btn btn-primary" id="execution-start">START FOCUS</button><button class="btn btn-ghost" data-exec-close>EXIT</button></div><div class="execution-tip">One task. One block. No context switching.</div></section>';
 document.body.appendChild(el);
 let timer=null,seconds=1500,running=false;
 const clock=el.querySelector('#execution-clock'),start=el.querySelector('#execution-start');
 const render=()=>{const m=String(Math.floor(seconds/60)).padStart(2,'0'),s=String(seconds%60).padStart(2,'0');clock.textContent=m+':'+s};
 start.onclick=()=>{if(running){running=false;clearInterval(timer);start.textContent='RESUME FOCUS';return}running=true;start.textContent='PAUSE';timer=setInterval(()=>{seconds--;render();if(seconds<=0){clearInterval(timer);running=false;start.textContent='FOCUS COMPLETE';}},1000)};
 el.querySelectorAll('[data-exec-close]').forEach(b=>b.onclick=()=>{clearInterval(timer);el.remove()});
 document.addEventListener('keydown',function escExec(e){if(e.key==='Escape'){clearInterval(timer);el.remove();document.removeEventListener('keydown',escExec)}},{once:true});
}
function runEnalCommandV39(raw){
 const q=String(raw||'').trim().toLowerCase();if(q==='execute'||q.includes('execution mode')||q.includes('start focus')){openExecutionMode();return true}return runEnalCommand(q);
}


/* LOCK IN v3.9 — wire mission execution */
const __enalDailyMissionV39Base=dashboardPage;
dashboardPage=function(){const html=__enalDailyMissionV39Base();setTimeout(()=>{document.querySelectorAll('[data-mission-command]').forEach(b=>{b.onclick=()=>{if(b.dataset.missionCommand==='focus')openExecutionMode();else runEnalCommand(b.dataset.missionCommand)}})},0);return html};


/* LOCK IN v4.0 — mission completion loop */
function missionCompletionLoop(){
 const el=document.getElementById('execution-mode');if(!el)return;
 const old=el.querySelector('.execution-panel');if(!old)return;
 const api=window.__enalOS;if(!api)return;
 const title=old.querySelector('h2')?.textContent||'Current mission';
 const safeTitle=api.esc(title);
 const wrap=document.createElement('div');wrap.className='mission-complete';wrap.innerHTML='<div class="complete-icon">✓</div><span class="eyebrow">FOCUS BLOCK COMPLETE</span><h2>Mission checkpoint</h2><p>What do you want to do with <strong>'+safeTitle+'</strong>?</p><div class="complete-actions"><button class="btn btn-primary" data-complete="done">MARK DONE</button><button class="btn btn-ghost" data-complete="continue">CONTINUE</button><button class="btn btn-ghost" data-complete="change">CHANGE MISSION</button></div>';
 old.replaceChildren(wrap);
 wrap.addEventListener('click',e=>{const b=e.target.closest('[data-complete]');if(!b)return;const action=b.dataset.complete;
   if(action==='done'){
     const t=api.data.tasks.find(x=>String(x.title||x.name)===String(title));
     if(t){t.status='done';t.done=true;t.completed=true;t.completedAt=new Date().toISOString();api.save();}
     el.remove();render();
   }else if(action==='continue'){el.remove();openExecutionMode()}else{el.remove();runEnalCommand('tasks')}
 });
}
const __enalOpenExecutionV40=openExecutionMode;
openExecutionMode=function(){__enalOpenExecutionV40();const el=document.getElementById('execution-mode');if(!el)return;const start=el.querySelector('#execution-start');if(start){const panel=el.querySelector('.execution-panel');let done=false;const watch=()=>{const c=el.querySelector('#execution-clock');if(c&&c.textContent==='00:00'&&!done){done=true;missionCompletionLoop()}};const observer=new MutationObserver(watch);observer.observe(el,{subtree:true,childList:true,characterData:true});el.querySelectorAll('[data-exec-close]').forEach(b=>b.addEventListener('click',()=>observer.disconnect(),{once:true}))}};


/* LOCK IN v4.1 — smart daily reset */
function enalDayState(){
 const api=window.__enalOS;if(!api||!api.data)return {today:[],overdue:[],stale:[]};
 const {openTasks}=api,tasks=typeof openTasks==='function'?openTasks():[],today=new Date().toISOString().slice(0,10);
 return {today:tasks.filter(t=>t&&t.due===today),overdue:tasks.filter(t=>t&&t.due&&t.due<today),stale:tasks.filter(t=>t&&t.due&&t.due<today&&(!t.priority||String(t.priority).toLowerCase()!=='high'))};
}
function smartDailyReset(){
 const s=enalDayState();const host=document.querySelector('.briefing-stack');if(!host)return;
 document.getElementById('daily-reset')?.remove();
 if(!s.overdue.length)return;
 const el=document.createElement('section');el.id='daily-reset';el.className='daily-reset';
 el.innerHTML='<div><span class="eyebrow">DAILY RESET</span><h3>'+s.overdue.length+' unfinished item'+(s.overdue.length>1?'s':'')+' carried forward</h3><p>Review before adding new commitments. Keep only what still matters.</p></div><button class="btn btn-ghost" data-reset-action>REVIEW →</button>';
 const anchor=document.getElementById('daily-mission');if(anchor&&anchor.parentElement===host)host.insertBefore(el,anchor);else host.prepend(el);
 el.querySelector('[data-reset-action]').onclick=()=>runEnalCommand('tasks');
}
const __enalDashboardV41Base=dashboardPage;
dashboardPage=function(){const html=__enalDashboardV41Base();setTimeout(smartDailyReset,0);return html};


/* LOCK IN v4.2 — decision assist */
function openDecisionAssist(){
 const api=window.__enalOS;if(!api||!api.data)return;const {openTasks}=api;const tasks=typeof openTasks==='function'?openTasks():[],today=new Date().toISOString().slice(0,10);const stale=tasks.filter(t=>t&&t.due&&t.due<today);if(!stale.length){runEnalCommand('tasks');return}
 const item=stale[0],title=item.title||item.name||'Unfinished task';document.getElementById('decision-assist')?.remove();
 const el=document.createElement('div');el.id='decision-assist';el.className='execution-backdrop';el.innerHTML='<section class="execution-panel decision-panel"><button class="execution-close" data-decision-close>×</button><span class="eyebrow">DAILY RESET · DECISION ASSIST</span><div class="decision-count">'+stale.length+' remaining</div><h2>'+esc(title)+'</h2><p class="execution-desc">This item is carried forward. Decide its next state instead of letting it stay unresolved.</p><div class="decision-actions"><button class="btn btn-primary" data-decision="keep">KEEP TODAY</button><button class="btn btn-ghost" data-decision="schedule">SCHEDULE</button><button class="btn btn-ghost" data-decision="drop">DROP</button></div><div class="execution-tip">Nothing is changed until you choose an action.</div></section>';
 document.body.appendChild(el);
 const close=()=>el.remove();el.querySelector('[data-decision-close]').onclick=close;
 el.querySelectorAll('[data-decision]').forEach(b=>b.onclick=()=>{const a=b.dataset.decision;if(a==='keep'){item.due=today;if(typeof api.save==='function')api.save();close();runEnalCommand('tasks')}else if(a==='schedule'){close();runEnalCommand('tasks')}else{item.done=true;item.completed=true;if(typeof api.save==='function')api.save();close();setTimeout(openDecisionAssist,0)}});
}
const __enalDashboardV42Base=dashboardPage;
dashboardPage=function(){const html=__enalDashboardV42Base();setTimeout(()=>{const b=document.querySelector('[data-reset-action]');if(b)b.onclick=openDecisionAssist},0);return html};

/* LOCK IN v4.3 — local command memory */
function enalMemoryData(){
 const api=window.__enalOS;if(!api||!api.data)return null;
 const mem=api.data.settings.enalMemory&&typeof api.data.settings.enalMemory==='object'?api.data.settings.enalMemory:{};
 return {commands:Array.isArray(mem.commands)?mem.commands:[],lastCommand:String(mem.lastCommand||''),updatedAt:String(mem.updatedAt||'')};
}
function rememberEnalCommand(raw,intent){
 const api=window.__enalOS;if(!api||!api.data||typeof api.save!=='function')return;
 const q=String(raw||'').trim();if(!q)return;
 const mem=api.data.settings.enalMemory&&typeof api.data.settings.enalMemory==='object'?api.data.settings.enalMemory:{};
 const commands=Array.isArray(mem.commands)?mem.commands.slice():[];
 commands.push({query:q.slice(0,120),intent:intent&&(intent.action||intent.key)?(intent.action||intent.key):'unknown',at:new Date().toISOString()});
 api.data.settings.enalMemory={commands:commands.slice(-24),lastCommand:q.slice(0,120),updatedAt:new Date().toISOString()};
 api.save();
}
const __enalRunCommandV43Base=runEnalCommand;
runEnalCommand=function(raw){
 const intent=typeof enalIntent==='function'?enalIntent(raw):null;
 const result=__enalRunCommandV43Base(raw);
 if(result)rememberEnalCommand(raw,intent);
 return result;
};
function commandCenterMemory(){
 const host=document.querySelector('.briefing-stack');if(!host)return;
 document.getElementById('command-memory')?.remove();
 const mem=enalMemoryData();if(!mem)return;const esc=window.__enalOS.esc;
 const counts={};
 mem.commands.forEach(x=>{const k=x.intent||'unknown';counts[k]=(counts[k]||0)+1});
 const top=Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,3);
 const labels={dashboard:'Today',focus:'Focus',tasks:'Tasks',finance:'Finance',insights:'Insights',weekly:'Weekly',savings:'Savings',ideas:'Ideas',velora:'Velora',calendar:'Calendar',journal:'Journal',motivation:'Motivation',settings:'Settings','new-task':'New task',unknown:'Other'};
 const pattern=top.length?top.map(([k,v])=>labels[k]+' ×'+v).join(' · '):'No command pattern yet';
 const last=mem.lastCommand?esc(mem.lastCommand):'No command recorded yet';
 const el=document.createElement('section');el.id='command-memory';el.className='command-memory';
 el.innerHTML='<div class="memory-head"><div><span class="eyebrow">COMMAND CENTER MEMORY</span><h3>LOCK IN is learning your workflow</h3><p>Local-only memory from commands you choose to run. Nothing is sent anywhere.</p></div><span class="memory-chip">LOCAL</span></div><div class="memory-grid"><div><span class="eyebrow">MOST USED</span><strong>'+esc(pattern)+'</strong></div><div><span class="eyebrow">LAST COMMAND</span><strong>'+last+'</strong></div><div><span class="eyebrow">MEMORY WINDOW</span><strong>'+mem.commands.length+' command'+(mem.commands.length===1?'':'s')+'</strong></div></div>';
 const anchor=document.getElementById('daily-reset')||document.getElementById('daily-mission')||document.getElementById('command-intelligence');
 if(anchor&&anchor.parentElement===host)host.insertBefore(el,anchor);else host.prepend(el);
}
const __enalDashboardV43Base=dashboardPage;
dashboardPage=function(){const html=__enalDashboardV43Base();setTimeout(commandCenterMemory,0);return html};

/* LOCK IN v4.4 — adaptive command deck */
function adaptiveCommandDeck(){
 const host=document.querySelector('.briefing-stack');if(!host)return;
 document.getElementById('adaptive-command-deck')?.remove();
 const mem=enalMemoryData();if(!mem)return;
 const labels={dashboard:['⌂','Today'],focus:['◎','Focus'],tasks:['☑','Tasks'],finance:['₱','Finance'],insights:['▤','Insights'],weekly:['◷','Weekly'],savings:['◉','Savings'],ideas:['✦','Ideas'],calendar:['▦','Calendar'],journal:['▤','Journal'],motivation:['✧','Motivation'],settings:['⚙','Settings'],'new-task':['＋','New task']};
 const counts={};mem.commands.forEach(x=>{const k=x.intent||'unknown';if(labels[k])counts[k]=(counts[k]||0)+1});
 let ranked=Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,4).map(x=>x[0]);
 if(!ranked.length)ranked=['tasks','finance','focus','new-task'];
 const el=document.createElement('section');el.id='adaptive-command-deck';el.className='adaptive-command-deck';
 el.innerHTML='<div class="adaptive-head"><div><span class="eyebrow">ADAPTIVE CONTROL DECK</span><h3>Your frequent actions</h3><p>Shortcuts adjust as you use LOCK IN.</p></div><span class="adaptive-live">PERSONALIZED</span></div><div class="adaptive-actions">'+ranked.map(k=>'<button class="adaptive-action" data-adaptive-command="'+k+'"><b>'+labels[k][0]+'</b><span>'+labels[k][1]+'</span>'+(counts[k]?'<small>'+counts[k]+' uses</small>':'<small>Suggested</small>')+'</button>').join('')+'</div>';
 const anchor=document.getElementById('command-memory')||document.getElementById('daily-reset')||document.getElementById('daily-mission');
 if(anchor&&anchor.parentElement===host)host.insertBefore(el,anchor);else host.prepend(el);
 el.addEventListener('click',e=>{const b=e.target.closest('[data-adaptive-command]');if(b)runEnalCommand(b.dataset.adaptiveCommand)});
}
const __enalDashboardV44Base=dashboardPage;
dashboardPage=function(){const html=__enalDashboardV44Base();setTimeout(adaptiveCommandDeck,0);return html};


/* LOCK IN v4.5 — accurate daily briefing + decision persistence */
function enalLocalToday(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function enalBriefSnapshot(){
 const api=window.__enalOS;if(!api||!api.data)return null;
 const data=api.data,today=enalLocalToday(),tasks=Array.isArray(data.tasks)?data.tasks:[];
 const open=tasks.filter(t=>t&&t.status!=='done');
 const overdue=open.filter(t=>t.due&&t.due<today),dueToday=open.filter(t=>t.due===today);
 const billSummary=typeof api.weekBillSummary==='function'?api.weekBillSummary():{upcoming:[],overdue:[]};
 const upcoming=Array.isArray(billSummary.upcoming)?billSummary.upcoming:[];
 const overdueBills=Array.isArray(billSummary.overdue)?billSummary.overdue:[];
 const projects=[];
 const activeProjects=projects.filter(p=>p&&p.status!=='done');
 const totals=typeof api.financeTotals==='function'?api.financeTotals():{income:0,expense:0};
 const net=(Number(totals.income)||0)-(Number(totals.expense)||0);
 let headline='Protect one focused work block',detail='No urgent task or bill signal found in your saved records.';
 if(overdue.length){headline='Resolve overdue tasks first';detail=overdue.length+' open task(s) are past their due date.'}
 else if(dueToday.length){headline='Execute today’s commitments';detail=dueToday.length+' open task(s) are due today.'}
 else if(overdueBills.length){headline='Review overdue bill schedules';detail=overdueBills.length+' bill schedule(s) appear overdue. Verify before marking anything paid.'}
 else if(upcoming.length){headline='Prepare for upcoming bills';detail=upcoming.length+' scheduled bill occurrence(s) fall within the next 7 days.'}
 else if(activeProjects.length){headline='Move one project milestone';detail=activeProjects.length+' active project item(s) remain in your project plan.'}
 return {today,overdue:overdue.length,dueToday:dueToday.length,upcomingBills:upcoming.length,overdueBills:overdueBills.length,activeProjects:activeProjects.length,net,headline,detail};
}
function dailyBriefingCard(){
 const host=document.querySelector('.briefing-stack');if(!host)return;
 document.getElementById('daily-briefing')?.remove();const s=enalBriefSnapshot();if(!s)return;
 const api=window.__enalOS,esc=api.esc;
 const el=document.createElement('section');el.id='daily-briefing';el.className='daily-briefing';
 el.innerHTML='<div class="briefing-head"><div><span class="eyebrow">LOCK IN · DAILY BRIEFING</span><h3>'+esc(s.headline)+'</h3><p>'+esc(s.detail)+'</p></div><span class="briefing-date">'+esc(new Date(s.today+'T12:00:00').toLocaleDateString('en-PH',{weekday:'short',month:'short',day:'numeric'}))+'</span></div><div class="briefing-stats"><button data-brief-go="tasks"><strong>'+s.overdue+'</strong><span>Overdue tasks</span></button><button data-brief-go="tasks"><strong>'+s.dueToday+'</strong><span>Due today</span></button><button data-brief-go="finance"><strong>'+s.upcomingBills+'</strong><span>Bills next 7 days</span></button></div><div class="briefing-foot"><span>Transaction logs only &middot; monthly net: <strong>'+esc(api.money(s.net))+'</strong></span><span>Based on saved local records · not bank balances</span></div>';
 const anchor=document.getElementById('adaptive-command-deck')||document.getElementById('command-memory')||document.getElementById('daily-reset')||document.getElementById('daily-mission');
 if(anchor&&anchor.parentElement===host)host.insertBefore(el,anchor);else host.prepend(el);
 el.addEventListener('click',e=>{const b=e.target.closest('[data-brief-go]');if(b)runEnalCommand(b.dataset.briefGo)});
}
const __enalDashboardV45Base=dashboardPage;
dashboardPage=function(){const html=__enalDashboardV45Base();setTimeout(dailyBriefingCard,0);return html};

/* v4.5 persistence/schema corrections for existing decision actions */
openDecisionAssist=function(){
 const api=window.__enalOS;if(!api||!api.data)return;
 const tasks=typeof api.openTasks==='function'?api.openTasks():[],today=enalLocalToday();
 const stale=tasks.filter(t=>t&&t.due&&t.due<today);
 if(!stale.length){runEnalCommand('tasks');return}
 const item=stale[0],title=item.title||item.name||'Unfinished task';
 document.getElementById('decision-assist')?.remove();
 const el=document.createElement('div');el.id='decision-assist';el.className='execution-backdrop';
 el.innerHTML='<section class="execution-panel decision-panel"><button class="execution-close" data-decision-close>×</button><span class="eyebrow">DAILY RESET · DECISION ASSIST</span><div class="decision-count">'+stale.length+' remaining</div><h2>'+api.esc(title)+'</h2><p class="execution-desc">Choose what happens next. Schedule moves it to tomorrow; Drop marks it complete.</p><div class="decision-actions"><button class="btn btn-primary" data-decision="keep">KEEP TODAY</button><button class="btn btn-ghost" data-decision="schedule">SCHEDULE TOMORROW</button><button class="btn btn-ghost" data-decision="drop">MARK COMPLETE</button></div><div class="execution-tip">Your choice is saved locally.</div></section>';
 document.body.appendChild(el);
 const close=()=>el.remove();el.querySelector('[data-decision-close]').onclick=close;
 el.querySelectorAll('[data-decision]').forEach(b=>b.onclick=()=>{
  const action=b.dataset.decision;
  const previous={due:item.due,status:item.status,done:item.done,completed:item.completed,completedAt:item.completedAt};
  if(action==='keep')item.due=today;
  if(action==='schedule')item.due=shiftDays(today,1);
  if(action==='drop'){item.status='done';item.done=true;item.completed=true;item.completedAt=new Date().toISOString()}
  const saved=api.save();
  if(saved===false){Object.assign(item,previous);notify('Decision was not saved. Your task was restored.');return}
  notify(action==='keep'?'Task kept for today.':action==='schedule'?'Task scheduled for tomorrow.':'Task marked complete.');
  close();if(action==='drop')setTimeout(openDecisionAssist,0);else runEnalCommand('tasks');
 });
};
missionCompletionLoop=function(){
 const el=document.getElementById('execution-mode');if(!el)return;const panel=el.querySelector('.execution-panel');if(!panel)return;
 const title=panel.querySelector('h2')?.textContent||'Current mission';
 const wrap=document.createElement('div');wrap.className='mission-complete';
 wrap.innerHTML='<div class="complete-icon">✓</div><span class="eyebrow">FOCUS BLOCK COMPLETE</span><h2>Mission checkpoint</h2><p>What do you want to do with <strong>'+window.__enalOS.esc(title)+'</strong>?</p><div class="complete-actions"><button class="btn btn-primary" data-complete="done">MARK DONE</button><button class="btn btn-ghost" data-complete="continue">CONTINUE</button><button class="btn btn-ghost" data-complete="change">CHANGE MISSION</button></div>';
 panel.replaceChildren(wrap);
 wrap.addEventListener('click',e=>{const b=e.target.closest('[data-complete]');if(!b)return;const action=b.dataset.complete;if(action==='continue'){el.remove();openExecutionMode();return}if(action==='change'){el.remove();runEnalCommand('tasks');return}
  const task=window.__enalOS.data.tasks.find(t=>(t.title||t.name)===title&&t.status!=='done');if(task){task.status='done';task.done=true;task.completed=true;task.completedAt=new Date().toISOString();const saved=window.__enalOS.save();if(saved===false)return}el.remove();runEnalCommand('tasks');
 });
};


/* v4.5 integration: connect enhanced Home renderer to the app's private render loop */
if(window.__enalOS?.setDashboard&&typeof window.dashboardPage==='function')window.__enalOS.setDashboard(window.dashboardPage);

/* LOCK IN v4.9 — Command Center Intelligence 2.0 */
function enalIntelligence2(){
 const api=window.__enalOS;if(!api||!api.data)return null;
 const data=api.data,today=enalLocalToday(),tasks=Array.isArray(data.tasks)?data.tasks:[],open=tasks.filter(t=>t&&t.status!=='done');
 const bills=typeof api.weekBillSummary==='function'?api.weekBillSummary():{upcoming:[],overdue:[]};
 const overdueTasks=open.filter(t=>t.due&&t.due<today),todayTasks=open.filter(t=>t.due===today);
 const overdueBills=Array.isArray(bills.overdue)?bills.overdue:[],upcoming=Array.isArray(bills.upcoming)?bills.upcoming:[];
 const projects=[],activeProjects=projects.filter(p=>p&&p.status!=='done');
 const daysUntil=(value)=>{if(!value)return null;const m=String(value).match(/^(\\d{4})-(\\d{2})-(\\d{2})$/);if(!m)return null;const y=Number(m[1]),mo=Number(m[2]),d=Number(m[3]);const base=new Date(y,mo-1,d),now=new Date(Number(today.slice(0,4)),Number(today.slice(5,7))-1,Number(today.slice(8,10)));return Math.round((base-now)/86400000)};const score=(t)=>{let s=0;if(t.due&&t.due<today)s+=100;if(t.due===today)s+=70;const p=String(t.priority||'').toLowerCase();if(p==='high')s+=25;else if(p==='medium')s+=12;const delta=daysUntil(t.due);if(delta!==null&&delta>0)s+=Math.max(0,20-Math.min(20,delta));return s};
 const nextTask=[...open].sort((a,b)=>score(b)-score(a))[0];
 let headline='Build momentum today',reason='No urgent blocker is detected in your saved records.',action='focus',label='START FOCUS';
 if(overdueTasks.length){headline='Resolve the oldest overdue commitment';reason=overdueTasks.length+' overdue task(s) need a decision before new work is added.';action='tasks';label='REVIEW TASKS'}
 else if(todayTasks.length){headline='Protect today’s execution queue';reason=todayTasks.length+' task(s) are due today. Finish the highest-value one first.';action='tasks';label='OPEN QUEUE'}
 else if(overdueBills.length){headline='Review overdue bill schedules';reason=overdueBills.length+' bill schedule(s) are past due. Verify them before assuming payment.';action='finance';label='OPEN FINANCE'}
 else if(upcoming.length){headline='Prepare for the next bill deadline';reason=upcoming.length+' bill occurrence(s) are scheduled within the next 7 days.';action='finance';label='REVIEW BILLS'}
 else if(activeProjects.length){headline='Advance one active project item';reason=activeProjects.length+' project item(s) remain open.';action='velora';label='OPEN PROJECTS'}
 if(nextTask&&!overdueTasks.length&&!todayTasks.length){headline='Next best task: '+(nextTask.title||nextTask.name||'Open task');reason='Selected from your open queue using due date and priority signals.';action='tasks';label='EXECUTE TASK'}
 return {headline,reason,action,label,overdueTasks:overdueTasks.length,todayTasks:todayTasks.length,overdueBills:overdueBills.length,upcomingBills:upcoming.length,activeProjects:activeProjects.length};
}
function intelligence2Card(){
 const host=document.querySelector('.action-slot');if(!host)return;
 document.getElementById('intelligence-2')?.remove();const s=enalIntelligence2();if(!s)return;
 const api=window.__enalOS,esc=api.esc;
 const el=document.createElement('section');el.id='intelligence-2';el.className='intelligence-2';
 el.innerHTML='<div class="i2-copy"><span class="eyebrow">AI DECISION ENGINE</span><h3>'+esc(s.headline)+'</h3><p>'+esc(s.reason)+'</p><div class="i2-signals"><span>Overdue '+s.overdueTasks+'</span><span>Today '+s.todayTasks+'</span><span>Bills '+s.upcomingBills+'</span></div></div><button class="btn btn-primary" data-i2-action="'+s.action+'">'+esc(s.label)+' →</button>';
 const anchor=document.getElementById('daily-briefing')||document.getElementById('adaptive-command-deck')||document.getElementById('command-memory');
 if(anchor&&anchor.parentElement===host)host.insertBefore(el,anchor);else host.prepend(el);
 el.addEventListener('click',e=>{const b=e.target.closest('[data-i2-action]');if(!b)return;const action=b.dataset.i2Action;if(action==='focus'&&typeof openExecutionMode==='function'){openExecutionMode();return}runEnalCommand(action)});
}
const __enalDashboardV49Base=dashboardPage;
dashboardPage=function(){const html=__enalDashboardV49Base();setTimeout(intelligence2Card,0);return html};

/* v4.9 integration: reconnect the latest dashboard wrapper to the private render loop */
if(window.__enalOS?.setDashboard&&typeof window.dashboardPage==='function')window.__enalOS.setDashboard(window.dashboardPage);


/* LOCK IN v5.0 — Action Engine */
function enalActionPlan(){
 const s=typeof enalIntelligence2==='function'?enalIntelligence2():null;
 if(!s)return null;
 const plans={
  tasks:[
   {label:'OPEN EXECUTION QUEUE',cmd:'tasks',desc:'Review the highest-priority open commitment.'},
   {label:'START FOCUS BLOCK',cmd:'focus',desc:'Enter Execution Mode and work without context switching.'},
   {label:'RE-EVALUATE',cmd:'dashboard',desc:'Return to Command Center and let the AI Decision Engine reassess.'}
  ],
  finance:[
   {label:'OPEN FINANCE CORE',cmd:'finance',desc:'Review the bill schedule and recorded cash activity.'},
   {label:'RE-EVALUATE',cmd:'dashboard',desc:'Return to Command Center after reviewing the financial signal.'}
  ],
  velora:[
   {label:'OPEN PROJECT CONTROL',cmd:'velora',desc:'Advance one active project item.'},
   {label:'RE-EVALUATE',cmd:'dashboard',desc:'Return to Command Center and reassess the next best action.'}
  ],
  focus:[
   {label:'START FOCUS MODE',cmd:'focus',desc:'Launch a protected 25-minute execution block.'},
   {label:'RE-EVALUATE',cmd:'dashboard',desc:'Return to Command Center after the focus block.'}
  ]
 };
 return {headline:s.headline,reason:s.reason,action:s.action,steps:plans[s.action]||plans.focus};
}
function openActionEngine(){
 const plan=enalActionPlan();if(!plan)return;
 document.getElementById('action-engine')?.remove();
 const el=document.createElement('div');el.id='action-engine';el.className='execution-backdrop';
 el.innerHTML='<section class="execution-panel action-engine-panel" role="dialog" aria-modal="true">'+
 '<button class="execution-close" data-action-close aria-label="Close">×</button>'+
 '<span class="eyebrow">LOCK IN · ACTION ENGINE</span>'+
 '<div class="execution-status"><span class="execution-dot"></span><span>PLAN READY · '+plan.steps.length+' STEPS</span></div>'+
 '<h2>'+window.__enalOS.esc(plan.headline)+'</h2>'+
 '<p class="execution-desc">'+window.__enalOS.esc(plan.reason)+'</p>'+
 '<div class="action-plan">'+plan.steps.map((x,i)=>'<div class="action-step" data-step-index="'+i+'"><span>'+(i+1)+'</span><div><strong>'+window.__enalOS.esc(x.label)+'</strong><small>'+window.__enalOS.esc(x.desc)+'</small></div></div>').join('')+'</div>'+
 '<button class="btn btn-primary action-engine-run" data-action-run>EXECUTE STEP 1 →</button>'+
 '<div class="execution-tip">LOCK IN executes one safe step at a time. Your saved records are not changed automatically.</div>'+
 '</section>';
 document.body.appendChild(el);
 let current=0;
 const steps=plan.steps;
 const renderStep=()=>{
  el.querySelectorAll('.action-step').forEach((x,i)=>x.classList.toggle('active',i===current));
  const b=el.querySelector('[data-action-run]');
  if(!b)return;
  b.textContent=current<steps.length?'EXECUTE STEP '+(current+1)+' →':'PLAN COMPLETE';
  b.disabled=current>=steps.length;
 };
 const close=()=>el.remove();
 el.querySelectorAll('[data-action-close]').forEach(b=>b.onclick=close);
 el.querySelector('[data-action-run]').onclick=()=>{
  if(current>=steps.length)return;
  const step=steps[current];current++;
  if(step.cmd==='focus'&&typeof openExecutionMode==='function')openExecutionMode();
  else runEnalCommand(step.cmd);
  if(current<steps.length)renderStep();
  else{
   const b=el.querySelector('[data-action-run]');
   if(b){b.textContent='PLAN COMPLETE ✓';b.disabled=true}
   el.querySelectorAll('.action-step').forEach(x=>x.classList.add('complete'));
  }
 };
 renderStep();
}
const __enalDashboardV50Base=dashboardPage;
dashboardPage=function(){
 const html=__enalDashboardV50Base();
 setTimeout(()=>{
  const card=document.getElementById('intelligence-2');
  const button=card?.querySelector('[data-i2-action]');
  if(button){
   button.dataset.i2Action='action-engine';
   button.textContent='EXECUTE PLAN →';
  }
 },0);
 return html;
};
const __enalRunCommandV50Base=runEnalCommand;
runEnalCommand=function(raw){
 const q=String(raw||'').trim().toLowerCase();
 if(q==='action-engine'||q==='execute plan'||q==='execute action'||q==='run plan'){openActionEngine();return true}
 return __enalRunCommandV50Base(raw);
};

/* v5.0 integration: reconnect Action Engine dashboard wrapper */
if(window.__enalOS?.setDashboard&&typeof window.dashboardPage==='function')window.__enalOS.setDashboard(window.dashboardPage);


/* LOCK IN v5.1 — Autonomous Workflow Loop */
function enalWorkflowState(){
 const api=window.__enalOS;if(!api||!api.data)return null;
 const tasks=Array.isArray(api.data.tasks)?api.data.tasks:[];
 const open=tasks.filter(t=>t&&t.status!=='done');
 const today=enalLocalToday();
 const overdue=open.filter(t=>t.due&&t.due<today).length;
 const dueToday=open.filter(t=>t.due===today).length;
 return {open:open.length,overdue,dueToday};
}
function updateActionEngineAfterStep(message){
 const el=document.getElementById('action-engine');if(!el)return;
 const status=el.querySelector('.execution-status span:last-child');
 if(status)status.textContent=message||'STEP COMPLETE · REASSESSING';
 const tip=el.querySelector('.execution-tip');
 if(tip)tip.textContent='LOCK IN is ready for the next safe step. Saved records remain under your control.';
}
const __enalMissionV51Base=missionCompletionLoop;
missionCompletionLoop=function(){
 const panel=document.querySelector('#execution-mode .execution-panel');
 const title=panel?.querySelector('h2')?.textContent||'Current mission';
 __enalMissionV51Base();
 setTimeout(()=>window.dispatchEvent(new CustomEvent('enal:workflow-checkpoint',{detail:{title}})),0);
};
window.addEventListener('enal:workflow-checkpoint',()=>{
 const state=enalWorkflowState();
 if(state)updateActionEngineAfterStep('FOCUS COMPLETE · REASSESS READY');
});
window.addEventListener('enal:execution-complete',()=>{
 const state=enalWorkflowState();
 if(state)updateActionEngineAfterStep('MISSION SAVED · REASSESS READY');
});

/* v5.1 dashboard integration */
const __enalDashboardV51Base=dashboardPage;
dashboardPage=function(){
 const html=__enalDashboardV51Base();
 setTimeout(()=>{
  const card=document.getElementById('intelligence-2');
  const button=card?.querySelector('[data-i2-action]');
  if(button){button.dataset.i2Action='action-engine';button.textContent='EXECUTE PLAN →'}
 },0);
 return html;
};
if(window.__enalOS?.setDashboard&&typeof window.dashboardPage==='function')window.__enalOS.setDashboard(window.dashboardPage);

function shiftPulse(){return window.__enalOS.pulse550()}
const previousDashboard52=dashboardPage;
dashboardPage=function(){
 const html=previousDashboard52(),anchor='<section class="command-metrics">';
 return html.includes(anchor)?html.replace(anchor,()=>shiftPulse()+anchor):html+shiftPulse();
};
window.__enalOS.setDashboard(dashboardPage);
;
(function vaDesk(){ return; // Paused. Keep existing pipeline records.
const os=window.__enalOS, stages=['Prospect','Applied','Interview','Won','Closed'], assets=['CV','Portfolio website','Content calendar sample','Case study'],esc=os.esc;
function state(){
 const v=os.data.settings.vaDesk||{};
 return {rows:Array.isArray(v.rows)?v.rows.filter(x=>x&&stages.includes(x.stage)):[],goal:Number(v.goal)||0,ready:Array.isArray(v.ready)?v.ready:[]}
}
function panel(){
 const {rows,goal,ready}=state(),today=os.localDate(),m=new Date(today+'T12:00:00Z');
 m.setUTCDate(m.getUTCDate()-(m.getUTCDay()+6)%7);
 const monday=m.toISOString().slice(0,10),active=rows.filter(x=>!['Won','Closed'].includes(x.stage)),due=x=>x.next&&x.next<=today&&active.includes(x);
 const sent=rows.filter(x=>x.sent>=monday&&x.sent<=today).length;
 const upcoming=active.filter(x=>x.next).sort((a,b)=>a.next.localeCompare(b.next))[0];
 return `<section id="va-desk" class="shift-pulse"><div><span class="eyebrow">VA / CLIENT PIPELINE</span><h3>${sent}${goal?' / '+goal:''} application${sent===1&&!goal?'':'s'} this week</h3><small>${rows.filter(x=>x.stage==='Prospect').length} prospects &middot; ${rows.filter(due).length} follow-ups due &middot; ${assets.filter((_,i)=>ready.includes(i)).length}/4 portfolio items ready</small></div>
 <div class="shift-track">${upcoming?`<small>${due(upcoming)?'Due':'Next follow-up'} &middot; ${esc(upcoming.next)}</small><br><button class="btn" data-va="${rows.indexOf(upcoming)}">${esc(upcoming.name)}</button>`:'No follow-ups scheduled'}</div>
 <div class="shift-actions"><button class="btn" data-va="list">Manage (${rows.length})</button><button class="btn btn-primary" data-va="new">+ Lead</button></div></section>`
}
function open(key){
 const v=state(),list=key==='list',i=Number(key),x=v.rows[i]||{},d=document.createElement('dialog');
 d.className='va-modal';
 const field=(title,name,value,type='text',attrs='')=>`<label>${title}<input name="${name}" type="${type}" value="${esc(value)}" ${attrs}></label>`;
 d.innerHTML=`<form><button type="button" class="btn" style="float:right" data-close>Close</button><h2>${list?'VA pipeline':x.name?'Edit lead':'New lead'}</h2>
 ${list?field('Weekly applications goal (Mon-Sun)','goal',v.goal||'','number','min="0" max="999"')+`<fieldset><legend>Portfolio readiness</legend>${assets.map((a,j)=>`<label><input type="checkbox" name="ready" value="${j}" ${v.ready.includes(j)?'checked':''}> ${a}</label>`).join('')}</fieldset><button class="btn btn-primary">Save goals</button><h3>Leads & applications</h3>`+(v.rows.map((r,j)=>`<button type="button" class="btn va-row" data-edit="${j}">${esc(r.name)} &middot; ${r.stage}${r.next?' / Follow up '+esc(r.next):''}</button>`).join('')||'Use + Lead to add your first prospect.'):
 field('Company or client','client',x.name,'text','required maxlength="100" pattern=".*\\S.*"')+field('Role or service','role',x.role,'text','maxlength="100"')+`<label>Stage<select name="stage">${stages.map(s=>`<option ${x.stage===s?'selected':''}>${s}</option>`).join('')}</select></label>`+field('Applied on (auto-filled for Applied)','sent',x.sent,'date',`max="${os.localDate()}"`)+field('Next follow-up','next',x.next,'date')+`<label>Contact details or next action<textarea name="notes" maxlength="1500">${esc(x.notes)}</textarea></label><button class="btn btn-primary">Save lead</button>${x.name?' <button type="button" class="btn" data-remove>Delete</button>':''}`}
 <div role="alert"></div></form>`;
 document.body.append(d);d.onclose=()=>d.remove();d.showModal();
 function commit(){
 const old=os.data.settings.vaDesk;os.data.settings.vaDesk=v;
 if(!os.save()){os.data.settings.vaDesk=old;d.querySelector('[role=alert]').textContent='Save failed. Check Settings.';return}
 d.close();const area=document.querySelector('#va-desk');if(area)area.outerHTML=panel();window.dispatchEvent(new Event('va-updated'))
 }
 d.onclick=e=>{
 const b=e.target.dataset;
 if('close'in b)d.close();
 if('edit'in b){d.close();open(b.edit)}
 if('remove'in b&&confirm('Delete this lead and its application history?')){v.rows.splice(i,1);commit()}
 };
 d.querySelector('form').onsubmit=e=>{
 e.preventDefault();const f=new FormData(e.target);
 if(list){v.goal=Number(f.get('goal'));v.ready=f.getAll('ready').map(Number)}
 else{
 const r=Object.fromEntries(f);r.name=r.client.trim();delete r.client;
 if(r.stage==='Applied'&&!r.sent)r.sent=os.localDate();
 if(['Won','Closed'].includes(r.stage))r.next='';
 if(key==='new')v.rows.push(r);else v.rows[i]=r
 }
 commit()
 }
}
document.addEventListener('click',e=>{const b=e.target.closest('#va-desk [data-va]');if(b)open(b.dataset.va)});
const base=dashboardPage;
dashboardPage=function(){const h=base(),a='<section class="command-metrics">';return h.includes(a)?h.replace(a,()=>panel()+a):h+panel()};
os.setDashboard(dashboardPage)
})();

;(function dailyPlanner54(){
const os=window.__enalOS,{localDate,esc}=os;
const templates={
 Grab:[['07:00','Grab morning shift until noon'],['12:00','Lunch and reset'],['12:30','VA sample work until 3 PM'],['15:00','30-minute nap'],['16:00','Grab evening shift until 9 PM'],['21:00','Record income and fuel']],
 VA:[['09:00','Review VA priorities'],['10:00','Prepare client deliverables'],['12:00','Lunch'],['13:00','Build a portfolio sample'],['15:00','Review work and plan next steps']],
 Rest:[['10:00','Rest and recharge']]
};
function read(day){return os.data.settings.missionDays?.[day]||[]}
function summary(){
 const day=localDate(),rows=read(day),next=rows.find(x=>!x.done);

 return `<section id="daily54" class="shift-pulse" data-day="${day}"><div style="flex:1 1 220px;overflow-wrap:anywhere"><span class="eyebrow">DAILY MISSIONS / ${day}</span><h3>${next?esc(next.time)+' &middot; '+esc(next.title):rows.length?'Day complete':'Plan your day'}</h3><small>${rows.filter(x=>x.done).length} of ${rows.length} done</small></div><div class="shift-actions">${next?'<button class="btn btn-primary" data-finish>Done</button>':''}<button class="btn" data-plan>Daily plan</button></div></section>`
}
function refresh(){const card=document.getElementById('daily54');if(card)card.outerHTML=summary()}
function save(day,items){
 const s=os.data.settings,before=s.missionDays;
 s.missionDays={...before,[day]:items.sort((a,b)=>a.time.localeCompare(b.time))};
 if(!os.save()){s.missionDays=before;alert('Could not save. Check Settings.');return false}
 refresh();return true
}
function edit(day){
 const d=document.createElement('dialog');d.className='va-modal planner54';
 d.innerHTML=`<form><button type="button" class="btn" style="float:right" data-cancel>Cancel</button><h2>Daily plan</h2><label>Plan date<input type="date" required value="${day}"></label><p>Load a schedule or add your own priorities.</p>${Object.keys(templates).map(t=>`<button type="button" class="btn" data-template="${t}">${t}</button>`).join(' ')}<div data-items></div><button type="button" class="btn" data-add>+ Mission</button> <button class="btn btn-primary">Save plan</button></form>`;
 const box=d.querySelector('[data-items]'),date=d.querySelector('input');let dirty=false;
 function add({time='09:00',title='',done=false}){
 box.insertAdjacentHTML('beforeend',`<div class="mission54"><input type="checkbox" aria-label="Completed" ${done?'checked':''}><input type="time" required aria-label="Start time" value="${esc(time)}"><button class="btn" type="button" data-remove>Remove</button><input type="text" required pattern=".*\\S.*" aria-label="Mission" placeholder="Your priority" maxlength="120" value="${esc(title)}"></div>`)
 }
 function load(){box.replaceChildren();read(day).forEach(add);dirty=false}
 load();document.body.append(d);d.onclose=()=>d.remove();d.showModal();
 box.oninput=()=>dirty=true;
 date.onchange=()=>{if(!date.value||dirty&&!confirm('Discard unsaved changes and switch days?')){date.value=day;return}day=date.value;load()};
 d.onclick=e=>{
 const a=e.target.dataset;
 if('cancel'in a)d.close();
 if('add'in a){add();dirty=true;box.lastChild.lastChild.focus()}
 if('remove'in a){e.target.parentElement.remove();dirty=true}
 if(a.template&&(!box.children.length||confirm('Replace the displayed missions? Save plan to apply.'))){box.replaceChildren();templates[a.template].forEach(([time,title])=>add({time,title}));dirty=true}
 };
 d.querySelector('form').onsubmit=e=>{
 e.preventDefault();const items=[...box.children].map(el=>{const [check,time,title]=el.querySelectorAll('input');return {done:check.checked,time:time.value,title:title.value.trim()}});
 if(save(day,items)){d.close();window.dispatchEvent(new Event('plan555'))}
 }
}
document.addEventListener('click',e=>{
 if(e.target.closest('#daily54 [data-plan],.section-tabs [data-plan],.sched555 [data-plan],#morning564 [data-plan]'))edit(localDate());
 const card=e.target.closest('#daily54 [data-finish]')?.closest('#daily54');
 if(card){const day=localDate();if(day!==card.dataset.day)return refresh();const rows=read(day),i=rows.findIndex(x=>!x.done);if(i>=0)save(day,rows.map((x,j)=>j===i?{...x,done:true}:x))}
});
const base=dashboardPage;
dashboardPage=function(){const html=base(),anchor='<section class="shift-pulse">';return html.includes(anchor)?html.replace(anchor,()=>summary()+anchor):html+summary()};
os.setDashboard(dashboardPage);
setInterval(()=>{const card=document.getElementById('daily54');if(card&&card.dataset.day!==localDate())refresh()},30000);
window.addEventListener('va-updated',refresh)
})();

;(function layout549(){
 const os=window.__enalOS,base=dashboardPage;
 const widgets={faith:['Pinned Bible verse','#faith-home587'],life:['Life Review','#life-home581'],overview:['Daily progress','#overview570'],top:['Top 3 priorities','.top557'],daily:['Daily missions','#daily54'],grab:['Daily balances','.shift-pulse:not(#daily54)'],habits:['Daily routines','.habits558'],metrics:['Tasks and bills','.command-metrics'],action:['Recommended action','.action-slot'],brief:['AI briefing','.home-brief'],queue:['Task queue and shortcuts','.command-grid']};
 function defaults(){return ['overview','top',...Object.keys(widgets).filter(k=>k!=='overview'&&k!=='top')].map(key=>({key,show:true}))}
 function current(){
 const saved=os.data.settings.home549;
 if(!Array.isArray(saved))return defaults();
 const seen=new Set(),out=[];
 for(const x of [...saved,...defaults()])if(x&&Object.hasOwn(widgets,x.key)&&!seen.has(x.key)){seen.add(x.key);out.push({key:x.key,show:x.show!==false})}
 if(!saved.some(x=>x?.key==="top"))out.unshift(...out.splice(out.findIndex(x=>x.key==="top"),1));if(!saved.some(x=>x?.key==="overview"))out.unshift(...out.splice(out.findIndex(x=>x.key==="overview"),1));if(!saved.some(x=>x?.key==="faith")){const item=out.splice(out.findIndex(x=>x.key==="faith"),1)[0];out.splice(out.findIndex(x=>x.key==="top")+1,0,item)}if(!saved.some(x=>x?.key==="life")){const item=out.splice(out.findIndex(x=>x.key==="life"),1)[0];out.splice(out.findIndex(x=>x.key==="faith")+1,0,item)}return out
 }
 dashboardPage=function(){
 const temp=document.createElement('template');temp.innerHTML=base();const home=temp.content.querySelector('.command-page');
 if(!home)return temp.innerHTML;
 const footer=home.querySelector('.command-footer');
 const expanded=os.data.settings.homeExpanded571===true;home.classList.toggle('simple571',!expanded);
 home.insertAdjacentHTML("beforeend",os.faithHome587()+os.lifeHome581()+os.dashboard570()+os.panel557()+os.habits558());const items=current();
 for(const {key,show} of items){
 const el=home.querySelector(':scope > '+widgets[key][1]);if(!el)continue;
 home.insertBefore(el,footer);if(!show)home.classList.add('hide549-'+key)
 }
 const visible=items.filter(x=>x.show).map(x=>x.key);
 if(Math.abs(visible.indexOf('daily')-visible.indexOf('grab'))!==1||!visible.includes('daily')||!visible.includes('grab'))home.classList.add('wide549');
 home.querySelector('.command-actions')?.insertAdjacentHTML('beforeend','<button class="btn" data-custom549>Customize</button>');
 const extra=items.filter(x=>x.show&&!['slider','faith','life','overview','top','grab'].includes(x.key)&&home.querySelector(':scope > '+widgets[x.key][1])).length;
 const more=document.createElement('section');more.className='card more571';
 more.innerHTML=`<div><strong>${expanded?'All sections':'More sections'}</strong><small>${extra?extra+' optional sections available':'Choose optional sections in Customize.'}</small></div><button class="btn" data-more571 aria-expanded="${expanded}">${expanded?'Show essentials only':'Show more'}</button>`;
 home.insertBefore(more,footer);
 return temp.innerHTML
 };
 function edit(){
 let list=current();const d=document.createElement('dialog');d.className='va-modal edit549';
 d.innerHTML='<h2>Customize Home</h2><p>Choose and reorder sections. Essentials view shows motivation photos, pinned Bible verse, life review, overview, priorities and daily balances; Show more reveals enabled optional sections.</p><div class="rows549"></div><p role="status"></p><div class="bar549"><button class="btn" data-x="reset">Reset</button><button class="btn" data-x="cancel">Cancel</button><button class="btn btn-primary" data-x="save">Save</button></div>';
 const box=d.querySelector('.rows549');
 function draw(){box.innerHTML=list.map(({key,show},i)=>`<div class="row549"><label><input type="checkbox" data-i="${i}" ${show?'checked':''}>${widgets[key][0]}</label><button class="btn" data-move="-1" data-i="${i}" aria-label="Move ${widgets[key][0]} up" ${i?'':'disabled'}>&uarr;</button><button class="btn" data-move="1" data-i="${i}" aria-label="Move ${widgets[key][0]} down" ${i===list.length-1?'disabled':''}>&darr;</button></div>`).join('')}
 d.onchange=e=>{list[e.target.dataset.i].show=e.target.checked};
 d.onclick=e=>{
 const {i,move,x}=e.target.dataset;
 if(move){const j=+i+Number(move);[list[i],list[j]]=[list[j],list[i]];draw();box.children[j].querySelector('input').focus()}
 if(x==='reset'){list=defaults();draw()}
 if(x==='cancel')d.close();
 if(x==='save'){
 const s=os.data.settings,prev=s.home549;s.home549=list;
 if(!os.save()){s.home549=prev;d.querySelector('[role=status]').textContent='Save failed. Check Settings.';return}
 d.close();os.setDashboard(dashboardPage)
 }
 };
 d.onclose=()=>d.remove();draw();document.body.append(d);d.showModal()
 }
 document.addEventListener('click',e=>{
 if(e.target.closest('[data-custom549]'))return edit();
 if(!e.target.closest('[data-more571]'))return;
 const settings=os.data.settings,old=settings.homeExpanded571;settings.homeExpanded571=old!==true;
 if(!os.save()){if(old===undefined)delete settings.homeExpanded571;else settings.homeExpanded571=old;return}
 os.setDashboard(dashboardPage);document.querySelector('[data-more571]')?.focus({preventScroll:true})
});
 os.setDashboard(dashboardPage)
})();

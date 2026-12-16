(() => {
  "use strict";
  const cfg = window.APP_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const todayISO = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  };
  const parseDate = (iso) => {
    const [y,m,d] = iso.split("-").map(Number);
    return new Date(y,m-1,d,12);
  };
  const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  const monthName = (d) => new Intl.DateTimeFormat(cfg.LOCALE || "es-AR",{month:"long",year:"numeric"}).format(d);
  const money = (n) => new Intl.NumberFormat(cfg.LOCALE || "es-AR",{style:"currency",currency:cfg.CURRENCY || "ARS",maximumFractionDigits:2}).format(Number(n)||0);
  const icons = {Alimentos:"🛒",Servicios:"💡",Transporte:"🚗",Hogar:"🏠",Salud:"＋",Educación:"📚",Ocio:"🎬",Otros:"✦"};
  let supabase = null, expenses = [], selectedDate = todayISO(), visibleMonth = new Date(), editing = null, channel = null;

  function setConnection(state, message) {
    $("connectionDot").className = "dot " + state;
    $("connectionText").textContent = message;
  }
  function feedback(message, error=false) {
    $("formFeedback").textContent = message;
    $("formFeedback").style.color = error ? "var(--danger)" : "var(--muted)";
  }
  function toast(message) {
    const el=$("toast"); el.textContent=message; el.classList.add("show");
    clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove("show"),2600);
  }
  function configReady() {
    return cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY &&
      !cfg.SUPABASE_URL.includes("TU-PROYECTO") && !cfg.SUPABASE_ANON_KEY.includes("TU_ANON");
  }
  function render() {
    const today = todayISO();
    const monthPrefix = today.slice(0,7);
    const todayItems = expenses.filter(x=>x.expense_date===today);
    const monthItems = expenses.filter(x=>x.expense_date.startsWith(monthPrefix));
    const selectedItems = expenses.filter(x=>x.expense_date===selectedDate);
    const sum = arr => arr.reduce((s,x)=>s+Number(x.amount),0);
    $("todayTotal").textContent=money(sum(todayItems));
    $("todayCount").textContent=`${todayItems.length} ${todayItems.length===1?"movimiento":"movimientos"}`;
    $("monthTotal").textContent=money(sum(monthItems));
    $("monthCount").textContent=`${monthItems.length} ${monthItems.length===1?"movimiento":"movimientos"}`;
    $("selectedTotal").textContent=money(sum(selectedItems));
    $("selectedCount").textContent=`${selectedItems.length} ${selectedItems.length===1?"movimiento":"movimientos"}`;
    $("todayLabel").textContent=new Intl.DateTimeFormat(cfg.LOCALE||"es-AR",{weekday:"long",day:"numeric",month:"long"}).format(new Date()).toUpperCase();
    $("monthChip").textContent=monthName(new Date()).replace(/^\w/,c=>c.toUpperCase());
    renderCalendar();
    renderList(selectedItems);
  }
  function renderCalendar() {
    const year=visibleMonth.getFullYear(), month=visibleMonth.getMonth();
    $("calendarMonth").textContent=monthName(visibleMonth).replace(/^\w/,c=>c.toUpperCase());
    const first=new Date(year,month,1);
    const offset=(first.getDay()+6)%7;
    const start=new Date(year,month,1-offset);
    const expenseDates=new Set(expenses.map(x=>x.expense_date));
    const wrap=$("calendarDays"); wrap.innerHTML="";
    for(let i=0;i<42;i++){
      const d=new Date(start); d.setDate(start.getDate()+i);
      const iso=isoDate(d), b=document.createElement("button");
      b.type="button"; b.className="day";
      if(d.getMonth()!==month)b.classList.add("outside");
      if(iso===todayISO())b.classList.add("today");
      if(iso===selectedDate)b.classList.add("selected");
      if(expenseDates.has(iso))b.classList.add("has-expense");
      b.textContent=d.getDate(); b.setAttribute("aria-label",`${iso}${expenseDates.has(iso)?", tiene gastos":""}`);
      b.addEventListener("click",()=>{selectedDate=iso;visibleMonth=new Date(d.getFullYear(),d.getMonth(),1);render();});
      wrap.appendChild(b);
    }
  }
  function renderList(items) {
    const d=parseDate(selectedDate);
    $("listTitle").textContent=`Gastos del ${new Intl.DateTimeFormat(cfg.LOCALE||"es-AR",{day:"numeric",month:"long"}).format(d)}`;
    $("listCount").textContent=`${items.length} ${items.length===1?"gasto":"gastos"}`;
    const list=$("expenseList"); list.innerHTML="";
    if(!items.length){
      const empty=document.createElement("div"); empty.className="empty-state";
      empty.innerHTML="<span>◌</span><strong>Todavía no hay gastos</strong><p>Cuando agreguen un movimiento para este día, aparecerá acá.</p>";
      list.appendChild(empty); return;
    }
    items.sort((a,b)=>b.created_at.localeCompare(a.created_at));
    for(const item of items){
      const row=document.createElement("div"); row.className="expense-row";
      const main=document.createElement("div"); main.className="expense-main";
      const ico=document.createElement("div"); ico.className="category-icon"; ico.textContent=icons[item.category]||"✦";
      const info=document.createElement("div"); info.style.minWidth="0";
      const desc=document.createElement("div"); desc.className="expense-description"; desc.textContent=item.description;
      const meta=document.createElement("div"); meta.className="expense-meta";
      meta.textContent=`${item.category} · ${item.person}${item.note?" · "+item.note:""}`;
      info.append(desc,meta); main.append(ico,info);
      const amount=document.createElement("div"); amount.className="expense-amount"; amount.textContent=money(item.amount);
      const actions=document.createElement("div"); actions.className="row-actions";
      const edit=document.createElement("button"); edit.className="mini-btn"; edit.type="button"; edit.textContent="Editar"; edit.addEventListener("click",()=>openEdit(item));
      const del=document.createElement("button"); del.className="mini-btn delete"; del.type="button"; del.textContent="Borrar"; del.addEventListener("click",()=>removeExpense(item));
      actions.append(edit,del); row.append(main,amount,actions); list.appendChild(row);
    }
  }
  async function loadExpenses() {
    const {data,error}=await supabase.from("expenses").select("*").order("created_at",{ascending:false});
    if(error) throw error;
    expenses=data||[]; render();
  }
  async function addExpense(payload) {
    const {error}=await supabase.from("expenses").insert(payload);
    if(error) throw error;
    await loadExpenses(); toast("Gasto guardado y compartido.");
  }
  async function updateExpense(id,payload) {
    const {error}=await supabase.from("expenses").update(payload).eq("id",id);
    if(error) throw error;
    await loadExpenses(); toast("Cambios guardados.");
  }
  async function removeExpense(item) {
    if(!confirm(`¿Eliminar "${item.description}"? Esta acción afecta a todos los dispositivos.`))return;
    const {error}=await supabase.from("expenses").delete().eq("id",item.id);
    if(error){toast("No se pudo eliminar: "+error.message);return;}
    await loadExpenses(); toast("Gasto eliminado.");
  }
  function openEdit(item) {
    editing=item;
    $("editId").value=item.id; $("editDescription").value=item.description; $("editAmount").value=item.amount;
    $("editCategory").value=item.category; $("editPerson").value=item.person; $("editDate").value=item.expense_date; $("editNote").value=item.note||"";
    $("editFeedback").textContent=""; $("editDialog").showModal();
  }
  function payloadFrom(prefix="") {
    // Los IDs del formulario nuevo están en minúsculas y el formulario
    // de edición usa el prefijo "edit" con nombres en camelCase.
    const ids = prefix
      ? { Description:"editDescription", Amount:"editAmount", Category:"editCategory", Person:"editPerson", Date:"editDate", Note:"editNote" }
      : { Description:"description", Amount:"amount", Category:"category", Person:"person", Date:"expenseDate", Note:"note" };
    const val = key => {
      const el = $(ids[key]);
      return el ? el.value.trim() : "";
    };
    return {
      description: val("Description"),
      amount: Number(val("Amount")),
      category: val("Category"),
      person: val("Person"),
      expense_date: val("Date"),
      note: val("Note") || null
    };
  }
  $("expenseDate").value=todayISO(); $("expenseDate").max="2099-12-31";
  $("expenseForm").addEventListener("submit",async e=>{
    e.preventDefault();
    const p=payloadFrom();
    if(!p.description||!p.category||!p.person||!p.expense_date||!Number.isFinite(p.amount)||p.amount<=0){feedback("Completá los campos correctamente.",true);return;}
    $("submitExpense").disabled=true; feedback("Guardando…");
    try{await addExpense(p);e.target.reset();$("expenseDate").value=selectedDate;$("category").value="Alimentos";feedback("");}
    catch(err){feedback("Error al guardar: "+err.message,true);}
    finally{$("submitExpense").disabled=false;}
  });
  $("editForm").addEventListener("submit",async e=>{
    e.preventDefault(); if(!editing)return;
    const p=payloadFrom("edit");
    if(!p.description||!p.category||!p.person||!p.expense_date||!Number.isFinite(p.amount)||p.amount<=0){$("editFeedback").textContent="Revisá los campos.";return;}
    try{await updateExpense(editing.id,p);$("editDialog").close();}
    catch(err){$("editFeedback").textContent="Error: "+err.message;}
  });
  $("deleteExpense").addEventListener("click",async()=>{
    if(!editing)return;
    const item=editing; $("editDialog").close(); await removeExpense(item);
  });
  $("prevMonth").addEventListener("click",()=>{visibleMonth=new Date(visibleMonth.getFullYear(),visibleMonth.getMonth()-1,1);renderCalendar();});
  $("nextMonth").addEventListener("click",()=>{visibleMonth=new Date(visibleMonth.getFullYear(),visibleMonth.getMonth()+1,1);renderCalendar();});
  $("goToday").addEventListener("click",()=>{selectedDate=todayISO();visibleMonth=new Date();$("expenseDate").value=selectedDate;render();});
  $("expenseDate").addEventListener("change",e=>{if(e.target.value){selectedDate=e.target.value;visibleMonth=parseDate(selectedDate);render();}});
  $("cancelEdit").addEventListener("click",()=>{});
  if(!configReady()){
    setConnection("offline","Falta configurar Supabase");
    feedback("Configurá config.js y ejecutá el SQL de supabase.sql para activar la sincronización.",true);
    $("expenseForm").querySelectorAll("input,select,button").forEach(el=>el.disabled=true);
    render(); return;
  }
  try{
    supabase=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
    loadExpenses().then(()=>setConnection("online","Sincronizado")).catch(err=>{setConnection("offline","Error de conexión");feedback("No se pudieron cargar los gastos: "+err.message,true);});
    channel=supabase.channel("expenses-live").on("postgres_changes",{event:"*",schema:"public",table:"expenses"},async()=>{try{await loadExpenses();setConnection("online","Sincronizado");}catch(e){setConnection("offline","Sin conexión");}}).subscribe(status=>{
      if(status==="SUBSCRIBED")setConnection("online","En vivo");
      else if(status==="CHANNEL_ERROR"||status==="TIMED_OUT")setConnection("offline","Reconectando…");
    });
  }catch(err){setConnection("offline","Error de configuración");feedback(err.message,true);}
})();
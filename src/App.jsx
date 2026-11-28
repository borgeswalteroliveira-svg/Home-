import {useCallback,useEffect,useMemo,useState} from "react";
import {
  House,LayoutDashboard,ReceiptText,Target,CalendarDays,Plus,ArrowUpRight,
  ArrowDownRight,Wallet,Clock3,ChevronLeft,ChevronRight,LogOut,LockKeyhole,
  Sparkles,Check,CheckCircle2,Search,SlidersHorizontal,X,Trash2,Edit3,
  CalendarCheck,ShieldCheck,Heart,Users,RefreshCw,Mail,Info,TrendingUp
} from "lucide-react";
import {configured,familyStore} from "./lib/firebase.js";
import {authView} from "./lib/auth-view.js";
import FixedBills from "./components/fixed-bills.jsx";
import {
  brl,monthKey,monthAfter,monthBefore,monthLabel,localToday,dateBR,digitsToCents,
  expenseCategories,incomeCategories,taskCategories,aggregate,byCategory
} from "./lib/family.js";

const nav=[
  {id:"overview",label:"Visão geral",Icon:LayoutDashboard},
  {id:"ledger",label:"Lançamentos",Icon:ReceiptText},
  {id:"fixed",label:"Contas fixas",Icon:CalendarCheck},
  {id:"budget",label:"Orçamento e metas",Icon:Target},
  {id:"tasks",label:"Rotina da casa",Icon:CalendarDays},
];
const cleanError="Não foi possível salvar agora. Confira sua conexão e tente novamente.";
const dateMonth=()=>monthKey(localToday());
function Logo(){
  return <div className="logo-mark"><span>W</span><div className="logo-words"><strong>WERK <em>HOME</em></strong><small>NOSSA VIDA, NOSSO LEGADO</small></div></div>;
}
function Empty({icon:Icon=ReceiptText,title,description,button,onClick}){
  return <div className="empty-state"><div className="empty-icon"><Icon size={22}/></div><strong>{title}</strong><p>{description}</p>{button&&<button className="button primary" type="button" onClick={onClick}><Plus size={16}/>{button}</button>}</div>;
}
function Dialog({title,subtitle,onClose,children}){
  return <div className="modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)onClose();}} role="presentation">
    <section className="modal" role="dialog" aria-modal="true" aria-label={title}>
      <header className="modal-head"><div><span className="eyebrow">WERK HOME</span><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div><button type="button" className="icon-button" onClick={onClose} aria-label="Fechar"><X size={20}/></button></header>
      {children}
    </section>
  </div>;
}
function MoneyInput({value,onChange,label}){
  return <label className="field">{label}<input inputMode="numeric" type="text" value={value?brl(value):""} onChange={event=>onChange(digitsToCents(event.target.value))} placeholder="R$ 0,00" autoComplete="off"/></label>;
}
function Login({sessionChanged}){
 const [email,setEmail]=useState("");
 const [password,setPassword]=useState("");
 const [sending,setSending]=useState(false);
 const [message,setMessage]=useState("");
 async function send(event){
  event.preventDefault();
  setSending(true);setMessage("");
  try{
    const {error}=await familyStore.auth.signInWithPassword({email:email.trim().toLowerCase(),password});
    if(error)throw error;
    setMessage("");
  }catch{
    setMessage("Não foi possível entrar. Confira as credenciais e sua autorização familiar.");
  }finally{setSending(false);}
 }
 return <div className="auth-screen"><div className="auth-brand"><Logo/><div className="auth-illustration"><House size={68} strokeWidth={1.15}/><span className="auth-halo halo-a"/><span className="auth-halo halo-b"/></div><h1>Um lugar para cuidar do que importa.</h1><p>Uma central compartilhada, construída para organizar as finanças, os planos e a rotina da família com tranquilidade.</p><div className="auth-trust"><ShieldCheck size={17}/> Acesso restrito a dois integrantes autorizados</div></div>
   <section className="auth-form-card"><span className="eyebrow">BEM-VINDOS À NOSSA CASA</span><h2>Entrar no WERK HOME</h2><p>Use seu e-mail e senha individuais. Somente os dois integrantes vinculados à família conseguem acessar os registros.</p><form onSubmit={send} className="auth-fields"><label className="field">Seu e-mail<input type="email" required autoComplete="email" placeholder="seuemail@exemplo.com" value={email} onChange={event=>setEmail(event.target.value)}/></label><label className="field">Sua senha<input type="password" required minLength={6} autoComplete="current-password" value={password} onChange={event=>setPassword(event.target.value)} placeholder="Senha individual"/></label><button type="submit" className="button primary block" disabled={sending}><LockKeyhole size={17}/>{sending?"Entrando...":"Entrar no painel"}</button></form>{message&&<p className="auth-message" role="status">{message}</p>}<small>Não existe cadastro público. O acesso é liberado individualmente pelo administrador da família.</small></section>
 </div>;
}
function PendingAccess({email,logout}){
 return <div className="locked-screen"><div className="locked-card"><Logo/><div className="empty-icon"><LockKeyhole size={28}/></div><h1>Acesso aguardando liberação</h1><p>Seu e-mail está autenticado, mas ainda não foi vinculado à família. Nenhum registro financeiro fica disponível antes dessa liberação.</p><small>{email}</small><button className="button secondary" type="button" onClick={logout}><LogOut size={16}/>Sair</button></div></div>;
}
function TransactionForm({entry,members,profile,onSubmit,busy}){
 const [kind,setKind]=useState(entry?.kind||"expense");
 const [title,setTitle]=useState(entry?.title||"");
 const [category,setCategory]=useState(entry?.category||"Mercado");
 const [amount,setAmount]=useState(Number(entry?.amount_cents||0));
 const [occurred,setOccurred]=useState(entry?.occurred_on||localToday());
 const [due,setDue]=useState(entry?.due_on||"");
 const [settled,setSettled]=useState(entry?.is_settled??true);
 const [paidBy,setPaidBy]=useState(entry?.paid_by||profile?.user_id||"");
 const [notes,setNotes]=useState(entry?.notes||"");
 const categoryOptions=kind==="income"?incomeCategories:expenseCategories.map(x=>x.name);
 const handleKind=value=>{setKind(value);setCategory(value==="income"?"Salário":"Mercado");};
 return <form className="form-body" onSubmit={event=>{event.preventDefault();onSubmit("transactions",{kind,title:title.trim(),category,amount_cents:amount,occurred_on:occurred,due_on:due||null,is_settled:settled,paid_by:settled?(paidBy||profile.user_id):null,notes:notes.trim()||null},entry?.id);}}>
   <div className="segmented"><button type="button" className={kind==="expense"?"selected":""} onClick={()=>handleKind("expense")}><ArrowUpRight size={16}/> Despesa</button><button type="button" className={kind==="income"?"selected":""} onClick={()=>handleKind("income")}><ArrowDownRight size={16}/> Receita</button></div>
   <div className="form-grid">
    <label className="field full">Descrição<input required minLength={2} maxLength={120} value={title} onChange={e=>setTitle(e.target.value)} placeholder={kind==="income"?"Ex.: Comissão recebida":"Ex.: Compras no supermercado"}/></label>
    <MoneyInput label="Valor em reais" value={amount} onChange={setAmount}/>
    <label className="field">Categoria<select value={category} onChange={e=>setCategory(e.target.value)}>{categoryOptions.map(x=><option key={x}>{x}</option>)}</select></label>
    <label className="field">Data de referência<input type="date" required value={occurred} onChange={e=>setOccurred(e.target.value)}/></label>
    <label className="field">Vencimento (opcional)<input type="date" value={due} onChange={e=>setDue(e.target.value)}/></label>
    <label className="field">Quem {kind==="income"?"recebeu":"pagou"}?<select value={paidBy} onChange={e=>setPaidBy(e.target.value)} disabled={!settled}>{members.map(m=><option key={m.user_id} value={m.user_id}>{m.display_name}</option>)}</select></label>
    <label className="field field-check"><input type="checkbox" checked={settled} onChange={e=>setSettled(e.target.checked)}/><span>{kind==="income"?"Recebimento confirmado":"Despesa já paga"}</span></label>
    <label className="field full">Observações (opcional)<textarea rows={3} maxLength={800} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Detalhes que valem a pena lembrar"/></label>
   </div>
   <div className="form-foot"><p>Os valores não pagos ficam separados do dinheiro efetivamente movimentado.</p><button className="button primary" type="submit" disabled={busy||!title.trim()||amount<=0}><Check size={17}/>{busy?"Salvando...":"Salvar lançamento"}</button></div>
 </form>;
}
function BudgetForm({month,category,existing,onSubmit,busy}){
 const [amount,setAmount]=useState(Number(existing?.limit_cents||0));
 return <form className="form-body" onSubmit={e=>{e.preventDefault();onSubmit("monthly_budgets",{month:month+"-01",category,limit_cents:amount},existing?.id,true)}}>
  <p className="form-note">Categoria: <strong>{category}</strong> · {monthLabel(month)}</p>
  <MoneyInput value={amount} onChange={setAmount} label="Limite planejado para o mês"/>
  <div className="form-foot"><p>Planejamento não cria despesa automaticamente.</p><button className="button primary" disabled={busy} type="submit"><Check size={16}/>{busy?"Salvando...":"Salvar orçamento"}</button></div>
 </form>;
}
function GoalForm({goal,onSubmit,busy}){
 const [title,setTitle]=useState(goal?.title||"");
 const [target,setTarget]=useState(Number(goal?.target_cents||0));
 const [saved,setSaved]=useState(Number(goal?.saved_cents||0));
 const [due,setDue]=useState(goal?.due_on||"");
 const [notes,setNotes]=useState(goal?.notes||"");
 return <form className="form-body" onSubmit={e=>{e.preventDefault();onSubmit("family_goals",{title:title.trim(),target_cents:target,saved_cents:saved,due_on:due||null,notes:notes.trim()||null},goal?.id)}}>
  <div className="form-grid"><label className="field full">Nome da meta<input value={title} minLength={2} maxLength={120} required onChange={e=>setTitle(e.target.value)} placeholder="Ex.: Reserva de emergência"/></label>
  <MoneyInput label="Objetivo financeiro" value={target} onChange={setTarget}/>
  <MoneyInput label="Progresso informado" value={saved} onChange={setSaved}/>
  <label className="field">Data desejada<input type="date" value={due} onChange={e=>setDue(e.target.value)}/></label>
  <label className="field full">Anotações<textarea rows={3} value={notes} onChange={e=>setNotes(e.target.value)} maxLength={800}/></label></div>
  <div className="form-foot"><p>O progresso é informado manualmente; não representa saldo bancário confirmado.</p><button disabled={busy||!title.trim()||!target} className="button primary" type="submit"><Check size={16}/>{busy?"Salvando...":"Salvar meta"}</button></div>
 </form>;
}
function TaskForm({task,members,onSubmit,busy}){
 const [title,setTitle]=useState(task?.title||"");
 const [category,setCategory]=useState(task?.category||"Família");
 const [due,setDue]=useState(task?.due_on||"");
 const [who,setWho]=useState(task?.assigned_to||"");
 return <form className="form-body" onSubmit={e=>{e.preventDefault();onSubmit("family_tasks",{title:title.trim(),category,due_on:due||null,assigned_to:who||null},task?.id)}}>
  <div className="form-grid"><label className="field full">O que precisamos fazer?<input value={title} minLength={2} maxLength={160} required onChange={e=>setTitle(e.target.value)} placeholder="Ex.: Revisar contas do mês"/></label>
  <label className="field">Categoria<select value={category} onChange={e=>setCategory(e.target.value)}>{taskCategories.map(x=><option key={x}>{x}</option>)}</select></label>
  <label className="field">Prazo<input type="date" value={due} onChange={e=>setDue(e.target.value)}/></label>
  <label className="field full">Responsável<select value={who} onChange={e=>setWho(e.target.value)}><option value="">Os dois</option>{members.map(m=><option key={m.user_id} value={m.user_id}>{m.display_name}</option>)}</select></label></div>
  <div className="form-foot"><p>Tarefas ficam visíveis para os dois acessos.</p><button className="button primary" disabled={busy||!title.trim()} type="submit"><Check size={16}/>{busy?"Salvando...":"Salvar compromisso"}</button></div>
 </form>;
}

function Dashboard({profile,members,entries,budgets,goals,tasks,fixedBills,month,setMonth,refresh,preview=false,loading=false,logout}){
 const [tab,setTab]=useState("overview");
 const [modal,setModal]=useState(null);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState("");
 const [filter,setFilter]=useState("all");
 const [search,setSearch]=useState("");
 const totals=useMemo(()=>aggregate(entries),[entries]);
 const categories=useMemo(()=>byCategory(entries),[entries]);
 const people=useMemo(()=>new Map(members.map(m=>[m.user_id,m.display_name])),[members]);
 const paidBy=name=>people.get(name)||"Família";
 const pending=useMemo(()=>entries.filter(t=>t.kind==="expense"&&!t.is_settled).sort((a,b)=>(a.due_on||"9999").localeCompare(b.due_on||"9999")),[entries]);
 const activeTasks=useMemo(()=>tasks.filter(t=>!t.done).sort((a,b)=>(a.due_on||"9999").localeCompare(b.due_on||"9999")),[tasks]);
 const budgetMap=useMemo(()=>new Map(budgets.map(b=>[b.category,b])),[budgets]);
 const filtered=useMemo(()=>entries.filter(t=>(filter==="all"||t.kind===filter)&&t.title.toLowerCase().includes(search.toLowerCase())).sort((a,b)=>b.occurred_on.localeCompare(a.occurred_on)),[entries,filter,search]);
 const showModal=(kind,record=null,category=null)=>{
   if(preview){setNotice("Prévia visual: ativaremos os lançamentos após configurar o banco privado e os dois acessos.");return;}
   setModal({kind,record,category});
 };
 const closeModal=()=>{if(!busy)setModal(null);};
 const reportError=err=>{console.error("WERK HOME: operação não concluída",err?.code||"unknown");setNotice(cleanError);};
 async function saveRecord(table,payload,id,upsert=false){
   if(preview)return;
   setBusy(true);setNotice("");
   try{
     const data={...payload,family_id:profile.family_id};
     let query;
     if(upsert)query=familyStore.from(table).upsert(data,{onConflict:"family_id,month,category"});
     else if(id)query=familyStore.from(table).update(payload).eq("id",id).eq("family_id",profile.family_id);
     else query=familyStore.from(table).insert(data);
     const {error}=await query;
     if(error)throw error;
     setModal(null);
     await refresh();
     setNotice("Registro salvo e compartilhado com a família.");
   }catch(err){reportError(err);}finally{setBusy(false);}
 }
 async function markPaid(entry){
   if(preview)return;
   if(!window.confirm("Confirmar que esta despesa foi paga?"))return;
   setBusy(true);
   try{
     const {error}=await familyStore.from("transactions").update({is_settled:true,paid_by:profile.user_id}).eq("id",entry.id).eq("family_id",profile.family_id);
     if(error)throw error;await refresh();setNotice("Pagamento registrado.");
   }catch(err){reportError(err);}finally{setBusy(false);}
 }
 async function toggleTask(task){
   if(preview)return;
   const {error}=await familyStore.from("family_tasks").update({done:!task.done}).eq("id",task.id).eq("family_id",profile.family_id);
   if(error)reportError(error);else await refresh();
 }
 const firstName=profile?.display_name?.split(" ")[0]||"Família";
 function rowEntry(t){
  return <div className="entry-row" key={t.id}>
   <div className={"entry-icon "+(t.kind==="income"?"positive":"negative")}>{t.kind==="income"?<ArrowDownRight size={19}/>:<ArrowUpRight size={19}/>}</div>
   <div className="entry-main"><strong>{t.title}</strong><small>{t.category} · {dateBR(t.occurred_on)} · {t.is_settled?paidBy(t.paid_by):"Pendente"}</small></div>
   <div className="entry-value"><strong className={t.kind==="income"?"income":""}>{t.kind==="income"?"+ ":"- "}{brl(t.amount_cents)}</strong><small className={t.is_settled?"settled":"unpaid"}>{t.is_settled?"Confirmado":"A pagar"}</small></div>
   {!preview&&<button className="row-edit" type="button" aria-label={"Editar "+t.title} title="Editar lançamento" onClick={()=>showModal("entry",t)}><Edit3 size={16}/></button>}
  </div>;
 }
 function taskRow(t){
  return <div className={"task-row "+(t.done?"done":"")} key={t.id}>
   <button type="button" className={"task-toggle "+(t.done?"checked":"")} onClick={()=>toggleTask(t)} disabled={preview||busy} aria-label={t.done?"Reabrir tarefa":"Concluir tarefa"}>{t.done?<Check size={17}/>:null}</button>
   <div className="task-main"><strong>{t.title}</strong><small>{t.category} · {t.due_on?dateBR(t.due_on):"Sem prazo"} · {t.assigned_to?paidBy(t.assigned_to):"Ambos"}</small></div>
   {!preview&&<button className="row-edit" aria-label="Editar tarefa" onClick={()=>showModal("task",t)}><Edit3 size={15}/></button>}
  </div>;
 }
 const totalAllocated=budgets.reduce((v,b)=>v+Number(b.limit_cents),0);
 const monthSpent=totals.expenses;
 return <div className="shell">
   <aside className="sidebar">
    <Logo/><p className="side-caption">NOSSA CENTRAL</p><nav className="side-nav" aria-label="Navegação principal">
      {nav.map(item=><button key={item.id} type="button" className={"nav-item "+(tab===item.id?"selected":"")} onClick={()=>setTab(item.id)}><item.Icon size={18}/>{item.label}</button>)}
    </nav>
    <div className="side-footer"><div className="side-soft"><Heart size={19}/><span>O que importa não cabe em uma planilha. Mas merece cuidado.</span></div><div className="side-profile"><span className="profile-avatar">{firstName[0]}</span><span><strong>{firstName}</strong><small>{preview?"Modo de prévia":"Acesso familiar"}</small></span>{!preview&&<button onClick={logout} title="Sair" aria-label="Sair" className="icon-button"><LogOut size={18}/></button>}</div></div>
   </aside>
   <div className="content-shell">
    <header className="topbar"><div className="crumbs"><House size={16}/><span>WERK HOME</span><ChevronRight size={14}/><strong>{nav.find(x=>x.id===tab)?.label}</strong></div><div className="top-actions"><span className="top-privacy"><LockKeyhole size={14}/> Ambiente familiar</span><span className="top-avatar">{firstName[0]}</span></div></header>
    <main className="content">
     {preview&&<div className="preview-warning"><Info size={18}/><div><strong>Prévia da estrutura</strong><span>O painel ainda não está conectado ao banco privado. Os valores abaixo são vazios e nenhum lançamento será armazenado.</span></div></div>}
     {notice&&<div className="notice" role="status"><Info size={17}/><span>{notice}</span><button className="icon-button" type="button" onClick={()=>setNotice("")} aria-label="Fechar aviso"><X size={15}/></button></div>}
     <div className="page-top"><div><p className="eyebrow">AQUI A VIDA ACONTECE</p><h1>{tab==="overview"?"Nossa família, em ordem.":tab==="ledger"?"Cada real, no lugar certo.":tab==="budget"?"Planos que viram realidade.":tab==="fixed"?"Contas fixas, sem surpresas.":"Nossa rotina, mais leve."}</h1><p className="page-desc">{tab==="overview"?"Uma visão clara das finanças, dos compromissos e dos sonhos compartilhados.":tab==="ledger"?"Todos os lançamentos da família, com identificação de quem registrou e quem pagou.":tab==="budget"?"Definam limites e acompanhem metas com números reais, sem misturar com a empresa.":tab==="fixed"?"Registrem compromissos mensais e acompanhem seus vencimentos.":"Organizem juntos o que precisa ser feito na casa e na família."}</p></div>
       <div className="month-switch"><button type="button" onClick={()=>setMonth(monthBefore(month))} aria-label="Mês anterior"><ChevronLeft size={18}/></button><span>{monthLabel(month)}</span><button type="button" onClick={()=>setMonth(monthAfter(month))} aria-label="Próximo mês"><ChevronRight size={18}/></button></div>
     </div>
     {tab==="overview"&&<>
       <section className="hero-panel"><div className="hero-copy"><span className="hero-eyebrow"><Sparkles size={15}/> NOSSA JORNADA</span><h2>Uma casa mais organizada.<br/><em>Um futuro mais tranquilo.</em></h2><p>Vocês dois no controle do que constroem juntos — um registro de cada vez.</p><button className="button hero-button" onClick={()=>showModal("entry")}><Plus size={17}/> Novo lançamento</button></div><div className="hero-art"><div className="hero-ring ring-one"/><div className="hero-ring ring-two"/><House size={92} strokeWidth={1}/><Heart className="hero-heart" size={26} fill="currentColor"/></div></section>
       <div className="metrics-grid">
        <div className="metric-card"><span className="metric-top"><span>Receitas recebidas</span><span className="metric-icon green"><ArrowDownRight size={18}/></span></span><strong>{brl(totals.income)}</strong><small>Entradas confirmadas no mês</small></div>
        <div className="metric-card"><span className="metric-top"><span>Despesas pagas</span><span className="metric-icon terracotta"><ArrowUpRight size={18}/></span></span><strong>{brl(totals.expenses)}</strong><small>Saídas confirmadas no mês</small></div>
        <div className="metric-card"><span className="metric-top"><span>Contas pendentes</span><span className="metric-icon amber"><Clock3 size={18}/></span></span><strong>{brl(totals.pending)}</strong><small>Despesas ainda não pagas</small></div>
        <div className="metric-card highlight"><span className="metric-top"><span>Resultado registrado</span><span className="metric-icon forest"><Wallet size={18}/></span></span><strong>{brl(totals.balance)}</strong><small>Receitas menos despesas pagas, não saldo bancário</small></div>
       </div>
       <div className="main-grid"><section className="surface"><div className="section-heading"><div><span className="eyebrow">PARA ENTENDER OS GASTOS</span><h2>Despesas por categoria</h2></div><button type="button" className="text-button" onClick={()=>setTab("budget")}>Ver orçamento <ArrowUpRight size={15}/></button></div>
        {categories.length? <div className="category-list">{categories.slice(0,7).map(x=><div className="category-line" key={x.name}><div className="cat-heading"><span><i className="cat-dot" style={{background:x.color}}/>{x.name}</span><strong>{brl(x.amount)}</strong></div><div className="progress"><span style={{width:Math.round(x.amount/totals.expenses*100)+"%",background:x.color}}/></div></div>)}</div>:
        <Empty title="Ainda sem despesas registradas" description="Os gráficos vão nascer dos lançamentos de vocês — sem números inventados." button="Registrar despesa" onClick={()=>showModal("entry")}/>}
       </section>
       <section className="surface"><div className="section-heading"><div><span className="eyebrow">NADA FICA ESQUECIDO</span><h2>Próximos compromissos</h2></div><button type="button" className="text-button" onClick={()=>setTab("tasks")}>Ver rotina <ArrowUpRight size={15}/></button></div>
        {!pending.length&&!activeTasks.length?<Empty icon={CalendarCheck} title="Tudo em ordem por aqui" description="Registrem contas e tarefas com prazo para acompanhar juntos." button="Adicionar tarefa" onClick={()=>showModal("task")}/>:
        <div className="reminder-list">{pending.slice(0,3).map(t=><div className="reminder" key={t.id}><span className="reminder-icon"><ReceiptText size={16}/></span><div><strong>{t.title}</strong><small>Conta · {t.due_on?dateBR(t.due_on):"Sem vencimento"}</small></div><b>{brl(t.amount_cents)}</b></div>)}{activeTasks.slice(0,4).map(t=><div className="reminder" key={t.id}><span className="reminder-icon"><CalendarDays size={16}/></span><div><strong>{t.title}</strong><small>Tarefa · {t.due_on?dateBR(t.due_on):"Sem prazo"}</small></div></div>)}</div>}
       </section></div>
       <section className="surface recent"><div className="section-heading"><div><span className="eyebrow">NOSSO HISTÓRICO</span><h2>Últimos lançamentos</h2></div><button type="button" className="text-button" onClick={()=>setTab("ledger")}>Ver todos <ArrowUpRight size={15}/></button></div>{entries.length?<div className="entry-list">{entries.slice(0,5).map(rowEntry)}</div>:<Empty title="Nosso primeiro registro vem agora" description="Toda organização começa com um lançamento simples." button="Novo lançamento" onClick={()=>showModal("entry")}/>}</section>
      </>}
      {tab==="ledger"&&<section className="surface ledger-surface"><div className="section-heading"><div><span className="eyebrow">RECEITAS E DESPESAS</span><h2>Movimentações do mês</h2></div><button className="button primary" onClick={()=>showModal("entry")}><Plus size={17}/> Novo lançamento</button></div>
       <div className="ledger-toolbar"><div className="segmented filter"><button className={filter==="all"?"selected":""} onClick={()=>setFilter("all")}>Todos</button><button className={filter==="expense"?"selected":""} onClick={()=>setFilter("expense")}>Despesas</button><button className={filter==="income"?"selected":""} onClick={()=>setFilter("income")}>Receitas</button></div><label className="searchbox"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar lançamento"/></label></div>
       {filtered.length?<div className="entry-list">{filtered.map(rowEntry)}</div>:<Empty title="Nenhum lançamento encontrado" description="Registre uma despesa ou receita ou mude os filtros." button="Adicionar lançamento" onClick={()=>showModal("entry")}/>}
       {pending.length>0&&<div className="due-block"><div className="section-heading"><h3>Contas ainda não pagas</h3><span className="pill amber">{pending.length} pendente(s)</span></div>{pending.map(t=><div className="due-row" key={t.id}><div><strong>{t.title}</strong><small>Vence em {t.due_on?dateBR(t.due_on):"data não informada"}</small></div><strong>{brl(t.amount_cents)}</strong><button className="button small secondary" disabled={busy||preview} onClick={()=>markPaid(t)}>Marcar pago</button></div>)}</div>}
      </section>}
      {tab==="fixed"&&<FixedBills bills={fixedBills} entries={entries} members={members} profile={profile} month={month} refresh={refresh} preview={preview}/>}
      {tab==="budget"&&<div className="planning-grid"><section className="surface"><div className="section-heading"><div><span className="eyebrow">NOSSO LIMITE</span><h2>Orçamento por categoria</h2></div><span className="pill">{monthLabel(month)}</span></div>
       <div className="budget-summary"><span>Limite definido</span><strong>{brl(totalAllocated)}</strong><small>{brl(monthSpent)} em despesas pagas neste mês</small></div>
       <div className="budgets-list">{expenseCategories.map(cat=>{const item=budgetMap.get(cat.name);const spent=categories.find(x=>x.name===cat.name)?.amount||0;const max=Number(item?.limit_cents||0);const percentage=max?Math.min(100,spent/max*100):0;return <button type="button" className="budget-item" onClick={()=>showModal("budget",item,cat.name)} key={cat.name}><div className="budget-head"><span><i style={{background:cat.color}} className="cat-dot"/>{cat.name}</span><strong>{brl(spent)} <small>/ {max?brl(max):"Definir limite"}</small></strong></div><div className="progress"><span style={{width:percentage+"%",background:max&&spent>max?"#b86c62":cat.color}}/></div></button>})}</div>
      </section>
      <section className="surface"><div className="section-heading"><div><span className="eyebrow">PATRIMÔNIO E SONHOS</span><h2>Metas da família</h2></div><button className="button primary small" onClick={()=>showModal("goal")}><Plus size={15}/> Nova meta</button></div>
       {goals.length?<div className="goals-list">{goals.map(g=>{const pct=Math.round(Math.min(100,Number(g.saved_cents)/Number(g.target_cents)*100));return <button className="goal-card" key={g.id} onClick={()=>showModal("goal",g)}><div className="goal-head"><div className="goal-icon"><Target size={19}/></div><span><strong>{g.title}</strong><small>{g.due_on?"Até "+dateBR(g.due_on):"Sem prazo definido"}</small></span><strong>{pct}%</strong></div><div className="progress"><span style={{width:pct+"%"}}/></div><div className="goal-values"><span>{brl(g.saved_cents)} informado</span><span>Meta {brl(g.target_cents)}</span></div></button>})}</div>:<Empty icon={Target} title="O próximo sonho começa aqui" description="Reserva financeira, viagem, casa ou qualquer projeto que vocês queiram acompanhar juntos." button="Criar nossa primeira meta" onClick={()=>showModal("goal")}/>}
       <p className="small-note"><Info size={15}/> Os valores das metas são declarados por vocês e não representam dinheiro confirmado em uma conta.</p>
      </section></div>}
      {tab==="tasks"&&<div className="main-grid tasks-layout"><section className="surface"><div className="section-heading"><div><span className="eyebrow">NOSSA AGENDA</span><h2>Tarefas e compromissos</h2></div><button className="button primary" onClick={()=>showModal("task")}><Plus size={16}/> Nova tarefa</button></div>
       {tasks.length?<div className="task-list">{tasks.filter(t=>!t.done).map(taskRow)}{tasks.some(t=>t.done)&&<div className="completed-label"><CheckCircle2 size={15}/> Concluídas</div>}{tasks.filter(t=>t.done).map(taskRow)}</div>:<Empty icon={CalendarDays} title="Uma rotina, dois participantes" description="Registrem compromissos e tarefas; cada um pode acompanhar e concluir pelo próprio acesso." button="Adicionar tarefa" onClick={()=>showModal("task")}/>}
      </section><section className="surface routine-side"><div className="section-heading"><div><span className="eyebrow">NOSSO JEITO DE ORGANIZAR</span><h2>Uma rotina mais leve</h2></div></div><div className="routine-tip"><CalendarCheck size={20}/><div><strong>Uma revisão por semana</strong><p>Reservem dez minutos para revisar contas, compromissos e o que realmente importa.</p></div></div><div className="routine-tip"><Users size={20}/><div><strong>Quem fez, fica registrado</strong><p>Ambos veem os registros; cada lançamento tem a identificação de quem pagou.</p></div></div><div className="routine-tip"><ShieldCheck size={20}/><div><strong>Separado das empresas</strong><p>O dinheiro da família não se mistura ao da corretora nem aos projetos empresariais.</p></div></div></section></div>}
     <footer className="footer"><span>WERK HOME © 2026 · Nossa vida, nosso legado</span><span><ShieldCheck size={14}/> Dados compartilhados apenas entre os acessos autorizados</span></footer>
    </main>
   </div>
   <nav className="mobile-nav" aria-label="Navegação para celular">{nav.map(item=><button type="button" key={item.id} onClick={()=>setTab(item.id)} className={tab===item.id?"active":""}><item.Icon size={21}/><small>{item.label==="Orçamento e metas"?"Metas":item.label==="Visão geral"?"Início":item.label==="Rotina da casa"?"Rotina":item.label==="Contas fixas"?"Fixas":"Registros"}</small></button>)}</nav>
   {modal&&<Dialog title={modal.kind==="entry"?(modal.record?"Editar lançamento":"Novo lançamento"):modal.kind==="budget"?"Orçamento de "+modal.category:modal.kind==="goal"?(modal.record?"Editar meta":"Nova meta familiar"):(modal.record?"Editar tarefa":"Nova tarefa")} subtitle={modal.kind==="entry"?"O lançamento ficará disponível para os dois acessos.":null} onClose={closeModal}>
     {modal.kind==="entry"&&<TransactionForm entry={modal.record} members={members} profile={profile} onSubmit={saveRecord} busy={busy}/>}
     {modal.kind==="budget"&&<BudgetForm month={month} category={modal.category} existing={modal.record} onSubmit={saveRecord} busy={busy}/>}
     {modal.kind==="goal"&&<GoalForm goal={modal.record} onSubmit={saveRecord} busy={busy}/>}
     {modal.kind==="task"&&<TaskForm task={modal.record} members={members} onSubmit={saveRecord} busy={busy}/>}
   </Dialog>}
 </div>;
}
export default function App(){
 const [session,setSession]=useState(undefined);
 const [profile,setProfile]=useState(undefined);
 const [members,setMembers]=useState([]);
 const [month,setMonth]=useState(dateMonth);
 const [entries,setEntries]=useState([]);
 const [budgets,setBudgets]=useState([]);
 const [goals,setGoals]=useState([]);
 const [tasks,setTasks]=useState([]);
 const [fixedBills,setFixedBills]=useState([]);
 const [loading,setLoading]=useState(false);
 const [issue,setIssue]=useState("");
 useEffect(()=>{
  if(!familyStore)return;
  let mounted=true;
  familyStore.auth.getSession().then(({data})=>{if(mounted)setSession(data.session||null);}).catch(()=>{if(mounted)setSession(null);});
  const {data:{subscription}}=familyStore.auth.onAuthStateChange((_event,next)=>{if(mounted)setSession(next||null);});
  return ()=>{mounted=false;subscription.unsubscribe();};
 },[]);
 useEffect(()=>{
  if(!session?.user){setProfile(session===undefined?undefined:null);return;}
  let active=true;
  setProfile(undefined);
  familyStore.from("family_members").select("user_id,family_id,display_name,role,active")
    .eq("user_id",session.user.id).eq("active",true).maybeSingle()
    .then(({data,error})=>{if(active)setProfile(error?null:data||null);});
  return ()=>{active=false;};
 },[session?.user?.id,session===undefined]);
 const refresh=useCallback(async()=>{
  if(!profile?.family_id||!familyStore)return;
  setLoading(true);setIssue("");
  const from=month+"-01",to=monthAfter(month)+"-01";
  const [people,records,budgetRows,goalRows,taskRows,fixedRows]=await Promise.all([
   familyStore.from("family_members").select("user_id,display_name,role").eq("family_id",profile.family_id).eq("active",true),
   familyStore.from("transactions").select("*").eq("family_id",profile.family_id).gte("occurred_on",from).lt("occurred_on",to).order("occurred_on",{ascending:false}).limit(1000),
   familyStore.from("monthly_budgets").select("*").eq("family_id",profile.family_id).eq("month",from),
   familyStore.from("family_goals").select("*").eq("family_id",profile.family_id).order("created_at",{ascending:false}).limit(100),
   familyStore.from("family_tasks").select("*").eq("family_id",profile.family_id).order("created_at",{ascending:false}).limit(300),
   familyStore.from("fixed_bills").select("*").eq("family_id",profile.family_id).order("due_day",{ascending:true}).limit(300),
  ]);
  const errors=[people,records,budgetRows,goalRows,taskRows,fixedRows].filter(r=>r.error);
  if(errors.length){setIssue("Não foi possível carregar todos os dados. Confira sua conexão e atualize.");}
  else{setMembers(people.data||[]);setEntries(records.data||[]);setBudgets(budgetRows.data||[]);setGoals(goalRows.data||[]);setTasks(taskRows.data||[]);setFixedBills(fixedRows.data||[]);}
  setLoading(false);
 },[profile?.family_id,month]);
 useEffect(()=>{if(profile?.family_id)refresh();},[profile?.family_id,refresh]);
 async function logout(){if(familyStore)await familyStore.auth.signOut();setSession(null);}
 const view=authView(configured,session,profile);
 if(view==="preview")return <Dashboard preview profile={{display_name:"Família"}} members={[]} entries={[]} budgets={[]} goals={[]} tasks={[]} fixedBills={[]} month={month} setMonth={setMonth} refresh={async()=>{}}/>;
 if(view==="loading")return <div className="boot-screen"><div className="spinner"/><Logo/><p>Preparando nossa casa...</p></div>;
 if(view==="login")return <Login/>;
 if(view==="pending")return <PendingAccess email={session.user.email} logout={logout}/>;
 return <>{issue&&<div className="global-error" role="alert">{issue}<button onClick={refresh}><RefreshCw size={16}/> Tentar novamente</button></div>}
  <Dashboard profile={profile} members={members} entries={entries} budgets={budgets} goals={goals} tasks={tasks} fixedBills={fixedBills} month={month} setMonth={setMonth} refresh={refresh} loading={loading} logout={logout}/></>;
}

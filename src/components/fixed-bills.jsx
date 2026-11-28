import {useMemo,useState} from "react";
import {CalendarCheck,Check,Edit3,Info,Plus,X,RefreshCw} from "lucide-react";
import {familyStore} from "../lib/firebase.js";
import {brl,dateBR,digitsToCents,expenseCategories,monthLabel} from "../lib/family.js";
import {fixedBillDueDate,fixedBillTransactionId,fixedBillMonthSummary} from "../lib/fixed-bills.js";

function FixedBillEditor({bill,members,onClose,onSaved,preview}){
 const [title,setTitle]=useState(bill?.title||"");
 const [category,setCategory]=useState(bill?.category||"Moradia");
 const [amount,setAmount]=useState(Number(bill?.amount_cents||0));
 const [day,setDay]=useState(Number(bill?.due_day||10));
 const [responsible,setResponsible]=useState(bill?.responsible_id||"");
 const [active,setActive]=useState(bill?.active??true);
 const [notes,setNotes]=useState(bill?.notes||"");
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 async function submit(event){
  event.preventDefault();
  if(preview)return setError("Prévia visual: ativaremos os registros depois de configurar o Firebase privado.");
  if(title.trim().length<2||amount<1||day<1||day>31||!Number.isInteger(day))return setError("Confira o valor e o dia de vencimento.");
  setBusy(true);setError("");
  const data={title:title.trim(),category,amount_cents:amount,due_day:day,
   responsible_id:responsible||null,active,notes:notes.trim()||null};
  try{
    const request=bill?familyStore.from("fixed_bills").update(data).eq("id",bill.id):familyStore.from("fixed_bills").insert(data);
    const {error:saveError}=await request;
    if(saveError)throw saveError;
    await onSaved();
    onClose();
  }catch{setError("Não foi possível salvar a conta fixa. Verifique sua conexão e permissões.");}
  finally{setBusy(false);}
 }
 return <div className="modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget&&!busy)onClose();}} role="presentation">
  <section className="modal" role="dialog" aria-modal="true" aria-label={bill?"Editar conta fixa":"Cadastrar conta fixa"}>
   <header className="modal-head"><div><span className="eyebrow">WERK HOME / CONTAS FIXAS</span><h2>{bill?"Editar conta fixa":"Nova conta fixa"}</h2><p>Um cadastro, vários meses de acompanhamento.</p></div><button type="button" className="icon-button" disabled={busy} onClick={onClose} aria-label="Fechar"><X size={20}/></button></header>
   <form className="form-body" onSubmit={submit}>
    <div className="form-grid">
     <label className="field full">Descrição<input required minLength={2} maxLength={120} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Ex.: Energia, internet, aluguel"/></label>
     <label className="field">Valor mensal previsto<input required inputMode="numeric" type="text" autoComplete="off" placeholder="R$ 0,00" value={amount?brl(amount):""} onChange={e=>setAmount(digitsToCents(e.target.value))}/></label>
     <label className="field">Dia do vencimento<input type="number" min="1" max="31" step="1" required value={day} onChange={e=>setDay(Number(e.target.value))}/></label>
     <label className="field">Categoria<select value={category} onChange={e=>setCategory(e.target.value)}>{expenseCategories.map(x=><option value={x.name} key={x.name}>{x.name}</option>)}</select></label>
     <label className="field">Quem acompanha?<select value={responsible} onChange={e=>setResponsible(e.target.value)}><option value="">Os dois</option>{members.map(m=><option value={m.user_id} key={m.user_id}>{m.display_name}</option>)}</select></label>
     <label className="field full field-check"><input type="checkbox" checked={active} onChange={e=>setActive(e.target.checked)}/><span>Conta ativa nos próximos meses</span></label>
     <label className="field full">Observações (opcional)<textarea rows={2} maxLength={800} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Contrato, referência, valor aproximado..."/></label>
    </div>
    <p className="fixed-tip"><Info size={15}/> Desativar uma conta não apaga os lançamentos anteriores. O valor registrado é uma estimativa e pode ser corrigido no lançamento de cada mês.</p>
    {error&&<p role="alert" className="form-error">{error}</p>}
    <div className="form-foot"><p>Os dois acessos podem visualizar e atualizar as contas.</p><button className="button primary" disabled={busy||preview||amount<1||title.trim().length<2||day<1||day>31} type="submit"><Check size={16}/>{busy?"Salvando...":"Salvar conta fixa"}</button></div>
   </form>
  </section>
 </div>;
}

export default function FixedBills({bills,entries,members,profile,month,refresh,preview=false}){
 const [editing,setEditing]=useState(undefined);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState("");
 const summary=useMemo(()=>fixedBillMonthSummary(bills,entries,month),[bills,entries,month]);
 const people=useMemo(()=>new Map(members.map(m=>[m.user_id,m.display_name])),[members]);
 const openEditor=bill=>{if(preview){setNotice("O cadastro ficará disponível quando conectarmos o Firebase privado.");return;}setEditing(bill||null);};
 async function register(bill){
  if(preview)return;
  if(!window.confirm("Lançar "+bill.title+" como despesa pendente em "+monthLabel(month)+"?"))return;
  setBusy(true);setNotice("");
  try{
   const {data,error}=await familyStore.registerFixedBillMonth(bill.id,month);
   if(error)throw error;
   await refresh();
   setNotice(data?.created?"Conta lançada como despesa pendente.":"Essa conta já foi lançada no mês selecionado.");
  }catch{setNotice("Não foi possível lançar. Confira sua conexão e tente novamente.");}
  finally{setBusy(false);}
 }
 async function markPaid(entry){
  if(preview)return;
  if(!window.confirm("Confirmar o pagamento desta conta fixa?"))return;
  setBusy(true);setNotice("");
  try{
   const {error}=await familyStore.from("transactions").update({is_settled:true,paid_by:profile.user_id}).eq("id",entry.id).eq("family_id",profile.family_id);
   if(error)throw error;
   await refresh();
   setNotice("Pagamento confirmado nos lançamentos familiares.");
  }catch{setNotice("Não foi possível confirmar o pagamento. Confira sua conexão.");}
  finally{setBusy(false);}
 }
 return <section className="surface fixed-surface">
  <div className="section-heading"><div><span className="eyebrow">DESPESAS RECORRENTES</span><h2>Contas fixas da família</h2></div><button className="button primary" onClick={()=>openEditor(null)}><Plus size={16}/> Nova conta fixa</button></div>
  <div className="fixed-summary">
   <div><span>Previsão mensal</span><strong>{brl(summary.projected)}</strong></div>
   <div><span>Já lançadas no mês</span><strong>{brl(summary.alreadyRegistered)}</strong></div>
   <div><span>Sem lançamento</span><strong>{summary.toRegister}</strong></div>
  </div>
  <p className="fixed-tip"><Info size={16}/> A previsão não é despesa paga. Clique em <strong>Lançar mês</strong> para registrar a conta como pendente. O sistema impede lançamento duplicado da mesma conta e mês.</p>
  {notice&&<div className="notice" role="status"><Info size={17}/>{notice}<button type="button" className="icon-button" onClick={()=>setNotice("")} aria-label="Fechar aviso"><X size={15}/></button></div>}
  {bills.length?<div className="fixed-list">{[...bills].sort((a,b)=>Number(a.due_day)-Number(b.due_day)).map(bill=>{
    const occurrence=entries.find(e=>e.id===fixedBillTransactionId(bill.id,month));
    const due=fixedBillDueDate(month,bill.due_day);
    return <article className={"fixed-row"+(!bill.active?" inactive":"")} key={bill.id}>
      <div className="fixed-when"><CalendarCheck size={18}/><strong>{String(bill.due_day).padStart(2,"0")}</strong><small>dia</small></div>
      <div className="fixed-info"><strong>{bill.title}</strong><small>{bill.category} · {dateBR(due)} · {bill.responsible_id?people.get(bill.responsible_id)||"Responsável": "Ambos"}</small><span className={"fixed-status "+(!bill.active?"muted":occurrence?.is_settled?"settled":occurrence?"pending":"scheduled")}>{!bill.active?"Inativa":occurrence?.is_settled?"Paga":occurrence?"A pagar":"Não lançada"}</span></div>
      <div className="fixed-actions"><strong>{brl(bill.amount_cents)}</strong><div className="fixed-buttons">
        {bill.active&&!occurrence&&<button className="button primary small" type="button" disabled={preview||busy} onClick={()=>register(bill)}><RefreshCw size={13}/> Lançar mês</button>}
        {occurrence&&!occurrence.is_settled&&<button className="button secondary small" type="button" disabled={preview||busy} onClick={()=>markPaid(occurrence)}>Marcar pago</button>}
        <button className="button secondary small" type="button" onClick={()=>openEditor(bill)}><Edit3 size={13}/> Editar</button>
      </div></div>
    </article>;
  })}</div>:<div className="empty-state"><CalendarCheck size={28}/><strong>Suas contas fixas vão aparecer aqui</strong><p>Cadastrem água, energia, internet, financiamento e outras despesas que se repetem.</p><button className="button primary" type="button" onClick={()=>openEditor(null)}><Plus size={16}/> Cadastrar primeira conta</button></div>}
  {editing!==undefined&&<FixedBillEditor key={editing?.id||"novo"} bill={editing} members={members} onClose={()=>setEditing(undefined)} onSaved={refresh} preview={preview}/>}
 </section>;
}

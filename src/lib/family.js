export const expenseCategories=[
  {name:"Moradia",color:"#66897a"},
  {name:"Mercado",color:"#d4a15f"},
  {name:"Transporte",color:"#7799b7"},
  {name:"Saúde",color:"#aa8cb4"},
  {name:"Joaquim",color:"#d28c86"},
  {name:"Lazer",color:"#b99e72"},
  {name:"Educação",color:"#7b9a8a"},
  {name:"Parcelas",color:"#b97875"},
  {name:"Casa",color:"#7d94b0"},
  {name:"Outros",color:"#a1a7a5"}
];
export const incomeCategories=["Salário","Comissão","Rendimento","Reembolso","Outras receitas"];
export const taskCategories=["Casa","Família","Joaquim","Saúde","Veículos","Documentos","Outros"];
export function brl(cents){return new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(Number(cents||0)/100);}
export function monthKey(date){return date.slice(0,7);}
export function monthAfter(month){
  const [y,m]=month.split("-").map(Number);
  return new Date(Date.UTC(y,m,1)).toISOString().slice(0,7);
}
export function monthBefore(month){
  const [y,m]=month.split("-").map(Number);
  return new Date(Date.UTC(y,m-2,1)).toISOString().slice(0,7);
}
export function localToday(){
  return new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Cuiaba",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
}
export function monthLabel(month){
  const [year,number]=month.split("-").map(Number);
  const date=new Date(Date.UTC(year,number-1,15));
  return new Intl.DateTimeFormat("pt-BR",{month:"long",year:"numeric",timeZone:"UTC"}).format(date);
}
export function dateBR(date){
  if(!date)return "Sem data";
  const [y,m,d]=date.slice(0,10).split("-");
  return d+"/"+m+"/"+y;
}
export function digitsToCents(value){
  const digits=String(value||"").replace(/\D/g,"").slice(0,12);
  return digits?Number(digits):0;
}
export function centsInput(cents){return cents?brl(cents):"";}
export function aggregate(transactions){
  const settled=transactions.filter(t=>t.is_settled);
  const income=settled.filter(t=>t.kind==="income").reduce((n,t)=>n+Number(t.amount_cents),0);
  const expenses=settled.filter(t=>t.kind==="expense").reduce((n,t)=>n+Number(t.amount_cents),0);
  const pending=transactions.filter(t=>t.kind==="expense"&&!t.is_settled).reduce((n,t)=>n+Number(t.amount_cents),0);
  return {income,expenses,pending,balance:income-expenses};
}
export function byCategory(transactions){
  const amounts=new Map(expenseCategories.map(x=>[x.name,0]));
  for(const t of transactions)if(t.kind==="expense"&&t.is_settled)amounts.set(t.category,(amounts.get(t.category)||0)+Number(t.amount_cents));
  return expenseCategories.map(x=>({...x,amount:amounts.get(x.name)||0})).filter(x=>x.amount>0).sort((a,b)=>b.amount-a.amount);
}

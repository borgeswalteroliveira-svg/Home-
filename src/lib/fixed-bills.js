/** Controle de contas recorrentes, com datas em MT e valores em centavos. */
export function fixedBillDueDate(month, dueDay) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || !Number.isInteger(Number(dueDay)) || dueDay < 1 || dueDay > 31) {
    throw new Error("Mês ou vencimento inválido.");
  }
  const [year,number]=month.split("-").map(Number);
  const lastDay=new Date(Date.UTC(year,number,0)).getUTCDate();
  return `${month}-${String(Math.min(lastDay,dueDay)).padStart(2,"0")}`;
}
export function fixedBillTransactionId(billId,month){
  if(!/^[a-zA-Z0-9_-]{1,128}$/.test(billId) || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw Error("Conta fixa inválida.");
  return `fixa_${billId}_${month.replace("-","")}`;
}
export function fixedBillMonthSummary(bills,entries,month){
  const monthly=entries.filter(x=>x.fixed_bill_month===month);
  const byBill=new Map(monthly.map(x=>[x.fixed_bill_id,x]));
  const active=bills.filter(x=>x.active);
  const projected=active.reduce((n,x)=>n+Number(x.amount_cents||0),0);
  const alreadyRegistered=active.reduce((n,x)=>n+Number(byBill.get(x.id)?.amount_cents||0),0);
  const paid=active.reduce((n,x)=>n+(byBill.get(x.id)?.is_settled?Number(byBill.get(x.id)?.amount_cents||0):0),0);
  return {projected,alreadyRegistered,paid,toRegister:active.filter(x=>!byBill.has(x.id)).length};
}

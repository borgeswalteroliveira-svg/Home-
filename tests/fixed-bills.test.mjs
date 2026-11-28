import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fixedBillDueDate,fixedBillTransactionId,fixedBillMonthSummary} from "../src/lib/fixed-bills.js";

test("contas com dia 31 respeitam fevereiro, ano bissexto e meses curtos",()=>{
 assert.equal(fixedBillDueDate("2026-02",31),"2026-02-28");
 assert.equal(fixedBillDueDate("2028-02",31),"2028-02-29");
 assert.equal(fixedBillDueDate("2026-04",31),"2026-04-30");
 assert.equal(fixedBillDueDate("2026-12",31),"2026-12-31");
 assert.throws(()=>fixedBillDueDate("2026-13",10));
 assert.throws(()=>fixedBillDueDate("2026-03",0));
 assert.throws(()=>fixedBillDueDate("2026-03",32));
});

test("mesma conta gera exatamente o mesmo identificador para a competência",()=>{
 const a=fixedBillTransactionId("contaFixa123","2026-11");
 assert.equal(a,fixedBillTransactionId("contaFixa123","2026-11"));
 assert.notEqual(a,fixedBillTransactionId("contaFixa123","2026-12"));
 assert.notEqual(a,fixedBillTransactionId("outraConta123","2026-11"));
 assert.throws(()=>fixedBillTransactionId("conta/indevida","2026-11"));
});

test("previsão não é pagamento e não se mistura ao saldo ou ao total efetivo",()=>{
 const bills=[
  {id:"agua",active:true,amount_cents:8500},
  {id:"energia",active:true,amount_cents:25000},
  {id:"antiga",active:false,amount_cents:100000}
 ];
 assert.deepEqual(fixedBillMonthSummary(bills,[],"2026-11"),{
  projected:33500,alreadyRegistered:0,paid:0,toRegister:2
 });
 const entries=[
  {id:fixedBillTransactionId("agua","2026-11"),amount_cents:9400,is_settled:false},
  {id:fixedBillTransactionId("energia","2026-11"),amount_cents:24000,is_settled:true}
 ];
 assert.deepEqual(fixedBillMonthSummary(bills,entries,"2026-11"),{
  projected:33500,alreadyRegistered:33400,paid:24000,toRegister:0
 });
 assert.equal(fixedBillMonthSummary(bills,entries,"2026-12").toRegister,2);
});

test("regras permitem contas fixas apenas a integrantes ativos e proíbem exclusão física",()=>{
 const rules=readFileSync(new URL("../firestore.rules",import.meta.url),"utf8");
 assert.match(rules,/function validFixedBill\(data\)/);
 assert.match(rules,/match \/families\/\{familyId\}\/fixed_bills\/\{id\}/);
 assert.match(rules,/allow delete: if false/);
 assert.match(rules,/function member\(\)/);
 const adapter=readFileSync(new URL("../src/lib/firebase.js",import.meta.url),"utf8");
 assert.match(adapter,/runTransaction\(db,async tx/);
 assert.match(adapter,/fixedBillTransactionId\(billId,month\)/);
});

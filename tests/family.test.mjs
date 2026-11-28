import {test} from "node:test";
import assert from "node:assert/strict";
import {aggregate,byCategory,monthAfter,monthBefore,digitsToCents} from "../src/lib/family.js";
test("consolidação não soma contas não pagas nem inventa saldo bancário",()=>{
 const entries=[
  {kind:"income",is_settled:true,amount_cents:500000,category:"Salário"},
  {kind:"expense",is_settled:true,amount_cents:130000,category:"Moradia"},
  {kind:"expense",is_settled:false,amount_cents:70000,category:"Mercado"}
 ];
 assert.deepEqual(aggregate(entries),{income:500000,expenses:130000,pending:70000,balance:370000});
 assert.deepEqual(byCategory(entries).map(x=>x.name),["Moradia"]);
});
test("valor digitado é convertido em centavos e meses atravessam ano",()=>{
 assert.equal(digitsToCents("R$ 1.234,56"),123456);
 assert.equal(digitsToCents(""),0);
 assert.equal(monthAfter("2026-12"),"2027-01");
 assert.equal(monthBefore("2027-01"),"2026-12");
});

import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {filterRows,budgetDocumentId} from "../src/lib/query-utils.js";

test("consulta local mantém filtros e ordenação de competências sem inventar lançamentos",()=>{
 const rows=[
  {id:"a",occurred_on:"2026-11-02",kind:"expense",family_id:"home"},
  {id:"b",occurred_on:"2026-12-15",kind:"expense",family_id:"home"},
  {id:"c",occurred_on:"2026-11-28",kind:"income",family_id:"home"}
 ];
 const data=filterRows(rows,[{field:"occurred_on",op:"gte",value:"2026-11-01"},{field:"occurred_on",op:"lt",value:"2026-12-01"}],{field:"occurred_on",ascending:false},100);
 assert.deepEqual(data.map(x=>x.id),["c","a"]);
});
test("orçamento mensal possui identificador estável para impedir duplicação",()=>{
 assert.equal(budgetDocumentId("2026-11-01","Mercado"),"2026-11-01__Mercado");
 assert.equal(budgetDocumentId("2026-11-01","Saúde"),"2026-11-01__Sa%C3%BAde");
 assert.throws(()=>budgetDocumentId("2026-11-16","Mercado"));
});
test("regras Firestore negam acesso sem vinculação e impedem auto-convite",()=>{
 const rules=readFileSync(new URL("../firestore.rules",import.meta.url),"utf8");
 assert.match(rules,/exists\(memberPath\(request\.auth\.uid\)\)/);
 assert.match(rules,/match \/families\/\{familyId\}\/members\/\{uid\}/);
 assert.match(rules,/allow create, update, delete: if false;/);
 assert.match(rules,/match \/\{document=\*\*\}/);
 assert.match(rules,/allow read, write: if false;/);
});

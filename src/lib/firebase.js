/** Adaptador Firebase Auth + Firestore para a interface WERK HOME.
 * No cliente, apenas configuração pública. Todas as autorizações estão em firestore.rules.
 */
import {initializeApp} from "firebase/app";
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,signOut as firebaseSignOut} from "firebase/auth";
import {getFirestore,collection,doc,getDocs,getDoc,addDoc,updateDoc,runTransaction} from "firebase/firestore";
import {filterRows,budgetDocumentId} from "./query-utils.js";
import {fixedBillDueDate,fixedBillTransactionId} from "./fixed-bills.js";

const options={
 apiKey:import.meta.env.VITE_FIREBASE_API_KEY,
 authDomain:import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
 projectId:import.meta.env.VITE_FIREBASE_PROJECT_ID,
 appId:import.meta.env.VITE_FIREBASE_APP_ID,
};
export const configured=Object.values(options).every(Boolean);
const app=configured?initializeApp(options):null;
const auth=app?getAuth(app):null;
const db=app?getFirestore(app):null;
const familyId="home";
const familyCollection=name=>collection(db,"families",familyId,name==="family_members"?"members":name);
const recordRef=(name,id)=>doc(db,"families",familyId,name==="family_members"?"members":name,id);
const userSession=user=>user?{user:{id:user.uid,email:user.email}}:null;
const names=new Set(["family_members","transactions","monthly_budgets","family_goals","family_tasks","fixed_bills"]);

class TableRequest{
 constructor(table){if(!names.has(table))throw Error("Coleção indisponível.");this.table=table;this.filters=[];this.ordering=null;this.maximum=2000;this.single=false;this.operation="read";this.payload=null;}
 select(){return this;}
 eq(field,value){this.filters.push({field,op:"eq",value});return this;}
 gte(field,value){this.filters.push({field,op:"gte",value});return this;}
 lt(field,value){this.filters.push({field,op:"lt",value});return this;}
 order(field,{ascending=true}={}){this.ordering={field,ascending};return this;}
 limit(value){this.maximum=Math.min(2000,Math.max(1,Number(value)||1));return this;}
 maybeSingle(){this.single=true;return this;}
 insert(payload){this.operation="insert";this.payload=payload;return this;}
 update(payload){this.operation="update";this.payload=payload;return this;}
 upsert(payload){this.operation="upsert";this.payload=payload;return this;}
 then(resolve,reject){return this.execute().then(resolve,reject);}
 async execute(){
  try{
   if(!auth?.currentUser)throw Error("Acesso não autenticado.");
   const uid=auth.currentUser.uid;
   if(this.operation==="read"){
    const snapshot=await getDocs(familyCollection(this.table));
    const rows=snapshot.docs.map(s=>({
      ...s.data(),id:s.id,
      ...(this.table==="family_members"?{user_id:s.id,family_id:familyId}:{})
    }));
    const found=filterRows(rows,this.filters,this.ordering,this.maximum);
    return {data:this.single?(found[0]||null):found,error:null};
   }
   if(this.table==="family_members")throw Error("Cadastro familiar apenas pelo administrador.");
   const now=new Date().toISOString();
   if(this.operation==="insert"){
     const payload={...this.payload,family_id:familyId,created_by:uid,created_at:now,updated_at:now};
     if(this.table==="family_tasks")payload.done=false;
     await addDoc(familyCollection(this.table),payload);
     return {data:null,error:null};
   }
   if(this.operation==="upsert"){
     if(this.table!=="monthly_budgets")throw Error("Atualização múltipla indisponível.");
     const {month,category,limit_cents}=this.payload;
     const ref=recordRef(this.table,budgetDocumentId(month,category));
     await runTransaction(db,async tx=>{
       const existing=await tx.get(ref);
       if(existing.exists())tx.update(ref,{limit_cents,updated_at:now});
       else tx.set(ref,{month,category,limit_cents,family_id:familyId,created_by:uid,created_at:now,updated_at:now});
     });
     return {data:null,error:null};
   }
   if(this.operation==="update"){
     const id=this.filters.find(f=>f.field==="id"&&f.op==="eq")?.value;
     if(typeof id!=="string"||!id)throw Error("Identificador ausente.");
     const ref=recordRef(this.table,id);
     const existing=await getDoc(ref);
     if(!existing.exists())throw Error("Registro não encontrado.");
     const row={...existing.data(),id:existing.id};
     if(!filterRows([row],this.filters).length)throw Error("Registro fora da família.");
     await updateDoc(ref,{...this.payload,updated_at:now});
     return {data:null,error:null};
   }
   throw Error("Operação inválida.");
  }catch(error){return {data:null,error};}
 }
}
export const familyStore=app?{
 auth:{
  getSession:async()=>{
   await auth.authStateReady();
   return {data:{session:userSession(auth.currentUser)}};
  },
  onAuthStateChange:callback=>{
   const unsubscribe=onAuthStateChanged(auth,user=>callback("AUTH_STATE",userSession(user)));
   return {data:{subscription:{unsubscribe}}};
  },
  signInWithPassword:async({email,password})=>{
   try{await signInWithEmailAndPassword(auth,email,password);return {error:null};}
   catch(error){return {error};}
  },
  signOut:()=>firebaseSignOut(auth),
 },
 from:table=>new TableRequest(table),
 /** Cria uma ocorrência mensal pendente, de maneira idempotente entre celulares. */
 async registerFixedBillMonth(billId,month){
  try{
   if(!auth?.currentUser)throw Error("Acesso não autenticado.");
   const billRef=recordRef("fixed_bills",billId);
   const txRef=recordRef("transactions",fixedBillTransactionId(billId,month));
   const now=new Date().toISOString();
   const result=await runTransaction(db,async tx=>{
     const billDoc=await tx.get(billRef);
     if(!billDoc.exists())throw Error("Conta fixa não encontrada.");
     const bill=billDoc.data();
     if(!bill.active||bill.family_id!==familyId)throw Error("Esta conta fixa está inativa.");
     const existing=await tx.get(txRef);
     if(existing.exists())return {created:false};
     const due=fixedBillDueDate(month,bill.due_day);
     tx.set(txRef,{
       family_id:familyId,kind:"expense",title:bill.title,category:bill.category,
       amount_cents:bill.amount_cents,occurred_on:due,due_on:due,
       is_settled:false,paid_by:null,notes:bill.notes??null,
       created_by:auth.currentUser.uid,created_at:now,updated_at:now
     });
     return {created:true};
   });
   return {data:result,error:null};
  }catch(error){return {data:null,error};}
 }
}:null;

import {test} from "node:test";
import assert from "node:assert/strict";
import {authView} from "../src/lib/auth-view.js";

test("primeira visita: quando Auth confirma ausência de sessão, mostra login sem depender do perfil",()=>{
 assert.equal(authView(true,undefined,undefined),"loading");
 assert.equal(authView(true,null,undefined),"login");
 assert.equal(authView(true,null,null),"login");
});
test("sessão ativa sem membro aprovado não revela dados familiares",()=>{
 const session={user:{id:"uid-teste"}};
 assert.equal(authView(true,session,undefined),"loading");
 assert.equal(authView(true,session,null),"pending");
 assert.equal(authView(true,session,{user_id:"uid-teste",family_id:"home"}),"dashboard");
});
test("ambiente sem configuração Firebase fica em prévia de leitura",()=>{
 assert.equal(authView(false,undefined,undefined),"preview");
});

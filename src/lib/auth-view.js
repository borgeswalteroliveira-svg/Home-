/** Decide a tela a mostrar durante a autenticação.
 * Uma sessão sem usuário deve mostrar o login sem esperar um perfil.
 */
export function authView(configured, session, profile) {
 if(!configured)return "preview";
 if(session===undefined)return "loading";
 if(!session)return "login";
 if(profile===undefined)return "loading";
 if(!profile)return "pending";
 return "dashboard";
}

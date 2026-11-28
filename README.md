# WERK HOME

**Nossa vida, nosso legado.** Painel familiar para **dois acessos individuais** que compartilham informações financeiras, orçamento, metas e tarefas.

> O repositório começou público. Antes do uso com dados reais, altere a visibilidade do GitHub para **Private**. Nunca publique extratos, e-mails, senhas, tokens, comprovantes nem variáveis de ambiente.

## Entregue na versão inicial

- Dashboard com receitas recebidas, despesas pagas, contas pendentes e resultado do mês. O resultado **não** é saldo bancário.
- Lançamentos em reais (centavos no banco), receitas e despesas, data de competência, vencimento, situação e responsável.
- Orçamento por categoria e mês, com comparativo entre previsto e gasto.
- Metas familiares com progresso informado manualmente.
- Rotina compartilhada com tarefas, prazos e responsáveis.
- Layout responsivo para celular, tablet e notebook; logo e identidade WERK HOME.
- Login individual via link de e-mail; RLS garante acesso somente a usuários vinculados à família.
- Prévia visual segura quando ainda não existem variáveis de ambiente: nenhum lançamento é salvo nessa condição.

## Arquitetura

- **GitHub**: código; não armazena dados da família.
- **Vercel**: site; variável pública com URL e chave anon/publishable do projeto Supabase.
- **Supabase separado**: autenticação, registros e políticas de segurança (RLS).
- Não integrar com PMD Jobs ou WERK CONTROL sem aprovação específica.

## Desenvolvimento

Requer Node.js 22+.

~~~bash
npm install
cp .env.example .env.local
npm run dev
npm test
npm run build
~~~

Variáveis Vite:
- **VITE_SUPABASE_URL**: URL do projeto WERK HOME, não PMD Jobs.
- **VITE_SUPABASE_ANON_KEY**: chave pública publishable/anon; nunca usar service_role ou secret.
- Não colar valores reais no GitHub.

## Ativação do uso conjunto (pendente)

1. Confirmar em qual **organização Supabase** criar um **projeto exclusivo WERK HOME**, observando qualquer custo informado pelo provedor.
2. Criar o projeto Supabase na região desejada, sem compartilhar dados com PMD Jobs.
3. Executar o script **supabase/schema.sql** apenas nesse projeto. Verificar todas as tabelas com RLS e nenhum dado acessível a usuário não aprovado.
4. Criar uma família: insert into public.families(name) values ('Nossa família') returning id;
5. Criar/convidar **dois usuários** por e-mail em **Authentication > Users**. Não disponibilizar cadastro público. Depois de cada usuário existir em Auth, inserir na tabela family_members com o family_id retornado, user_id correspondente ao e-mail certo, display_name e role (owner/member). **Não colocar e-mails no código.**
6. Configurar URL do site e redirect de login no Auth, com e-mail OTP habilitado.
7. Cadastrar na Vercel VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY como variáveis de ambiente para preview/produção; atualizar a publicação.
8. Testar com os dois acessos: criar e visualizar um lançamento; terceiros não conseguem ler nem gravar registros.
9. Ativar backups e testar restauração antes do uso financeiro recorrente.

**Importante:** só há um grupo familiar no MVP; novos usuários não se registram sozinhos. A tabela family_members limita o máximo a dois acessos.

## Regras de gestão

- Registro não pago **não** conta como saída confirmada.
- Gastos empresariais e gastos pessoais são bases distintas.
- Indicadores dependem de lançamentos; nunca gerar dados fictícios.
- Cada despesa identifica competência, categoria, pagador ou status de pendência e data.
- Ninguém fora dos dois acessos autorizados recebe permissão de leitura ou escrita.
- Progresso de metas é declaratório, não um valor depositado confirmado.

## Próximos incrementos

- Anulação auditável de lançamentos, com motivo.
- Backup automático e restauração verificada.
- Upload privado de comprovantes, após revisão de segurança do Supabase Storage.
- Compromissos de calendário e alertas, após definir consentimento/notificações.

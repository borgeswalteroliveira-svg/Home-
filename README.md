# WERK HOME

**Nossa vida, nosso legado.** Aplicativo familiar independente, desenhado para dois acessos individuais e dados financeiros compartilhados. Este repositório contém apenas **código**, não credenciais nem dados particulares.

## Estado atual
- **Site de prévia:** https://werk-home.vercel.app — somente layout, sem dados nem gravações enquanto o Firebase não estiver configurado.
- **GitHub:** altere este repositório para **Private**. Repositório privado **não** impede acesso ao aplicativo publicado.
- **Firebase:** integração preparada em código, mas um projeto Firebase próprio ainda precisa ser criado/conectado, ter Auth, Firestore e regras implantadas.
- **PMD Jobs / WERK-AGRO:** absolutamente separados; o WERK HOME não compartilha os bancos desses projetos.

## Módulos
- Visão geral: entradas confirmadas, despesas pagas, contas pendentes e resultado **registrado**, não saldo bancário.
- Lançamentos em centavos: despesas, receitas, data, categoria, pagador e vencimento.
- Orçamentos por mês e categoria; metas de economia declaradas manualmente.
- **Contas Fixas:** cadastrar despesas recorrentes, valor previsto, dia de vencimento, categoria e responsável; ativar/desativar; lançar cada competência como conta a pagar e confirmar pagamento. Lançamento mensal idempotente, inclusive em dois celulares.
- Tarefas familiares com responsáveis e prazos.
- Interface responsiva para celulares, tablet e notebook.

## Arquitetura

React + Vite + Firebase Authentication (e-mail/senha) + Cloud Firestore + regras rigorosas + Vercel.

O código **não possui criação de contas**. Uma conta autenticada **não** recebe acesso automaticamente: a inclusão na família exige documento administrativo em `families/home/members/{uid}`. O aplicativo não consegue escrever ou alterar documentos de integrantes. As regras liberam leitura/escrita da base financeira apenas quando o UID autenticado constar como integrante ativo. O projeto familiar tem **no máximo duas contas autorizadas por procedimento administrativo**.

## Como ativar — sem compartilhar senhas no chat nem no GitHub

1. Crie um **novo projeto Firebase**, exclusivamente para WERK HOME. Selecione o plano Spark quando oferecido e confira os limites/custos no próprio Console. Não reutilize PMD Jobs ou WERK-AGRO.
2. Em **Build > Authentication > Sign-in method**, ative **Email/Password**. Em **Users**, crie somente os dois usuários autorizados. Cada um deve definir/receber suas próprias credenciais por canal privado. O projeto não deve permitir acesso financeiro a qualquer outro usuário.
3. Em **Build > Firestore Database**, crie o banco (modo produção, regras inicialmente fechadas, região apropriada). Aplique o conteúdo do arquivo `firestore.rules` pela aba Rules e clique Publish **antes de criar lançamentos reais**. A implantação também pode usar o Firebase CLI com `firebase.json` após autenticação da conta.
4. Em Firestore, crie o documento `families/home` (pode ter o campo `name: "Família"`). Na subcoleção **`families/home/members`**, crie exatamente dois documentos cujo **ID é o UID real** de cada usuário no Firebase Authentication. Campos de cada um: `display_name` (texto), `role` (`owner` ou `member`), `active` (booleano `true`). Nunca use e-mail como ID ou copie um UID inventado.
5. No projeto Firebase, registre um **Web app** e obtenha a configuração pública. Na Vercel, projeto `werk-home`, configure as quatro variáveis `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` para produção e prévia. Essas variáveis são configurações públicas; **nunca** adicione private key, service account, senhas ou tokens ao frontend.
6. No Firebase Authentication, adicione `werk-home.vercel.app` aos **domínios autorizados** quando aplicável. Publique uma nova versão na Vercel após configurar o ambiente. O site deixará o modo de prévia e exigirá login.
7. **Teste obrigatório:** primeiro integrante entra, registra despesa de teste, segundo integrante entra no outro celular e a vê; segunda pessoa edita, primeira confirma. Confirme bloqueio completo de usuário não autorizado (regras Firestore e login). Teste também valores centavos, limites de orçamento, marcação como pago e restrição a registros de outro grupo.
8. Antes do uso contínuo, configurar backup/exportação e testar recuperação. A versão inicial **não permite exclusões físicas** de lançamentos pelo navegador.

### Variáveis públicas (desenvolvimento)
Copie `.env.example` para `.env.local`, preenchendo **somente** as quatro variáveis públicas citadas. Nunca versionar `.env.local`.

```bash
npm install
npm test
npm run build
npm run dev
```

## Segurança
- A aplicação publica o **frontend**, não a base de dados.
- `firestore.rules` proíbe criação/edição de integrantes pelo navegador; apenas administrador no Console/SDK pode vincular pessoas.
- As operações financeiras exigem vínculo ativo, dados válidos e preservação do autor original.
- O projeto só tem uma família operacional (`home`), não há registro público, nem modo demo com gravação.
- Não integramos dados empresariais ao controle familiar.
- O conjunto de testes automatizados não substitui testes de regras no **Firebase Emulator** nem autenticação real com as duas contas. Esses testes end-to-end são **pendentes** até existir um projeto Firebase conectado.

## Regras das contas fixas

- A previsão não entra no saldo; somente a ocorrência do mês entra como despesa pendente, e apenas o pagamento confirmado entra como despesa paga.
- Dia 29, 30 ou 31 em mês curto usa o último dia válido, sem deslocar a conta para o mês seguinte.
- A ocorrência de uma conta em um mês tem ID determinístico no Firestore e é criada em transação atômica, para impedir duplicação por cliques ou celulares simultâneos.
- Alterar ou desativar o cadastro não remove o histórico financeiro já registrado.
- A coleção `fixed_bills` tem as mesmas restrições de família ativa e auditoria de autoria previstas em `firestore.rules`.
- Testes em `tests/fixed-bills.test.mjs`; testes reais com dois usuários e Firestore Emulator continuam pendentes até o projeto Firebase ser conectado.

## Próximos passos
Depois de validar o acesso dos dois: exclusão lógica auditável, rotinas de backup, comprovantes em armazenamento privado, calendário e alertas conforme necessidade.

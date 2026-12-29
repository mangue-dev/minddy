---
{
  "id": "accounts",
  "locale": "pt-BR",
  "title": "Contas",
  "shareHighlights": [
    {
      "text": "Contas",
      "tone": "lavender",
      "icon": "user"
    }
  ],
  "summary": "Crie sua conta do minddy, proteja-a com a autenticação de dois fatores, recupere o acesso, altere suas preferências e veja o que a exclusão da conta implica.",
  "topic": "Primeiros passos",
  "type": "guide",
  "audiences": [
    "member"
  ],
  "workflows": [
    "S02",
    "A02",
    "S03",
    "A01",
    "A09"
  ],
  "visibility": "public",
  "status": "published",
  "revision": 37,
  "sourceRevision": 35,
  "owner": "@mangue-dev",
  "updatedAt": "2026-12-26",
  "compatibility": {
    "version": "0.60.2 (release review)",
    "editions": [
      "Cloud",
      "self-hosted"
    ],
    "profiles": [
      "web",
      "mobile",
      "desktop",
      "components/home/home-newcomer.tsx",
      "lib/onboarding.ts"
    ],
    "evidence": [
      "app/(auth)/signup/page.tsx",
      "components/auth/auth-entry.tsx",
      "components/auth/auth-chrome.tsx",
      "components/auth/server-badge.tsx",
      "lib/auth-entry.ts",
      "app/api/auth/lookup/route.ts",
      "components/first-run/first-run-gate.tsx",
      "components/first-run/profile-setup-screen.tsx",
      "components/first-run/onboarding-screen.tsx",
      "lib/first-run.ts",
      "lib/acquisition-survey.ts",
      "lib/password-policy.ts",
      "app/(auth)/login/page.tsx",
      "app/auth/confirm/page.tsx",
      "components/settings/account-security-section.tsx",
      "app/api/account/mfa/route.ts",
      "app/api/account/mfa/recovery-codes/route.ts",
      "app/api/account/mfa/recover/route.ts",
      "lib/server/mfa.ts",
      "app/(auth)/reset-password/page.tsx",
      "docs/self-hosting-auth.md",
      "content/knowledge/settings-and-data.md",
      "components/settings/account-profile-section.tsx",
      "components/settings/account-preferences-section.tsx",
      "app/api/me/avatar/route.ts",
      "lib/server/avatar-seeds.ts",
      "components/settings/account-analytics-section.tsx",
      "components/settings/account-data-section.tsx",
      "app/api/account/deletion-preview/route.ts",
      "app/api/account/route.ts",
      "lib/server/apple-sign-in.ts",
      "supabase/migrations/20270109200046_list_auth_sessions.sql",
      "supabase/migrations/20270109200047_revoke_auth_session.sql",
      "lib/theme-presets.ts",
      "components/theme-account-sync.tsx",
      "app/theme-presets.css",
      "components/settings/account-settings-page.tsx",
      "components/settings/account-desktop-section.tsx",
      "components/settings/account-issues-section.tsx",
      "components/settings/account-hidden-projects-section.tsx",
      "lib/settings-sections.ts",
      "components/app-sidebar.tsx",
      "components/mobile-account.tsx",
      "lib/keyboard/shortcuts.ts",
      "desktop/src/local-installer.ts",
      "desktop/src/local-account.ts",
      "lib/week-start.ts",
      "components/settings/account-numo-section.tsx",
      "lib/use-onboarding.ts",
      "lib/onboarding.ts",
      "components/settings/account-mobile-section.tsx",
      "lib/feature-tutorials.ts",
      "components/tutorials/feature-tutorial.tsx",
      "lib/use-ai-availability.ts",
      "lib/runtime-config.ts"
    ]
  },
  "review": {
    "revision": 37,
    "fact": "agent:claude-code (MIN-1282: after a reset, minddy offers to disconnect the computers, connected apps and API keys that keep their access, and a row of the Sessions group does the same; checked against components/auth/reset-password-form.tsx, components/settings/account-access-row.tsx, lib/server/account-access.ts and their tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1333: the message-send shortcut is no longer a setting and its passage is gone; checked against components/settings/account-preferences-section.tsx; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1354: Home offers the first steps after the tour is skipped; checked against components/home/home-newcomer.tsx; covered by tests; no figure affected; agent review, not human acceptance); agent:claude-code (MIN-1251: Smart Assign is no longer a feature of its own; the passages that named it say Smart Fill or automatic assignment, checked against components/tutorials/registry.tsx and messages/pt-BR.json); agent:claude-code (relative date filters: translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1105 translation of the English revision; facts as reviewed in en); agent:claude-code (MIN-1102 accent palettes now also recolor the accent-tinted highlights, and no lavender remains under another accent: `--brand` follows `--primary`, checked against app/tokens.css, app/theme-presets.css and lib/theme-presets.test.ts; not walked through in a browser per palette; no figure shows an accent palette, existing figures kept); agent:claude-code (MIN-1093 the acquisition answer is also kept with the account whatever the cookie choice, checked against components/first-run/profile-setup-screen.tsx, lib/acquisition-survey.ts and its tests; not exercised in a signed-in browser session; no figure shows the question, existing figures kept); agent:claude-code (MIN-1077 the theme, palettes and transparency now follow the account when an open app or tab comes back to the foreground, checked against components/theme-account-sync.tsx, lib/account-appearance-sync.ts, lib/use-account-theme.ts and their tests: the session is refreshed at most once a minute on return, and a change made on another device is applied unless this device has its own appearance write in flight; not exercised on a device; no figure affected, existing figures kept); agent:claude-code (MIN-1056 acquisition question on the first-run profile page, checked against components/first-run/profile-setup-screen.tsx, lib/acquisition-survey.ts and its tests: shown once, only on minddy.app, www.minddy.app and preview.minddy.app, answer sent as PostHog person properties after analytics consent; label checked against messages/pt-BR.json; not exercised in a signed-in browser session; no figure shows the question, existing figures kept); agent:claude-code (MIN-1034 feature tutorials: the Tutorials card of Preferences and its Show again button, checked against components/settings/account-preferences-section.tsx, components/tutorials/feature-tutorial.tsx, lib/feature-tutorials.ts and messages/*.json; the tutorials and the button were exercised in a browser on a local candidate against the preview database; no figure shows the card, existing figures kept); agent:claude-code (MIN-1020: Add to password manager next to the enrollment QR code, shown on Apple and Android devices; checked against components/settings/account-security-section.tsx, lib/mfa.ts and messages/*.json; not walked through on a device; no figure recaptured, the figure shows the card before enrollment); agent:claude-code (MIN-973: Self-host minddy in the iOS app and the Mobile app card of Preferences; checked against components/auth/auth-chrome.tsx and components/settings/account-mobile-section.tsx; no figure affected); agent:claude-code (Aligned quoted UI labels with the MIN-885 copy audit, checked against messages/*.json; not checked in the running app; rest of the article unchanged since the previous review; no figure recaptured); agent:claude-code (0.30.0 release review, MIN-794: its evidence changes in the v0.20.0..0.30.0 delta were documented by the pull requests that made them; the article was updated by pull requests in that delta; not re-audited line by line; 4 screenshot(s) recaptured on 2026-11-04 from a local candidate against the preview demo account and inspected; no browser walkthrough of the procedures); agent:claude-code (MIN-954 settings split: account settings paths moved from the former AI & Numo tab to the Numo, AI and MCP tabs, checked against components/settings/account-settings-page.tsx, components/settings/account-numo-section.tsx and messages/*.json; no browser walkthrough; existing figures kept, not recaptured); agent:claude-code (MIN-907 single sign-in and sign-up screen, first-run profile page and phone getting-started tour: checked against components/auth/auth-entry.tsx, components/auth/auth-chrome.tsx, lib/auth-entry.ts, app/api/auth/lookup/route.ts, components/first-run/first-run-gate.tsx, components/first-run/profile-setup-screen.tsx, components/first-run/onboarding-screen.tsx, lib/first-run.ts and messages/*.json; no browser walkthrough; existing figures do not show these screens and were kept); agent:claude-code (MIN-907 tour follow-up: skip confirmation, final screen with confetti, Home after the tour and the issue step completed on creation, checked against components/first-run/onboarding-screen.tsx, lib/use-onboarding.ts and messages/*.json; no browser walkthrough; existing figures do not show the tour and were kept); agent:claude-code (MIN-907 four-step tour: the cycles step left the getting-started steps (lib/onboarding.ts ONBOARDING_STEPS, components/sidebar-onboarding.tsx); the phone tour's Back and Skip row, Back from the first step returning to the profile page, and the skip confirmation checked against components/first-run/onboarding-screen.tsx and messages/*.json; no browser walkthrough; existing figures do not show the tour and were kept); agent:claude-code (MIN-964 tour on every platform: the full-screen getting-started steps now also run on a computer, their actions open dialogs, the issue step offers the CSV import to a project owner on a computer, and the sidebar checklist is gone; checked against components/first-run/first-run-gate.tsx, components/first-run/onboarding-screen.tsx, components/app-sidebar.tsx and messages/*.json; no browser walkthrough; existing figures do not show the tour and were kept); agent:claude-code (MIN-673: summary lengthened for the page description from facts stated in the article sections; body unchanged; no screenshot in scope); agent:claude-code (0.40.0 release review, MIN-970: source audit against the v0.30.1..0.40.0 delta: commit subjects and targeted commit bodies, quoted labels checked against messages/en.json; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.0 release review, MIN-1061: source audit against the v0.40.0..0.45.0 delta: commit subjects and bodies, and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.45.1 release review, MIN-1074: source audit against the v0.45.0..0.45.1 delta: commit subjects and bodies, catalog changes (three new messages, no existing label changed) and the documentation changes made by the pull requests in that delta; no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (0.50.0 release review, MIN-1096: source audit against the v0.45.1..0.50.0 delta: commit subjects and bodies, the documentation changes made by the pull requests in that delta, and every catalog label changed since v0.45.1 checked against the labels the manual quotes (none stale); no correction needed; translations not reread; no screenshot recaptured; no browser walkthrough of the procedures); agent:claude-code (MIN-851: the Discover Numo step is left out for an account without AI, checked against lib/onboarding.ts and lib/use-onboarding.ts; not checked in the running app; no figure recaptured); agent:claude-code (MIN-849: an instance other than minddy Cloud names its server on the address and password steps of the sign-in screen, checked against components/auth/server-badge.tsx, components/auth/auth-entry.tsx, lib/runtime-config.ts and messages/*.json; not walked through in a browser; no figure shows a self-hosted sign-in screen, existing figures kept); agent:claude-code (MIN-1164: two-factor authentication is not offered on the desktop app's local instance, and an earlier enrollment of its managed account is turned off at the app's next sign-in; checked against components/settings/account-security-section.tsx, app/api/account/mfa/route.ts, lib/runtime-config.ts, desktop/src/local-account.ts and their tests; not walked through on a local instance; no figure affected, existing figures kept; agent review, not human acceptance); agent:claude-code (MIN-1188: a project created from the getting-started tour opens the issue creation dialog on it, except when a CSV file was chosen for import, checked against components/first-run/onboarding-screen.tsx, components/create-project-wizard.tsx, lib/onboarding.ts and lib/project-created.ts; not walked through in a browser; no figure shows the tour, existing figures kept; agent review, not human acceptance); agent:claude-code (0.60.0 release review, MIN-1242: source audit against the v0.50.0..0.60.0 delta: commit subjects, and the documentation changes made by the pull requests in that delta, which touched this article; every bold label the manual quotes checked by script against the catalog messages changed or removed since v0.50.0 (none stale); no correction needed; translations not reread; screenshots neither recaptured nor inspected again; no browser walkthrough of the procedures)",
    "language": "agent:claude-code (pt-BR MIN-1282 passages written with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1333 removal edit; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1354 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1251 passages written from the English source with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR relative date filter passage, translated from the English revision in the locale's register and glossary, with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1105 passages translated from en with catalog UI labels from messages/pt-BR.json; self-reviewed key by key; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1102 accent palette sentence, translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1093 sentence on keeping the acquisition answer with the account, translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1077 sentence on applying the appearance on return to the foreground, translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1056 sentence on the acquisition question, translated from the English revision with the catalog label, the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1034 feature tutorials sentence, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1020 Add to password manager sentence, with the catalog UI label, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-973 iOS app sentence, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR changed passages with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-954 settings paths with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-907 account-access section rewritten for the single sign-in and sign-up screen and the first-run screens, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-907 tour follow-up tour passage with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-907 four-step tour passage with Back and Skip, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-964 changed passages on the tour on every platform, with catalog UI labels, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-673 summary translated from the English revision with the locale glossary and register; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-851 sentence with catalog UI labels; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-849 sentence translated from the English revision with the catalog UI label, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1164 two-factor passage for the local instance translated from the English revision, in the locale's register and glossary; self-reviewed; agent review, not human acceptance); agent:claude-code (pt-BR MIN-1188 sentence on the issue dialog opening after the tour's project, with catalog UI labels, in the locale's register and glossary; self-written; agent review, not human acceptance)",
    "date": "2026-12-26"
  },
  "related": [
    "choose-an-instance",
    "projects",
    "authentication-and-email",
    "applications",
    "automation-settings",
    "transfer-between-instances"
  ],
  "aliases": [
    "account-access",
    "account-security",
    "account-recovery",
    "profile-and-preferences",
    "settings-and-data",
    "privacy-and-account-deletion"
  ],
  "tags": [
    "Criar uma conta e entrar",
    "Proteger a conta com dois fatores",
    "Recuperar o acesso à conta",
    "Alterar perfil e preferências",
    "Controlar análises e excluir a conta"
  ],
  "figures": [
    {
      "id": "account-security-workflow",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/account-security-workflow.webp",
      "alt": "Cartão de autenticação de dois fatores com botão de ativação.",
      "caption": "Comece aqui, depois verifique o autenticador e guarde os códigos de recuperação em local protegido.",
      "revision": 37,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        225
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "profile-and-preferences-workflow",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/profile-and-preferences-workflow.webp",
      "alt": "Cabeçalho do perfil com o avatar e seu selo de edição, o nome e o email somente leitura.",
      "caption": "Selecione o avatar para gerar ou enviar um, ou o nome para alterá-lo; o endereço de email continua somente leitura.",
      "revision": 37,
      "reviewed": true,
      "capturedAt": "2026-11-04",
      "viewport": [
        816,
        256
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "profile-and-preferences-preferences-workflow",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/profile-and-preferences-preferences-workflow.webp",
      "alt": "Seletor de idioma, cartões de tema Claro, Escuro e Sistema, seletores de paleta dos modos claro e escuro e o interruptor de transparência.",
      "caption": "O idioma da conta e o do site público são configurados separadamente.",
      "revision": 37,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        627
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    },
    {
      "id": "privacy-and-account-deletion-workflow",
      "kind": "screenshot",
      "src": "/documentation/pt-BR/privacy-and-account-deletion-workflow.webp",
      "alt": "Prévia de exclusão com projetos próprios, tickets e membros que perderão acesso.",
      "caption": "Leia a prévia e exporte os dados que deseja manter antes de abrir a confirmação.",
      "revision": 37,
      "reviewed": true,
      "capturedAt": "2026-12-18",
      "viewport": [
        948,
        249
      ],
      "theme": "light",
      "padding": 24,
      "deviceScaleFactor": 2
    }
  ],
  "requiredFigures": [
    "account-security-workflow",
    "profile-and-preferences-workflow",
    "profile-and-preferences-preferences-workflow",
    "privacy-and-account-deletion-workflow"
  ]
}
---

Sua conta pertence à instância em que você se cadastra. Você pode gerenciar acesso, recuperação, autenticação de dois fatores e preferências pessoais. Antes de excluí-la, exporte os dados que precisa conservar e confira as consequências para os projetos que possui.

## Criar uma conta e entrar {#account-access}

Abra a tela de entrada da instância que pretende usar. **Entre ou crie sua conta** é uma única tela para as duas coisas, em `/login` e em `/signup`. O Cloud e outra instância auto-hospedada têm contas separadas. Os serviços de login disponíveis e a possibilidade de cadastro dependem da configuração de autenticação da instância. Uma instância local instalada pelo aplicativo desktop não tem cadastro: o aplicativo cria a sua conta e faz o seu login. Consulte [Instâncias locais](/pt-br/documentacao/install-locally#install-locally).

A tela começa pelo seu endereço de email e **Continuar**. Abaixo de **ou**, ela lista os serviços de login que a instância oferece, nesta ordem: Apple, Google e GitHub. No aplicativo desktop e no [app para iOS](/pt-br/documentacao/applications#ios-app), **Auto-hospedar o minddy** vem em seguida. Em uma instância que não seja o minddy Cloud, esta etapa e as da senha também indicam o servidor, por exemplo **Conectado a minddy.example.com**. Depois de **Continuar**, o minddy verifica o que corresponde ao endereço e mostra uma destas etapas. **Alterar**, ao lado do endereço, volta para ele.

- **Digite sua senha**: o endereço tem uma conta com senha. Digite-a e escolha **Entrar**. **Esqueceu sua senha?** inicia a [recuperação da senha](#account-recovery).
- **Escolha uma senha**: o endereço ainda não tem conta. Informe pelo menos oito caracteres com uma letra minúscula (a–z), uma maiúscula (A–Z) e um dígito; os requisitos são verificados enquanto você digita. Escolha **Criar minha conta**. Esta etapa não pede nome, imagem nem confirmação da senha.
- **Esta conta não tem senha**: a conta foi criada com um serviço de login. Continue com o mesmo serviço ou escolha **Definir senha**, que abre a recuperação da senha para esse endereço.
- **Os cadastros estão fechados aqui**: a instância de pré-visualização do minddy não cria contas. O botão dela leva ao cadastro no minddy.app.

Quando a confirmação de email for necessária, **Verifique sua caixa de entrada** aparece depois da criação da conta. Abra a mensagem enviada pela instância. Siga o link e acione o botão de confirmação na página. Abrir o link não é suficiente: isso não confirma a conta nem consome o token de email. Depois, volte à aplicação desejada e entre. Verificações de endereço demais em pouco tempo são recusadas por um tempo: aguarde antes de tentar de novo.

Depois do primeiro login, uma conta nova abre em **Como devemos chamar você?** antes do aplicativo. Escolha **Enviar imagem** ou **Novo avatar de Lorelei** para a sua imagem e informe seu nome de usuário; o nome fornecido por um serviço de login já vem preenchido. Escolha **Continuar**. Esta página aparece uma única vez, em todas as plataformas; contas criadas antes dela nunca a veem. Você pode alterar os dois depois no seu [perfil](#profile-and-preferences). No minddy Cloud, a página também pergunta **Como você conheceu o minddy? (opcional)**; escolha uma resposta ou deixe em branco. Instâncias auto-hospedadas nunca fazem essa pergunta. Sua resposta fica guardada com sua conta; ela só chega à medição de uso do minddy se você aceitar os cookies de análise.

Uma conta nova percorre em seguida os primeiros passos, no celular como no computador, um por página, com pontos de progresso: **Criar ou entrar em um projeto**, **Adicionar o primeiro ticket**, **Convidar alguém**, **Conhecer o Numo** e **Conectar um agente de código**. O botão de cada etapa abre sobre a página a mesma caixa de diálogo do aplicativo: criação de projeto ou de ticket, a gestão de membros do projeto, o Numo ou a conexão do agente. Se você cria um projeto pelos primeiros passos, a caixa de diálogo de criação de ticket abre na hora nesse projeto, a menos que você tenha escolhido um arquivo CSV para importar; feche-a para continuar em **Adicionar o primeiro ticket**. Quando há convites esperando por você, a primeira etapa lista cada projeto com seu próprio botão **Entrar em** seguido do nome do projeto, e **Criar projeto** vem em segundo lugar. No computador, a etapa do ticket também oferece **Importar tickets** ao proprietário de um projeto. A etapa do ticket fica concluída assim que você mesmo cria um ticket, ainda que o Smart Fill esteja preenchendo; os tickets que já existem em um projeto em que você entrou não contam. **Convidar alguém** abre os membros do projeto que você criou ou em que entrou: a etapa fica concluída quando você envia um convite ou copia o link de convite, ou quando escolhe **Ninguém por enquanto**. Quem é leitor em todos os projetos de que participa pula as etapas do ticket, do convite e do agente, que exigem o papel de membro. Uma conta sem [IA](/docs/ai-settings-and-usage#without-ai) pula **Conhecer o Numo**. Abaixo dos botões da etapa, **Voltar** mostra de novo a etapa anterior; na primeira etapa, volta para **Como devemos chamar você?**, onde **Continuar** traz você de volta às etapas. **Pular** passa para a etapa seguinte. **Pular introdução** pede uma confirmação antes, porque esta introdução não volta; a **Página inicial** continua sugerindo seus [primeiros passos](/docs/navigation#home). Confirme com **Pular introdução**. Depois da última etapa, **Está tudo pronto.** aparece com uma breve animação de confete, e **Continuar** abre o projeto em que você entrou ou que criou durante o percurso, ou o seu projeto mais recente; sem projeto, leva à página inicial. Pular o percurso leva ao mesmo lugar. Uma conta que já tinha concluído as etapas anteriores não recebe a nova etapa **Convidar alguém**.

Uma conta recém-autenticada pode criar seu próprio projeto ou aceitar um convite. Saber a URL de um projeto não concede participação nele.


### Sair e verificar mensagens que não chegaram {#session-and-mail}

Abra o menu da conta, escolha sair e confirme. No aplicativo desktop, fechar uma aba ou janela não é o mesmo que sair da conta. Use o menu da conta quando quiser encerrar a sessão.

Uma sessão fica conectada enquanto você usa o minddy, por até um ano, e termina após 30 dias sem uso. Quando ela termina, ou é encerrada em outro dispositivo, o minddy volta à tela de entrada com uma mensagem informando que sua sessão expirou. Entre novamente para continuar de onde parou.

O grupo **Sessões** da aba **Segurança** das configurações da conta lista os navegadores e apps de desktop conectados à sua conta, marca o dispositivo que você está usando e mostra quando cada um dos outros esteve ativo pela última vez. Para encerrar todas as outras sessões, por exemplo em um notebook perdido ou um computador compartilhado, escolha **Sair de todos** na linha **Sair dos outros dispositivos** e confirme: todos os outros navegadores e apps de desktop conectados à sua conta voltam para a tela de entrada. Para encerrar só uma sessão, escolha **Sair** na linha dela e confirme; só esse dispositivo volta para a tela de entrada. Nos dois casos, o dispositivo que você está usando continua conectado. Os computadores que você adicionou, seus aplicativos conectados e as chaves de API dos projetos que são seus não dependem de uma sessão e mantêm o acesso. A linha **Computadores, aplicativos e chaves de API** mostra quantos estão conectados; escolha **Desconectar tudo** e confirme para cortar todos de uma vez. Para cortar só um, remova-o onde você o gerencia: **Código** → **Computadores**, **MCP** → **Aplicativos conectados** ou as integrações do projeto.

Se a mensagem não chegar, confira o endereço, a pasta de spam e a identidade da instância. O operador de uma instância auto-hospedada precisa ter configurado um envio de e-mail funcional para o Auth; os e-mails opcionais de notificação da aplicação e a confirmação do Auth são funções distintas. Uma página de confirmação expirada permite voltar à entrada para solicitar um novo link. Não encaminhe links de confirmação ou recuperação como evidência para diagnóstico: eles autorizam acesso à conta.


## Proteger a conta com dois fatores {#account-security}

Abra a seção Segurança nas configurações da conta e ative a autenticação de dois fatores. Esse segundo fator também é exigido ao entrar pelo Google, pelo GitHub ou pela Apple; a autenticação do provedor não o substitui.

A instância que o aplicativo de desktop instala no seu computador não a oferece: o aplicativo faz o login por você ali, e a administração não pede nenhum segundo fator. Se você a ativou em uma versão anterior, o aplicativo a desativa no próximo login.

1. Escaneie o código QR com um aplicativo autenticador TOTP ou digite manualmente a chave de configuração exibida. Nunca inclua o código QR nem a chave em uma captura de tela. Em um celular, tablet ou Mac, **Adicionar ao gerenciador de senhas** adiciona o código ao app Senhas ou a um aplicativo autenticador desse dispositivo, sem escanear.
2. Digite o código atual de seis dígitos e confirme. Se ele tiver expirado, tente o próximo código; depois de muitas tentativas, aguarde antes de tentar novamente.
3. Guarde os códigos de recuperação em um local protegido que possa acessar sem o telefone. Cada código funciona uma única vez, e a lista é exibida apenas uma vez. Confirme que a salvou antes de concluir.

A ativação atualiza a sessão atual e tenta encerrar as outras sessões. Se for solicitado um novo login depois que o código tiver sido aceito, entre novamente e siga as orientações exibidas.

![Cartão de autenticação de dois fatores com botão de ativação.](/documentation/pt-BR/account-security-workflow.webp)

### Recuperação e mudanças {#recovery}

Durante o login, se estiver sem o telefone, use um dos códigos de recuperação que guardou. Usar um código desativa a autenticação de dois fatores e invalida todos os códigos restantes. Depois de entrar, configure o autenticador novamente e guarde os novos códigos de recuperação. Essa operação não garante que o suporte humano possa recuperar a conta.

Substituir os códigos de recuperação invalida a lista anterior. Tanto a substituição quanto a desativação voluntária exigem as verificações de autenticação recente do servidor. Leia a confirmação: ao desativar a função, o fator adicional deixa de ser exigido, inclusive ao entrar pelo Google, pelo GitHub ou pela Apple.


## Recuperar o acesso à conta {#account-recovery}

Na tela de entrada da instância correta, use a recuperação de senha e informe o e-mail associado à sua conta. Abra a mensagem de redefinição, siga o link e confirme a ação. Informe a nova senha na tela de redefinição e envie. Depois, verifique se consegue entrar na mesma instância.

A nova senha encerra a sessão em todos os outros navegadores e apps de desktop. Os computadores adicionados em **Código** → **Computadores**, seus aplicativos conectados e as chaves de API dos projetos que são seus mantêm o acesso. Se houver algum, o minddy informa quantos e oferece desconectá-los. Escolha **Desconectar tudo** se outra pessoa pode ter usado sua conta: os runners saem da lista de computadores, os aplicativos conectados perdem o acesso e as integrações dos seus projetos são revogadas. Depois, você terá que adicionar, autorizar ou criar de novo o que ainda usa. **Manter conectados** não muda nada; você pode desconectá-los depois na aba **Segurança**, em **Sessões**.

Um link pode expirar ou deixar de ter uma sessão ativa. A tela de redefinição identifica essa situação e permite solicitar outro link. Comece por uma mensagem nova, em vez de tentar novamente um favorito antigo. Não envie o link, os cookies ou a senha ao suporte.


### MFA e acesso ainda não resolvido {#mfa-recovery}

Se a autenticação de dois fatores estiver habilitada, redefinir a senha não remove esse requisito. Use seu aplicativo autenticador. Você também pode usar um código de recuperação salvo ao habilitar a MFA; usá-lo desativa a MFA. Trate os códigos de recuperação como segredos e configure novamente a MFA nas configurações de segurança depois de recuperar o acesso.

Se não tiver nem o segundo fator nem um código de recuperação, contate o operador da instância pelo canal de suporte. Inclua o endereço da instância e a falha exibida, sem tokens de autenticação ou conteúdo privado do projeto. Se o e-mail de recuperação não chegar, peça ao operador que verifique as URLs de redirecionamento do Auth e a entrega SMTP. Não crie uma segunda conta supondo que ela herdará os projetos ou conexões da conta original.

## Alterar perfil e preferências {#profile-and-preferences}

Escolha **Configurações da conta** no menu da conta, no menu móvel ou na paleta de comandos, ou pressione Command+vírgula no macOS (Ctrl+vírgula no Windows/Linux): as configurações da conta abrem na aba **Preferências**. Para abrir diretamente a aba **Perfil**, escolha seu nome no topo do menu da conta; você também pode selecionar **Perfil** entre as abas das configurações. Ela mostra seu avatar, seu nome e seu email, seguidos das suas [estatísticas pessoais](/docs/personal-statistics). Selecione seu avatar e escolha **Novo avatar de Lorelei** ou **Enviar imagem**; a mudança vale assim que é concluída. Selecione seu nome para alterá-lo: no computador ele vira um campo que Enter ou sair do campo salvam e Esc cancela; no celular abre um painel com **Nome de usuário** e **Salvar**. O nome não pode ficar vazio. O email é somente leitura. Aguarde o resultado e confira o avatar em um comentário ou na lista de membros; ele acompanha a conta entre projetos e conversas. Se o arquivo for rejeitado, siga a mensagem de validação em vez de reenviar repetidamente.

A imagem original não pode exceder 10 MiB. O servidor verifica se consegue ler os bytes, aplica a orientação e recorta o centro para gerar um avatar WebP de 256 × 256.

![Cabeçalho do perfil com o avatar e seu selo de edição, o nome e o email somente leitura.](/documentation/pt-BR/profile-and-preferences-workflow.webp)

### Escolher o comportamento {#preferences}

Selecione o idioma e o tema nas preferências e confira outra página. O idioma da conta controla o produto autenticado; o site público possui seu próprio seletor. O tema fica salvo na conta entre dispositivos.

O tema escolhe o modo claro, escuro ou do sistema. **Paleta do modo claro** e **Paleta do modo escuro** definem cada uma as cores de um modo. As **cores de destaque** mantêm as superfícies do minddy e mudam o seu destaque, os botões, o anel de foco e os realces tingidos a partir dele, sem sobrar lavanda: minddy (lavanda), Preto no modo claro ou Branco no modo escuro, Azul, Verde, Laranja e Rosa; as **paletas completas** (Solarized, Catppuccin, Nord) mudam todas as superfícies; **Alto contraste** fica em Acessibilidade. A paleta do modo exibido se aplica na hora; a outra fica salva e aparece quando seu modo volta a ficar ativo, inclusive quando Sistema acompanha uma troca do sistema operacional. Alto contraste reforça o contraste de texto e bordas, contorna campos, menus, diálogos e abas, marca a página atual e o item selecionado, sempre mostra o foco do teclado e mantém os menus opacos. Desative **Transparência** para deixar menus, popovers e a paleta de comandos opacos, sem desfoque. As paletas e a transparência ficam salvas na conta; outro dispositivo as aplica, junto com o tema, no próximo carregamento de página ou quando volta ao primeiro plano. No aplicativo de desktop no macOS e no Windows 11, **Transparência do aplicativo de desktop** mostra sua área de trabalho, desfocada, atrás da barra lateral, das abas e das bordas da janela, enquanto o conteúdo continua opaco. Vale só para este dispositivo e entra em vigor na hora. A janela continua opaca com uma paleta de alto contraste ou quando o ajuste “Reduzir transparência” ou o alto contraste do sistema está ativo; o interruptor fica então desativado. Windows 10 e Linux mantêm uma janela opaca e não mostram o interruptor.

**Primeiro dia da semana** define o dia em que suas semanas começam. O calendário do seletor de data, os dias de uma rotina e sua ordem em Rotinas, as linhas da grade de atividade das suas estatísticas, Esta semana em um filtro de banco de dados e uma menção de data como `@quinta em 2 semanas` seguem essa escolha. **Conforme o idioma** mantém o costume do idioma da interface: domingo em inglês e português do Brasil, segunda-feira nos demais idiomas. Escolha segunda-feira, domingo ou sábado para defini-lo você mesmo. A escolha é salva na conta. Os [ciclos pessoais](/docs/personal-cycle) mantêm o próprio dia de início.

Os projetos que você ocultou ficam listados na aba própria **Projetos ocultos**, onde você pode mostrá-los de novo. **Preferências** também reúne o cartão **Aplicativo de desktop**: na web, ele leva ao download do aplicativo de desktop; no aplicativo de desktop, mostra o servidor conectado e a versão do aplicativo. No app para iOS, o cartão **Aplicativo para celular** ocupa o lugar dele, com os interruptores **Vibração** e **Recursos de IA**; veja [o app para iOS](/pt-br/documentacao/applications#ios-app-operation). As preferências de tickets também pertencem à conta e não alteram as de outros membros: a atribuição automática fica na aba **Tickets**, e o status dos tickets criados pelo Numo em **Numo** → **Status dos tickets criados pelo Numo**.

**Tutoriais** contém **Tutoriais dos recursos**. Um tutorial abre na primeira vez que você encontra um recurso como o Smart Fill, a atribuição automática, o plano de um ticket, o vínculo entre tickets e branches, convidar a sua equipe pelo botão **Compartilhar** ou mencionar alguém em um comentário: uma animação curta, o que o recurso faz e, quando há algo a fazer, um botão que faz isso. Cada tutorial abre uma vez por conta, em qualquer dispositivo. Selecione **Mostrar de novo** para que cada um abra mais uma vez.

![Seletor de idioma, cartões de tema Claro, Escuro e Sistema, seletores de paleta dos modos claro e escuro e o interruptor de transparência.](/documentation/pt-BR/profile-and-preferences-preferences-workflow.webp)

## Controlar análises e excluir a conta {#privacy-and-account-deletion}

Quando o serviço de análise está configurado, a aba **Privacidade e dados** das configurações da conta mostra um controle de consentimento e um link para a política de cookies. Desativá-lo altera imediatamente o consentimento de medição neste dispositivo e salva a escolha na conta. A escolha local já existente em outro dispositivo pode continuar valendo naquele dispositivo. Se nenhum serviço de análise estiver configurado, a seção não aparece.

Esse consentimento é separado dos dados necessários ao funcionamento da conta. Leia a política de privacidade da instância e confira os provedores externos que habilitou. No minddy self-hosted, a configuração e as políticas do operador determinam os destinos dos serviços; desativar a análise não remove integrações de IA ou Git.

![Prévia de exclusão com projetos próprios, tickets e membros que perderão acesso.](/documentation/pt-BR/privacy-and-account-deletion-workflow.webp)

### Conferir as consequências da exclusão {#deletion}

Antes de excluir a conta, exporte pela aba **Privacidade e dados** o que precisa conservar. Leia a prévia dos projetos que possui, membros afetados, tickets, comentários e assinatura ativa. As consequências para os projetos próprios afetam outras pessoas; resolva essas questões antes de confirmar.

Abra a confirmação de exclusão somente quando estiver pronto. Digite **Excluir minha conta** e, nas contas com senha, a senha. Contas sem senha exigem um login recente. Siga as orientações de uma recusa por autenticação não recente, em vez de repetir tentativas às cegas. Uma exclusão bem-sucedida encerra a sessão e retorna ao site público. Se a conta entra com a Apple, a exclusão também pede à Apple que revogue o acesso do minddy à sua Conta Apple. Essa operação não envia os dados para uma lixeira recuperável. Mantenha as exportações privadas e trate qualquer questão restante de assinatura ou provedor pelos controles correspondentes de cobrança e serviço.


## Configurar rotinas {#routines}

O trabalho automático do projeto é configurado em [Rotinas](/docs/scheduled-routines), onde o proprietário escolhe agenda, evento ou chegada em um banco. Os presets de automação da conta e seus interruptores de projeto foram removidos. Leia o [guia de transição](/docs/automation-settings) antes de ativar uma proposta arquivada.

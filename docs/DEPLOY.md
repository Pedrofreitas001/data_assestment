# Deploy: Supabase + Vercel + OpenRouter

**Precisa de VPS? Não.** O front é estático (CDN da Vercel), o banco/login é o Supabase e a IA roda numa Vercel Function (`/api/llm`) que chama o OpenRouter com a chave guardada só no servidor. Uma VPS só faria sentido para jobs longos (ex.: pipelines de ETL dos clientes rodando horas), que não fazem parte deste MVP.

> A chamada ao OpenRouter **tem** que passar pela função, não pelo navegador: se a chave ficar no front, qualquer pessoa copia do bundle e usa seus créditos.

## 1. Supabase (≈10 min)

1. Crie um projeto em supabase.com (região São Paulo).
2. **SQL Editor** → cole e rode `supabase/setup_completo.sql` (cria ou atualiza tudo; pode rodar de novo sempre que o app for atualizado).
   - Se o SQL Editor não mostrar erro mas o app continuar dizendo "banco de dados incompleto", rode em 3 partes menores, uma de cada vez, nesta ordem: `supabase/setup_parte_1_tabelas.sql`, `supabase/setup_parte_2_funcoes_rls.sql`, `supabase/setup_parte_3_atualizacoes.sql`. Isso ajuda a identificar em qual trecho algo travou.
3. **Authentication → URL Configuration**: *Site URL* = URL da Vercel (ex.: `https://moulis-maturidade.vercel.app`); em *Redirect URLs* adicione `https://SEU-DOMINIO/**` e `http://localhost:5173/**`.
4. **Authentication → Providers → Email**: deixe habilitado. Se não quiser cadastro aberto, desligue *Allow new users to sign up* depois de criar sua conta (convites continuam funcionando).
5. Crie sua conta (pelo `/login` do app → "Criar conta", ou *Authentication → Users → Add user*).
6. **SQL Editor**: rode `supabase/seed_admin.sql` trocando o e-mail pelo seu → você vira **admin**.
7. **Project Settings → API**: copie `Project URL`, `anon public` e `service_role`.

Recomendado: configure SMTP próprio (*Authentication → SMTP*) — o SMTP padrão do Supabase tem limite baixo de e-mails por hora, o que afeta convites.

## 2. OpenRouter

1. openrouter.ai → *Keys* → crie uma chave; defina um **limite de crédito** na chave.
2. Escolha o modelo (`OPENROUTER_MODEL`). Padrão: `anthropic/claude-sonnet-4.5` (bom em JSON estruturado e português). Mais barato: `openai/gpt-4o-mini` ou `google/gemini-2.5-flash` — dá para usar como `OPENROUTER_FALLBACK_MODEL`.

## 3. Vercel

1. *Add New → Project* → importe o repositório. Framework: **Vite** (detectado; `vercel.json` já configura build, rotas da SPA e as functions).
2. **Environment Variables** (Production e Preview):

| Variável | Valor |
|---|---|
| `VITE_SUPABASE_URL` | Project URL |
| `VITE_SUPABASE_ANON_KEY` | anon public |
| `SUPABASE_URL` | Project URL |
| `SUPABASE_ANON_KEY` | anon public |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role (**só servidor**) |
| `OPENROUTER_API_KEY` | sua chave |
| `OPENROUTER_MODEL` | ex.: `anthropic/claude-sonnet-4.5` |
| `APP_URL` | URL pública do app |

3. Deploy. Depois, volte ao passo 1.3 com a URL final.

> Plano: o Hobby da Vercel é só para uso não comercial. Para uma consultoria usar com clientes, o correto é o **Pro**. O Supabase Free serve para começar (pausa após 7 dias sem uso; o Pro evita isso e tem backups).

## 4. Primeiro uso

1. Entre como admin → **Clientes → Novo cliente**.
2. **Clientes → aba Usuários → Convidar**: papel *Cliente* + empresa. O cliente recebe o e-mail, entra e define a senha em **Conta**.
3. Consultores: papel *Consultor* (veem todos os clientes, não gerenciam usuários).

## Segurança já embutida

- **RLS** no Postgres: cliente só lê/escreve a própria organização; o papel e a empresa não podem ser alterados pelo próprio usuário (trigger).
- `/api/llm` exige sessão Supabase válida, tem limite de 30 req/min por usuário e **remove padrões de segredo** (tokens, JWT, `senha=`, chaves privadas) antes de enviar ao modelo.
- O glossário e o copiloto **bloqueiam** textos que parecem senhas/tokens.
- `SUPABASE_SERVICE_ROLE_KEY` só é usada em `/api/admin-invite`, que confere se quem chamou é admin.

## Checklist pós-deploy

- [ ] Login com senha e com link mágico funcionando
- [ ] Usuário cliente vê só a própria empresa
- [ ] "Preencher com IA" responde (se der 401: sessão; 503: falta `OPENROUTER_API_KEY`)
- [ ] Relatório imprime em PDF (Ctrl/Cmd + P → Salvar como PDF)

## Problemas com e-mail ("email rate limit exceeded" / e-mail não chega)

O SMTP padrão do Supabase tem limite muito baixo e, em projetos novos, só entrega para e-mails da equipe da organização no Supabase.

**Para entrar agora** (SQL Editor):
```sql
update auth.users set email_confirmed_at = now() where email = 'seu@email.com';
update public.profiles set role = 'admin' where email = 'seu@email.com';
```

**Para criar acessos sem e-mail:** em Clientes → Usuários, preencha "Senha provisória" e clique em "Criar acesso". O usuário já entra confirmado e troca a senha em "Conta".

**Solução definitiva:** configure um SMTP próprio em Authentication → Emails → SMTP Settings (ex.: Resend, Brevo ou Amazon SES) e ajuste Authentication → Rate Limits. Enquanto testa, dá para desligar "Confirm email" em Authentication → Sign In / Providers → Email.

## Erros como "Banco de dados desatualizado", "Sem permissão" ou botões que não salvam

- **Banco desatualizado / coluna ou tabela faltando:** rode `supabase/setup_completo.sql` inteiro no SQL Editor. É seguro rodar mais de uma vez.
- **Sem permissão:** sua conta precisa ser admin. No SQL Editor: `update public.profiles set role = 'admin' where email = 'seu@email.com';`

## Dados de apresentação (dois diagnósticos prontos, para mostrar o produto)

Para apresentar o app já preenchido — a uma sócia, investidor ou cliente em potencial — sem esperar um diagnóstico real:

1. `node --experimental-strip-types scripts/seed-showcase.ts` (ou `npx tsx scripts/seed-showcase.ts`) → gera `supabase/seed_showcase.sql`.
2. Cole o conteúdo desse arquivo no **SQL Editor** do Supabase de produção e rode. É seguro rodar mais de uma vez.
3. Cria duas empresas com diagnóstico **concluído**, nível, score e leitura executiva já prontos:
   - **Casa Aurora Utilidades** (varejo omnichannel) — nível 2 · Reativo
   - **Rota Sul Logística** (operador logístico) — nível 4 · Gerenciado
   - Cada empresa também traz uma conversa com o assistente e uma **Prioridade** salva a partir dela.
4. Dê à pessoa que vai apresentar um perfil **consultor** ou **admin** (Clientes → Usuários). Assim ela vê as duas empresas no seletor da barra lateral, sem precisar estar vinculada a nenhuma.

Os dados são fictícios (nomes e e-mails de exemplo). Para atualizar o conteúdo, edite `scripts/seed-showcase.ts` e rode de novo.

## Histórico do assistente e Prioridades

- Toda conversa com o assistente fica salva na empresa ativa (tabela `chat_threads`). Para revisitar, use o ícone de relógio no topo do painel do assistente.
- Em qualquer resposta, **Priorizar** (aparece ao passar o mouse) salva a pergunta e a resposta como prioridade da empresa (tabela `priorities`). As prioridades aparecem no Início e no relatório, com status Aberta → Em andamento → Concluída (clique no círculo) e o link **Revisitar conversa**.
- Mesma regra de acesso dos diagnósticos: a equipe Moulis vê todas as empresas; o cliente vê apenas a própria.
- Bancos já existentes: rode `supabase/setup_completo.sql` de novo (ou só `supabase/migrations/0004_chat_priorities.sql`).

## Questionário v3 (universal) e próximos passos

- O questionário passou a valer para qualquer setor: 26 perguntas de capacidade (todas com 4 níveis), áreas em **núcleo universal** (Comercial, Financeiro, Pessoas & RH, Operações, Compras, Cadastros) + **módulos por setor** (Estoque, Logística, E-commerce, Produção, Projetos & Horas), opção **"Não se aplica"** e exemplos por setor.
- Diagnósticos feitos na versão anterior são convertidos automaticamente ao abrir (escalas antigas mapeadas; perguntas retiradas descartadas). **Não é preciso rodar SQL** — tudo fica nos campos jsonb já existentes.
- Próximos passos: perfil da empresa + plano em 3 ondas, com como fazer, entregável, responsável, esforço, prazo e critério de pronto, ajustados ao contexto (quem cuida de dados, objetivo, sistemas e dores). Cada passo pode virar uma Prioridade.
- Para atualizar os dados de apresentação, rode de novo `supabase/seed_showcase.sql`.

## Priorização das áreas e Steward do diagnóstico

- **Antes de usar, rode no SQL Editor do Supabase** `supabase/migrations/0005_priorizacao_steward.sql` (ou `setup_completo.sql` inteiro de novo). Cria as tabelas `impact_maps` e `steward_reviews`. Sem isso, as duas telas mostram "Banco de dados incompleto".
- **Priorização** (menu próprio): mostra as áreas do diagnóstico mais recente num gráfico de bolhas **esforço × ganho**. Campos **em faixas** por área (receita, verba de marketing, frete, estoque, folha, pessoas e custo médio, gasto com sistemas…) estimam o **ganho anual em jogo**; o **esforço** vem da maturidade da área e da existência de patrocinador. Os quatro quadrantes têm o mesmo tamanho: Atacar já (muito ganho, menos esforço), Preparar (muito ganho, mais esforço), Ganho rápido e Depois.
  - No topo, a **recomendação** (qual área começar, ganho e esforço). Passar o mouse em uma bolha destaca a área; clicar abre os detalhes na lista. Áreas sem estimativa aparecem como chips para estimar.
  - **Ordem de ataque**: linhas compactas, arrastáveis pela alça ⠿ (mouse ou dedo) ou pelas setas. A ordem sugerida segue o ganho esperado; cada mudança mostra ▲/▼ contra a sugestão e pede uma justificativa. **Voltar à sugestão** desfaz.
  - **Editar valores** abre um painel com as áreas em abas: "Salvar e ir para a próxima" ou trocar de aba salva o que foi digitado.
  - Os valores são **ordem de grandeza**: ponto médio da faixa × uma parcela recuperável conservadora, mostrada em cada campo. Servem para comparar áreas, não como promessa de ganho.
  - Mesma regra de acesso dos diagnósticos: o cliente vê e edita a própria empresa; a equipe Moulis vê todas.
- **Steward** (menu próprio, **só equipe Moulis**): avalia se uma pessoa da empresa consegue conduzir o diagnóstico com as áreas — não se é especialista em dados. São 11 perguntas em 4 blocos (negócio, familiaridade com dados, trânsito entre as áreas, tempo e apoio), cada uma com "como checar" na conversa. A avaliação é feita em etapas (pessoa, os 4 blocos e resultado), com a nota ao vivo no rodapé e um radar do perfil. O resultado traz um perfil ("Em condições de conduzir", "Forte no negócio, precisa de apoio em dados"…), como apoiar a pessoa e a opção de marcar o steward escolhido. O cliente não vê estas avaliações nem pela API.
- Nova área **Marketing & Geração de Demanda** no diagnóstico (verba por canal, origem dos contatos, atribuição, base de contatos) e três KPIs na biblioteca: CAC, custo por contato e conversão de contato em venda. Sugerida para comércio, serviços, saúde, educação e indústria; pode ser marcada por qualquer empresa no contexto.

## Códigos de acesso (cadastro de equipes sem passar pelo Supabase)

- **Antes de usar, rode no SQL Editor do Supabase** `supabase/migrations/0006_codigos_acesso.sql` (ou `setup_completo.sql` inteiro de novo). Cria a tabela `access_codes`, as funções `claim_access_code`/`release_access_code` (só o servidor pode chamá-las) e **corrige uma falha de segurança** (abaixo).
- Na Vercel, a função `/api/join` usa `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` (as mesmas do convite por e-mail).
- **Admin → Códigos de acesso**: escolha a empresa, um nome de grupo (opcional), a validade (7/30/90 dias ou sem prazo) e o limite de pessoas (opcional). "Gerar código" mostra o código (ex.: `K7QM-2XPA`) com **Copiar mensagem pronta**, **Copiar link** e **Copiar código**. A lista mostra quantas pessoas já entraram e permite **Desativar/Reativar** — quem já entrou continua com acesso.
- Quem recebe abre o link (`…/?codigo=K7QM2XPA`) ou clica em **Tenho um código de acesso** na tela de entrada, informa nome, e-mail e cria a senha. A conta nasce **confirmada**, com papel `cliente` e vinculada à empresa do código — sem e-mail de confirmação, sem cadastro manual.
- Segurança: a empresa vem só do código (validado no servidor, uso reservado de forma atômica e devolvido se a criação falhar). Só a equipe Moulis vê e cria códigos.

### Falha corrigida: papel definido pelo próprio usuário

O gatilho antigo `handle_new_user` lia papel e empresa de `raw_user_meta_data`, que **qualquer pessoa controla** ao se cadastrar pela tela pública (chave anon). Na prática, alguém podia se cadastrar como `admin`. Agora o gatilho lê `raw_app_meta_data` (só o servidor grava) e o convite de admin grava papel e empresa por lá. Depois de rodar a 0006:

1. **Desligue o cadastro público**: Authentication → Sign In / Providers → **Allow new users to sign up** = desligado. Convites e códigos de acesso continuam funcionando (usam a service role).
2. **Confira quem é admin/consultor**: `select p.full_name, u.email, p.role, p.created_at from profiles p join auth.users u on u.id = p.id where p.role in ('admin','consultor') order by p.created_at;` — rebaixe quem não deveria estar lá (`update profiles set role = 'cliente' where id = '…';`).

## Tour guiado

- No topo do assistente há o botão azul **Tour guiado**. Ele apresenta a tela atual: destaca cada seção (o resto da tela escurece), explica em uma frase e segue com "Próximo". Sai pelo **X**, pela tecla Esc ou ao concluir.
- Os roteiros ficam em `src/lib/tourSteps.ts` (um por tela). Para apontar um novo elemento, use um seletor CSS ou marque o elemento com `data-tour="…"`. Passos cujo elemento não está na tela são pulados (no celular, por exemplo, o seletor de empresa fica no menu recolhido).

## Problemas de permissão (RLS)

Mensagem típica no app: **"Sem permissão para esta ação (tabela X)"** ou, no Supabase, `new row violates row-level security policy`.

1. Rode `supabase/diagnostico_rls.sql` no SQL Editor (só leitura). Ele lista, com as pendências primeiro, o que está ausente ou fora do padrão: RLS ligada, funções `is_staff/my_org…`, políticas, gatilho de perfil, usuários sem perfil, clientes sem empresa, permissões (GRANT) e **políticas antigas** que não são do app.
2. Políticas antigas (de versões anteriores do banco) podem bloquear o acesso ou causar `infinite recursion detected in policy`. O diagnóstico já mostra o comando `drop policy` de cada uma.
3. Usuário sem perfil ou sem empresa não vê nada: rode `setup_completo.sql` (cria os perfis que faltam) e vincule a empresa em Clientes → Usuários.
4. Nota técnica: a tabela `profiles` não tem política de INSERT de propósito (perfis nascem pelo gatilho do cadastro). O app altera perfis com UPDATE, nunca com upsert.

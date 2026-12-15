// Gera docs/onboarding/onboarding.html — guia de início para as empresas do piloto (auto-serviço).
// Uso: node scripts/build-onboarding.mjs   → depois imprima em PDF (A4, gráficos de fundo ligados).
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const IMG = join(ROOT, "docs/guia/img");
const OUT = join(ROOT, "docs/onboarding");
const APP = "data-assestment.vercel.app";
mkdirSync(OUT, { recursive: true });

const b64 = (n) => {
  const f = join(IMG, `${n}.jpg`);
  return existsSync(f) ? `data:image/jpeg;base64,${readFileSync(f).toString("base64")}` : "";
};
// Capturas em 2040×1230: a barra lateral ocupa 372 px à esquerda. side=false corta a barra.
const shot = (n, { side = false, ratio = null, top = 0 } = {}) => {
  const w = side ? 2040 : 1668;
  const r = ratio ?? `${w} / 1230`;
  const img = side ? `width:100%` : `width:${((2040 / 1668) * 100).toFixed(2)}%;margin-left:-${((372 / 1668) * 100).toFixed(2)}%`;
  return `<div class="shot" style="aspect-ratio:${r}"><img src="${b64(n)}" style="${img};margin-top:-${top}%"/></div>`;
};

const STEPS = [
  {
    t: "Entre no app",
    img: shot("00-entrar", { side: true }),
    body: `<p>Você recebe um <b>convite por e-mail</b>. Abra o link e defina sua senha — ele já leva à tela certa.</p>
      <ul><li>Nos próximos acessos: <b>${APP}</b>, com e-mail e senha.</li>
      <li>Esqueceu? Clique em <b>Esqueci a senha</b> na tela de entrada.</li>
      <li>Para trocar a senha depois, clique no <b>seu nome</b>, no rodapé do menu.</li></ul>`,
  },
  {
    t: "Faça o tour guiado (1 minuto)",
    img: shot("18-tour-botao", { side: true }),
    body: `<p>Clique em <b>Assistente</b> (canto inferior direito) e depois no botão azul <b>Tour guiado</b>. Ele destaca cada parte da tela e explica em uma frase.</p>
      <ul><li>Funciona em qualquer tela: repita sempre que estiver em dúvida.</li><li>Para sair, clique no <b>X</b> ou aperte <b>Esc</b>.</li></ul>`,
  },
  {
    t: "Crie o diagnóstico e conte o contexto",
    img: shot("04-contexto"),
    body: `<p>Em <b>Diagnósticos → Novo diagnóstico</b> (ou <b>Iniciar diagnóstico</b>, no Início).</p>
      <ul><li>Primeira etapa: <b>Contexto da empresa</b> — segmento, porte, sistemas usados, quem cuida dos dados, o objetivo principal e as dificuldades.</li>
      <li>Marque as <b>áreas</b> que entram no diagnóstico (comercial, marketing, financeiro…).</li></ul>`,
  },
  {
    t: "Responda as perguntas",
    img: shot("05-perguntas"),
    body: `<p>Escolha a opção que descreve a empresa <b>hoje</b> — não a ideal. As seções ficam à esquerda; tudo é salvo sozinho.</p>
      <ul><li><b>Não sei</b> também é resposta: vira um ponto a investigar.</li>
      <li><b>Explicar</b> chama o assistente; <b>Evidência / observação</b> registra a prova.</li>
      <li>Prefere conversar? <b>Responder conversando</b>: o assistente pergunta e marca as opções para você revisar.</li>
      <li>Várias pessoas? Cada uma responde as suas seções no mesmo diagnóstico (páginas 3 a 5).</li></ul>`,
  },
  {
    t: "Revise e conclua",
    img: shot("07-revisao"),
    body: `<p>Na seção <b>Revisão e conclusão</b>, o app mostra o que ficou pendente, as respostas “Não sei” e possíveis contradições.</p>
      <ul><li>Ajuste o que fizer sentido e clique em <b>Concluir e ver relatório</b>.</li></ul>`,
  },
  {
    t: "Leia o relatório e o plano",
    img: shot("09-plano"),
    body: `<p>O relatório traz o <b>nível de maturidade</b> (1 a 5), o que o limita, as notas por área e os <b>próximos passos</b> em três ondas.</p>
      <ul><li><b>Gerar leitura</b> escreve um resumo executivo para a diretoria.</li>
      <li>Em cada passo, <b>Priorizar</b> leva o passo para as Prioridades da empresa. <b>Exportar PDF</b> salva o relatório.</li></ul>`,
  },
  {
    t: "Priorize com a diretoria",
    img: shot("14-priorizacao"),
    body: `<p>Em <b>Priorização</b>, estime o ganho de cada área escolhendo <b>faixas</b> (receita, verba, frete, folha…) — não precisa de número exato.</p>
      <ul><li>O gráfico mostra <b>ganho × esforço</b> e o app sugere uma ordem.</li>
      <li>Na <b>Ordem de ataque</b>, a diretoria decide: arraste pela alça ⠿ ou use as setas e escreva o porquê. <b>Voltar à sugestão</b> desfaz.</li></ul>`,
  },
];

const html = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"/>
<title>Moulis · Guia de início do Diagnóstico de Maturidade de Dados</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet"/>
<style>
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
:root { --ink: #111; --ink2: #3a3a38; --ink3: #75756f; --line: #e4e4df; --soft: #f4f4f1; --blue: #2563eb; --blue-soft: #eef3ff; }
body { margin: 0; font-family: Inter, system-ui, sans-serif; color: var(--ink); font-size: 10.4pt; line-height: 1.5; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
h1, h2, h3, .disp { font-family: "Plus Jakarta Sans", Inter, sans-serif; letter-spacing: -0.02em; margin: 0; }
p { margin: 0 0 2.5mm; }
ul { margin: 0; padding-left: 4.5mm; }
li { margin-bottom: 1.2mm; }
.pg { width: 210mm; height: 297mm; padding: 16mm 17mm 14mm; position: relative; overflow: hidden; break-after: page; }
.pg:last-child { break-after: auto; }
.foot { position: absolute; left: 17mm; right: 17mm; bottom: 8mm; display: flex; justify-content: space-between; font-size: 7.5pt; color: var(--ink3); }
.kick { font-size: 8pt; letter-spacing: .16em; text-transform: uppercase; font-weight: 700; color: var(--blue); margin-bottom: 3mm; }
.h1 { font-size: 26pt; line-height: 1.08; margin-bottom: 5mm; }
.lead { font-size: 12pt; color: var(--ink2); line-height: 1.5; }
.muted { color: var(--ink3); }
.small { font-size: 9pt; }

/* capa */
.cover { background: #0b0b0d; color: #fff; display: flex; flex-direction: column; justify-content: space-between; padding: 22mm 20mm; }
.brand { display: flex; align-items: center; gap: 10px; font-family: "Plus Jakarta Sans"; font-weight: 800; font-size: 17pt; }
.mark { width: 32px; height: 32px; border-radius: 8px; background: #fff; display: grid; place-items: center; }
.cover h1 { font-size: 40pt; line-height: 1.04; max-width: 160mm; }
.cover .lead { color: #b9b9b3; max-width: 140mm; margin-top: 6mm; }
.chips { display: flex; flex-wrap: wrap; gap: 3mm; margin-top: 10mm; }
.chip { border: 1px solid #3a3a3e; border-radius: 99px; padding: 2mm 4.5mm; font-size: 9.5pt; color: #e8e8e4; }
.chip b { color: #fff; }
.chip.blue { background: var(--blue); border-color: var(--blue); color: #fff; }
.cover .foot { color: #77776f; position: static; }

/* blocos */
.grid3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4mm; }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 4mm; }
.box { border: 1px solid var(--line); border-radius: 3.5mm; padding: 4mm 4.5mm; break-inside: avoid; }
.box .t { font-weight: 700; font-size: 11pt; margin-bottom: 1.5mm; }
.box.blue { background: var(--blue-soft); border-color: #cfdcff; }
.box.dark { background: #0b0b0d; border-color: #0b0b0d; color: #fff; }
.box.dark .muted { color: #a9a9a3; }
.check { list-style: none; padding: 0; }
.check li { display: flex; gap: 3mm; align-items: flex-start; padding: 2mm 0; border-bottom: 1px dashed var(--line); margin: 0; }
.check li:last-child { border-bottom: 0; }
.check li::before { content: ""; flex-shrink: 0; width: 4.2mm; height: 4.2mm; border: 1.6px solid var(--ink); border-radius: 1mm; margin-top: .5mm; }
.sec { font-size: 8pt; letter-spacing: .14em; text-transform: uppercase; font-weight: 700; color: var(--ink3); margin: 7mm 0 3mm; padding-bottom: 2mm; border-bottom: 1px solid var(--line); }

/* passos */
.step { display: grid; grid-template-columns: 1fr 1.08fr; gap: 6mm; align-items: center; padding: 5mm 0; border-top: 1px solid var(--line); break-inside: avoid; }
.step.big { grid-template-columns: 1fr 1.5fr; padding: 6mm 0; }
.step:first-of-type { border-top: 0; padding-top: 1mm; }
.num { display: inline-grid; place-items: center; width: 8.5mm; height: 8.5mm; border-radius: 50%; background: var(--blue); color: #fff; font-weight: 800; font-family: "Plus Jakarta Sans"; font-size: 11pt; margin-bottom: 2.5mm; }
.step h3 { font-size: 14pt; margin-bottom: 2mm; }
.step p, .step li { font-size: 9.6pt; color: var(--ink2); }
.shot { width: 100%; overflow: hidden; border-radius: 2.5mm; border: 1px solid var(--line); box-shadow: 0 6px 18px rgba(0,0,0,.08); }
.shot img { display: block; }

/* quem responde */
.who { display: inline-grid; place-items: center; width: 7mm; height: 7mm; border-radius: 50%; border: 1.6px solid var(--blue); color: var(--blue); font-weight: 800; font-size: 10pt; margin-bottom: 2mm; }
.avoid3 > div { border-top: 2px solid #e5e5e0; padding-top: 2mm; }
.avoid3 b { display: block; margin-bottom: .5mm; }
table.map { width: 100%; border-collapse: collapse; font-size: 9pt; }
table.map th { text-align: left; font-size: 7.5pt; letter-spacing: .1em; text-transform: uppercase; color: var(--ink3); padding: 1.5mm 2mm; border-bottom: 1.5px solid var(--ink); }
table.map td { padding: 1.3mm 2mm; border-bottom: 1px solid var(--line); vertical-align: top; }
table.map td:first-child { width: 32%; }
.areas { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1.8mm; }
.area { border: 1px solid var(--line); border-radius: 2mm; padding: 1.6mm 2.4mm; }
.area b { display: block; font-size: 8.3pt; line-height: 1.25; }
.area span { font-size: 7.9pt; color: var(--ink3); line-height: 1.3; display: block; margin-top: .4mm; }
.howto { display: grid; gap: 3.5mm; margin-top: 2mm; }
.hs { display: grid; grid-template-columns: 11mm 1fr; align-items: start; }
.hs .num { margin: 0; }
.hs b { font-size: 11pt; }
.hs p { margin: 1mm 0 0; }
.msg { background: var(--soft); border-left: 3px solid var(--blue); border-radius: 0 3mm 3mm 0; padding: 4mm 5mm; font-size: 9.8pt; color: var(--ink2); }
.msg p { margin: 0 0 2mm; }
.msg p:last-child { margin: 0; }

/* cronograma */
.time { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3mm; }
.time .box { padding: 3.5mm 4mm; }
.time .w { font-size: 8pt; letter-spacing: .12em; text-transform: uppercase; color: var(--blue); font-weight: 700; }
.time .t { font-size: 10.5pt; margin: 1mm 0; }
.tip { display: grid; grid-template-columns: 8mm 1fr; gap: 2mm; margin-bottom: 3mm; }
.tip i { font-style: normal; font-family: "Plus Jakarta Sans"; font-weight: 800; color: var(--blue); font-size: 13pt; line-height: 1.1; }
.tip b { display: block; }
.faq { padding: 2.6mm 0; border-top: 1px solid var(--line); }
.faq b { display: block; margin-bottom: .5mm; }
</style></head><body>

<section class="pg cover">
  <div class="brand"><span class="mark"><svg width="18" height="18" viewBox="0 0 32 32"><path d="M7 24V8l9 10 9-10v16" fill="none" stroke="#111" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span>moulis</div>
  <div>
    <div class="kick" style="color:#8fb0ff">Guia de início · leitura de 5 minutos</div>
    <h1>Diagnóstico de Maturidade de Dados</h1>
    <p class="lead">O passo a passo para a sua empresa usar o diagnóstico com autonomia: do primeiro acesso à priorização com a diretoria.</p>
    <div class="chips">
      <span class="chip blue">Acesse: <b>${APP}</b></span>
      <span class="chip"><b>~40 min</b> de diagnóstico</span>
      <span class="chip"><b>~30 min</b> de priorização</span>
      <span class="chip">Cada área responde a sua parte</span>
    </div>
  </div>
  <div class="foot"><span>Moulis Advisory</span><span>Piloto · empresas convidadas</span></div>
</section>

<section class="pg">
  <div class="kick">Em 1 minuto</div>
  <h1 class="h1">Para que serve o diagnóstico</h1>
  <p class="lead">Antes de investir em BI, automação ou IA, a empresa precisa saber <b>onde os dados estão hoje</b>, <b>o que trava o resultado</b> e <b>por onde começar</b>. O diagnóstico responde as três perguntas com perguntas objetivas — e transforma as respostas num plano.</p>
  <div class="grid3" style="margin-top:6mm">
    <div class="box"><div class="t">Você responde</div><p class="small muted">Perguntas sobre como a empresa usa, guarda, confere e protege os dados — e sobre a qualidade dos dados em cada área.</p></div>
    <div class="box"><div class="t">O app calcula</div><p class="small muted">O nível de maturidade de 1 a 5, o que impede o próximo nível e onde estão as maiores falhas.</p></div>
    <div class="box blue"><div class="t">Vocês recebem</div><p class="small muted" style="color:var(--ink2)">Um plano de 90 dias com responsável e prazo, e a ordem de ataque das áreas decidida pela diretoria.</p></div>
  </div>

  <div class="sec">Quem participa</div>
  <div class="grid3">
    <div class="box"><div class="t">O responsável pelo diagnóstico</div><p class="small muted">Coordena: distribui as seções, acompanha, revisa e conclui. Não precisa responder tudo sozinho.</p></div>
    <div class="box"><div class="t">Quem conhece cada área</div><p class="small muted">Cada seção pode ser respondida por uma pessoa diferente — quem vive o processo e entende os números dele.</p></div>
    <div class="box"><div class="t">Diretoria</div><p class="small muted">Participa da priorização: diz quanto cada área movimenta e decide a ordem de ataque.</p></div>
  </div>
  <p class="small muted" style="margin-top:3mm">Ninguém precisa ser especialista em dados. As páginas 3 a 5 mostram como escolher quem responde cada parte.</p>

  <div class="sec">Antes de começar</div>
  <div class="grid2">
    <ul class="check">
      <li><span>Convite aceito e senha definida.</span></li>
      <li><span>Uma hora reservada na agenda para a primeira rodada (dá para fazer em mais de uma vez).</span></li>
      <li><span>A lista dos sistemas que a empresa usa (ERP, CRM, planilhas principais).</span></li>
    </ul>
    <ul class="check">
      <li><span>Os principais relatórios ou indicadores que a diretoria acompanha.</span></li>
      <li><span>Quem vai responder cada seção (veja as páginas 3 a 5).</span></li>
      <li><span>Uma reunião de 30 minutos com a diretoria marcada para a priorização.</span></li>
    </ul>
  </div>
  <div class="foot"><span>Moulis · Guia de início</span><span>2</span></div>
</section>


<section class="pg">
  <div class="kick">Quem responde · 1 de 3</div>
  <h1 class="h1">Quem responde não é a TI.<br/>É quem vive o processo.</h1>
  <p class="lead">Cada parte do diagnóstico pode ser respondida por uma pessoa diferente. Para cada área, procure quem conhece o trabalho por dentro — não o cargo mais alto, nem quem cuida dos sistemas.</p>
  <div class="sec">O perfil certo em cada área</div>
  <div class="grid3">
    <div class="box"><div class="who">1</div><div class="t">Quem vive o processo</div><p class="small muted">Sabe como o trabalho acontece do começo ao fim: as regras, as exceções e onde costuma dar problema.</p><p class="small"><i>Ex.: o coordenador que faz o fechamento, o gerente que aprova os pedidos.</i></p></div>
    <div class="box"><div class="who">2</div><div class="t">Quem entende os números</div><p class="small muted">Acompanha os indicadores da área e decide com eles. Sabe o que cada número quer dizer.</p><p class="small"><i>Ex.: o gestor que apresenta os resultados da área à diretoria.</i></p></div>
    <div class="box"><div class="who">3</div><div class="t">Quem consolida os números</div><p class="small muted">Monta os relatórios e as planilhas. Sabe de onde vem cada dado e o que é ajustado à mão.</p><p class="small"><i>Ex.: o analista, o controller, quem fecha a planilha do mês.</i></p></div>
  </div>
  <div class="box blue" style="margin-top:4mm"><b>Uma pessoa com os três perfis é o ideal.</b> <span style="color:var(--ink2)">Se não houver, respondam em dupla: quem vive o processo + quem consolida os números. Juntos, eles acertam mais do que qualquer um sozinho.</span></div>

  <div class="sec">O responsável pelo diagnóstico</div>
  <div class="grid2">
    <div>
      <p>É quem coordena. Não precisa saber tudo nem responder tudo:</p>
      <ul>
        <li>define quem responde cada seção e avisa as pessoas;</li>
        <li>acompanha o andamento e tira dúvidas com o assistente;</li>
        <li>revisa as respostas em <b>Revisão e conclusão</b> e conclui;</li>
        <li>leva o resultado para a priorização com a diretoria.</li>
      </ul>
    </div>
    <div class="box">
      <div class="t">Teste rápido para escolher</div>
      <ul class="check">
        <li><span>Conhece o negócio além da própria área?</span></li>
        <li><span>Sabe de onde vêm os números que a diretoria vê?</span></li>
        <li><span>É ouvido(a) pelos gestores das áreas?</span></li>
        <li><span>Tem de 2 a 3 horas nas próximas duas semanas?</span></li>
      </ul>
    </div>
  </div>
  <div class="foot"><span>Moulis · Guia de início</span><span>3</span></div>
</section>

<section class="pg">
  <div class="kick">Quem responde · 2 de 3</div>
  <h1 class="h1">Quem responde cada parte</h1>
  <p class="lead" style="font-size:11pt">Use o quadro como ponto de partida e ajuste à sua empresa: uma mesma pessoa pode responder várias seções, e uma seção pode ter mais de uma pessoa.</p>
  <div class="sec">1 · Contexto, capacidades e priorização</div>
  <table class="map"><thead><tr><th>Seção no app</th><th>Quem responde</th><th>Cargos típicos</th></tr></thead><tbody><tr><td><b>Contexto da empresa</b></td><td>O responsável pelo diagnóstico, com a diretoria</td><td class="muted">Diretor(a), gerente geral</td></tr><tr><td><b>Estratégia & Uso de Dados</b></td><td>Quem conduz as reuniões de resultado</td><td class="muted">Diretor(a), gerente geral, controller</td></tr><tr><td><b>Fontes & Infraestrutura</b></td><td>Quem consolida os números</td><td class="muted">Analista de BI ou de dados, controller, TI</td></tr><tr><td><b>Qualidade de Dados</b></td><td>Quem consolida + o dono do processo</td><td class="muted">Analista de BI, controller, coordenador da área</td></tr><tr><td><b>Integração & Dados Mestres</b></td><td>Quem cuida dos cadastros e dos sistemas</td><td class="muted">TI, responsável pelo cadastro</td></tr><tr><td><b>Governança & Responsabilidades</b></td><td>Diretoria, com o responsável pelo diagnóstico</td><td class="muted">Diretor(a), gerentes</td></tr><tr><td><b>Segurança, Acesso & LGPD</b></td><td>TI, com o jurídico ou o encarregado de LGPD</td><td class="muted">TI, jurídico, encarregado (DPO)</td></tr><tr><td><b>Pessoas & Cultura</b></td><td>RH, com um gestor de área</td><td class="muted">RH, gerente de área</td></tr><tr><td><b>Automação & Prontidão para IA</b></td><td>Quem consolida os números, com a TI</td><td class="muted">Analista de BI, TI</td></tr><tr><td><b>Priorização</b> <span class="muted">(menu próprio)</span></td><td>Diretoria, com o responsável pelo diagnóstico — cerca de 30 minutos</td><td class="muted">CEO, diretores</td></tr></tbody></table>
  <div class="sec">2 · Qualidade dos dados por área</div>
  <p class="small muted" style="margin-bottom:3mm">Cada área marcada no contexto vira uma seção curta (4 a 6 perguntas). Quem responde: <b style="color:var(--ink)">o dono do processo da área + quem monta os relatórios dela.</b></p>
  <div class="areas"><div class="area"><b>Comercial & Clientes</b><span>gerente comercial + analista comercial</span></div><div class="area"><b>Marketing & Geração de Demanda</b><span>gerente de marketing ou de performance</span></div><div class="area"><b>Financeiro & Controladoria</b><span>controller ou coordenador financeiro</span></div><div class="area"><b>Pessoas & RH</b><span>coordenador de RH ou de DP</span></div><div class="area"><b>Operações & Entrega</b><span>gerente de operações ou de atendimento</span></div><div class="area"><b>Compras & Fornecedores</b><span>comprador líder ou gerente de suprimentos</span></div><div class="area"><b>Cadastros & Dados Mestres</b><span>quem aprova e mantém os cadastros</span></div><div class="area"><b>Estoque & Inventário</b><span>coordenador de estoque ou de inventário</span></div><div class="area"><b>Logística & Transporte</b><span>coordenador de logística ou expedição</span></div><div class="area"><b>E-commerce & Canais Digitais</b><span>gerente de e-commerce</span></div><div class="area"><b>Produção & Qualidade</b><span>PCP ou coordenador de qualidade</span></div><div class="area"><b>Projetos, Contratos & Horas</b><span>PMO ou controller de projetos</span></div></div>
  <div class="foot"><span>Moulis · Guia de início</span><span>4</span></div>
</section>

<section class="pg">
  <div class="kick">Quem responde · 3 de 3</div>
  <h1 class="h1">Como dividir as seções no app</h1>
  <div class="howto">
    <div class="hs"><span class="num">1</span><div><b>Um acesso para cada pessoa.</b><p class="small muted">Peça à consultoria um convite por e-mail para cada pessoa que vai responder. Todos da empresa veem o mesmo diagnóstico.</p></div></div>
    <div class="hs"><span class="num">2</span><div><b>O responsável cria o diagnóstico e preenche o contexto.</b><p class="small muted">É no contexto que se marcam as áreas — e cada área marcada vira uma seção.</p></div></div>
    <div class="hs"><span class="num">3</span><div><b>Avise cada pessoa de quais seções são dela.</b><p class="small muted">Os nomes das seções aparecem à esquerda do diagnóstico, iguais aos do quadro da página anterior. Use a mensagem abaixo.</p></div></div>
    <div class="hs"><span class="num">4</span><div><b>Cada pessoa responde só as suas seções — pode ser ao mesmo tempo.</b><p class="small muted">Cada resposta é salva sem apagar as dos colegas. Em “Evidência / observação”, vale anotar de onde veio a informação.</p></div></div>
    <div class="hs"><span class="num">5</span><div><b>O responsável revisa e conclui.</b><p class="small muted">Em “Revisão e conclusão”: o que ficou pendente, as respostas “Não sei” e possíveis contradições entre as áreas.</p></div></div>
  </div>
  <div class="sec">Mensagem pronta para enviar às áreas</div>
  <div class="msg">
    <p>Oi, <b>[nome]</b>! Estamos fazendo o diagnóstico de maturidade de dados da empresa com a Moulis Advisory e preciso da sua ajuda nas seções <b>[nomes das seções]</b>.</p>
    <p>São perguntas sobre como a sua área trabalha com os números no dia a dia — leva uns 15 minutos. Responda como é <b>hoje</b>, não como deveria ser; se não souber, marque “Não sei”.</p>
    <p>Acesso: <b>${APP}</b> → Diagnósticos → <b>[nome do diagnóstico]</b>. Se tiver dúvida, use o botão “Explicar” em cada pergunta. Prazo: <b>[data]</b>. Obrigado!</p>
  </div>
  <div class="sec">Quem não deve responder sozinho</div>
  <div class="grid3 avoid3">
    <div><b>Só a TI.</b> <span class="muted small">Conhece os sistemas, mas não como a área usa os dados.</span></div>
    <div><b>Só a diretoria.</b> <span class="muted small">Tende a enxergar a empresa melhor do que ela está.</span></div>
    <div><b>Quem chegou agora.</b> <span class="muted small">Ainda não conhece as exceções e os ajustes do dia a dia.</span></div>
  </div>
  <div class="foot"><span>Moulis · Guia de início</span><span>5</span></div>
</section>

<section class="pg">
  <div class="kick">Passo a passo · 1 a 3</div>
  <h1 class="h1" style="margin-bottom:3mm">Do primeiro acesso ao contexto</h1>
  ${STEPS.slice(0, 3).map((s, i) => `<div class="step"><div><span class="num">${i + 1}</span><h3>${s.t}</h3>${s.body}</div>${s.img}</div>`).join("")}
  <div class="foot"><span>Moulis · Guia de início</span><span>6</span></div>
</section>

<section class="pg">
  <div class="kick">Passo a passo · 4 a 5</div>
  <h1 class="h1" style="margin-bottom:3mm">Responder e revisar</h1>
  ${STEPS.slice(3, 5).map((s, i) => `<div class="step big"><div><span class="num">${i + 4}</span><h3>${s.t}</h3>${s.body}</div>${s.img}</div>`).join("")}
  <div class="box blue" style="margin-top:4mm"><b>Pode parar e voltar quando quiser.</b> <span class="muted" style="color:var(--ink2)">As respostas são salvas na hora. Ao voltar, o app abre onde você parou.</span></div>
  <div class="foot"><span>Moulis · Guia de início</span><span>7</span></div>
</section>

<section class="pg">
  <div class="kick">Passo a passo · 6 a 7</div>
  <h1 class="h1" style="margin-bottom:3mm">Resultado e prioridades</h1>
  ${STEPS.slice(5).map((s, i) => `<div class="step big"><div><span class="num">${i + 6}</span><h3>${s.t}</h3>${s.body}</div>${s.img}</div>`).join("")}
  <div class="box dark" style="margin-top:4mm"><b>A decisão final é da diretoria.</b> <span class="muted">O app sugere uma ordem pelos valores estimados, mas vocês podem mudá-la por qualquer motivo — estratégia, prazo, pessoas ou orçamento — mesmo sem preencher valores.</span></div>
  <div class="foot"><span>Moulis · Guia de início</span><span>8</span></div>
</section>

<section class="pg">
  <div class="kick">Para dar certo</div>
  <h1 class="h1">Boas respostas e cronograma</h1>
  <div class="grid2" style="gap:8mm">
    <div>
      <div class="tip"><i>1</i><div><b>Responda como é hoje.</b><span class="muted small">O objetivo é saber onde começar, não tirar nota alta. Resposta otimista gera plano errado.</span></div></div>
      <div class="tip"><i>2</i><div><b>“Não sei” é uma boa resposta.</b><span class="muted small">Mostra um ponto cego — e vira um passo para investigar no plano.</span></div></div>
      <div class="tip"><i>3</i><div><b>Peça para ver.</b><span class="muted small">“Você consegue me mostrar?” é a melhor pergunta. Registre a prova em Evidência / observação.</span></div></div>
      <div class="tip"><i>4</i><div><b>Chame quem opera os dados.</b><span class="muted small">Quem decide e quem faz o relatório veem coisas diferentes. Os dois juntos acertam mais.</span></div></div>
      <div class="tip"><i>5</i><div><b>Nada de senhas no chat.</b><span class="muted small">O assistente bloqueia textos que parecem senhas. Para falar de acessos, diga onde ficam e quem cuida.</span></div></div>
    </div>
    <div>
      <div class="sec" style="margin-top:0">Cronograma sugerido · 2 semanas</div>
      <div class="time" style="grid-template-columns:1fr">
        <div class="box"><div class="w">Dia 1</div><div class="t"><b>Início com a Moulis (30 min)</b></div><p class="small muted" style="margin:0">Acesso, tour guiado e contexto da empresa, juntos.</p></div>
        <div class="box"><div class="w">Semana 1</div><div class="t"><b>Diagnóstico</b></div><p class="small muted" style="margin:0">Cada pessoa responde as seções da sua área; o responsável acompanha e revisa.</p></div>
        <div class="box"><div class="w">Semana 2</div><div class="t"><b>Priorização (30 min)</b></div><p class="small muted" style="margin:0">A diretoria estima o ganho por área e decide a ordem.</p></div>
        <div class="box blue"><div class="w">Fim da semana 2</div><div class="t"><b>Reunião de resultado</b></div><p class="small muted" style="margin:0;color:var(--ink2)">Nível, ordem de ataque e os primeiros passos com responsável.</p></div>
      </div>
    </div>
  </div>
  <div class="foot"><span>Moulis · Guia de início</span><span>9</span></div>
</section>

<section class="pg">
  <div class="kick">Ajuda</div>
  <h1 class="h1">Ficou com dúvida?</h1>
  <div class="grid3">
    <div class="box blue"><div class="t">Tour guiado</div><p class="small" style="color:var(--ink2);margin:0">Assistente → botão azul. Explica a tela em que você está.</p></div>
    <div class="box"><div class="t">Explicar</div><p class="small muted" style="margin:0">Em cada pergunta: o assistente explica com exemplos e diz a quem perguntar.</p></div>
    <div class="box"><div class="t">Sua consultoria</div><p class="small muted" style="margin:0">A equipe Moulis acompanha o andamento e responde o que o app não resolver.</p></div>
  </div>
  <div class="sec">Perguntas frequentes</div>
  <div class="faq"><b>Quanto tempo leva?</b><span class="muted small">Cerca de 40 minutos de diagnóstico e 30 minutos de priorização. Pode ser feito em partes.</span></div>
  <div class="faq"><b>Preciso saber de dados ou de TI?</b><span class="muted small">Não. As perguntas são sobre a rotina da empresa. Em dúvida, use “Explicar” ou responda “Não sei”.</span></div>
  <div class="faq"><b>Mais de uma pessoa pode responder?</b><span class="muted small">Sim — é o recomendado. Cada pessoa responde as seções da sua área, até ao mesmo tempo; uma resposta não apaga a outra.</span></div>
  <div class="faq"><b>Errei uma resposta. E agora?</b><span class="muted small">É só voltar à seção e trocar. No relatório, “Editar respostas” reabre o diagnóstico.</span></div>
  <div class="faq"><b>Quem vê os dados da minha empresa?</b><span class="muted small">Só as pessoas da sua empresa e a equipe Moulis. Nenhuma outra empresa tem acesso.</span></div>
  <div class="faq"><b>A IA decide o nível?</b><span class="muted small">Não. O nível é calculado por regras fixas. O assistente explica, sugere e redige — sempre com a sua confirmação.</span></div>
  <div class="faq"><b>Preciso preencher todos os valores da Priorização?</b><span class="muted small">Não. Estime só as áreas que conhecem; as demais podem ser ordenadas mesmo sem valor.</span></div>
  <div class="box dark" style="margin-top:6mm;display:flex;justify-content:space-between;align-items:center;gap:6mm">
    <div><div class="disp" style="font-size:16pt;font-weight:800">Pronto para começar?</div><span class="muted">Entre, faça o tour guiado e crie o diagnóstico.</span></div>
    <span class="chip blue" style="font-size:10pt">${APP}</span>
  </div>
  <div class="foot"><span>Moulis · Guia de início</span><span>10</span></div>
</section>
</body></html>`;

writeFileSync(join(OUT, "onboarding.html"), html);
console.log("docs/onboarding/onboarding.html gerado");

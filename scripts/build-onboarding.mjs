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
    img: shot("00-codigo", { side: true }),
    body: `<p>A consultoria envia um <b>link com o código de acesso</b> da sua empresa. Abra, informe nome e e-mail e <b>crie sua senha</b> — você já entra vinculado(a) à empresa.</p>
      <ul><li>Sem o link? Em <b>${APP}</b>, clique em <b>Tenho um código de acesso</b>.</li>
      <li>Nos próximos acessos: e-mail e senha. Esqueceu? <b>Esqueci a senha</b>.</li>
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
      <ul><li>Primeira etapa (Parte 1): <b>Contexto da empresa</b> — segmento, porte, sistemas usados, quem cuida dos dados, o objetivo principal e as dificuldades.</li>
      <li>Marque as <b>áreas</b> que entram no diagnóstico — cada uma vira uma seção curta na Parte 2.</li></ul>`,
  },
  {
    t: "Responda as perguntas",
    img: shot("05-perguntas"),
    body: `<p>Escolha a opção que descreve a empresa <b>hoje</b> — não a ideal. As seções ficam à esquerda; tudo é salvo sozinho.</p>
      <ul><li><b>Não sei</b> também é resposta: vira um ponto a investigar.</li>
      <li><b>Explicar</b> chama o assistente; <b>Evidência / observação</b> registra a prova.</li>
      <li>Prefere conversar? <b>Responder conversando</b>: o assistente pergunta e marca as opções para você revisar.</li>
      <li>Precisa de alguém? Essa pessoa entra no mesmo diagnóstico e responde só a parte dela; uma resposta não apaga a outra (páginas 4 e 5).</li></ul>`,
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
.flow { display: grid; grid-template-columns: 1fr 6mm 1fr 6mm 1fr; align-items: stretch; gap: 2mm; margin-top: 6mm; }
.fl { border: 1px solid var(--line); border-radius: 3mm; padding: 4mm; }
.fl.blue { background: var(--blue-soft); border-color: #cfdcff; }
.fl b { display: block; font-size: 11.5pt; }
.fl p { margin: 1mm 0 0; }
.flow .arrow { display: grid; place-items: center; color: var(--blue); font-weight: 800; font-size: 14pt; }
.code { font-family: ui-monospace, Menlo, monospace; font-weight: 700; letter-spacing: .08em; background: #fff; border: 1px solid var(--line); border-radius: 1.5mm; padding: .3mm 1.5mm; color: var(--ink); white-space: nowrap; }
.formshot { border: 1px solid var(--line); border-radius: 3mm; overflow: hidden; box-shadow: 0 6px 18px rgba(0,0,0,.07); }
.formshot img { display: block; width: 100%; }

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
      <span class="chip">Uma pessoa responde · os outros só se precisar</span>
      <span class="chip">Acesso por código · <b>1 minuto</b>, sem cadastro</span>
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
    <div class="box"><div class="t">Um responsável</div><p class="small muted">Responde o diagnóstico — cerca de 1 hora, em uma ou duas vezes — e conclui.</p></div>
    <div class="box"><div class="t">Alguém de uma área · se precisar</div><p class="small muted">Só quando o responsável não souber: 5 a 10 minutos, poucas perguntas.</p></div>
    <div class="box"><div class="t">Diretoria</div><p class="small muted">30 minutos na priorização: diz quanto cada área movimenta e decide a ordem de ataque.</p></div>
  </div>
  <p class="small muted" style="margin-top:3mm">Ninguém precisa ser especialista em dados. As páginas 3 a 5 mostram como fazer com o mínimo de gente — e como qualquer pessoa entra em 1 minuto com o código de acesso da empresa.</p>

  <div class="sec">Antes de começar</div>
  <div class="grid2">
    <ul class="check">
      <li><span>O link com o código de acesso da empresa em mãos (enviado pela consultoria).</span></li>
      <li><span>Uma hora reservada na agenda para a primeira rodada (dá para fazer em mais de uma vez).</span></li>
      <li><span>A lista dos sistemas que a empresa usa (ERP, CRM, planilhas principais).</span></li>
    </ul>
    <ul class="check">
      <li><span>Os principais relatórios ou indicadores que a diretoria acompanha.</span></li>
      <li><span>Quem será o responsável pelo diagnóstico (página 3).</span></li>
      <li><span>Uma reunião de 30 minutos com a diretoria marcada para a priorização.</span></li>
    </ul>
  </div>
  <div class="foot"><span>Moulis · Guia de início</span><span>2</span></div>
</section>


<section class="pg">
  <div class="kick">Quem responde</div>
  <h1 class="h1">Uma pessoa responde.<br/>Os outros, só se precisar.</h1>
  <p class="lead">São poucas perguntas — cerca de 4 por tema. Não é preciso mobilizar a empresa: <b>uma pessoa que conhece o negócio responde quase tudo</b> e chama alguém só nas perguntas que não souber.</p>
  <div class="sec">O que tem no diagnóstico</div>
  <div class="grid2">
    <div class="box dark"><div class="w" style="color:#8fb0ff;font-size:8.5pt;letter-spacing:.12em;text-transform:uppercase;font-weight:700">Parte 1 · Visão geral</div><div class="t" style="margin-top:1.5mm">Vale para a empresa toda</div><p class="small muted" style="margin:0">Contexto + 8 temas (estratégia, fontes, qualidade, governança, segurança…). <b style="color:#fff">~30 perguntas · ~25 min.</b></p></div>
    <div class="box blue"><div class="w" style="color:var(--blue);font-size:8.5pt;letter-spacing:.12em;text-transform:uppercase;font-weight:700">Parte 2 · Áreas específicas</div><div class="t" style="margin-top:1.5mm">Uma seção curta por área marcada</div><p class="small" style="margin:0;color:var(--ink2)">Qualidade dos dados de cada área (comercial, financeiro…). <b>4 a 5 perguntas · ~5 min por área.</b></p></div>
  </div>
  <p class="small muted" style="margin-top:2mm">No app, as duas partes aparecem separadas no menu à esquerda e cada tela mostra um selo: <b style="color:var(--ink)">Parte 1 · Visão geral</b> ou <b style="color:var(--blue)">Parte 2 · Área específica</b>.</p>

  <div class="sec">O modelo leve: 1 + poucos</div>
  <div class="grid3">
    <div class="box"><div class="who">1</div><div class="t">O responsável · sempre</div><p class="small muted">Responde a Parte 1 inteira e as áreas que conhece. Uma ou duas sessões de 30 minutos.</p></div>
    <div class="box"><div class="who">2</div><div class="t">Um gestor de área · se precisar</div><p class="small muted">Só para uma área que o responsável não conhece bem: ~5 minutos, só aquela seção.</p></div>
    <div class="box"><div class="who">3</div><div class="t">Diretoria · uma vez</div><p class="small muted">30 minutos na Priorização, para estimar o ganho e decidir a ordem. Não responde o diagnóstico.</p></div>
  </div>

  <div class="sec">Quem é o responsável ideal</div>
  <div class="grid2">
    <p style="margin:0">Alguém que <b>vive os processos</b>, <b>entende os números</b> e sabe <b>como eles são consolidados</b> — por exemplo, o controller, o gerente de planejamento, o gerente geral ou um analista sênior de BI. Não precisa ser de TI nem saber tudo.</p>
    <div class="box">
      <ul class="check" style="margin:0">
        <li><span>Conhece o negócio além da própria área.</span></li>
        <li><span>Sabe de onde vêm os números que a diretoria vê.</span></li>
        <li><span>Tem cerca de 1 hora nas próximas duas semanas.</span></li>
      </ul>
    </div>
  </div>
  <div class="foot"><span>Moulis · Guia de início</span><span>3</span></div>
</section>

<section class="pg">
  <div class="kick">Acesso da equipe</div>
  <h1 class="h1">Um código. Cada pessoa entra<br/>sozinha, em 1 minuto.</h1>
  <p class="lead">Sem convite um a um, sem cadastro manual, sem esperar a TI. A consultoria gera <b>um código de acesso da sua empresa</b>; o responsável repassa a quem precisar; cada pessoa cria a própria senha e já cai no diagnóstico da empresa.</p>
  <div class="flow">
    <div class="fl"><span class="num">1</span><b>Recebe o link</b><p class="small muted">Por WhatsApp ou e-mail, com o código (ex.: <span class="code">K7QM-2XPA</span>).</p></div>
    <div class="arrow">→</div>
    <div class="fl"><span class="num">2</span><b>Cria o acesso</b><p class="small muted">Nome, e-mail e uma senha. Não precisa confirmar e-mail.</p></div>
    <div class="arrow">→</div>
    <div class="fl blue"><span class="num">3</span><b>Já está na empresa</b><p class="small" style="color:var(--ink2)">Vê o diagnóstico da empresa e responde a sua parte.</p></div>
  </div>
  <div class="grid2" style="grid-template-columns:.78fr 1.22fr;gap:7mm;margin-top:5mm;align-items:start">
    <div class="formshot"><img src="${b64("00-codigo-form")}"/></div>
    <div>
      <div class="sec" style="margin-top:0">Bom saber</div>
      <ul class="check">
        <li><span><b>Um código, várias pessoas.</b> Repasse o mesmo link a quem for responder — não precisa pedir um acesso por pessoa.</span></li>
        <li><span><b>Sem o link?</b> Em ${APP}, clique em <b>Tenho um código de acesso</b> e digite o código.</span></li>
        <li><span><b>Tem validade</b> (em geral 30 dias). Quem já entrou continua com acesso depois que o código vence.</span></li>
        <li><span><b>Código vencido?</b> Peça um novo à consultoria — sai na hora. Já tem acesso? <b>Entrar com senha</b>.</span></li>
                <li><span><b>Seguro:</b> o código só dá acesso à sua empresa; cada pessoa tem a própria senha.</span></li>
      </ul>
    </div>
  </div>
  <div class="sec">A mensagem que o responsável recebe (e pode repassar)</div>
  <div class="msg">
    <p>Olá! Seu acesso ao Diagnóstico de Maturidade de Dados da <b>[empresa]</b> está pronto.</p>
    <p>1. Abra: <b>${APP}/?codigo=K7QM2XPA</b><br/>2. Em “Tenho um código de acesso”, confirme o código <b>K7QM-2XPA</b>, informe seu nome, e-mail e crie uma senha.<br/>3. Ao entrar, clique em Assistente → Tour guiado para conhecer o app em 1 minuto.</p>
  </div>
  <div class="foot"><span>Moulis · Guia de início</span><span>4</span></div>
</section>

<section class="pg">
  <div class="kick">Quando não souber</div>
  <h1 class="h1">Não sabe uma resposta?<br/>Marque e siga em frente.</h1>
  <div class="howto">
    <div class="hs"><span class="num">1</span><div><b>Marque “Não sei” e anote quem saberia.</b><p class="small muted">Em “Evidência / observação”, escreva o nome ou a área (ex.: “confirmar com o RH”). Não trave o diagnóstico por isso.</p></div></div>
    <div class="hs"><span class="num">2</span><div><b>No fim, a Revisão junta tudo numa lista.</b><p class="small muted">A seção “Revisão e conclusão” mostra cada “Não sei” e as anotações. Em geral são poucas perguntas, para 2 ou 3 pessoas.</p></div></div>
    <div class="hs"><span class="num">3</span><div><b>Resolva do jeito mais leve.</b><p class="small muted">Uma conversa de 10 minutos — o responsável pergunta e marca. Ou, se preferir que a pessoa responda direto, mande o código de acesso da empresa (página 4). E “Não sei” pode ficar: vira um ponto a investigar no plano.</p></div></div>
  </div>

  <div class="box blue" style="margin-top:5mm;display:grid;grid-template-columns:1fr auto;gap:5mm;align-items:center">
    <div><b>Chamar alguém custa 1 minuto.</b> <span style="color:var(--ink2)">Mande o mesmo link com o código de acesso da empresa (página 4): a pessoa cria a senha, cai direto no diagnóstico e responde só as perguntas marcadas — ao mesmo tempo que você, sem apagar nenhuma resposta.</span></div>
    <span class="code" style="font-size:12pt">K7QM-2XPA</span>
  </div>
  <div class="sec">Quem chamar, se precisar</div>
  <div class="grid3 avoid3">
    <div><b>Quem vive o processo.</b> <span class="muted small">Sabe as regras e as exceções do dia a dia.</span></div>
    <div><b>Quem consolida os números.</b> <span class="muted small">Sabe de onde vem cada dado e o que é ajustado à mão.</span></div>
    <div><b>Evite só a TI ou só a diretoria.</b> <span class="muted small">Uma conhece os sistemas; a outra tende ao otimismo.</span></div>
  </div>
  <div class="sec">Mensagem pronta (só se chamar alguém)</div>
  <div class="msg">
    <p>Oi, <b>[nome]</b>! Estamos fazendo o diagnóstico de dados da empresa com a Moulis e preciso de você em <b>[a seção da sua área / 3 perguntas]</b> — uns 5 minutos.</p>
    <p>Entre por <b>[link com o código]</b>, crie sua senha e responda como é <b>hoje</b>. Se não souber, marque “Não sei”. Obrigado!</p>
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
      <div class="tip"><i>4</i><div><b>Pergunte em vez de convocar.</b><span class="muted small">Na dúvida, uma conversa de 10 minutos com quem opera os dados resolve. Não precisa de reunião com todos.</span></div></div>
      <div class="tip"><i>5</i><div><b>Nada de senhas no chat.</b><span class="muted small">O assistente bloqueia textos que parecem senhas. Para falar de acessos, diga onde ficam e quem cuida.</span></div></div>
    </div>
    <div>
      <div class="sec" style="margin-top:0">Cronograma sugerido · 2 semanas</div>
      <div class="time" style="grid-template-columns:1fr">
        <div class="box"><div class="w">Dia 1</div><div class="t"><b>Início com a Moulis (30 min)</b></div><p class="small muted" style="margin:0">Acesso, tour guiado e contexto da empresa, juntos.</p></div>
        <div class="box"><div class="w">Semana 1</div><div class="t"><b>Diagnóstico</b></div><p class="small muted" style="margin:0">O responsável responde (1 hora) e tira os “Não sei” com quem souber.</p></div>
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
  <div class="faq"><b>Preciso envolver várias pessoas?</b><span class="muted small">Não. Uma pessoa responde quase tudo. Se quiser chamar alguém para uma área, repasse o código de acesso da empresa: a pessoa cria a própria senha e responde só a parte dela — até ao mesmo tempo, sem apagar respostas.</span></div>
  <div class="faq"><b>Como coloco mais alguém da equipe?</b><span class="muted small">Repasse o link com o código de acesso da empresa. A pessoa cria a própria senha em 1 minuto — sem pedir nada à consultoria, enquanto o código estiver válido.</span></div>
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

// Gera docs/marketing/marketing.html — apresentação comercial do Diagnóstico de Maturidade de Dados.
// Uso: node scripts/build-marketing.mjs   → depois imprima em PDF (A4, gráficos de fundo ligados).
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const IMG = join(ROOT, "docs/guia/img");
const OUT = join(ROOT, "docs/marketing");
mkdirSync(OUT, { recursive: true });

const b64 = (n) => {
  const f = join(IMG, `${n}.jpg`);
  return existsSync(f) ? `data:image/jpeg;base64,${readFileSync(f).toString("base64")}` : "";
};
// Capturas em 2040×1230; side=false corta a barra lateral (372 px).
const shot = (n, { side = false, ratio = null, cls = "", style = "" } = {}) => {
  const w = side ? 2040 : 1668;
  const r = ratio ?? `${w} / 1230`;
  const img = side ? `width:100%` : `width:${((2040 / 1668) * 100).toFixed(2)}%;margin-left:-${((372 / 1668) * 100).toFixed(2)}%`;
  return `<div class="shot ${cls}" style="aspect-ratio:${r};${style}"><img src="${b64(n)}" style="${img}"/></div>`;
};

const STATS = [
  { n: "88%", t: "das empresas já usam IA em ao menos uma área — só cerca de 1 em 3 começou a escalar.", r: 1 },
  { n: "25%", t: "das iniciativas de IA entregaram o retorno esperado.", r: 2 },
  { n: "60%", t: "dos projetos de IA sem dados preparados devem ser abandonados até 2026.", r: 3 },
  { n: "87%", t: "das empresas brasileiras estudadas não têm política de governança de IA.", r: 4 },
];

const STRENGTHS = [
  ["Semanas, não meses", "O levantamento que costuma levar meses de entrevistas vira um diagnóstico objetivo de cerca de 40 minutos."],
  ["Onde está o dinheiro", "Ganho × esforço por área: a primeira a atacar é a que traz mais resultado, não a mais atrasada."],
  ["Plano pronto para executar", "90 dias em três ondas, com o porquê, responsável, entregável e prazo de cada passo."],
  ["IA que conduz, não decide", "O assistente explica, entrevista e redige. O nível é calculado por regras transparentes."],
  ["Feito para empresas médias", "DAMA, DCAM, DGI e NIST adaptados a times de dados de uma ou duas pessoas."],
  ["Autonomia desde o 1º acesso", "Tour guiado em cada tela: a empresa aprende sozinha, sem manual."],
  ["Fala a língua da diretoria", "Leitura executiva e resumo da priorização prontos para a reunião."],
  ["Seguro por padrão", "Cada empresa vê só os próprios dados; senhas são bloqueadas no chat."],
];

const brl = (v) => (v >= 1e6 ? `R$ ${(v / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mi` : `R$ ${Math.round(v / 1e3).toLocaleString("pt-BR")} mil`);
const REV = [20e6, 50e6, 100e6, 200e6];
const PCT = [0.005, 0.01, 0.02];

const SOURCES = [
  "McKinsey & Company, The state of AI in 2025 (nov/2025).",
  "IBM Institute for Business Value, 2025 CEO Study (mai/2025), 2.000 CEOs.",
  "Gartner, Lack of AI-Ready Data Puts AI Projects at Risk (fev/2025) — previsão.",
  "IBM / Ponemon Institute, Cost of a Data Breach Report 2025 — Brasil (jul/2025).",
  "BCG, AI Adoption in 2024: 74% of Companies Struggle to Achieve and Scale Value (out/2024).",
  "Informatica, CDO Insights 2025 (jan/2025) — pesquisa de fornecedor.",
];
const sup = (n) => `<sup>${n}</sup>`;

const html = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"/>
<title>Moulis · Diagnóstico de Maturidade de Dados</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;700;800&display=swap" rel="stylesheet"/>
<style>
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
:root { --night: #07070b; --paper: #f3f2ee; --ink: #0d0d12; --ink2: #44444c; --blue: #2f6bff; --violet: #8b5cf6; --cyan: #22d3ee; --grad: linear-gradient(100deg, #2f6bff 0%, #8b5cf6 55%, #22d3ee 100%); }
body { margin: 0; font-family: Inter, system-ui, sans-serif; color: var(--ink); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
h1, h2, h3, .d { font-family: "Plus Jakarta Sans", Inter, sans-serif; margin: 0; letter-spacing: -0.035em; }
p { margin: 0; }
.pg { width: 210mm; height: 297mm; position: relative; overflow: hidden; padding: 16mm 16mm 14mm; break-after: page; }
.pg:last-child { break-after: auto; }
.dark { background: var(--night); color: #fff; }
.light { background: var(--paper); }
.grad-text { color: #7d8dff; }
.light .grad-text { color: #3a55ff; }
.kick { font-size: 7.6pt; letter-spacing: .22em; text-transform: uppercase; font-weight: 700; }
.dark .kick { color: #8d8da0; } .light .kick { color: #6b6b75; }
.pno { position: absolute; bottom: 9mm; right: 16mm; font-size: 7.5pt; letter-spacing: .14em; color: #77778a; }
.light .pno { color: #8a8a90; }
.blob { position: absolute; border-radius: 50%; opacity: .55; pointer-events: none; }
.shot { overflow: hidden; border-radius: 3mm; background: #111; }
.shot img { display: block; }
.frame { padding: 2mm; border-radius: 4.5mm; background: linear-gradient(140deg, rgba(255,255,255,.22), rgba(255,255,255,.04)); box-shadow: 0 30px 70px rgba(0,0,0,.55), 0 0 0 1px rgba(255,255,255,.08); }
.light .frame { background: #fff; box-shadow: 0 26px 60px rgba(13,13,18,.18), 0 0 0 1px rgba(13,13,18,.06); }
sup { font-size: 55%; font-weight: 600; opacity: .7; margin-left: .4mm; }
.brand { display: flex; align-items: center; gap: 8px; font-family: "Plus Jakarta Sans"; font-weight: 800; font-size: 14pt; }
.mark { width: 26px; height: 26px; border-radius: 7px; background: #fff; display: grid; place-items: center; }

/* 1 · capa */
.cover h1 { font-size: 58pt; line-height: .96; margin-top: 30mm; max-width: 175mm; }
.cover .sub { font-size: 13pt; line-height: 1.5; color: #b8b8c8; max-width: 128mm; margin-top: 8mm; }
.cover .tags { display: flex; flex-wrap: wrap; gap: 2.5mm; margin-top: 8mm; }
.tag { border: 1px solid rgba(255,255,255,.18); border-radius: 99px; padding: 1.8mm 4mm; font-size: 8.8pt; color: #e9e9f2; background: rgba(255,255,255,.04); }
.tag.g { border: 0; background: var(--grad); color: #fff; font-weight: 600; }
/* a tela fica inteira dentro da página: imagens cortadas pela borda somem no PDF */
.cover .hero { position: absolute; right: 10mm; bottom: 12mm; width: 162mm; transform: rotate(-4deg); }

/* 2 · problema */
.p2 h2 { font-size: 46pt; line-height: .98; margin: 6mm 0 10mm; }
.stats { display: grid; grid-template-columns: 1fr 1fr; border-top: 2px solid var(--ink); }
.stat { padding: 7mm 6mm 7mm 0; border-bottom: 1px solid #cfcfc8; }
.stat:nth-child(odd) { border-right: 1px solid #cfcfc8; }
.stat:nth-child(even) { padding-left: 6mm; }
.stat .n { font-family: "Plus Jakarta Sans"; font-weight: 800; font-size: 62pt; line-height: .9; letter-spacing: -0.05em; }
.stat p { font-size: 10.5pt; line-height: 1.45; color: var(--ink2); margin-top: 3mm; max-width: 80mm; }
.band { position: absolute; left: 0; right: 0; bottom: 0; height: 62mm; background: var(--night); color: #fff; padding: 11mm 16mm; display: grid; grid-template-columns: auto 1fr; gap: 8mm; align-items: center; }
.band .big { font-family: "Plus Jakarta Sans"; font-weight: 800; font-size: 64pt; line-height: 1; letter-spacing: -0.05em; }
.band p { font-size: 13pt; line-height: 1.45; color: #d4d4e0; }
.band b { color: #fff; }

/* 3 · ideia */
.p3 h2 { font-size: 15pt; font-weight: 700; color: #b8b8c8; letter-spacing: -0.01em; margin-top: 4mm; }
.verb { display: grid; grid-template-columns: 34mm 1fr; gap: 6mm; padding: 9mm 0; border-top: 1px solid rgba(255,255,255,.12); }
.verb:first-of-type { margin-top: 8mm; }
.verb .k { font-family: "Plus Jakarta Sans"; font-weight: 800; font-size: 54pt; line-height: .9; color: transparent; -webkit-text-stroke: 1.2px rgba(255,255,255,.4); }
.verb h3 { font-size: 40pt; line-height: 1; letter-spacing: -0.04em; }
.verb p { font-size: 11pt; line-height: 1.5; color: #c4c4d2; margin-top: 3mm; max-width: 120mm; }
.verb .get { display: flex; flex-wrap: wrap; gap: 2mm; margin-top: 4mm; }

/* 4 · diferenciais */
.p4 h2 { font-size: 44pt; line-height: .98; margin: 6mm 0 9mm; }
.tiles { display: grid; grid-template-columns: 1fr 1fr; gap: 4.5mm; }
.tile { background: #fff; border-radius: 4mm; padding: 6mm 6mm 6mm; position: relative; overflow: hidden; box-shadow: 0 1px 0 rgba(13,13,18,.04); }
.tile::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 1.6mm; background: var(--grad); }
.tile .i { font-family: "Plus Jakarta Sans"; font-weight: 800; font-size: 9pt; color: #9a9aa6; letter-spacing: .1em; }
.tile h3 { font-size: 15pt; line-height: 1.15; margin: 1.5mm 0 2mm; letter-spacing: -0.02em; }
.tile p { font-size: 9.6pt; line-height: 1.5; color: var(--ink2); }

/* 5 · produto: uma tela grande + duas menores, cada uma com a sua legenda */
.p5 h2 { font-size: 40pt; line-height: .98; margin: 6mm 0 3mm; }
.p5 .sub { font-size: 11.5pt; color: #b8b8c8; max-width: 150mm; line-height: 1.5; }
.p5 .main { margin-top: 8mm; }
.p5 .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 7mm; margin-top: 7mm; }
.cap { margin-top: 3.5mm; }
.cap .n { font-family: "Plus Jakarta Sans"; font-weight: 800; font-size: 9pt; letter-spacing: .12em; color: #7d8dff; }
.cap b { display: block; font-family: "Plus Jakarta Sans"; font-size: 12pt; margin: .5mm 0 1mm; }
.cap span { font-size: 9pt; color: #a9a9bb; line-height: 1.45; }

/* 6 · priorização: gráfico inteiro + legenda dos quadrantes ao lado + tabela embaixo */
.p6 h2 { font-size: 32pt; line-height: 1.02; margin: 6mm 0 4mm; max-width: 178mm; }
.p6 .lead { font-size: 11.5pt; line-height: 1.55; color: var(--ink2); max-width: 170mm; }
.p6 .viz { display: grid; grid-template-columns: 1fr 46mm; gap: 6mm; margin-top: 8mm; align-items: stretch; }
.p6 .legend { display: grid; grid-template-rows: repeat(4, 1fr); gap: 3mm; }
.q { border-radius: 3mm; padding: 3.5mm 4mm; background: #fff; display: flex; flex-direction: column; justify-content: center; }
.q b { display: block; font-family: "Plus Jakarta Sans"; font-size: 11.5pt; }
.q span { font-size: 8.8pt; color: var(--ink2); line-height: 1.4; margin-top: .8mm; }
.q.hot { background: var(--night); color: #fff; } .q.hot span { color: #c4c4d2; }
.p6 .decide { margin-top: 5mm; border-left: 3px solid #3a55ff; padding: 1mm 0 1mm 4mm; font-size: 10.5pt; color: var(--ink2); line-height: 1.5; }
.p6 .decide b { color: var(--ink); }
.money { margin-top: 8mm; display: grid; grid-template-columns: 50mm 1fr; gap: 7mm; align-items: start; border-top: 2px solid var(--ink); padding-top: 5mm; }
.money h3 { font-size: 19pt; line-height: 1.05; margin-top: 1mm; }
.money table { width: 100%; border-collapse: collapse; font-size: 10pt; }
.money th { text-align: right; font-size: 7.5pt; letter-spacing: .12em; text-transform: uppercase; color: #6b6b75; padding: 1.4mm 2mm; border-bottom: 1px solid #bdbdb6; font-weight: 700; }
.money th:first-child, .money td:first-child { text-align: left; }
.money td { padding: 1.8mm 2mm; border-bottom: 1px solid #d6d6cf; text-align: right; font-variant-numeric: tabular-nums; }
.money .note { font-size: 8pt; color: #75757f; margin-top: 2mm; }

/* 7 · jornada + CTA */
.p7 h2 { font-size: 52pt; line-height: .95; margin: 6mm 0 10mm; }
.road { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3mm; position: relative; }
.road::before { content: ""; position: absolute; left: 0; right: 0; top: 4.2mm; height: 2px; background: var(--grad); }
.st { position: relative; padding-top: 12mm; }
.st::before { content: ""; position: absolute; top: 1.6mm; left: 0; width: 5.2mm; height: 5.2mm; border-radius: 50%; background: var(--night); border: 2px solid #fff; }
.st .w { font-size: 7.6pt; letter-spacing: .18em; text-transform: uppercase; color: #9c9cb4; font-weight: 700; }
.st b { display: block; font-family: "Plus Jakarta Sans"; font-size: 13pt; margin: 1.5mm 0; }
.st span { font-size: 9pt; color: #b9b9c9; line-height: 1.45; }
.cta { margin-top: 20mm; border-radius: 6mm; padding: 11mm 11mm; background: var(--grad); color: #fff; position: relative; overflow: hidden; }
.cta h3 { font-size: 34pt; line-height: 1; letter-spacing: -0.04em; }
.cta p { font-size: 12pt; line-height: 1.5; margin-top: 4mm; max-width: 140mm; color: rgba(255,255,255,.92); }
.cta .row { display: flex; gap: 3mm; margin-top: 7mm; flex-wrap: wrap; }
.cta .pill { background: #fff; color: var(--ink); border-radius: 99px; padding: 2.4mm 5mm; font-weight: 700; font-size: 10pt; }
.cta .pill.o { background: rgba(255,255,255,.14); color: #fff; border: 1px solid rgba(255,255,255,.4); }
.src { position: absolute; left: 16mm; right: 16mm; bottom: 9mm; font-size: 6.6pt; color: #6e6e80; line-height: 1.5; }
.src b { color: #9a9aac; }
</style></head><body>

<section class="pg dark cover">
  <div class="blob" style="width:150mm;height:150mm;background:radial-gradient(circle at center, #2f6bff 0%, #2f6bff99 25%, transparent 68%);left:-50mm;top:-40mm"></div>
  <div class="blob" style="width:120mm;height:120mm;background:radial-gradient(circle at center, #8b5cf6 0%, #8b5cf699 25%, transparent 68%);right:-30mm;top:60mm;opacity:.45"></div>
  <div class="blob" style="width:90mm;height:90mm;background:radial-gradient(circle at center, #22d3ee 0%, #22d3ee99 25%, transparent 68%);left:40mm;bottom:-30mm;opacity:.3"></div>
  <div style="position:relative">
    <div class="brand"><span class="mark"><svg width="15" height="15" viewBox="0 0 32 32"><path d="M7 24V8l9 10 9-10v16" fill="none" stroke="#111" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>moulis</div>
    <h1>Pare de adivinhar <span class="grad-text">por onde começar.</span></h1>
    <p class="sub">O Diagnóstico de Maturidade de Dados mostra onde os dados da empresa estão, o que trava o resultado e onde investir primeiro — em semanas.</p>
    <div class="tags"><span class="tag g">Diagnóstico em ~40 min</span><span class="tag">Ganho × esforço por área</span><span class="tag">Plano de 90 dias</span></div>
  </div>
  <div class="hero frame">${shot("14-priorizacao")}</div>
</section>

<section class="pg light p2">
  <div class="kick">O cenário</div>
  <h2>A IA chegou.<br/><span class="grad-text">A base de dados, não.</span></h2>
  <div class="stats">${STATS.map((s) => `<div class="stat"><div class="n">${s.n}${sup(s.r)}</div><p>${s.t}</p></div>`).join("")}</div>
  <div class="band">
    <div class="big grad-text">70%</div>
    <p>dos desafios de IA são de <b>pessoas e processos</b>, não de algoritmo.${sup(5)} E 43% dos líderes de dados apontam a qualidade e a prontidão dos dados como o maior obstáculo.${sup(6)} <b>Sem governança, a IA só acelera o erro.</b></p>
  </div>
</section>

<section class="pg dark p3">
  <div class="blob" style="width:140mm;height:140mm;background:radial-gradient(circle at center, #8b5cf6 0%, #8b5cf699 25%, transparent 68%);right:-60mm;top:-50mm;opacity:.35"></div>
  <div style="position:relative">
    <div class="kick">A ideia</div>
    <h2>Antes de investir em BI, automação ou IA, a empresa precisa saber três coisas.</h2>
    <div class="verb"><div class="k">01</div><div><h3>Medir<span class="grad-text">.</span></h3><p>Um diagnóstico objetivo, conduzido por um assistente de IA, mostra o nível de maturidade de 1 a 5 e — principalmente — o que impede o próximo nível.</p><div class="get"><span class="tag">Nível 1–5</span><span class="tag">8 capacidades</span><span class="tag">Qualidade dos dados por área</span></div></div></div>
    <div class="verb"><div class="k">02</div><div><h3>Priorizar<span class="grad-text">.</span></h3><p>A diretoria estima em faixas quanto cada área movimenta. O app cruza ganho e esforço e sugere a ordem de ataque. A palavra final é da diretoria.</p><div class="get"><span class="tag">Ganho × esforço</span><span class="tag">Ordem de ataque</span><span class="tag">Valor anual em jogo</span></div></div></div>
    <div class="verb"><div class="k">03</div><div><h3>Executar<span class="grad-text">.</span></h3><p>Um plano de 90 dias em três ondas, do tamanho do time: cada passo com o porquê, o responsável, o entregável e o prazo.</p><div class="get"><span class="tag">Plano de 90 dias</span><span class="tag">Prioridades com status</span><span class="tag">Glossário de KPIs</span></div></div></div>
  </div>
  <div class="pno">03</div>
</section>

<section class="pg light p4">
  <div class="kick">Por que é diferente</div>
  <h2>Feito para <span class="grad-text">decidir</span>,<br/>não para enfeitar slide.</h2>
  <div class="tiles">${STRENGTHS.map(([t, d], i) => `<div class="tile"><div class="i">${String(i + 1).padStart(2, "0")}</div><h3>${t}</h3><p>${d}</p></div>`).join("")}</div>
  <div class="pno">04</div>
</section>

<section class="pg dark p5">
  <div class="blob" style="width:160mm;height:160mm;background:radial-gradient(circle at center, #2f6bff 0%, #2f6bff99 25%, transparent 68%);left:-70mm;top:60mm;opacity:.35"></div>
  <div style="position:relative">
    <div class="kick">O produto</div>
    <h2>Simples para quem <span class="grad-text">responde.</span><br/>Claro para quem decide.</h2>
    <p class="sub">Perguntas objetivas com exemplos do setor, um assistente que conversa e explica, e um relatório que já sai com o plano.</p>
    <div class="main">
      <div class="frame">${shot("09-plano", { ratio: "1668 / 790" })}</div>
      <div class="cap"><div class="n">01</div><b>Relatório com o plano pronto</b><span>Nível de maturidade, o que o limita, leitura executiva e cada próximo passo com o porquê, o responsável e o prazo.</span></div>
    </div>
    <div class="pair">
      <div><div class="frame">${shot("05-perguntas", { ratio: "1668 / 990" })}</div><div class="cap"><div class="n">02</div><b>Perguntas que qualquer gestor responde</b><span>Quatro níveis, exemplos do setor, “Não sei” vale — e o assistente pode entrevistar.</span></div></div>
      <div><div class="frame">${shot("19-tour", { side: true, ratio: "2040 / 1210" })}</div><div class="cap"><div class="n">03</div><b>Tour guiado em cada tela</b><span>A tela se explica sozinha: autonomia desde o primeiro acesso.</span></div></div>
    </div>
  </div>
  <div class="pno">05</div>
</section>

<section class="pg light p6">
  <div class="kick">Priorização</div>
  <h2>A área mais atrasada nem sempre é a que traz <span class="grad-text">mais resultado.</span></h2>
  <p class="lead">Logística pode estar pior, mas o comercial ter mais reflexo na receita. O app junta a visão técnica do diagnóstico com a visão de negócio da diretoria — e mostra onde o dado vira dinheiro primeiro.</p>
  <div class="viz">
    <div class="frame">${shot("14-priorizacao")}</div>
    <div class="legend">
      <div class="q hot"><b>Atacar já</b><span>Muito ganho, pouco esforço</span></div>
      <div class="q"><b>Preparar</b><span>Muito ganho, mais esforço</span></div>
      <div class="q"><b>Ganho rápido</b><span>Menos ganho, pouco esforço</span></div>
      <div class="q"><b>Depois</b><span>Menos ganho, mais esforço</span></div>
    </div>
  </div>
  <p class="decide"><b>A palavra final é da diretoria.</b> O app sugere a ordem pelo ganho estimado; a diretoria reordena por qualquer motivo e registra o porquê.</p>
  <div class="money">
    <div><div class="kick" style="margin-bottom:2mm">Ordem de grandeza</div><h3>Quanto vale 1% da receita?</h3></div>
    <div>
      <table><thead><tr><th>Receita anual</th>${PCT.map((x) => `<th>${(x * 100).toLocaleString("pt-BR")}% da receita</th>`).join("")}</tr></thead>
      <tbody>${REV.map((v) => `<tr><td><b>${brl(v)}</b></td>${PCT.map((x) => `<td>${brl(v * x)}</td>`).join("")}</tr>`).join("")}</tbody></table>
      <div class="note">O prêmio se dados melhores ajudarem a recuperar de 0,5% a 2% da receita. Exercício, não promessa.</div>
    </div>
  </div>
  <div class="pno">06</div>
</section>

<section class="pg dark p7">
  <div class="blob" style="width:150mm;height:150mm;background:radial-gradient(circle at center, #8b5cf6 0%, #8b5cf699 25%, transparent 68%);left:-60mm;top:-60mm;opacity:.4"></div>
  <div class="blob" style="width:120mm;height:120mm;background:radial-gradient(circle at center, #22d3ee 0%, #22d3ee99 25%, transparent 68%);right:-50mm;top:30mm;opacity:.25"></div>
  <div style="position:relative">
    <div class="kick">Como funciona</div>
    <h2>De meses<br/>para <span class="grad-text">semanas.</span></h2>
    <div class="road">
      <div class="st"><div class="w">Semana 0</div><b>Início</b><span>30 minutos: acesso, tour guiado e contexto da empresa.</span></div>
      <div class="st"><div class="w">Semana 1</div><b>Diagnóstico</b><span>A empresa responde com as áreas, no próprio ritmo.</span></div>
      <div class="st"><div class="w">Semana 2</div><b>Priorização</b><span>A diretoria estima o ganho por área e decide a ordem.</span></div>
      <div class="st"><div class="w">Semana 3</div><b>Plano</b><span>Relatório, ordem de ataque e os primeiros passos com responsável.</span></div>
    </div>
    <div class="cta">
      <h3>Comece pelo diagnóstico.</h3>
      <p>Em três semanas a sua empresa sabe onde os dados estão, o que trava o resultado e onde investir primeiro — com um plano pronto para executar.</p>
      <div class="row"><span class="pill">Fale com a Moulis Advisory</span><span class="pill o">Piloto de 3 semanas</span></div>
    </div>
  </div>
  <div class="src"><b>Fontes.</b> ${SOURCES.map((s, i) => `${i + 1}. ${s}`).join(" ")} Pesquisas com populações e métodos diferentes; não se somam.</div>
</section>
</body></html>`;

writeFileSync(join(OUT, "marketing.html"), html);
console.log("docs/marketing/marketing.html gerado");

# Material de marketing

- `Moulis-Diagnostico-de-Dados.pdf` — apresentação comercial em 7 páginas (problema, ideia, diferenciais, produto, priorização, jornada e chamada para ação).
- `Moulis-Apresentacao.pptx` — a mesma narrativa em 13 slides 16:9, com notas do apresentador em cada slide. Fonte Arial (abre igual em PowerPoint, Keynote e Google Slides).

Para regenerar:

1. PDF: `node scripts/build-marketing.mjs` → gera `docs/marketing/marketing.html`; abra no Chrome → Imprimir → *Salvar como PDF*, A4, margens **nenhuma**, **Gráficos de fundo** ligado.
2. PPT: `python3 scripts/build-deck.py` (requer `python-pptx` e `Pillow`).

Os números de mercado citados têm a fonte na última página/slide; valores em reais são exercícios de ordem de grandeza, não promessa.

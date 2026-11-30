/**
 * Cards de solução empilhados no scroll (telas de uma coluna).
 *
 * Cada card fica preso (sticky) perto do topo e o próximo sobe por cima dele.
 * Enquanto é coberto, o card de baixo encolhe um pouco e escurece, dando a
 * sensação de pilha.
 *
 * O `top` de cada card é calculado aqui: se o card for mais alto que a tela,
 * o top fica negativo e ele só prende depois de mostrar o próprio fim — assim
 * os links "Saiba mais" e "Falar com a equipe" nunca ficam escondidos.
 */

const QUERY = '(max-width: 900px)';
const PASSO = 12; // px de "degrau" visível entre os cards da pilha

export function initStackCards(seletor = '.service-grid') {
  const grades = [...document.querySelectorAll(seletor)];
  if (!grades.length || typeof matchMedia !== 'function') return () => {};
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

  const mq = matchMedia(QUERY);
  let ativo = false;
  let frame = 0;
  let pilhas = [];

  const alturaHeader = () => {
    const v = getComputedStyle(document.documentElement).getPropertyValue('--header-h');
    return parseFloat(v) || 66;
  };

  function medir() {
    const topoBase = alturaHeader() + 14;
    const tela = window.innerHeight;
    pilhas = grades.map((grade) => {
      const cards = [...grade.querySelectorAll(':scope > .service-card')];
      return cards.map((card, i) => {
        const alto = card.offsetHeight;
        const ideal = topoBase + i * PASSO;
        const top = Math.min(ideal, tela - alto - 16);
        card.style.top = `${Math.round(top)}px`;
        return { card, alto, top };
      });
    });
  }

  function atualizar() {
    frame = 0;
    for (const pilha of pilhas) {
      for (let i = 0; i < pilha.length; i++) {
        const atual = pilha[i];
        const prox = pilha[i + 1];
        let cobre = 0;
        if (prox) {
          const topoProx = prox.card.getBoundingClientRect().top;
          // 0 quando o próximo ainda está uma tela abaixo; 1 quando chegou ao topo.
          const distancia = Math.max(window.innerHeight - atual.top, 1);
          cobre = 1 - (topoProx - atual.top) / distancia;
          cobre = Math.min(Math.max(cobre, 0), 1);
        }
        atual.card.style.setProperty('--cover', cobre.toFixed(3));
      }
    }
  }

  const agendar = () => { if (!frame) frame = requestAnimationFrame(atualizar); };
  const remedir = () => { if (ativo) { medir(); agendar(); } };

  function ligar() {
    if (ativo) return;
    ativo = true;
    grades.forEach((g) => g.classList.add('is-stacking'));
    medir();
    atualizar();
    window.addEventListener('scroll', agendar, { passive: true });
    window.addEventListener('resize', remedir);
  }

  function desligar() {
    if (!ativo) return;
    ativo = false;
    cancelAnimationFrame(frame);
    frame = 0;
    window.removeEventListener('scroll', agendar);
    window.removeEventListener('resize', remedir);
    grades.forEach((g) => {
      g.classList.remove('is-stacking');
      g.querySelectorAll('.service-card').forEach((c) => {
        c.style.removeProperty('top');
        c.style.removeProperty('--cover');
      });
    });
  }

  const avaliar = () => (mq.matches ? ligar() : desligar());
  avaliar();
  mq.addEventListener('change', avaliar);
  window.addEventListener('load', remedir, { once: true });
  document.fonts?.ready.then(remedir).catch(() => {});

  return () => { mq.removeEventListener('change', avaliar); desligar(); };
}

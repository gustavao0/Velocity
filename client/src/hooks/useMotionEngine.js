import { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';

const PALETA_CLARA = {
  bg: [245, 245, 243],
  surface: [255, 255, 255],
  elevated: [234, 234, 231],
  text: [14, 15, 18],
  muted: [85, 89, 99],
  pill: [245, 245, 243],
  pillAlpha: 0.86,
};

const PALETA_ESCURA = {
  bg: [11, 12, 14],
  surface: [20, 22, 26],
  elevated: [29, 32, 38],
  text: [245, 246, 248],
  muted: [157, 163, 174],
  pill: [12, 13, 16],
  pillAlpha: 0.8,
};

function misturarCanal(a, b, t) {
  return Math.round(a + (b - a) * t);
}

function misturarRgb(corClara, corEscura, t) {
  return `rgb(${misturarCanal(corClara[0], corEscura[0], t)}, ${misturarCanal(
    corClara[1],
    corEscura[1],
    t
  )}, ${misturarCanal(corClara[2], corEscura[2], t)})`;
}

/**
 * Rolagem com inércia macia padrão Porsche.
 */
export function useSmoothScroll() {
  useEffect(() => {
    const reduzMovimento = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (reduzMovimento) return undefined;

    const lenis = new Lenis({
      duration: 1.08,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.96,
    });

    let rafId = null;
    function raf(time) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);
}

/**
 * Arraste horizontal com o mouse em qualquer carrossel (.editorial-rail).
 */
export function useGlobalDragScroll() {
  useEffect(() => {
    let trilhoAtivo = null;
    let inicioX = 0;
    let scrollInicial = 0;
    let moveu = false;

    function aoPressionar(e) {
      if (e.button !== 0) return;
      const trilho = e.target.closest('.editorial-rail');
      if (!trilho) return;

      trilhoAtivo = trilho;
      inicioX = e.pageX;
      scrollInicial = trilho.scrollLeft;
      moveu = false;
      trilho.classList.add('is-dragging');
    }

    function aoMover(e) {
      if (!trilhoAtivo) return;
      const deltaX = e.pageX - inicioX;
      if (Math.abs(deltaX) > 6) moveu = true;
      if (moveu) {
        e.preventDefault();
        trilhoAtivo.scrollLeft = scrollInicial - deltaX * 1.25;
      }
    }

    function aoSoltar() {
      if (!trilhoAtivo) return;
      trilhoAtivo.classList.remove('is-dragging');
      setTimeout(() => {
        moveu = false;
      }, 40);
      trilhoAtivo = null;
    }

    function bloquearCliqueSeArrastou(e) {
      if (moveu && e.target.closest('.editorial-rail')) {
        e.preventDefault();
        e.stopPropagation();
      }
    }

    function bloquearFantasmaImagem(e) {
      if (e.target.closest('.editorial-rail')) e.preventDefault();
    }

    window.addEventListener('mousedown', aoPressionar);
    window.addEventListener('mousemove', aoMover, { passive: false });
    window.addEventListener('mouseup', aoSoltar);
    window.addEventListener('click', bloquearCliqueSeArrastou, true);
    window.addEventListener('dragstart', bloquearFantasmaImagem);

    return () => {
      window.removeEventListener('mousedown', aoPressionar);
      window.removeEventListener('mousemove', aoMover);
      window.removeEventListener('mouseup', aoSoltar);
      window.removeEventListener('click', bloquearCliqueSeArrastou, true);
      window.removeEventListener('dragstart', bloquearFantasmaImagem);
    };
  }, []);
}

/**
 * Motor contínuo de atmosfera vinculado à posição do scroll:
 * elimina 100% o efeito "acende e apaga", interpolando gradualmente o fundo,
 * textos e bordas ao longo de uma faixa suave de 440px entre seções claras e escuras.
 */
export function useAtmosphereObserver(dependencia = '') {
  useEffect(() => {
    const raiz = document.documentElement;
    let misturaAlvo = 1;
    let misturaAtual = 1;
    let rafId = null;
    let inicializado = false;

    function aplicarMisturaCss(t) {
      const limpo = Math.max(0, Math.min(1, t));
      raiz.style.setProperty('--atmo-bg', misturarRgb(PALETA_CLARA.bg, PALETA_ESCURA.bg, limpo));
      raiz.style.setProperty(
        '--atmo-surface',
        misturarRgb(PALETA_CLARA.surface, PALETA_ESCURA.surface, limpo)
      );
      raiz.style.setProperty(
        '--atmo-surface-elevated',
        misturarRgb(PALETA_CLARA.elevated, PALETA_ESCURA.elevated, limpo)
      );
      raiz.style.setProperty(
        '--atmo-text',
        misturarRgb(PALETA_CLARA.text, PALETA_ESCURA.text, limpo)
      );
      raiz.style.setProperty(
        '--atmo-text-muted',
        misturarRgb(PALETA_CLARA.muted, PALETA_ESCURA.muted, limpo)
      );

      const canalBorda = misturarCanal(14, 255, limpo);
      raiz.style.setProperty('--atmo-border', `rgba(${canalBorda}, ${canalBorda}, ${canalBorda}, 0.12)`);
      raiz.style.setProperty(
        '--atmo-border-strong',
        `rgba(${canalBorda}, ${canalBorda}, ${canalBorda}, 0.27)`
      );

      const rPill = misturarCanal(PALETA_CLARA.pill[0], PALETA_ESCURA.pill[0], limpo);
      const gPill = misturarCanal(PALETA_CLARA.pill[1], PALETA_ESCURA.pill[1], limpo);
      const bPill = misturarCanal(PALETA_CLARA.pill[2], PALETA_ESCURA.pill[2], limpo);
      const aPill = (
        PALETA_CLARA.pillAlpha +
        (PALETA_ESCURA.pillAlpha - PALETA_CLARA.pillAlpha) * limpo
      ).toFixed(2);
      raiz.style.setProperty('--atmo-pill-bg', `rgba(${rPill}, ${gPill}, ${bPill}, ${aPill})`);

      const temaBinario = limpo >= 0.5 ? 'dark' : 'light';
      if (raiz.getAttribute('data-atmosphere') !== temaBinario) {
        raiz.setAttribute('data-atmosphere', temaBinario);
      }
    }

    function calcularAlvoPeloScroll() {
      const secoes = Array.from(
        document.querySelectorAll('[data-atmosphere-section]')
      );

      if (!secoes.length) return 1;

      const linhaLeitura = window.innerHeight * 0.45;
      const faixaSuave = Math.max(260, window.innerHeight * 0.46);

      const pesoSecao = (el) =>
        el.getAttribute('data-atmosphere-section') === 'light' ? 0 : 1;

      let valor = pesoSecao(secoes[0]);

      for (let i = 0; i < secoes.length - 1; i += 1) {
        const fronteiraY = secoes[i + 1].getBoundingClientRect().top;
        const bruto =
          (linhaLeitura - (fronteiraY - faixaSuave * 0.5)) / faixaSuave;
        const restrito = Math.max(0, Math.min(1, bruto));
        // Curva Hermite smoothstep para fusão orgânica sem degrau
        const suave = restrito * restrito * (3 - 2 * restrito);
        const proximoPeso = pesoSecao(secoes[i + 1]);
        valor += (proximoPeso - valor) * suave;
      }

      return valor;
    }

    function animarTransicao() {
      rafId = null;
      const diferenca = misturaAlvo - misturaAtual;

      if (Math.abs(diferenca) < 0.002) {
        misturaAtual = misturaAlvo;
        aplicarMisturaCss(misturaAtual);
        return;
      }

      misturaAtual += diferenca * 0.14;
      aplicarMisturaCss(misturaAtual);
      rafId = requestAnimationFrame(animarTransicao);
    }

    function atualizarAtmosfera() {
      misturaAlvo = calcularAlvoPeloScroll();
      if (!inicializado) {
        inicializado = true;
        misturaAtual = misturaAlvo;
        aplicarMisturaCss(misturaAtual);
        return;
      }
      if (!rafId) {
        rafId = requestAnimationFrame(animarTransicao);
      }
    }

    atualizarAtmosfera();
    window.addEventListener('scroll', atualizarAtmosfera, { passive: true });
    window.addEventListener('resize', atualizarAtmosfera);

    const mutacaoObserver = new MutationObserver(atualizarAtmosfera);
    mutacaoObserver.observe(document.body, { childList: true, subtree: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', atualizarAtmosfera);
      window.removeEventListener('resize', atualizarAtmosfera);
      mutacaoObserver.disconnect();
    };
  }, [dependencia]);
}

/**
 * Animações de entrada e saída 100% reversíveis:
 * acontecem tanto ao descer quanto ao subir a página.
 */
export function useScrollReveal(dependencia = '') {
  useEffect(() => {
    const reduzMovimento = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const observados = new WeakSet();

    const observer = new IntersectionObserver(
      (entradas) => {
        entradas.forEach((entrada) => {
          const el = entrada.target;
          if (entrada.isIntersecting) {
            el.classList.remove('is-above');
            el.classList.add('is-revealed');
          } else {
            el.classList.remove('is-revealed');
            if (entrada.boundingClientRect.top < 0) {
              el.classList.add('is-above');
            } else {
              el.classList.remove('is-above');
            }
          }
        });
      },
      { rootMargin: '-4% 0px -6% 0px', threshold: 0.06 }
    );

    function registrarElementos() {
      const elementos = document.querySelectorAll('[data-reveal]');
      elementos.forEach((el) => {
        if (reduzMovimento) {
          el.classList.add('is-revealed');
          return;
        }
        if (!observados.has(el)) {
          observados.add(el);
          observer.observe(el);
        }
      });
    }

    registrarElementos();
    const mutacao = new MutationObserver(registrarElementos);
    mutacao.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutacao.disconnect();
    };
  }, [dependencia]);
}

/**
 * Odômetro numérico reversível (reinicia e gira sempre que entra na tela, subindo ou descendo).
 */
export function useOdometer(valorAlvo, { duracao = 920, decimais = 0 } = {}) {
  const elementoRef = useRef(null);
  const [valorAtual, setValorAtual] = useState(0);
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    const no = elementoRef.current;
    if (!no) return undefined;

    const observer = new IntersectionObserver(
      (entradas) => {
        const naTela = Boolean(entradas[0]?.isIntersecting);
        setVisivel(naTela);
        if (!naTela) setValorAtual(0);
      },
      { threshold: 0.22 }
    );

    observer.observe(no);
    return () => observer.disconnect();
  }, [valorAlvo]);

  useEffect(() => {
    if (!visivel) return undefined;

    const alvo = Number(valorAlvo) || 0;
    let rafId = null;
    const inicio = performance.now();

    function animar(agora) {
      const progresso = Math.min((agora - inicio) / duracao, 1);
      const curva = 1 - Math.pow(1 - progresso, 3);
      setValorAtual(alvo * curva);

      if (progresso < 1) {
        rafId = requestAnimationFrame(animar);
      } else {
        setValorAtual(alvo);
      }
    }

    rafId = requestAnimationFrame(animar);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [visivel, valorAlvo, duracao]);

  const valorFormatado = Number(valorAtual).toLocaleString('pt-BR', {
    minimumFractionDigits: decimais,
    maximumFractionDigits: decimais,
  });

  return { valorFormatado, elementoRef };
}
import { useEffect, useRef, useState } from 'react';

/**
 * Observa seções marcadas com data-atmosphere-section="dark" | "light" | "graphite"
 * e alterna suavemente a atmosfera global da página (estilo Porsche) durante o scroll.
 */
export function useAtmosphereObserver(dependencia = '') {
  useEffect(() => {
    const raiz = document.documentElement;
    const secoes = Array.from(
      document.querySelectorAll('[data-atmosphere-section]')
    );

    if (!secoes.length) {
      raiz.setAttribute('data-atmosphere', 'dark');
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entradas) => {
        const visiveis = entradas
          .filter((entrada) => entrada.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visiveis.length > 0) {
          const tema = visiveis[0].target.getAttribute('data-atmosphere-section');
          if (tema) {
            raiz.setAttribute('data-atmosphere', tema);
          }
        }
      },
      {
        rootMargin: '-36% 0px -46% 0px',
        threshold: [0, 0.2, 0.5],
      }
    );

    secoes.forEach((secao) => observer.observe(secao));

    return () => {
      observer.disconnect();
      raiz.setAttribute('data-atmosphere', 'dark');
    };
  }, [dependencia]);
}

/**
 * Revela elementos marcados com [data-reveal] assim que entram na área visível da tela.
 */
export function useScrollReveal(dependencia = '') {
  useEffect(() => {
    const elementos = Array.from(document.querySelectorAll('[data-reveal]'));
    if (!elementos.length) return undefined;

    const reduzMovimento = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (reduzMovimento) {
      elementos.forEach((el) => el.classList.add('is-revealed'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entradas) => {
        entradas.forEach((entrada) => {
          if (entrada.isIntersecting) {
            entrada.target.classList.add('is-revealed');
            observer.unobserve(entrada.target);
          }
        });
      },
      {
        rootMargin: '0px 0px -10% 0px',
        threshold: 0.12,
      }
    );

    elementos.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [dependencia]);
}

/**
 * Odômetro animado estilo velocímetro Porsche: dispara de 0 até o número real
 * assim que o bloco de telemetria entra na visão do usuário.
 */
export function useOdometer(valorAlvo, { duracao = 1350, decimais = 0 } = {}) {
  const elementoRef = useRef(null);
  const [valorAtual, setValorAtual] = useState(0);
  const [jaDisparou, setJaDisparou] = useState(false);

  useEffect(() => {
    setValorAtual(0);
    setJaDisparou(false);
  }, [valorAlvo]);

  useEffect(() => {
    const no = elementoRef.current;
    if (!no || jaDisparou) return undefined;

    const observer = new IntersectionObserver(
      (entradas) => {
        if (entradas[0]?.isIntersecting) {
          setJaDisparou(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35 }
    );

    observer.observe(no);
    return () => observer.disconnect();
  }, [jaDisparou, valorAlvo]);

  useEffect(() => {
    if (!jaDisparou) return undefined;

    const alvoNumerico = Number(valorAlvo) || 0;
    const reduzMovimento = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (reduzMovimento) {
      setValorAtual(alvoNumerico);
      return undefined;
    }

    let quadroId = null;
    const inicio = performance.now();

    function animar(agora) {
      const decorrido = agora - inicio;
      const progresso = Math.min(decorrido / duracao, 1);
      const suavizado = 1 - Math.pow(1 - progresso, 3);
      setValorAtual(alvoNumerico * suavizado);

      if (progresso < 1) {
        quadroId = requestAnimationFrame(animar);
      } else {
        setValorAtual(alvoNumerico);
      }
    }

    quadroId = requestAnimationFrame(animar);
    return () => {
      if (quadroId) cancelAnimationFrame(quadroId);
    };
  }, [jaDisparou, valorAlvo, duracao]);

  const valorFormatado = Number(valorAtual).toLocaleString('pt-BR', {
    minimumFractionDigits: decimais,
    maximumFractionDigits: decimais,
  });

  return { valorFormatado, elementoRef };
}
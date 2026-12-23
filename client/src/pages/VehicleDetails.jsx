import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  buscarVeiculoPorSlug,
  buscarVeiculos,
  enviarAssetVeiculo,
} from '../services/api.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import {
  useAtmosphereObserver,
  useScrollReveal,
} from '../hooks/useMotionEngine.js';
import { criarSintetizadorMotor } from '../utils/engineAudioSynth.js';
import BrandLogo from '../components/BrandLogo.jsx';
import './VehicleDetails.css';

const VehicleStudio3D = lazy(() => import('../components/VehicleStudio3D.jsx'));

const SECOES_ANCORA = [
  { id: 'performance', pt: 'Performance', en: 'Performance' },
  { id: 'destaques', pt: 'Destaques', en: 'Highlights' },
  { id: 'engenharia', pt: 'Engenharia', en: 'Engineering' },
  { id: 'acustica', pt: 'Som Real', en: 'Real Sound' },
  { id: 'perspectivas', pt: 'Estúdio 3D', en: '3D Studio' },
  { id: 'comparar', pt: 'Comparar', en: 'Compare' },
];

const DIGITOS_ROLETE = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
];

const BARRAS_REPOUSO = Array.from(
  { length: 28 },
  (_, idx) => 15 + ((idx * 13) % 18)
);

function RollingOdometerRow({
  valor,
  decimais = 0,
  unidade,
  legenda,
  detalhe,
  locale = 'pt-BR',
}) {
  const linhaRef = useRef(null);
  const [girando, setGirando] = useState(false);

  const textoAlvo = useMemo(
    () =>
      Number(valor || 0).toLocaleString(locale, {
        minimumFractionDigits: decimais,
        maximumFractionDigits: decimais,
      }),
    [valor, decimais, locale]
  );

  useEffect(() => {
    const elemento = linhaRef.current;
    if (!elemento) return undefined;

    let timerId = null;
    const observer = new IntersectionObserver(
      (entradas) => {
        const entrada = entradas[0];
        if (!entrada) return;

        if (timerId) clearTimeout(timerId);
        if (entrada.isIntersecting) {
          timerId = setTimeout(() => setGirando(true), 55);
        } else {
          setGirando(false);
        }
      },
      { threshold: 0.22, rootMargin: '-4% 0px -4% 0px' }
    );

    observer.observe(elemento);
    return () => {
      observer.disconnect();
      if (timerId) clearTimeout(timerId);
    };
  }, [textoAlvo]);

  const caracteres = textoAlvo.split('');

  return (
    <div className="gt-odometer-row" ref={linhaRef}>
      <div
        className="gt-odometer-figure"
        aria-label={`${textoAlvo} ${unidade}`}
      >
        <span className="gt-reel-group" aria-hidden="true">
          {caracteres.map((char, idx) => {
            if (!/\d/.test(char)) {
              return (
                <span key={`sep-${idx}`} className="gt-reel-sep">
                  {char}
                </span>
              );
            }

            const digito = Number(char);
            const deslocamento = girando ? (10 + digito) * 5 : 0;

            return (
              <span key={`dig-${idx}`} className="gt-reel-window">
                <span
                  className={`gt-reel-track ${girando ? 'is-rolling' : ''}`}
                  style={{
                    transform: `translate3d(0, -${deslocamento}%, 0)`,
                    transitionDelay: girando ? `${idx * 55}ms` : '0ms',
                  }}
                >
                  {DIGITOS_ROLETE.map((num, nIdx) => (
                    <span key={nIdx} className="gt-reel-digit">
                      {num}
                    </span>
                  ))}
                </span>
              </span>
            );
          })}
        </span>
        <span className="gt-odometer-unit">{unidade}</span>
      </div>

      <div className="gt-odometer-meta">
        <span className="gt-odometer-label">{legenda}</span>
        {detalhe && <span className="gt-odometer-sub">{detalhe}</span>}
      </div>
    </div>
  );
}

function VehicleDetails() {
  const { slug } = useParams();
  const { tx, ehIngles, traduzirVeiculo } = useLanguage();
  const localeNum = ehIngles ? 'en-US' : 'pt-BR';

  const [veiculoBruto, setVeiculoBruto] = useState(null);
  const [catalogoBruto, setCatalogoBruto] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [naoEncontrado, setNaoEncontrado] = useState(false);
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);

  const [secaoAtiva, setSecaoAtiva] = useState('performance');
  const [topoNavbar, setTopoNavbar] = useState(74);
  const [abaEngenharia, setAbaEngenharia] = useState('exterior');
  const [corAtivaId, setCorAtivaId] = useState(null);
  const [rodaAtivaId, setRodaAtivaId] = useState(null);
  const [comparado1Slug, setComparado1Slug] = useState('');
  const [comparado2Slug, setComparado2Slug] = useState('');

  const sintetizadorRef = useRef(null);
  const inputAudioRef = useRef(null);
  const [rpmAtual, setRpmAtual] = useState(900);
  const [ouvindoMotor, setOuvindoMotor] = useState(false);
  const [barrasSom, setBarrasSom] = useState(BARRAS_REPOUSO);
  const [energiaSom, setEnergiaSom] = useState(0);
  const [possuiAudioReal, setPossuiAudioReal] = useState(false);
  const [nomeAudioCustom, setNomeAudioCustom] = useState('');
  const [salvandoAudio, setSalvandoAudio] = useState(false);

  const veiculo = useMemo(
    () => traduzirVeiculo(veiculoBruto),
    [veiculoBruto, traduzirVeiculo]
  );

  const catalogo = useMemo(
    () => catalogoBruto.map((item) => traduzirVeiculo(item)),
    [catalogoBruto, traduzirVeiculo]
  );

  useAtmosphereObserver(`${slug}-${Boolean(veiculoBruto)}`);
  useScrollReveal(`${slug}-${Boolean(veiculoBruto)}-${carregando}`);

  useEffect(() => {
    function sincronizarTopo() {
      setTopoNavbar(window.scrollY > 24 ? 64 : 74);
    }
    sincronizarTopo();
    window.addEventListener('scroll', sincronizarTopo, { passive: true });
    return () => window.removeEventListener('scroll', sincronizarTopo);
  }, []);

  useEffect(() => {
    let ativo = true;

    async function carregarDados() {
      setCarregando(true);
      setNaoEncontrado(false);
      setErro('');
      setNomeAudioCustom('');

      try {
        const [dadosVeiculo, listaCompleta] = await Promise.all([
          buscarVeiculoPorSlug(slug),
          buscarVeiculos().catch(() => []),
        ]);

        if (!ativo) return;

        setVeiculoBruto(dadosVeiculo);
        setCatalogoBruto(listaCompleta);
        setCorAtivaId(dadosVeiculo.colors?.[0]?.id || null);
        setRodaAtivaId(dadosVeiculo.wheels?.[0]?.id || null);
        setAbaEngenharia(dadosVeiculo.technicalTabs?.[0]?.id || 'exterior');

        const outros = listaCompleta.filter(
          (item) => item.slug !== dadosVeiculo.slug
        );
        setComparado1Slug(outros[0]?.slug || '');
        setComparado2Slug(outros[1]?.slug || '');
      } catch (err) {
        if (!ativo) return;
        if (err.message.includes('404')) {
          setNaoEncontrado(true);
        } else {
          setErro(
            tx(
              'Não foi possível conectar ao servidor unificado em http://localhost:3000. Confirme se o iniciar.bat (ou node dev.mjs) está em execução.',
              'Could not connect to the unified server at http://localhost:3000. Please ensure iniciar.bat (or node dev.mjs) is running.'
            )
          );
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    carregarDados();
    return () => {
      ativo = false;
    };
  }, [slug, tentativa]);

  useEffect(() => {
    if (!veiculoBruto) return undefined;

    const synth = criarSintetizadorMotor(veiculoBruto);
    sintetizadorRef.current = synth;
    setRpmAtual(synth.idleRpm);
    setOuvindoMotor(false);
    setBarrasSom(BARRAS_REPOUSO);
    setEnergiaSom(0);
    setPossuiAudioReal(synth.temAudioReal());

    return () => {
      synth.destruir();
      sintetizadorRef.current = null;
    };
  }, [veiculoBruto]);

  useEffect(() => {
    if (!veiculoBruto) return undefined;

    const elementos = SECOES_ANCORA.map((s) =>
      document.getElementById(s.id)
    ).filter(Boolean);
    if (!elementos.length) return undefined;

    const observer = new IntersectionObserver(
      (entradas) => {
        const visivel = entradas
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

        if (visivel?.target?.id) {
          setSecaoAtiva(visivel.target.id);
        }
      },
      { rootMargin: '-28% 0px -55% 0px', threshold: [0, 0.25, 0.5] }
    );

    elementos.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [veiculoBruto]);

  const corAtiva = useMemo(() => {
    const lista = veiculo?.colors || [];
    return lista.find((c) => c.id === corAtivaId) || lista[0] || null;
  }, [veiculo, corAtivaId]);

  const rodaAtiva = useMemo(() => {
    const lista = veiculo?.wheels || [];
    return lista.find((r) => r.id === rodaAtivaId) || lista[0] || null;
  }, [veiculo, rodaAtivaId]);

  const outrosVeiculos = useMemo(
    () => catalogo.filter((item) => item.slug !== veiculo?.slug),
    [catalogo, veiculo]
  );

  const comparado1 =
    outrosVeiculos.find((item) => item.slug === comparado1Slug) || null;
  const comparado2 =
    outrosVeiculos.find((item) => item.slug === comparado2Slug) || null;

  function irParaSecao(id) {
    const alvo = document.getElementById(id);
    if (!alvo) return;
    const offset = alvo.getBoundingClientRect().top + window.scrollY - 122;
    window.scrollTo({ top: offset, behavior: 'smooth' });
  }

  function atualizarTelemetriaAcustica(novoRpm, ativo, barras, energia) {
    setRpmAtual(novoRpm);
    setOuvindoMotor(ativo);
    if (Array.isArray(barras)) setBarrasSom(barras);
    setEnergiaSom(typeof energia === 'number' ? energia : 0);
  }

  function iniciarAceleracao() {
    if (!sintetizadorRef.current) return;
    const iniciou = sintetizadorRef.current.iniciar(atualizarTelemetriaAcustica);
    if (iniciou) setOuvindoMotor(true);
  }

  function pararAceleracao() {
    if (!sintetizadorRef.current) return;
    sintetizadorRef.current.parar(atualizarTelemetriaAcustica);
  }

  async function aoCarregarAudioLocal(e) {
    const arquivo = e.target.files?.[0];
    if (!arquivo || !sintetizadorRef.current || !veiculoBruto) return;

    const ok = sintetizadorRef.current.substituirArquivoLocal(arquivo);
    if (ok) {
      setPossuiAudioReal(true);
      setNomeAudioCustom(arquivo.name);
    }

    setSalvandoAudio(true);
    try {
      const resp = await enviarAssetVeiculo(veiculoBruto.slug, 'engine', arquivo);
      if (resp?.vehicle) {
        setVeiculoBruto(resp.vehicle);
      }
    } catch {
      // Mantém reprodução local caso a gravação falhe
    } finally {
      setSalvandoAudio(false);
      e.target.value = '';
    }
  }

  if (carregando) {
    return (
      <section className="gt-status-screen" data-atmosphere-section="light">
        <div className="container">
          <p className="gt-kicker">
            {tx('Sincronizando Engenharia', 'Syncing Engineering')}
          </p>
          <h1 className="gt-status-title">
            {tx('Carregando dossiê do veículo...', 'Loading vehicle dossier...')}
          </h1>
        </div>
      </section>
    );
  }

  if (naoEncontrado) {
    return (
      <section className="gt-status-screen" data-atmosphere-section="light">
        <div className="container">
          <p className="gt-kicker">{tx('Código 404', 'Error 404')}</p>
          <h1 className="gt-status-title">
            {tx('Veículo não encontrado', 'Vehicle not found')}
          </h1>
          <p className="gt-body-copy">
            {tx(
              'Nenhum modelo com o identificador informado faz parte da coleção oficial da Velocity.',
              'No vehicle matching this identifier is part of the official Velocity lineup.'
            )}
          </p>
          <div className="gt-cta-group">
            <Link to="/collection" className="gt-btn gt-btn-solid-dark">
              {tx('Voltar para a Coleção', 'Back to Collection')}
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (erro || !veiculo) {
    return (
      <section className="gt-status-screen" data-atmosphere-section="light">
        <div className="container">
          <p className="gt-kicker">
            {tx('Conexão Offline', 'Connection Offline')}
          </p>
          <h1 className="gt-status-title">
            {tx('Servidor local não detectado', 'Local server not detected')}
          </h1>
          <p className="gt-body-copy">{erro}</p>
          <div className="gt-cta-group">
            <button
              type="button"
              className="gt-btn gt-btn-solid-dark"
              onClick={() => setTentativa((v) => v + 1)}
            >
              {tx('Tentar novamente', 'Try again')}
            </button>
            <Link to="/collection" className="gt-btn gt-btn-hairline-dark">
              {tx('Coleção', 'Collection')}
            </Link>
          </div>
        </div>
      </section>
    );
  }

  // Recorte 3D de perfil apenas para a abertura estilo Porsche
  const temRecorteHero = Boolean(veiculo.assets?.profileImage);
  const fotoHero = veiculo.assets?.profileImage || veiculo.assets?.cardImage;

  // Recorte 3D frontal apenas para o Odômetro e para a Câmara de Som Real
  const temRecorteFrontal = Boolean(veiculo.assets?.frontImage);
  const fotoFrontal =
    veiculo.assets?.frontImage ||
    veiculo.assets?.cardImage ||
    veiculo.assets?.gallery?.[0];

  // Conjunto exclusivo de FOTOGRAFIAS REAIS para Destaques, Engenharia e Comparar
  const fotosReais = [
    ...(veiculo.assets?.gallery || []),
    veiculo.assets?.cardImage,
    veiculo.assets?.heroImage,
  ].filter(Boolean);

  const abasTecnicas = veiculo.technicalTabs || [];
  const abaSelecionada =
    abasTecnicas.find((item) => item.id === abaEngenharia) || abasTecnicas[0];

  const cartoesDestaques = [
    ...(veiculo.highlights || []).map((h, i) => ({
      id: `hl-${i}`,
      tag: h.tag,
      title: h.title,
      description: h.description,
      image: fotosReais[i % Math.max(1, fotosReais.length)] || veiculo.assets?.cardImage,
    })),
    ...abasTecnicas.map((t, i) => ({
      id: `tb-${t.id}`,
      tag: `${t.label} · ${t.metricValue}`,
      title: t.title,
      description: t.description,
      image:
        fotosReais[
          (i + (veiculo.highlights?.length || 0)) % Math.max(1, fotosReais.length)
        ] || veiculo.assets?.cardImage,
    })),
  ];

  const redlineRpm =
    veiculo.soundProfile?.redlineRpm || veiculo.telemetry?.maxRpm || 7500;
  const percentualRpm = Math.min(
    100,
    Math.max(6, (rpmAtual / redlineRpm) * 100)
  );

  return (
    <div
      className="gt-page"
      style={{
        '--subnav-top': `${topoNavbar}px`,
        '--car-paint': corAtiva?.hex || '#d5001c',
      }}
    >
      {/* SUB-BARRA FIXA PADRÃO PORSCHE */}
      <div className="gt-subnav">
        <div className="container gt-subnav-inner">
          <div className="gt-subnav-identity">
            <Link to="/collection" className="gt-subnav-back">
              ← {tx('Modelos', 'Models')}
            </Link>
            <span className="gt-subnav-divider" aria-hidden="true" />
            <BrandLogo slug={veiculo.brandSlug} size={16} />
            <span className="gt-subnav-model">
              {veiculo.brandName} <strong>{veiculo.name}</strong>
            </span>
            <span className="gt-subnav-gen">{veiculo.generation}</span>
          </div>

          <nav
            className="gt-subnav-links"
            aria-label={tx('Seções do veículo', 'Vehicle sections')}
          >
            {SECOES_ANCORA.map((secao) => (
              <button
                key={secao.id}
                type="button"
                className={`gt-subnav-link ${
                  secaoAtiva === secao.id ? 'is-active' : ''
                }`}
                onClick={() => irParaSecao(secao.id)}
              >
                {ehIngles ? secao.en : secao.pt}
              </button>
            ))}
          </nav>

          <div className="gt-subnav-cta">
            <Link
              to={`/configurator/${veiculo.slug}`}
              className="gt-subnav-config-btn"
            >
              {tx('Configurar', 'Configure')}
            </Link>
          </div>
        </div>
      </div>

      {/* =======================================================
          ZONA CLARA 1: HERO -> PERFORMANCE -> DESTAQUES -> ENGENHARIA
         ======================================================= */}

      {/* 1. PALCO DE PERFIL PURO ESTILO PORSCHE */}
      <section className="gt-hero-studio" data-atmosphere-section="light">
        <div className="container">
          <div
            className={`gt-hero-composition ${
              temRecorteHero ? 'has-cutout' : 'has-photo-stage'
            }`}
          >
            <div
              className="gt-hero-monument"
              data-reveal="fade"
              aria-hidden="true"
            >
              {veiculo.heroBadge || veiculo.name}
            </div>

            <div
              className="gt-hero-vehicle-stage"
              data-reveal="up"
              style={{ '--reveal-delay': '90ms' }}
            >
              {fotoHero && (
                <img
                  src={fotoHero}
                  alt={`${veiculo.brandName} ${veiculo.name}`}
                  className={
                    temRecorteHero ? 'gt-hero-cutout-img' : 'gt-hero-photo'
                  }
                />
              )}
            </div>
          </div>

          <div className="gt-hero-caption-block" data-reveal="up">
            <div className="gt-hero-main-info">
              <div className="gt-hero-pills-row">
                <span className="gt-powertrain-pill">{veiculo.engine}</span>
                <span className="gt-powertrain-pill is-outline">
                  {veiculo.category}
                </span>
              </div>
              <h1 className="gt-hero-model-title">
                {veiculo.brandName} {veiculo.name}
              </h1>
              <p className="gt-hero-tagline">{veiculo.tagline}</p>
            </div>

            <div className="gt-hero-cta-col">
              <div className="gt-cta-group">
                <button
                  type="button"
                  className="gt-btn gt-btn-solid-dark"
                  onClick={() => irParaSecao('perspectivas')}
                >
                  {tx('Mudar pintura e girar em 3D', 'Change paint & spin in 3D')}
                </button>
                <Link
                  to={`/configurator/${veiculo.slug}`}
                  className="gt-btn gt-btn-hairline-dark"
                >
                  {tx('Configurador completo', 'Full configurator')}
                </Link>
              </div>
              <p className="gt-hero-sub-spec">
                {veiculo.drivetrain} · {veiculo.transmission}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ODÔMETRO REVERSÍVEL + CARRO DE FRENTE SEM FUNDO */}
      <section
        id="performance"
        className="gt-telemetry-section"
        data-atmosphere-section="light"
      >
        <div className="container">
          <div className="gt-telemetry-layout">
            <div className="gt-telemetry-numbers" data-reveal="up">
              <RollingOdometerRow
                valor={veiculo.telemetry?.zeroToHundred || 0}
                decimais={1}
                unidade="s"
                locale={localeNum}
                legenda={tx(
                  'Aceleração de 0 a 100 km/h',
                  'Acceleration 0 – 100 km/h'
                )}
                detalhe={veiculo.drivetrain}
              />

              <RollingOdometerRow
                valor={veiculo.telemetry?.powerCv || 0}
                decimais={0}
                unidade={tx('cv', 'hp')}
                locale={localeNum}
                legenda={tx(
                  `Potência máxima (${Math.round(
                    (veiculo.telemetry?.powerCv || 0) * 0.7355
                  )} kW)`,
                  `Maximum output (${Math.round(
                    (veiculo.telemetry?.powerCv || 0) * 0.7355
                  )} kW)`
                )}
                detalhe={tx(
                  `Torque de ${veiculo.telemetry?.torqueNm} Nm · Giro máximo de ${veiculo.telemetry?.maxRpm?.toLocaleString(
                    localeNum
                  )} rpm`,
                  `${veiculo.telemetry?.torqueNm} Nm torque · ${veiculo.telemetry?.maxRpm?.toLocaleString(
                    localeNum
                  )} rpm redline`
                )}
              />

              <RollingOdometerRow
                valor={veiculo.telemetry?.topSpeedKmh || 0}
                decimais={0}
                unidade="km/h"
                locale={localeNum}
                legenda={tx('Velocidade máxima', 'Top track speed')}
                detalhe={veiculo.engine}
              />

              <div className="gt-telemetry-actions">
                <button
                  type="button"
                  className="gt-btn gt-btn-hairline-dark"
                  onClick={() => irParaSecao('engenharia')}
                >
                  {tx(
                    'Dados técnicos de engenharia',
                    'Technical engineering specs'
                  )}
                </button>
              </div>
            </div>

            <div className="gt-telemetry-visual" data-reveal="up">
              <div
                className={
                  temRecorteFrontal
                    ? 'gt-telemetry-cutout-wrap'
                    : 'gt-telemetry-clean-frame'
                }
              >
                {fotoFrontal && (
                  <img
                    src={fotoFrontal}
                    alt={`${veiculo.brandName} ${veiculo.name} — ${tx(
                      'visão frontal',
                      'front view'
                    )}`}
                    loading="lazy"
                  />
                )}
              </div>
              <p className="gt-photo-caption">{veiculo.summary}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. DESTAQUES COM FOTOGRAFIAS REAIS (MANTÉM FUNDO CLARO — SEM TRANSIÇÃO PRECOCE) */}
      <section
        id="destaques"
        className="gt-highlights-section"
        data-atmosphere-section="light"
      >
        <div className="container">
          <div className="gt-highlights-top" data-reveal="up">
            <div>
              <p className="gt-section-label is-dark">
                {tx('Destaques', 'Highlights')}
              </p>
              <h2 className="gt-section-heading is-dark">
                {tx(
                  `A essência mecânica do ${veiculo.name}.`,
                  `The mechanical essence of the ${veiculo.name}.`
                )}
              </h2>
            </div>
            <span className="gt-drag-hint">
              {tx('Clique e puxe para o lado →', 'Click and drag sideways →')}
            </span>
          </div>

          <div className="editorial-rail gt-highlights-rail" data-reveal="up">
            {cartoesDestaques.map((card) => (
              <article key={card.id} className="gt-rail-card">
                <div className="gt-rail-card-media">
                  {card.image && (
                    <img
                      src={card.image}
                      alt={`${veiculo.name} - ${card.title}`}
                      loading="lazy"
                    />
                  )}
                </div>
                <div className="gt-rail-card-body">
                  <span className="gt-rail-card-tag">{card.tag}</span>
                  <h3 className="gt-rail-card-title">{card.title}</h3>
                  <p className="gt-rail-card-desc">{card.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. DOSSIÊ DE ENGENHARIA EM ABAS COM FOTOGRAFIAS REAIS (MANTÉM FUNDO CLARO) */}
      {abasTecnicas.length > 0 && abaSelecionada && (
        <section
          id="engenharia"
          className="gt-engineering-section"
          data-atmosphere-section="light"
        >
          <div className="container">
            <div className="gt-engineering-header" data-reveal="up">
              <p className="gt-section-label is-dark">
                {tx('Engenharia em Detalhe', 'Engineering in Detail')}
              </p>
              <h2 className="gt-section-heading is-dark">
                {tx('Forma guiada pela função.', 'Form guided by function.')}
              </h2>

              <div
                className="gt-tabs-bar"
                role="tablist"
                aria-label={tx(
                  'Áreas técnicas do veículo',
                  'Technical areas of the vehicle'
                )}
              >
                {abasTecnicas.map((aba) => (
                  <button
                    key={aba.id}
                    type="button"
                    role="tab"
                    aria-selected={abaSelecionada.id === aba.id}
                    className={`gt-tab-btn ${
                      abaSelecionada.id === aba.id ? 'is-active' : ''
                    }`}
                    onClick={() => setAbaEngenharia(aba.id)}
                  >
                    {aba.label}
                  </button>
                ))}
              </div>
            </div>

            <div key={abaSelecionada.id} className="gt-tab-panel">
              <div className="gt-tab-copy">
                <span className="gt-tab-category">{abaSelecionada.label}</span>
                <h3 className="gt-tab-title">{abaSelecionada.title}</h3>
                <p className="gt-tab-description">
                  {abaSelecionada.description}
                </p>

                <div className="gt-tab-metric-block">
                  <span className="gt-tab-metric-value">
                    {abaSelecionada.metricValue}
                  </span>
                  <span className="gt-tab-metric-label">
                    {abaSelecionada.metricLabel}
                  </span>
                </div>
              </div>

              <div className="gt-tab-visual">
                {fotosReais.length > 0 && (
                  <img
                    src={
                      abaSelecionada.id === 'exterior'
                        ? fotosReais[0]
                        : abaSelecionada.id === 'chassis'
                          ? fotosReais[1] || fotosReais[0]
                          : fotosReais[2] || fotosReais[0]
                    }
                    alt={`${abaSelecionada.label} - ${veiculo.name}`}
                  />
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* =======================================================
          1ª TRANSIÇÃO (CLARO -> ESCURO): SOM REAL + ESTÚDIO 3D
         ======================================================= */}

      {/* 5. CÂMARA ACÚSTICA REAL + VISÃO FRONTAL ANIMADA DO VEÍCULO */}
      <section
        id="acustica"
        className="gt-sound-section"
        data-atmosphere-section="dark"
      >
        <div className="container">
          <div
            className="gt-sound-grid"
            data-reveal="up"
            style={{ '--rev-energy': energiaSom.toFixed(3) }}
          >
            <div className="gt-sound-info">
              <p className="gt-section-label">
                {tx('Acústica Real em Corrida', 'Real Track Acoustics')}
              </p>
              <h2 className="gt-section-heading">
                {tx(
                  `Assinatura sonora a até ${redlineRpm.toLocaleString(localeNum)} rpm.`,
                  `Acoustic signature up to ${redlineRpm.toLocaleString(localeNum)} rpm.`
                )}
              </h2>

              {fotoFrontal && (
                <div
                  className={`gt-sound-front-stage ${
                    ouvindoMotor ? 'is-revving' : ''
                  } ${temRecorteFrontal ? 'is-cutout' : 'is-framed'}`}
                >
                  <div className="gt-sound-front-glow" aria-hidden="true" />
                  <img
                    src={fotoFrontal}
                    alt={`${veiculo.brandName} ${veiculo.name}`}
                    className="gt-sound-front-img"
                    loading="lazy"
                  />
                </div>
              )}

              <p className="gt-sound-character">
                {veiculo.soundProfile?.character}
              </p>
              <p className="gt-sound-arch">
                {veiculo.soundProfile?.architecture} · {veiculo.engine}
              </p>

              <div className="gt-custom-audio-row">
                <button
                  type="button"
                  className="gt-audio-upload-btn"
                  disabled={salvandoAudio}
                  onClick={() => inputAudioRef.current?.click()}
                >
                  {salvandoAudio
                    ? tx('Gravando áudio...', 'Saving audio...')
                    : tx(
                        'Substituir áudio do motor (.mp3 / .wav)',
                        'Replace engine audio (.mp3 / .wav)'
                      )}
                </button>
                <input
                  ref={inputAudioRef}
                  type="file"
                  accept="audio/*"
                  style={{ display: 'none' }}
                  onChange={aoCarregarAudioLocal}
                />
                <span className="gt-audio-source-tag">
                  {nomeAudioCustom
                    ? tx(
                        `Áudio instalado: ${nomeAudioCustom}`,
                        `Installed audio: ${nomeAudioCustom}`
                      )
                    : possuiAudioReal
                      ? tx(
                          'Gravação longa de motor real sincronizada',
                          'Long real engine recording synchronized'
                        )
                      : tx(
                          `Adicione engine.mp3 em public/media/${veiculo.slug}/`,
                          `Add engine.mp3 in public/media/${veiculo.slug}/`
                        )}
                </span>
              </div>
            </div>

            <div
              className={`gt-tachometer-console ${
                ouvindoMotor ? 'is-revving' : ''
              }`}
            >
              <div className="gt-tach-header">
                <span className="gt-tach-status">
                  {ouvindoMotor
                    ? tx('Aceleração real ativa', 'Live engine acceleration')
                    : possuiAudioReal
                      ? tx('Câmara acústica pronta', 'Acoustic chamber ready')
                      : tx('Aguardando arquivo de áudio', 'Awaiting audio file')}
                </span>
                <div className="gt-tach-rpm-readout">
                  <strong>{rpmAtual.toLocaleString(localeNum)}</strong>
                  <span>RPM</span>
                </div>
              </div>

              <div className="gt-tach-bar-track" aria-hidden="true">
                <div
                  className={`gt-tach-bar-fill ${
                    percentualRpm > 85 ? 'is-redline' : ''
                  }`}
                  style={{ width: `${percentualRpm}%` }}
                />
              </div>

              <div className="gt-waveform" aria-hidden="true">
                {barrasSom.map((altura, idx) => (
                  <span
                    key={idx}
                    className="gt-wave-bar"
                    style={{ height: `${altura}%` }}
                  />
                ))}
              </div>

              <button
                type="button"
                disabled={!possuiAudioReal}
                className={`gt-hold-sound-btn ${
                  ouvindoMotor ? 'is-active' : ''
                }`}
                onPointerDown={iniciarAceleracao}
                onPointerUp={pararAceleracao}
                onPointerLeave={pararAceleracao}
                onPointerCancel={pararAceleracao}
                onKeyDown={(e) => {
                  if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                    e.preventDefault();
                    iniciarAceleracao();
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    pararAceleracao();
                  }
                }}
              >
                <span className="gt-hold-dot" aria-hidden="true" />
                <span>
                  {!possuiAudioReal
                    ? tx(
                        'Selecione um áudio ao lado para ouvir',
                        'Select an audio file to listen'
                      )
                    : ouvindoMotor
                      ? tx('Ouvindo motor em giro alto...', 'Revving live engine...')
                      : tx(
                          'Mantenha pressionado para ouvir o som',
                          'Press and hold to hear the engine'
                        )}
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 6. ESTÚDIO INTERATIVO 3D (PERMANECE NA MESMA ZONA ESCURA DO SOM REAL) */}
      <section
        id="perspectivas"
        className="gt-studio-section"
        data-atmosphere-section="dark"
      >
        <div className="container">
          <div className="gt-studio-header" data-reveal="up">
            <div>
              <p className="gt-section-label">
                {tx('De Todas as Perspectivas', 'From Every Perspective')}
              </p>
              <h2 className="gt-section-heading">
                {tx(
                  `Gire o ${veiculo.name} em 3D e personalize em tempo real.`,
                  `Rotate the ${veiculo.name} in 3D and customize in real time.`
                )}
              </h2>
            </div>
            <Link
              to={`/configurator/${veiculo.slug}`}
              className="gt-btn gt-btn-solid-light"
            >
              {tx(
                'Abrir Configurador em Tela Cheia →',
                'Open Full-Screen Configurator →'
              )}
            </Link>
          </div>

          <div className="gt-studio-workspace" data-reveal="up">
            <Suspense
              fallback={
                <div className="gt-studio-loading">
                  <span>
                    {tx(
                      'Inicializando estúdio WebGL 3D...',
                      'Initializing WebGL 3D studio...'
                    )}
                  </span>
                </div>
              }
            >
              <VehicleStudio3D
                veiculo={veiculo}
                corSelecionada={corAtiva}
                rodaSelecionada={rodaAtiva}
                alturaMinima="520px"
              />
            </Suspense>

            <aside className="gt-studio-controls">
              <div className="gt-control-group">
                <span className="gt-control-heading">
                  {tx('Cores Exteriores de Fábrica', 'Factory Exterior Colors')}
                </span>
                <div className="gt-swatches-row">
                  {(veiculo.colors || []).map((cor) => (
                    <button
                      key={cor.id}
                      type="button"
                      className={`gt-swatch-btn ${
                        corAtiva?.id === cor.id ? 'is-selected' : ''
                      }`}
                      style={{ backgroundColor: cor.hex }}
                      title={`${cor.name} (${cor.finish})`}
                      aria-label={cor.name}
                      onClick={() => setCorAtivaId(cor.id)}
                    />
                  ))}
                </div>
                {corAtiva && (
                  <p className="gt-selected-caption">
                    <strong>{corAtiva.name}</strong> — {corAtiva.finish}
                  </p>
                )}
              </div>

              {(veiculo.wheels || []).length > 0 && (
                <div className="gt-control-group">
                  <span className="gt-control-heading">
                    {tx('Conjunto de Rodas', 'Wheel Sets')}
                  </span>
                  <div className="gt-wheels-list">
                    {veiculo.wheels.map((roda) => (
                      <button
                        key={roda.id}
                        type="button"
                        className={`gt-wheel-option ${
                          rodaAtiva?.id === roda.id ? 'is-selected' : ''
                        }`}
                        onClick={() => setRodaAtivaId(roda.id)}
                      >
                        <span
                          className="gt-wheel-dot"
                          style={{ backgroundColor: roda.hex }}
                          aria-hidden="true"
                        />
                        <span className="gt-wheel-info">
                          <strong>{roda.name}</strong>
                          <small>
                            {tx('Aro', 'Size')} {roda.size}
                          </small>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <Link
                to={`/configurator/${veiculo.slug}`}
                className="gt-btn gt-btn-solid-light gt-full-width"
              >
                {tx('Abrir Estúdio Completo', 'Open Full 3D Studio')}
              </Link>
            </aside>
          </div>
        </div>
      </section>

      {/* =======================================================
          2ª TRANSIÇÃO (ESCURO -> CLARO): COMPARATIVO COM FOTOS REAIS
         ======================================================= */}
      {outrosVeiculos.length >= 2 && (
        <section
          id="comparar"
          className="gt-compare-section"
          data-atmosphere-section="light"
        >
          <div className="container">
            <div className="gt-compare-header" data-reveal="up">
              <p className="gt-section-label is-dark">
                {tx('Comparativo Direto', 'Direct Comparison')}
              </p>
              <h2 className="gt-section-heading is-dark">
                {tx(
                  `Compare o ${veiculo.name} com a coleção.`,
                  `Compare the ${veiculo.name} across the lineup.`
                )}
              </h2>
            </div>

            <div className="gt-compare-table" data-reveal="up">
              {[
                {
                  fixo: true,
                  dados: veiculo,
                  slugAtual: veiculo.slug,
                  aoMudar: null,
                },
                {
                  fixo: false,
                  dados: comparado1,
                  slugAtual: comparado1Slug,
                  aoMudar: setComparado1Slug,
                },
                {
                  fixo: false,
                  dados: comparado2,
                  slugAtual: comparado2Slug,
                  aoMudar: setComparado2Slug,
                },
              ].map((coluna, idx) => {
                const item = coluna.dados;
                if (!item) return null;

                // Usa exclusivamente fotografia real no comparativo
                const fotoComparativo =
                  item.assets?.cardImage ||
                  item.assets?.gallery?.[0] ||
                  item.assets?.heroImage;

                return (
                  <div key={`${item.slug}-${idx}`} className="gt-compare-col">
                    <div className="gt-compare-selector-row">
                      {coluna.fixo ? (
                        <span className="gt-compare-current-tag">
                          {tx('Modelo atual', 'Current model')}
                        </span>
                      ) : (
                        <select
                          className="gt-compare-select"
                          value={coluna.slugAtual}
                          aria-label={tx(
                            'Selecionar modelo para comparar',
                            'Select model to compare'
                          )}
                          onChange={(e) => coluna.aoMudar(e.target.value)}
                        >
                          {outrosVeiculos.map((op) => (
                            <option key={op.slug} value={op.slug}>
                              {op.brandName} {op.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    <div className="gt-compare-thumb">
                      {fotoComparativo && (
                        <img
                          src={fotoComparativo}
                          alt={`${item.brandName} ${item.name}`}
                          loading="lazy"
                        />
                      )}
                    </div>

                    <h3 className="gt-compare-model-name">
                      {item.brandName} {item.name}
                    </h3>
                    <p className="gt-compare-category">{item.category}</p>

                    <dl className="gt-compare-specs">
                      <div>
                        <dt>0 – 100 km/h</dt>
                        <dd>
                          {item.telemetry?.zeroToHundred.toLocaleString(
                            localeNum,
                            {
                              minimumFractionDigits: 1,
                              maximumFractionDigits: 1,
                            }
                          )}{' '}
                          s
                        </dd>
                      </div>
                      <div>
                        <dt>{tx('Potência máxima', 'Maximum output')}</dt>
                        <dd>
                          {item.telemetry?.powerCv} {tx('cv', 'hp')}
                        </dd>
                      </div>
                      <div>
                        <dt>{tx('Torque máximo', 'Maximum torque')}</dt>
                        <dd>{item.telemetry?.torqueNm} Nm</dd>
                      </div>
                      <div>
                        <dt>{tx('Velocidade máxima', 'Top speed')}</dt>
                        <dd>{item.telemetry?.topSpeedKmh} km/h</dd>
                      </div>
                      <div>
                        <dt>{tx('Motor', 'Engine')}</dt>
                        <dd>{item.engine}</dd>
                      </div>
                      <div>
                        <dt>{tx('Tração', 'Drivetrain')}</dt>
                        <dd>{item.drivetrain}</dd>
                      </div>
                    </dl>

                    {!coluna.fixo && (
                      <Link
                        to={`/vehicle/${item.slug}`}
                        className="gt-btn gt-btn-hairline-dark gt-full-width"
                      >
                        {tx(`Explorar ${item.name}`, `Explore ${item.name}`)}
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default VehicleDetails;
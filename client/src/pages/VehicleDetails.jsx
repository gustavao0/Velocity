import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { buscarVeiculoPorSlug, buscarVeiculos } from '../services/api.js';
import {
  useAtmosphereObserver,
  useOdometer,
  useScrollReveal,
} from '../hooks/useMotionEngine.js';
import { criarSintetizadorMotor } from '../utils/engineAudioSynth.js';
import './VehicleDetails.css';

const VehicleStudio3D = lazy(() => import('../components/VehicleStudio3D.jsx'));

const SECOES_ANCORA = [
  { id: 'performance', label: 'Performance' },
  { id: 'destaques', label: 'Destaques' },
  { id: 'engenharia', label: 'Engenharia' },
  { id: 'acustica', label: 'Som' },
  { id: 'perspectivas', label: 'Estúdio 3D' },
  { id: 'comparar', label: 'Comparar' },
];

function OdometerRow({ valor, decimais = 0, unidade, legenda, detalhe }) {
  const { valorFormatado, elementoRef } = useOdometer(valor, {
    duracao: 1300,
    decimais,
  });

  return (
    <div className="gt-odometer-row" ref={elementoRef}>
      <div className="gt-odometer-figure">
        <span className="gt-odometer-number">{valorFormatado}</span>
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
  const [veiculo, setVeiculo] = useState(null);
  const [catalogo, setCatalogo] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [naoEncontrado, setNaoEncontrado] = useState(false);
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);

  const [secaoAtiva, setSecaoAtiva] = useState('performance');
  const [topoNavbar, setTopoNavbar] = useState(74);
  const [abaEngenharia, setAbaEngenharia] = useState('exterior');
  const [corAtiva, setCorAtiva] = useState(null);
  const [rodaAtiva, setRodaAtiva] = useState(null);
  const [comparado1Slug, setComparado1Slug] = useState('');
  const [comparado2Slug, setComparado2Slug] = useState('');

  const sintetizadorRef = useRef(null);
  const [rpmAtual, setRpmAtual] = useState(900);
  const [ouvindoMotor, setOuvindoMotor] = useState(false);

  useAtmosphereObserver(`${slug}-${Boolean(veiculo)}`);
  useScrollReveal(`${slug}-${Boolean(veiculo)}-${carregando}`);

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

      try {
        const [dadosVeiculo, listaCompleta] = await Promise.all([
          buscarVeiculoPorSlug(slug),
          buscarVeiculos().catch(() => []),
        ]);

        if (!ativo) return;

        setVeiculo(dadosVeiculo);
        setCatalogo(listaCompleta);
        setCorAtiva(dadosVeiculo.colors?.[0] || null);
        setRodaAtiva(dadosVeiculo.wheels?.[0] || null);
        setAbaEngenharia(dadosVeiculo.technicalTabs?.[0]?.id || 'exterior');

        const outros = listaCompleta.filter((item) => item.slug !== dadosVeiculo.slug);
        setComparado1Slug(outros[0]?.slug || '');
        setComparado2Slug(outros[1]?.slug || '');
      } catch (err) {
        if (!ativo) return;
        if (err.message.includes('404')) {
          setNaoEncontrado(true);
        } else {
          setErro(
            'Não foi possível conectar à API local (porta 3001). Confirme se o inicializador (iniciar.bat / dev.mjs) está em execução.'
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
    if (!veiculo) return undefined;

    const synth = criarSintetizadorMotor(veiculo);
    sintetizadorRef.current = synth;
    setRpmAtual(synth.idleRpm);
    setOuvindoMotor(false);

    return () => {
      synth.destruir();
      sintetizadorRef.current = null;
    };
  }, [veiculo]);

  useEffect(() => {
    if (!veiculo) return undefined;

    const elementos = SECOES_ANCORA.map((s) => document.getElementById(s.id)).filter(Boolean);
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
  }, [veiculo]);

  const outrosVeiculos = useMemo(
    () => catalogo.filter((item) => item.slug !== veiculo?.slug),
    [catalogo, veiculo]
  );

  const comparado1 = outrosVeiculos.find((item) => item.slug === comparado1Slug) || null;
  const comparado2 = outrosVeiculos.find((item) => item.slug === comparado2Slug) || null;

  function irParaSecao(id) {
    const alvo = document.getElementById(id);
    if (!alvo) return;
    const offset = alvo.getBoundingClientRect().top + window.scrollY - 122;
    window.scrollTo({ top: offset, behavior: 'smooth' });
  }

  function iniciarAceleracao() {
    if (!sintetizadorRef.current) return;
    setOuvindoMotor(true);
    sintetizadorRef.current.iniciar((novoRpm, ativo) => {
      setRpmAtual(novoRpm);
      setOuvindoMotor(ativo);
    });
  }

  function pararAceleracao() {
    if (!sintetizadorRef.current) return;
    sintetizadorRef.current.parar((novoRpm, ativo) => {
      setRpmAtual(novoRpm);
      setOuvindoMotor(ativo);
    });
  }

  if (carregando) {
    return (
      <section className="gt-status-screen" data-atmosphere-section="dark">
        <div className="container">
          <p className="gt-kicker">Sincronizando Engenharia</p>
          <h1 className="gt-status-title">Carregando dossiê do veículo...</h1>
        </div>
      </section>
    );
  }

  if (naoEncontrado) {
    return (
      <section className="gt-status-screen" data-atmosphere-section="dark">
        <div className="container">
          <p className="gt-kicker">Código 404</p>
          <h1 className="gt-status-title">Veículo não encontrado</h1>
          <p className="gt-body-copy">
            Nenhum modelo com o identificador <strong>{slug}</strong> faz parte
            da coleção oficial da Velocity.
          </p>
          <div className="gt-cta-group">
            <Link to="/collection" className="gt-btn gt-btn-solid-light">
              Voltar para a Coleção
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (erro || !veiculo) {
    return (
      <section className="gt-status-screen" data-atmosphere-section="dark">
        <div className="container">
          <p className="gt-kicker">Conexão Offline</p>
          <h1 className="gt-status-title">API local não detectada</h1>
          <p className="gt-body-copy">{erro}</p>
          <div className="gt-cta-group">
            <button
              type="button"
              className="gt-btn gt-btn-solid-light"
              onClick={() => setTentativa((v) => v + 1)}
            >
              Tentar novamente
            </button>
            <Link to="/collection" className="gt-btn gt-btn-hairline-light">
              Coleção
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const fotoHero = veiculo.assets?.profileImage || veiculo.assets?.cardImage;
  const fotoPerformance =
    veiculo.assets?.rearImage || veiculo.assets?.gallery?.[0] || fotoHero;
  const fotoNarrativa =
    veiculo.assets?.gallery?.[1] || veiculo.assets?.gallery?.[0] || fotoHero;

  const abasTecnicas = veiculo.technicalTabs || [];
  const abaSelecionada =
    abasTecnicas.find((item) => item.id === abaEngenharia) || abasTecnicas[0];

  const redlineRpm =
    veiculo.soundProfile?.redlineRpm || veiculo.telemetry?.maxRpm || 7000;
  const percentualRpm = Math.min(100, Math.max(6, (rpmAtual / redlineRpm) * 100));

  return (
    <div
      className="gt-page"
      style={{
        '--subnav-top': `${topoNavbar}px`,
        '--car-paint': corAtiva?.hex || '#d5001c',
      }}
    >
      {/* SUB-BARRA FIXA DO MODELO */}
      <div className="gt-subnav">
        <div className="container gt-subnav-inner">
          <div className="gt-subnav-identity">
            <Link to="/collection" className="gt-subnav-back" title="Voltar aos modelos">
              ← Modelos
            </Link>
            <span className="gt-subnav-divider" aria-hidden="true" />
            <span className="gt-subnav-model">
              {veiculo.brandName} <strong>{veiculo.name}</strong>
            </span>
            <span className="gt-subnav-gen">{veiculo.generation}</span>
          </div>

          <nav className="gt-subnav-links" aria-label="Seções do veículo">
            {SECOES_ANCORA.map((secao) => (
              <button
                key={secao.id}
                type="button"
                className={`gt-subnav-link ${secaoAtiva === secao.id ? 'is-active' : ''}`}
                onClick={() => irParaSecao(secao.id)}
              >
                {secao.label}
              </button>
            ))}
          </nav>

          <div className="gt-subnav-cta">
            <Link to={`/configurator/${veiculo.slug}`} className="gt-subnav-config-btn">
              Configurar
            </Link>
          </div>
        </div>
      </div>

      {/* 1. ABERTURA MONUMENTAL */}
      <section className="gt-hero" data-atmosphere-section="dark">
        <div className="container">
          <div className="gt-hero-stage-wrap">
            <div className="gt-hero-monument" aria-hidden="true">
              {veiculo.heroBadge || veiculo.name}
            </div>

            <div className="gt-hero-media-frame">
              {veiculo.assets?.heroVideo ? (
                <video
                  src={veiculo.assets.heroVideo}
                  className="gt-hero-media"
                  autoPlay
                  muted
                  loop
                  playsInline
                />
              ) : fotoHero ? (
                <img
                  src={fotoHero}
                  alt={`${veiculo.brandName} ${veiculo.name}`}
                  className={`gt-hero-media ${
                    veiculo.assets?.profileImage ? 'is-cutout' : 'is-editorial-photo'
                  }`}
                />
              ) : null}
            </div>
          </div>

          <div className="gt-hero-editorial-bar">
            <div className="gt-hero-titles">
              <p className="gt-hero-meta-line">
                {veiculo.brandName} · {veiculo.category} · Geração {veiculo.generation}
              </p>
              <h1 className="gt-hero-title">{veiculo.name}</h1>
              <p className="gt-hero-tagline">{veiculo.tagline}</p>
            </div>

            <div className="gt-hero-actions-col">
              <div className="gt-cta-group">
                <button
                  type="button"
                  className="gt-btn gt-btn-solid-light"
                  onClick={() => irParaSecao('perspectivas')}
                >
                  Girar em 3D e mudar pintura
                </button>
                <button
                  type="button"
                  className="gt-btn gt-btn-hairline-light"
                  onClick={() => irParaSecao('performance')}
                >
                  Dados técnicos
                </button>
              </div>
              <p className="gt-hero-powertrain-note">
                {veiculo.engine} · {veiculo.transmission}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. TELEMETRIA EM ODÔMETRO */}
      <section id="performance" className="gt-telemetry-section" data-atmosphere-section="light">
        <div className="container">
          <div className="gt-telemetry-layout">
            <div className="gt-telemetry-visual" data-reveal="up">
              <div className="gt-frameless-photo">
                {fotoPerformance && (
                  <img
                    src={fotoPerformance}
                    alt={`Traseira e perfil dinâmico do ${veiculo.name}`}
                    loading="lazy"
                  />
                )}
              </div>
              <p className="gt-photo-caption">{veiculo.summary}</p>
            </div>

            <div className="gt-telemetry-numbers" data-reveal="up">
              <OdometerRow
                valor={veiculo.telemetry?.zeroToHundred || 0}
                decimais={1}
                unidade="s"
                legenda="Aceleração de 0 a 100 km/h"
                detalhe={veiculo.drivetrain}
              />

              <OdometerRow
                valor={veiculo.telemetry?.powerCv || 0}
                decimais={0}
                unidade="cv"
                legenda={`Potência máxima (${Math.round((veiculo.telemetry?.powerCv || 0) * 0.7355)} kW)`}
                detalhe={`Torque máximo de ${veiculo.telemetry?.torqueNm} Nm · Corte a ${veiculo.telemetry?.maxRpm?.toLocaleString('pt-BR')} rpm`}
              />

              <OdometerRow
                valor={veiculo.telemetry?.topSpeedKmh || 0}
                decimais={0}
                unidade="km/h"
                legenda="Velocidade máxima em pista"
                detalhe={veiculo.engine}
              />

              <div className="gt-spec-strip">
                <div>
                  <span className="gt-spec-strip-label">Arquitetura</span>
                  <strong className="gt-spec-strip-val">{veiculo.engine}</strong>
                </div>
                <div>
                  <span className="gt-spec-strip-label">Transmissão</span>
                  <strong className="gt-spec-strip-val">{veiculo.transmission}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. MOSAICO EDITORIAL + DESTAQUES NUMERADOS */}
      <section id="destaques" className="gt-highlights-section" data-atmosphere-section="dark">
        <div className="container">
          <div className="gt-editorial-intro" data-reveal="up">
            <div>
              <p className="gt-section-label">Conceito e Arquitetura</p>
              <h2 className="gt-section-heading">
                Construído em torno de resposta mecânica pura.
              </h2>
            </div>
            <p className="gt-editorial-lead">{veiculo.summary}</p>
          </div>

          {fotoNarrativa && (
            <div className="gt-wide-cinema-frame" data-reveal="scale">
              <img
                src={fotoNarrativa}
                alt={`Detalhe de design do ${veiculo.brandName} ${veiculo.name}`}
                loading="lazy"
              />
            </div>
          )}

          <div className="gt-highlights-grid" data-reveal="up">
            {(veiculo.highlights || []).map((item, idx) => (
              <article key={item.title} className="gt-highlight-col">
                <span className="gt-highlight-index">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="gt-highlight-tag">{item.tag}</span>
                <h3 className="gt-highlight-title">{item.title}</h3>
                <p className="gt-highlight-desc">{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. ENGENHARIA INTERATIVA EM ABAS */}
      {abasTecnicas.length > 0 && abaSelecionada && (
        <section id="engenharia" className="gt-engineering-section" data-atmosphere-section="light">
          <div className="container">
            <div className="gt-engineering-header" data-reveal="up">
              <p className="gt-section-label is-dark">Dossiê de Engenharia</p>
              <h2 className="gt-section-heading is-dark">
                Cada milímetro tem função técnica.
              </h2>

              <div className="gt-tabs-bar" role="tablist" aria-label="Áreas técnicas do veículo">
                {abasTecnicas.map((aba) => (
                  <button
                    key={aba.id}
                    type="button"
                    role="tab"
                    aria-selected={abaSelecionada.id === aba.id}
                    className={`gt-tab-btn ${abaSelecionada.id === aba.id ? 'is-active' : ''}`}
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
                <p className="gt-tab-description">{abaSelecionada.description}</p>

                <div className="gt-tab-metric-block">
                  <span className="gt-tab-metric-value">{abaSelecionada.metricValue}</span>
                  <span className="gt-tab-metric-label">{abaSelecionada.metricLabel}</span>
                </div>
              </div>

              <div className="gt-tab-visual">
                {fotoHero && (
                  <img
                    src={
                      abaSelecionada.id === 'exterior'
                        ? fotoHero
                        : abaSelecionada.id === 'chassis'
                          ? fotoPerformance
                          : fotoNarrativa
                    }
                    alt={`${abaSelecionada.label} - ${veiculo.name}`}
                  />
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 5. CÂMARA ACÚSTICA */}
      <section id="acustica" className="gt-sound-section" data-atmosphere-section="dark">
        <div className="container">
          <div className="gt-sound-grid" data-reveal="up">
            <div className="gt-sound-info">
              <p className="gt-section-label">Assinatura Acústica</p>
              <h2 className="gt-section-heading">
                Efeito emocional a até {redlineRpm.toLocaleString('pt-BR')} rpm.
              </h2>
              <p className="gt-sound-character">{veiculo.soundProfile?.character}</p>
              <p className="gt-sound-arch">
                {veiculo.soundProfile?.architecture} · {veiculo.engine}
              </p>
            </div>

            <div className={`gt-tachometer-console ${ouvindoMotor ? 'is-revving' : ''}`}>
              <div className="gt-tach-header">
                <span className="gt-tach-status">
                  {ouvindoMotor ? 'Acelerador aberto' : 'Marcha lenta'}
                </span>
                <div className="gt-tach-rpm-readout">
                  <strong>{rpmAtual.toLocaleString('pt-BR')}</strong>
                  <span>RPM</span>
                </div>
              </div>

              <div className="gt-tach-bar-track" aria-hidden="true">
                <div
                  className={`gt-tach-bar-fill ${percentualRpm > 86 ? 'is-redline' : ''}`}
                  style={{ width: `${percentualRpm}%` }}
                />
              </div>

              <div className="gt-waveform" aria-hidden="true">
                {Array.from({ length: 28 }).map((_, idx) => {
                  const alturaBase = 16 + ((idx * 17) % 26);
                  const ganho = ouvindoMotor
                    ? (percentualRpm / 100) * (34 + ((idx * 23) % 48))
                    : 0;
                  return (
                    <span
                      key={idx}
                      className="gt-wave-bar"
                      style={{ height: `${Math.min(96, alturaBase + ganho)}%` }}
                    />
                  );
                })}
              </div>

              <button
                type="button"
                className={`gt-hold-sound-btn ${ouvindoMotor ? 'is-active' : ''}`}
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
                  {ouvindoMotor
                    ? 'Acelerando motor...'
                    : 'Mantenha pressionado para ouvir o som'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 6. ESTÚDIO INTERATIVO 3D / 360° EMBUTIDO NO PRÓPRIO VEÍCULO */}
      <section id="perspectivas" className="gt-studio-section" data-atmosphere-section="light">
        <div className="container">
          <div className="gt-studio-header" data-reveal="up">
            <div>
              <p className="gt-section-label is-dark">De Todas as Perspectivas</p>
              <h2 className="gt-section-heading is-dark">
                Gire o {veiculo.name} em 3D e personalize em tempo real.
              </h2>
            </div>
            <Link to={`/configurator/${veiculo.slug}`} className="gt-btn gt-btn-solid-dark">
              Abrir Configurador em Tela Cheia →
            </Link>
          </div>

          <div className="gt-studio-workspace" data-reveal="up">
            <Suspense
              fallback={
                <div className="gt-studio-turntable" style={{ minHeight: '520px' }}>
                  <div className="gt-studio-turntable-footer">
                    <span>Inicializando motor WebGL 3D...</span>
                  </div>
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
                <span className="gt-control-heading">Cores Exteriores de Fábrica</span>
                <div className="gt-swatches-row">
                  {(veiculo.colors || []).map((cor) => (
                    <button
                      key={cor.id}
                      type="button"
                      className={`gt-swatch-btn ${corAtiva?.id === cor.id ? 'is-selected' : ''}`}
                      style={{ backgroundColor: cor.hex }}
                      title={`${cor.name} (${cor.finish})`}
                      aria-label={cor.name}
                      onClick={() => setCorAtiva(cor)}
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
                  <span className="gt-control-heading">Conjunto de Rodas</span>
                  <div className="gt-wheels-list">
                    {veiculo.wheels.map((roda) => (
                      <button
                        key={roda.id}
                        type="button"
                        className={`gt-wheel-option ${rodaAtiva?.id === roda.id ? 'is-selected' : ''}`}
                        onClick={() => setRodaAtiva(roda)}
                      >
                        <span
                          className="gt-wheel-dot"
                          style={{ backgroundColor: roda.hex }}
                          aria-hidden="true"
                        />
                        <span className="gt-wheel-info">
                          <strong>{roda.name}</strong>
                          <small>Aro {roda.size}</small>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <Link
                to={`/configurator/${veiculo.slug}`}
                className="gt-btn gt-btn-solid-dark gt-full-width"
              >
                Abrir Estúdio Completo
              </Link>
            </aside>
          </div>
        </div>
      </section>

      {/* 7. COMPARATIVO LADO A LADO COM A COLEÇÃO */}
      {outrosVeiculos.length >= 2 && (
        <section id="comparar" className="gt-compare-section" data-atmosphere-section="light">
          <div className="container">
            <div className="gt-compare-header" data-reveal="up">
              <p className="gt-section-label is-dark">Comparativo Direto</p>
              <h2 className="gt-section-heading is-dark">
                Compare o {veiculo.name} com a coleção.
              </h2>
            </div>

            <div className="gt-compare-table" data-reveal="up">
              {[
                { fixo: true, dados: veiculo, slugAtual: veiculo.slug, aoMudar: null },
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

                return (
                  <div key={`${item.slug}-${idx}`} className="gt-compare-col">
                    <div className="gt-compare-selector-row">
                      {coluna.fixo ? (
                        <span className="gt-compare-current-tag">Em visualização</span>
                      ) : (
                        <select
                          className="gt-compare-select"
                          value={coluna.slugAtual}
                          aria-label="Selecionar modelo para comparar"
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
                      {item.assets?.cardImage && (
                        <img
                          src={item.assets.cardImage}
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
                          {item.telemetry?.zeroToHundred.toLocaleString('pt-BR', {
                            minimumFractionDigits: 1,
                          })}{' '}
                          s
                        </dd>
                      </div>
                      <div>
                        <dt>Potência máxima</dt>
                        <dd>{item.telemetry?.powerCv} cv</dd>
                      </div>
                      <div>
                        <dt>Torque máximo</dt>
                        <dd>{item.telemetry?.torqueNm} Nm</dd>
                      </div>
                      <div>
                        <dt>Velocidade máxima</dt>
                        <dd>{item.telemetry?.topSpeedKmh} km/h</dd>
                      </div>
                      <div>
                        <dt>Motor</dt>
                        <dd>{item.engine}</dd>
                      </div>
                      <div>
                        <dt>Tração</dt>
                        <dd>{item.drivetrain}</dd>
                      </div>
                    </dl>

                    {!coluna.fixo && (
                      <Link
                        to={`/vehicle/${item.slug}`}
                        className="gt-btn gt-btn-hairline-dark gt-full-width"
                      >
                        Explorar {item.name}
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export default VehicleDetails;
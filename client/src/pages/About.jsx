import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  buscarMarcas,
  buscarVeiculos,
  listarConfiguracoes,
} from '../services/api.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import {
  useAtmosphereObserver,
  useScrollReveal,
} from '../hooks/useMotionEngine.js';
import BrandLogo from '../components/BrandLogo.jsx';
import './About.css';

const PILARES_ENGENHARIA = [
  {
    num: '01',
    tagPt: 'Renderização Física WebGL',
    tagEn: 'Physical WebGL Rendering',
    tituloPt: 'Shaders PBR Automotivos & Decodificação DRACO Local',
    tituloEn: 'Automotive PBR Shaders & Local DRACO Decoding',
    descPt:
      'Motor Three.js com mapeamento tonal ACES Filmic, iluminação HDRI de estúdio e classificador espacial em duas passagens que isola carroceria e rodas para aplicar verniz clearcoat, perolizado ou fosco Magno sem travar a GPU.',
    descEn:
      'Three.js engine featuring ACES Filmic tone mapping, studio HDRI lighting and a two-pass spatial classifier isolating bodywork and rims to apply clearcoat, pearl or Magno matte finishes without blocking the GPU.',
    metricVal: '60 FPS',
    metricPt: 'WebGL sob demanda (Viewport-Gated) + VRAM otimizada',
    metricEn: 'Viewport-gated lazy WebGL + optimized GPU memory',
  },
  {
    num: '02',
    tagPt: 'Engenharia Acústica Real',
    tagEn: 'Real Acoustic Engineering',
    tituloPt: 'Câmara Sonora PCM com Espectro FFT de 28 Bandas',
    tituloEn: 'PCM Sound Chamber with 28-Band FFT Spectrum',
    descPt:
      'Zero sintetizadores artificiais: o sistema pré-decodifica gravações reais de motor via Web Audio API, remove silêncios iniciais por análise RMS e sincroniza o contagiros e a ressonância física do veículo em tempo real.',
    descEn:
      'Zero artificial synthesizers: the audio engine pre-decodes real exhaust recordings via Web Audio API, trims leading silence using RMS analysis and syncs the tachometer and vehicle resonance in real time.',
    metricVal: '8 / 8',
    metricPt: 'Motores reais gravados com resposta instantânea',
    metricEn: 'Recorded real engines with zero-latency trigger',
  },
  {
    num: '03',
    tagPt: 'Coreografia & Atmosfera',
    tagEn: 'Choreography & Atmosphere',
    tituloPt: 'Fusão Líquida de Cor no Scroll & Odômetro Reversível',
    tituloEn: 'Scroll-Linked RGB Fusion & Reversible Odometer',
    descPt:
      'Interpolação contínua de canais RGB acoplada à posição de rolagem com curva Hermite smoothstep — eliminando trocas bruscas de tema — combinada a roletes numéricos e revelações bidirecionais ao subir e descer.',
    descEn:
      'Continuous RGB channel interpolation bound to scroll position via Hermite smoothstep curves — eliminating harsh theme switches — paired with bidirectional mechanical odometer reels scrolling down or up.',
    metricVal: 'Smoothstep',
    metricPt: 'Inércia física Lenis + transições bidirecionais',
    metricEn: 'Lenis physical inertia + bidirectional transitions',
  },
  {
    num: '04',
    tagPt: 'Arquitetura Full Stack',
    tagEn: 'Full-Stack Architecture',
    tituloPt: 'API REST Node.js, Pipeline Binário & Velocity Code',
    tituloEn: 'Node.js REST API, Binary Pipeline & Velocity Code',
    descPt:
      'Backend Express responsável por inspecionar dinamicamente os diretórios de mídia de cada veículo, gravar recortes PNG/vídeos WebM gerados em estúdio offscreen e persistir configurações 3D compartilháveis por código.',
    descEn:
      'Express backend dynamically inspecting per-vehicle media directories, storing transparent PNG cutouts and WebM hover videos baked offscreen, and persisting shareable 3D builds via unique Velocity Codes.',
    metricVal: 'REST API',
    metricPt: 'Persistência real em disco + cache-busting automático',
    metricEn: 'Persistent disk storage + automatic cache-busting',
  },
];

const ESPECIFICACOES_STACK = [
  {
    camadaPt: 'Interface & Movimento',
    camadaEn: 'Frontend & Motion',
    tecnologias: 'React 18 · Vite · React Router · Lenis Smooth Scroll',
    detalhePt:
      'Arquitetura modular com Context API bilíngue (PT/EN), CSS Variables interpoladas em tempo real e carrosséis drag-to-scroll.',
    detalheEn:
      'Modular component architecture with bilingual Context API (PT/EN), real-time interpolated CSS Variables and drag-to-scroll rails.',
  },
  {
    camadaPt: 'Estúdio 3D & Mídia Offscreen',
    camadaEn: '3D Studio & Offscreen Media',
    tecnologias: 'Three.js · GLTFLoader · WebAssembly DRACO · MediaRecorder',
    detalhePt:
      'Carregamento assíncrono de malhas .GLB/.GLTF reais e estúdio fotográfico automatizado que gera recortes transparentes e vídeos silenciosos.',
    detalheEn:
      'Asynchronous loading of real .GLB/.GLTF meshes plus an automated offscreen photo studio baking transparent cutouts and silent hover videos.',
  },
  {
    camadaPt: 'Áudio & Telemetria Física',
    camadaEn: 'Audio & Physical Telemetry',
    tecnologias: 'Web Audio API · AnalyserNode FFT · PCM RMS Trimming',
    detalhePt:
      'Leitura de energia acústica em tempo real alimentando o espectro de 28 frequências, subida progressiva de RPM e vibração de chassi.',
    detalheEn:
      'Real-time acoustic energy extraction driving a 28-band frequency visualizer, progressive RPM climb and subtle chassis resonance.',
  },
  {
    camadaPt: 'Servidor & Persistência',
    camadaEn: 'Backend & Persistence',
    tecnologias: 'Node.js · Express · File System Binary Streams · REST JSON',
    detalhePt:
      'Endpoints dedicados para catálogo enriquecido, upload permanente de ativos 3D/áudio e gerenciamento completo de builds (Velocity Code).',
    detalheEn:
      'Dedicated endpoints for asset-enriched catalog delivery, permanent binary 3D/audio uploads and full CRUD management of Velocity Codes.',
  },
];

function About() {
  const { tx, traduzirVeiculo } = useLanguage();

  const [veiculosBrutos, setVeiculosBrutos] = useState([]);
  const [marcas, setMarcas] = useState([]);
  const [totalConfigs, setTotalConfigs] = useState(0);
  const [apiOnline, setApiOnline] = useState(true);

  useAtmosphereObserver(`${veiculosBrutos.length}-${marcas.length}`);
  useScrollReveal(`${veiculosBrutos.length}-${marcas.length}`);

  useEffect(() => {
    let ativo = true;

    Promise.all([
      buscarVeiculos(),
      buscarMarcas(),
      listarConfiguracoes().catch(() => []),
    ])
      .then(([listaVeiculos, listaMarcas, listaConfigs]) => {
        if (!ativo) return;
        setVeiculosBrutos(listaVeiculos);
        setMarcas(listaMarcas);
        setTotalConfigs(Array.isArray(listaConfigs) ? listaConfigs.length : 0);
        setApiOnline(true);
      })
      .catch(() => {
        if (ativo) setApiOnline(false);
      });

    return () => {
      ativo = false;
    };
  }, []);

  const veiculos = useMemo(
    () => veiculosBrutos.map((v) => traduzirVeiculo(v)),
    [veiculosBrutos, traduzirVeiculo]
  );

  const totalModelos3D = useMemo(
    () => veiculos.filter((v) => Boolean(v.assets?.model3d)).length || 8,
    [veiculos]
  );

  return (
    <div className="ab-page">
      {/* 1. HERO EDITORIAL ESCURO INTEGRADO AO HEADER */}
      <section className="ab-hero" data-atmosphere-section="dark">
        <div className="container">
          <div className="ab-hero-top-badge" data-reveal="up">
            <span
              className={`ab-status-dot ${apiOnline ? 'is-online' : 'is-offline'}`}
              aria-hidden="true"
            />
            <span>
              {apiOnline
                ? tx(
                    'Arquitetura Full Stack Ativa · API & Estúdio WebGL Sincronizados',
                    'Full-Stack Architecture Active · API & WebGL Studio Synchronized'
                  )
                : tx(
                    'Modo de Visualização Local · API na porta 3001',
                    'Local Preview Mode · API on port 3001'
                  )}
            </span>
          </div>

          <p className="ab-kicker" data-reveal="up">
            {tx(
              'Manifesto de Engenharia & Design',
              'Engineering & Design Manifesto'
            )}
          </p>

          <h1
            className="ab-hero-title"
            data-reveal="up"
            style={{ '--reveal-delay': '70ms' }}
          >
            {tx(
              'Precisão automotiva traduzida em software interativo.',
              'Automotive precision translated into interactive software.'
            )}
          </h1>

          <p
            className="ab-hero-lead"
            data-reveal="up"
            style={{ '--reveal-delay': '130ms' }}
          >
            {tx(
              'A Velocity nasceu com uma premissa clara: elevar a experiência de um portfólio Full Stack ao rigor editorial, acústico e tridimensional dos showrooms digitais das grandes fabricantes mundiais.',
              'Velocity was built on a clear premise: elevating a Full-Stack web application to the editorial, acoustic and three-dimensional rigor of flagship automotive digital showrooms.'
            )}
          </p>

          {/* Barra de métricas reais do ecossistema */}
          <div
            className="ab-metrics-strip"
            data-reveal="up"
            style={{ '--reveal-delay': '190ms' }}
          >
            <div className="ab-metric-item">
              <strong>{veiculos.length || 8}</strong>
              <span>
                {tx('Ícones Homologados', 'Curated Flagship Machines')}
              </span>
            </div>

            <div className="ab-metric-item">
              <strong>{marcas.length || 7}</strong>
              <span>
                {tx('Fabricantes Globais', 'Global Manufacturers')}
              </span>
            </div>

            <div className="ab-metric-item">
              <strong>{totalModelos3D} GLB</strong>
              <span>
                {tx('Malhas 3D PBR em Tempo Real', 'Real-Time PBR 3D Meshes')}
              </span>
            </div>

            <div className="ab-metric-item">
              <strong>{totalConfigs > 0 ? totalConfigs : 'CRUD'}</strong>
              <span>
                {totalConfigs > 0
                  ? tx(
                      'Builds Salvas via Velocity Code',
                      'Saved Velocity Code Builds'
                    )
                  : tx(
                      'Persistência Velocity Code Ativa',
                      'Velocity Code API Persistence'
                    )}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. OS 4 PILARES DE ENGENHARIA (FUSÃO SUAVE PARA FUNDO CLARO) */}
      <section className="ab-pillars-section" data-atmosphere-section="light">
        <div className="container">
          <div className="ab-section-header" data-reveal="up">
            <span className="ab-section-kicker">
              {tx('Arquitetura do Sistema', 'System Architecture')}
            </span>
            <h2 className="ab-section-title">
              {tx(
                'Quatro disciplinas integradas sob o mesmo chassi.',
                'Four engineering disciplines under a single chassis.'
              )}
            </h2>
          </div>

          <div className="ab-pillars-grid">
            {PILARES_ENGENHARIA.map((pilar, idx) => (
              <article
                key={pilar.num}
                className="ab-pillar-card"
                data-reveal="up"
                style={{ '--reveal-delay': `${(idx % 2) * 85}ms` }}
              >
                <div className="ab-pillar-top">
                  <span className="ab-pillar-num">{pilar.num}</span>
                  <span className="ab-pillar-tag">
                    {tx(pilar.tagPt, pilar.tagEn)}
                  </span>
                </div>

                <h3 className="ab-pillar-title">
                  {tx(pilar.tituloPt, pilar.tituloEn)}
                </h3>

                <p className="ab-pillar-desc">
                  {tx(pilar.descPt, pilar.descEn)}
                </p>

                <div className="ab-pillar-footer">
                  <strong>{pilar.metricVal}</strong>
                  <span>{tx(pilar.metricPt, pilar.metricEn)}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 3. CURADORIA DAS 7 MARCAS & TRILHO DE PERFIL DOS 8 VEÍCULOS */}
      <section className="ab-fleet-section" data-atmosphere-section="dark">
        <div className="container">
          <div className="ab-fleet-header" data-reveal="up">
            <div>
              <span className="ab-section-kicker is-muted">
                {tx('Curadoria Oficial', 'Official Curated Lineup')}
              </span>
              <h2 className="ab-section-title is-light">
                {tx(
                  'Sete escolas de engenharia. Oito assinaturas mecânicas.',
                  'Seven schools of engineering. Eight mechanical signatures.'
                )}
              </h2>
            </div>
            <span className="ab-drag-note">
              {tx('Arraste o showroom →', 'Drag showroom →')}
            </span>
          </div>

          {marcas.length > 0 && (
            <div className="ab-brands-bar" data-reveal="up">
              {marcas.map((marca) => (
                <div key={marca.slug} className="ab-brand-badge">
                  <BrandLogo slug={marca.slug} size={18} />
                  <span>{marca.name}</span>
                </div>
              ))}
            </div>
          )}

          {veiculos.length > 0 && (
            <div className="editorial-rail ab-fleet-rail" data-reveal="up">
              {veiculos.map((carro) => {
                const foto =
                  carro.assets?.profileImage || carro.assets?.cardImage;
                const ehRecorte = Boolean(carro.assets?.profileImage);

                return (
                  <Link
                    key={carro.slug}
                    to={`/vehicle/${carro.slug}`}
                    className="ab-fleet-card"
                  >
                    <div className="ab-fleet-card-top">
                      <div>
                        <span>{carro.brandName}</span>
                        <strong>{carro.name}</strong>
                      </div>
                      <span className="ab-fleet-power">
                        {carro.telemetry?.powerCv} {tx('cv', 'hp')}
                      </span>
                    </div>

                    <div
                      className={`ab-fleet-stage ${
                        ehRecorte ? 'is-cutout' : 'is-photo'
                      }`}
                    >
                      {foto && (
                        <img
                          src={foto}
                          alt={`${carro.brandName} ${carro.name}`}
                          loading="lazy"
                        />
                      )}
                    </div>

                    <div className="ab-fleet-card-bottom">
                      <span>{carro.engine}</span>
                      <span className="ab-fleet-arrow" aria-hidden="true">
                        →
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 4. RAIO-X DA STACK TECNOLÓGICA & CONVITE AO ESTÚDIO */}
      <section className="ab-stack-section" data-atmosphere-section="light">
        <div className="container">
          <div className="ab-section-header" data-reveal="up">
            <span className="ab-section-kicker">
              {tx('Especificações de Produção', 'Production Specifications')}
            </span>
            <h2 className="ab-section-title">
              {tx(
                'Ficha técnica da plataforma.',
                'Platform technical specification.'
              )}
            </h2>
          </div>

          <div className="ab-spec-table" data-reveal="up">
            {ESPECIFICACOES_STACK.map((linha, idx) => (
              <div key={idx} className="ab-spec-row">
                <div className="ab-spec-layer">
                  {tx(linha.camadaPt, linha.camadaEn)}
                </div>
                <div className="ab-spec-tech">{linha.tecnologias}</div>
                <div className="ab-spec-detail">
                  {tx(linha.detalhePt, linha.detalheEn)}
                </div>
              </div>
            ))}
          </div>

          <div className="ab-cta-banner" data-reveal="scale">
            <div className="ab-cta-copy">
              <span className="ab-section-kicker is-muted">
                Velocity Experience
              </span>
              <h3>
                {tx(
                  'Pronto para assumir o comando do estúdio?',
                  'Ready to take command of the studio?'
                )}
              </h3>
              <p>
                {tx(
                  'Explore a telemetria completa de cada veículo, ouça os motores reais em alta rotação ou personalize sua própria especificação em 3D.',
                  'Explore full vehicle telemetry, listen to real high-revving engines or build and save your own 3D specification.'
                )}
              </p>
            </div>

            <div className="ab-cta-actions">
              <Link to="/configurator" className="ab-btn-light">
                {tx('Abrir Velocity Studio 3D', 'Open Velocity 3D Studio')}
              </Link>
              <Link to="/collection" className="ab-btn-ghost">
                {tx('Explorar Coleção', 'Explore Collection')}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default About;
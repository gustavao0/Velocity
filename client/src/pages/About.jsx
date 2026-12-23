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
      'Zero sintetizadores artificiais: o sistema pré-decodifica gravações longas reais de motores V8, V10 e V12 via Web Audio API, remove silêncios nas extremidades por análise RMS e sincroniza o contagiros e a ressonância física em tempo real.',
    descEn:
      'Zero artificial synthesizers: the audio engine pre-decodes long real V8, V10 and V12 recordings via Web Audio API, trims dead silence using RMS analysis and syncs the tachometer and physical resonance in real time.',
    metricVal: '7 / 7',
    metricPt: 'Gravações longas reais (V8 · V10 · V12) sem latência',
    metricEn: 'Long real engine recordings (V8 · V10 · V12) with instant trigger',
  },
  {
    num: '03',
    tagPt: 'Coreografia & Atmosfera',
    tagEn: 'Choreography & Atmosphere',
    tituloPt: 'Fusão Líquida de Cor no Scroll & Odômetro Reversível',
    tituloEn: 'Scroll-Linked RGB Fusion & Reversible Odometer',
    descPt:
      'Interpolação contínua de canais RGB acoplada à posição de rolagem com curva Hermite smoothstep — controlada em zonas editoriais limpas — combinada a roletes numéricos e revelações bidirecionais ao subir e descer.',
    descEn:
      'Continuous RGB channel interpolation bound to scroll position via Hermite smoothstep curves — governed by clean editorial zones — paired with bidirectional mechanical odometer reels scrolling down or up.',
    metricVal: 'Smoothstep',
    metricPt: 'Inércia física Lenis + transições bidirecionais',
    metricEn: 'Lenis physical inertia + bidirectional transitions',
  },
  {
    num: '04',
    tagPt: 'Servidor Unificado Full Stack',
    tagEn: 'Unified Full-Stack Server',
    tituloPt: 'Node.js + Vite Integrados na Mesma Porta & Velocity Code',
    tituloEn: 'Single-Port Node.js + Vite Runtime & Velocity Code',
    descPt:
      'Arquitetura unificada em http://localhost:3000 onde o Express serve tanto a interface React/Vite quanto a API REST, inspecionando fotografias reais, recortes PNG, malhas GLB e persistindo builds 3D compartilháveis.',
    descEn:
      'Unified single-port runtime at http://localhost:3000 where Express serves both the React/Vite frontend and the REST API, inspecting real photography, PNG cutouts, GLB meshes and persisting shareable 3D builds.',
    metricVal: 'Port 3000',
    metricPt: 'Front-end + API unificados com persistência em disco',
    metricEn: 'Unified Frontend + REST API with disk persistence',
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
    camadaPt: 'Estúdio 3D & Fotografia Real',
    camadaEn: '3D Studio & Real Photography',
    tecnologias: 'Three.js · GLTFLoader · WebAssembly DRACO · Editorial Media',
    detalhePt:
      'Combina fotografias automotivas reais nos cards e dossiês com recortes sem fundo e malhas .GLB interativas no estúdio 3D.',
    detalheEn:
      'Combines real-world automotive photography across cards and dossiers with transparent cutouts and interactive .GLB meshes in the 3D studio.',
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
    camadaPt: 'Servidor Unificado & API',
    camadaEn: 'Unified Server & REST API',
    tecnologias: 'Node.js · Express · Vite Middleware · File System Streams',
    detalhePt:
      'Processo único servindo aplicação e rotas /api na mesma origem (localhost:3000), com gerenciamento CRUD completo de Velocity Codes.',
    detalheEn:
      'Single-process runtime serving both client and /api routes on the same origin (localhost:3000), with full CRUD management of Velocity Codes.',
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
    () => veiculos.filter((v) => Boolean(v.assets?.model3d)).length || 7,
    [veiculos]
  );

  return (
    <div className="ab-page">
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
                    'Servidor Unificado Ativo (localhost:3000) · API & WebGL Sincronizados',
                    'Unified Server Active (localhost:3000) · API & WebGL Synchronized'
                  )
                : tx(
                    'Modo Local · Servidor Unificado em http://localhost:3000',
                    'Local Mode · Unified Server at http://localhost:3000'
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

          <div
            className="ab-metrics-strip"
            data-reveal="up"
            style={{ '--reveal-delay': '190ms' }}
          >
            <div className="ab-metric-item">
              <strong>{veiculos.length || 7}</strong>
              <span>
                {tx('Esportivos Homologados', 'Curated Sports Machines')}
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

      <section className="ab-fleet-section" data-atmosphere-section="dark">
        <div className="container">
          <div className="ab-fleet-header" data-reveal="up">
            <div>
              <span className="ab-section-kicker is-muted">
                {tx('Curadoria Oficial', 'Official Curated Lineup')}
              </span>
              <h2 className="ab-section-title is-light">
                {tx(
                  'Sete escolas de engenharia. Sete assinaturas esportivas.',
                  'Seven schools of engineering. Seven sports signatures.'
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
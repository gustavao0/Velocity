import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { buscarMarcas, buscarVeiculos } from '../services/api.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import {
  useAtmosphereObserver,
  useScrollReveal,
} from '../hooks/useMotionEngine.js';
import BrandLogo from '../components/BrandLogo.jsx';
import './Home.css';

const SLUGS_TRIO_ICONES = [
  'porsche-911-gt3',
  'ferrari-812-gts',
  'lamborghini-aventador-svj',
];

const DESTAQUES_ENGENHARIA_EN = {
  'porsche-911-gt3': {
    tag: 'Active Aerodynamics',
    title: 'Swan-Neck rear wing with Formula 1-derived DRS',
    description:
      'Top-mounted wing pylons keep the high-pressure underside airflow clean, generating up to 860 kg of downforce at track speed.',
  },
  'ferrari-812-gts': {
    tag: '65° V12 Engine',
    title: 'Naturally aspirated 6.5-liter screaming to 8,900 rpm',
    description:
      '350-bar direct injection and variable-geometry intake tracts derived from F1 deliver instantaneous throttle response.',
  },
  'lamborghini-aventador-svj': {
    tag: 'ALA 2.0 System',
    title: 'Active aerodynamic vectoring in under 500 milliseconds',
    description:
      'Electronically actuated flaps stall or load the left and right halves of the carbon wing independently through fast corners.',
  },
  'toyota-sw4': {
    tag: '4x4 Architecture',
    title: 'High-rigidity body-on-frame chassis with rear diff lock',
    description:
      ' Heavy-duty ladder frame paired with 500 Nm of low-end turbodiesel torque and electronic 4WD low-range transfer case.',
  },
  'toyota-gr-supra': {
    tag: '1.55 Golden Ratio',
    title: 'Wheelbase-to-track ratio engineered purely for agility',
    description:
      'Shorter wheelbase than an 86 coupé combined with a wide track and 50:50 weight distribution for razor-sharp turn-in.',
  },
  'bmw-x6': {
    tag: 'M TwinPower Turbo',
    title: '4.4-liter cross-bank twin-turbocharged V8',
    description:
      'Twin-scroll turbochargers nested inside the V-angle eliminate turbo lag and launch the SUV Coupé to 100 km/h in 4.3 seconds.',
  },
  'mercedes-amg-sl-63': {
    tag: 'One Man, One Engine',
    title: 'Hand-assembled 4.0L biturbo V8 from Affalterbach',
    description:
      'Active Hydraulic Roll Stabilization replaces conventional anti-roll bars to keep the aluminum spaceframe flat in hard cornering.',
  },
  'audi-rs-7': {
    tag: 'quattro Sport Diff',
    title: 'Widebody grand tourer with rear-axle steering',
    description:
      'Up to 85% of torque can be routed to the rear axle while all-wheel steering shrinks the turning radius and sharpens stability.',
  },
};

function JourneyCard({ carro, indice, tx, localeNum }) {
  const videoRef = useRef(null);
  const [emHover, setEmHover] = useState(false);

  const foto = carro.assets?.cardImage || carro.assets?.gallery?.[0];
  const videoHover = carro.assets?.hoverVideo || null;

  function iniciarVideo() {
    setEmHover(true);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {});
    }
  }

  function pausarVideo() {
    setEmHover(false);
    if (videoRef.current) {
      videoRef.current.pause();
    }
  }

  return (
    <article
      className={`ph-journey-card ${emHover ? 'is-playing' : ''}`}
      data-reveal="up"
      style={{ '--reveal-delay': `${(indice % 2) * 85}ms` }}
      onMouseEnter={iniciarVideo}
      onMouseLeave={pausarVideo}
    >
      {foto && (
        <img
          src={foto}
          alt={`${carro.brandName} ${carro.name}`}
          className="ph-journey-img"
          loading="lazy"
        />
      )}

      {videoHover && (
        <video
          ref={videoRef}
          src={videoHover}
          className="ph-journey-video"
          muted
          loop
          playsInline
          preload="metadata"
        />
      )}

      <div className="ph-journey-scrim" />

      <div className="ph-journey-top">
        <span className="ph-powertrain-tag">{carro.engine}</span>
        <span className="ph-powertrain-tag is-subtle">{carro.category}</span>
      </div>

      <div className="ph-journey-bottom">
        <div className="ph-journey-brand-row">
          <BrandLogo slug={carro.brandSlug} size={17} />
          <span className="ph-journey-brand">{carro.brandName}</span>
        </div>

        <h3 className="ph-journey-model">{carro.name}</h3>
        <p className="ph-journey-desc">{carro.tagline}</p>

        {carro.telemetry && (
          <p className="ph-journey-specs">
            {tx('0–100 km/h em', '0–100 km/h in')}{' '}
            {carro.telemetry.zeroToHundred.toLocaleString(localeNum, {
              minimumFractionDigits: 1,
              maximumFractionDigits: 1,
            })}{' '}
            s · {carro.telemetry.powerCv} {tx('cv', 'hp')} ·{' '}
            {carro.telemetry.topSpeedKmh} km/h
          </p>
        )}

        <div className="ph-journey-actions">
          <Link
            to={`/configurator/${carro.slug}`}
            className="ph-journey-btn-solid"
          >
            {tx('Construa o seu', 'Build yours')}
          </Link>
          <Link
            to={`/vehicle/${carro.slug}`}
            className="ph-journey-btn-outline"
          >
            {tx('Explorar modelo', 'Explore model')}
          </Link>
        </div>
      </div>
    </article>
  );
}

function Home() {
  const { tx, ehIngles, traduzirVeiculo } = useLanguage();
  const localeNum = ehIngles ? 'en-US' : 'pt-BR';

  const [veiculosBrutos, setVeiculosBrutos] = useState([]);
  const [marcas, setMarcas] = useState([]);
  const [marcaAtiva, setMarcaAtiva] = useState('');
  const [indiceShowcase, setIndiceShowcase] = useState(0);
  const [reproduzindoShowcase, setReproduzindoShowcase] = useState(true);
  const [carregando, setCarregando] = useState(true);

  useAtmosphereObserver(`${veiculosBrutos.length}-${marcaAtiva}`);
  useScrollReveal(`${veiculosBrutos.length}-${marcaAtiva}-${carregando}`);

  useEffect(() => {
    let ativo = true;

    Promise.all([buscarVeiculos(), buscarMarcas()])
      .then(([listaVeiculos, listaMarcas]) => {
        if (!ativo) return;
        setVeiculosBrutos(listaVeiculos);
        setMarcas(listaMarcas);
      })
      .catch(() => {})
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, []);

  const veiculos = useMemo(
    () => veiculosBrutos.map((item) => traduzirVeiculo(item)),
    [veiculosBrutos, traduzirVeiculo]
  );

  // Rotação automática dos 8 carros no banner inferior (Velocity Studio 3D)
  useEffect(() => {
    if (veiculos.length <= 1 || !reproduzindoShowcase) return undefined;

    const timer = setInterval(() => {
      setIndiceShowcase((atual) => (atual + 1) % veiculos.length);
    }, 5200);

    return () => clearInterval(timer);
  }, [veiculos.length, reproduzindoShowcase]);

  // Hero do topo exclusivo: Ferrari 812 GTS
  const ferrariHero = useMemo(
    () =>
      veiculos.find((item) => item.slug === 'ferrari-812-gts') ||
      veiculos[0] ||
      null,
    [veiculos]
  );

  // Trio de ícones logo abaixo do Hero
  const trioEditorial = useMemo(() => {
    const escolhidos = SLUGS_TRIO_ICONES.map((slug) =>
      veiculos.find((v) => v.slug === slug)
    ).filter(Boolean);
    return escolhidos.length === 3 ? escolhidos : veiculos.slice(0, 3);
  }, [veiculos]);

  const veiculosJornada = useMemo(
    () =>
      marcaAtiva
        ? veiculos.filter((item) => item.brandSlug === marcaAtiva)
        : veiculos,
    [veiculos, marcaAtiva]
  );

  const carroShowcase = veiculos[indiceShowcase] || veiculos[0] || null;
  const fotoHeroFerrari =
    ferrariHero?.assets?.cardImage || ferrariHero?.assets?.gallery?.[0] || null;
  const videoHeroFerrari = ferrariHero?.assets?.heroVideo || null;

  return (
    <div className="ph-home">
      {/* 1. HERO DO TOPO EXCLUSIVO — FERRARI 812 GTS EM PALCO CINEMATOGRÁFICO */}
      <section className="ph-hero" data-atmosphere-section="dark">
        <div className="ph-hero-media-layer" aria-hidden="true">
          <div className="ph-hero-ambient-glow" />

          {videoHeroFerrari ? (
            <video
              src={videoHeroFerrari}
              className="ph-hero-video-bg"
              autoPlay
              muted
              loop
              playsInline
            />
          ) : (
            fotoHeroFerrari && (
              <img
                src={fotoHeroFerrari}
                alt=""
                className="ph-hero-single-bg"
              />
            )
          )}

          <div className="ph-hero-scrim" />
        </div>

        <div className="container ph-hero-inner">
          <div className="ph-hero-copy">
            <div className="ph-hero-brand-kicker">
              <BrandLogo slug="ferrari" size={19} />
              <span>
                {ferrariHero
                  ? `${ferrariHero.brandName} · ${tx('Apresentação Oficial', 'Flagship Presentation')}`
                  : 'Velocity Flagship'}
              </span>
            </div>

            <h1 className="ph-hero-headline">
              {ferrariHero ? `${ferrariHero.name}.` : '812 GTS.'}
            </h1>

            <p className="ph-hero-subtitle">
              {ferrariHero
                ? ferrariHero.tagline
                : tx(
                    'A sinfonia do V12 naturalmente aspirado de Maranello a céu aberto.',
                    'The symphony of Maranello’s naturally aspirated V12 under open skies.'
                  )}
            </p>

            <div className="ph-hero-actions">
              <Link
                to={
                  ferrariHero
                    ? `/vehicle/${ferrariHero.slug}`
                    : '/vehicle/ferrari-812-gts'
                }
                className="ph-hero-btn-outline"
              >
                {tx('Conheça a 812 GTS', 'Discover the 812 GTS')}
              </Link>
              <Link
                to={
                  ferrariHero
                    ? `/configurator/${ferrariHero.slug}`
                    : '/configurator/ferrari-812-gts'
                }
                className="ph-hero-btn-ghost"
              >
                {tx('Configurar em 3D', 'Configure in 3D')}
              </Link>
            </div>
          </div>

          {ferrariHero?.telemetry && (
            <div className="ph-hero-telemetry-strip">
              <div className="ph-hero-stat">
                <strong>{ferrariHero.telemetry.powerCv} {tx('cv', 'hp')}</strong>
                <span>{tx('Potência V12', 'V12 Output')}</span>
              </div>
              <div className="ph-hero-stat">
                <strong>
                  {ferrariHero.telemetry.zeroToHundred.toLocaleString(localeNum, {
                    minimumFractionDigits: 1,
                  })}{' '}
                  s
                </strong>
                <span>0 – 100 km/h</span>
              </div>
              <div className="ph-hero-stat">
                <strong>
                  {ferrariHero.telemetry.maxRpm?.toLocaleString(localeNum)} rpm
                </strong>
                <span>{tx('Giro Máximo', 'Redline')}</span>
              </div>
              <div className="ph-hero-stat">
                <strong>{ferrariHero.telemetry.topSpeedKmh} km/h</strong>
                <span>{tx('Vel. Máxima', 'Top Speed')}</span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 2. TRIO DE ÍCONES DE ENTRADA (911 GT3 RS · 812 GTS · AVENTADOR SVJ) */}
      {trioEditorial.length > 0 && (
        <section
          className="ph-editorial-trio-section"
          data-atmosphere-section="light"
        >
          <div className="container">
            <div className="ph-trio-grid">
              {trioEditorial.map((carro, idx) => {
                const foto =
                  carro.assets?.cardImage || carro.assets?.gallery?.[0];
                return (
                  <Link
                    key={carro.slug}
                    to={`/vehicle/${carro.slug}`}
                    className="ph-trio-tile"
                    data-reveal="up"
                    style={{ '--reveal-delay': `${idx * 85}ms` }}
                  >
                    {foto && (
                      <img
                        src={foto}
                        alt={`${carro.brandName} ${carro.name}`}
                        loading="lazy"
                      />
                    )}
                    <div className="ph-trio-scrim" />
                    <div className="ph-trio-caption">
                      <div>
                        <span>{carro.brandName}</span>
                        <strong>
                          {carro.name} · {carro.telemetry?.powerCv}{' '}
                          {tx('cv', 'hp')}
                        </strong>
                      </div>
                      <span className="ph-tile-arrow" aria-hidden="true">
                        →
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 3. "SUA JORNADA COMEÇA AGORA." — LOGOS DAS 7 MARCAS + VÍDEO NO HOVER */}
      <section className="ph-journey-section" data-atmosphere-section="light">
        <div className="container">
          <div className="ph-journey-header" data-reveal="up">
            <h2 className="ph-section-title">
              {tx('Sua jornada começa agora.', 'Your journey starts now.')}
            </h2>

            <div
              className="ph-brand-filter-row"
              role="group"
              aria-label={tx(
                'Filtrar vitrine por fabricante',
                'Filter lineup by manufacturer'
              )}
            >
              <button
                type="button"
                className={`ph-brand-chip ${marcaAtiva === '' ? 'is-active' : ''}`}
                onClick={() => setMarcaAtiva('')}
              >
                <span>
                  {tx(
                    `Todos os modelos (${veiculos.length || 8})`,
                    `All models (${veiculos.length || 8})`
                  )}
                </span>
              </button>

              {marcas.map((marca) => (
                <button
                  key={marca.slug}
                  type="button"
                  className={`ph-brand-chip ${
                    marcaAtiva === marca.slug ? 'is-active' : ''
                  }`}
                  onClick={() => setMarcaAtiva(marca.slug)}
                >
                  <BrandLogo
                    slug={marca.slug}
                    size={18}
                    className="ph-brand-chip-logo"
                  />
                  <span>{marca.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="ph-journey-grid">
            {veiculosJornada.map((carro, idx) => (
              <JourneyCard
                key={carro.slug}
                carro={carro}
                indice={idx}
                tx={tx}
                localeNum={localeNum}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 4. CARROSSEL ARRASTÁVEL DE ENGENHARIA (ÂNGULOS FRONTAIS MODERNOS + BILÍNGUE) */}
      <section className="ph-discover-section" data-atmosphere-section="dark">
        <div className="container">
          <div className="ph-discover-header" data-reveal="up">
            <div>
              <p className="ph-overline-muted">
                {tx('Engenharia Aplicada', 'Applied Engineering')}
              </p>
              <h2 className="ph-section-title is-light">
                {tx(
                  'Cada máquina, uma assinatura mecânica.',
                  'Every machine, a mechanical signature.'
                )}
              </h2>
            </div>
            <span className="ph-drag-caption">
              {tx('Clique e arraste para o lado →', 'Click and drag sideways →')}
            </span>
          </div>

          <div className="editorial-rail" data-reveal="up">
            {veiculos.map((carro) => {
              const baseDestaque = carro.highlights?.[0];
              if (!baseDestaque) return null;

              const traducaoEn = DESTAQUES_ENGENHARIA_EN[carro.slug];
              const tag = ehIngles && traducaoEn ? traducaoEn.tag : baseDestaque.tag;
              const titulo =
                ehIngles && traducaoEn ? traducaoEn.title : baseDestaque.title;
              const descricao =
                ehIngles && traducaoEn
                  ? traducaoEn.description
                  : baseDestaque.description;

              // Prioriza o ângulo baixo frontal de engenharia (gallery-2.jpg)
              const fotoFrontalEng =
                carro.assets?.gallery?.[1] ||
                carro.assets?.cardImage ||
                carro.assets?.frontImage;

              return (
                <Link
                  key={carro.slug}
                  to={`/vehicle/${carro.slug}`}
                  className="ph-discover-card"
                >
                  <div className="ph-discover-media">
                    {fotoFrontalEng && (
                      <img
                        src={fotoFrontalEng}
                        alt={`${carro.brandName} ${carro.name}`}
                        loading="lazy"
                      />
                    )}
                  </div>

                  <div className="ph-discover-body">
                    <span className="ph-discover-meta">
                      {carro.brandName} {carro.name} · {tag}
                    </span>
                    <h3 className="ph-discover-title">{titulo}</h3>
                    <p className="ph-discover-copy">{descricao}</p>
                    <span className="ph-discover-link">
                      {tx('Ver dossiê completo →', 'View full dossier →')}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. BANNER INFERIOR: VELOCITY STUDIO 3D + SHOWCASE ROTATIVO DOS 8 CARROS DE PERFIL */}
      <section
        className="ph-studio-split-section"
        data-atmosphere-section="light"
      >
        <div className="container">
          <div
            className="ph-studio-showcase-card"
            data-reveal="scale"
            style={{
              '--showcase-accent':
                carroShowcase?.colors?.[0]?.hex || '#d5001c',
            }}
          >
            <div className="ph-studio-showcase-main">
              <div className="ph-studio-split-copy">
                <p className="ph-overline-muted">Velocity Studio 3D</p>
                <h2 className="ph-studio-split-title">
                  {tx(
                    'Personalize pinturas originais de fábrica e explore cada ângulo.',
                    'Customize factory-original paints and inspect every angle.'
                  )}
                </h2>
                <p className="ph-studio-split-text">
                  {tx(
                    'Alterne entre os oito veículos da coleção, compare acabamentos de rodas e gire as malhas 3D em tempo real.',
                    'Switch across all eight vehicles in the lineup, compare wheel finishes and rotate real-time 3D meshes.'
                  )}
                </p>

                {carroShowcase && (
                  <div className="ph-showcase-active-meta">
                    <BrandLogo slug={carroShowcase.brandSlug} size={18} />
                    <span>
                      <strong>
                        {carroShowcase.brandName} {carroShowcase.name}
                      </strong>
                      {carroShowcase.telemetry &&
                        ` · ${carroShowcase.telemetry.powerCv} ${tx('cv', 'hp')} · 0–100 km/h: ${carroShowcase.telemetry.zeroToHundred.toLocaleString(
                          localeNum,
                          { minimumFractionDigits: 1 }
                        )} s`}
                    </span>
                  </div>
                )}

                <div className="ph-studio-split-actions">
                  <Link
                    to={
                      carroShowcase
                        ? `/configurator/${carroShowcase.slug}`
                        : '/configurator'
                    }
                    className="ph-split-btn-white"
                  >
                    {carroShowcase
                      ? tx(
                          `Configurar ${carroShowcase.name} em 3D`,
                          `Configure ${carroShowcase.name} in 3D`
                        )
                      : tx('Abrir Configurador 3D', 'Open 3D Configurator')}
                  </Link>
                  <Link
                    to={
                      carroShowcase
                        ? `/vehicle/${carroShowcase.slug}`
                        : '/collection'
                    }
                    className="ph-split-btn-outline"
                  >
                    {tx('Explorar ficha técnica', 'Explore technical dossier')}
                  </Link>
                </div>
              </div>

              {/* Palco de Perfil Puro com botão Play/Pause (❚❚ / ▶) */}
              <div className="ph-showcase-stage">
                <div className="ph-showcase-glow" aria-hidden="true" />

                <div className="ph-showcase-stage-top">
                  <span className="ph-showcase-badge">
                    {carroShowcase?.heroBadge || carroShowcase?.name}
                  </span>

                  <button
                    type="button"
                    className="ph-showcase-pause-btn"
                    aria-label={
                      reproduzindoShowcase
                        ? tx(
                            'Pausar rotação automática dos modelos',
                            'Pause automatic model rotation'
                          )
                        : tx(
                            'Retomar rotação automática dos modelos',
                            'Resume automatic model rotation'
                          )
                    }
                    title={
                      reproduzindoShowcase
                        ? tx('Pausar vitrine', 'Pause showcase')
                        : tx('Retomar vitrine', 'Resume showcase')
                    }
                    onClick={() => setReproduzindoShowcase((ativo) => !ativo)}
                  >
                    {reproduzindoShowcase ? '❚❚' : '▶'}
                  </button>
                </div>

                {carroShowcase && (
                  <div
                    key={carroShowcase.slug}
                    className={`ph-showcase-car-frame ${
                      carroShowcase.assets?.profileImage
                        ? 'is-cutout'
                        : 'is-photo'
                    }`}
                  >
                    <img
                      src={
                        carroShowcase.assets?.profileImage ||
                        carroShowcase.assets?.cardImage
                      }
                      alt={`${carroShowcase.brandName} ${carroShowcase.name}`}
                      loading="lazy"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Doca inferior com os 8 veículos na vitrine do Velocity Studio 3D */}
            {veiculos.length > 0 && (
              <div className="ph-showcase-dock">
                <div
                  className="ph-showcase-dock-track"
                  role="tablist"
                  aria-label={tx(
                    'Selecionar modelo na vitrine do Estúdio 3D',
                    'Select model in 3D Studio showcase'
                  )}
                >
                  {veiculos.map((carro, idx) => (
                    <button
                      key={carro.slug}
                      type="button"
                      role="tab"
                      aria-selected={idx === indiceShowcase}
                      className={`ph-showcase-dock-item ${
                        idx === indiceShowcase ? 'is-active' : ''
                      }`}
                      onClick={() => setIndiceShowcase(idx)}
                    >
                      <span className="ph-dock-brand">
                        <BrandLogo slug={carro.brandSlug} size={14} />
                        {carro.brandName}
                      </span>
                      <strong className="ph-dock-model">{carro.name}</strong>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;
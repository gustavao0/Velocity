import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { buscarMarcas, buscarVeiculos } from '../services/api.js';
import { useAtmosphereObserver, useScrollReveal } from '../hooks/useMotionEngine.js';
import VehicleCard from '../components/VehicleCard.jsx';
import './Home.css';

function Home() {
  const [veiculos, setVeiculos] = useState([]);
  const [marcas, setMarcas] = useState([]);
  const [indiceHero, setIndiceHero] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [marcaFiltro, setMarcaFiltro] = useState('');
  const [carregando, setCarregando] = useState(true);

  useAtmosphereObserver(`${veiculos.length}-${marcaFiltro}`);
  useScrollReveal(`${veiculos.length}-${marcaFiltro}-${carregando}`);

  useEffect(() => {
    let ativo = true;

    Promise.all([buscarVeiculos(), buscarMarcas()])
      .then(([listaVeiculos, listaMarcas]) => {
        if (!ativo) return;
        setVeiculos(listaVeiculos);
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

  // Rotação suave automática entre os 8 carros no palco principal
  useEffect(() => {
    if (veiculos.length <= 1 || pausado) return undefined;

    const timer = setInterval(() => {
      setIndiceHero((atual) => (atual + 1) % veiculos.length);
    }, 5500);

    return () => clearInterval(timer);
  }, [veiculos.length, pausado]);

  const destaque = veiculos[indiceHero] || null;
  const veiculosVitrine = marcaFiltro
    ? veiculos.filter((v) => v.brandSlug === marcaFiltro)
    : veiculos.slice(0, 6);

  return (
    <div className="home-experience">
      {/* 1. ENTRADA ESCURA: PALCO ROTATIVO + OS 8 VEÍCULOS EM CONJUNTO */}
      <section
        className="home-hero"
        data-atmosphere-section="dark"
        onMouseEnter={() => setPausado(true)}
        onMouseLeave={() => setPausado(false)}
      >
        <div className="home-hero-backdrop" aria-hidden="true">
          {veiculos.map((carro, idx) => {
            const foto = carro.assets?.gallery?.[0] || carro.assets?.cardImage;
            if (!foto) return null;
            return (
              <img
                key={carro.slug}
                src={foto}
                alt=""
                className={`home-hero-bg-img ${idx === indiceHero ? 'is-active' : ''}`}
              />
            );
          })}
          <div className="home-hero-gradient" />
        </div>

        {destaque && (
          <div className="home-hero-watermark" aria-hidden="true">
            {destaque.heroBadge || destaque.name}
          </div>
        )}

        <div className="container home-hero-content">
          <div>
            <span className="home-hero-kicker">
              <span className="home-hero-kicker-dot" />
              {destaque
                ? `${destaque.brandName} • Geração ${destaque.generation}`
                : 'Velocity Showroom Oficial'}
            </span>

            <h1 className="home-hero-title">
              {destaque ? `${destaque.brandName} ${destaque.name}` : 'Engenharia em Movimento.'}
            </h1>

            <p className="home-hero-tagline">
              {destaque
                ? destaque.tagline
                : 'Oito máquinas icônicas reunidas em uma plataforma editorial com telemetria verificada e visualização interativa.'}
            </p>

            <div className="home-hero-ctas">
              <Link
                to={destaque ? `/vehicle/${destaque.slug}` : '/collection'}
                className="btn hero-btn-white"
              >
                {destaque ? `Explorar ${destaque.name}` : 'Explorar Coleção'}
              </Link>
              <Link
                to={destaque ? `/configurator/${destaque.slug}` : '/configurator'}
                className="btn hero-btn-glass"
              >
                Abrir no Configurador 3D / 360°
              </Link>
            </div>
          </div>

          {destaque?.telemetry && (
            <div className="home-hero-telemetry" aria-label="Telemetria do modelo em destaque">
              <div>
                <span className="hero-stat-value">
                  {destaque.telemetry.zeroToHundred.toLocaleString('pt-BR', {
                    minimumFractionDigits: 1,
                  })}{' '}
                  s
                </span>
                <span className="hero-stat-label">0 – 100 km/h</span>
              </div>
              <div>
                <span className="hero-stat-value">{destaque.telemetry.powerCv} cv</span>
                <span className="hero-stat-label">Potência</span>
              </div>
              <div>
                <span className="hero-stat-value">{destaque.telemetry.topSpeedKmh} km/h</span>
                <span className="hero-stat-label">Vel. Máxima</span>
              </div>
            </div>
          )}
        </div>

        {/* Barra inferior reunindo os 8 veículos da proposta lado a lado */}
        {veiculos.length > 0 && (
          <div className="container home-lineup-dock-wrap">
            <div className="home-lineup-header">
              <span>Lineup Completo Velocity • 8 Veículos em Conjunto</span>
              <span>
                {String(indiceHero + 1).padStart(2, '0')} / {String(veiculos.length).padStart(2, '0')}
              </span>
            </div>

            <div className="home-lineup-strip" role="tablist" aria-label="Selecionar veículo em destaque">
              {veiculos.map((carro, idx) => (
                <button
                  key={carro.slug}
                  type="button"
                  role="tab"
                  aria-selected={idx === indiceHero}
                  className={`lineup-thumb-btn ${idx === indiceHero ? 'is-active' : ''}`}
                  onClick={() => setIndiceHero(idx)}
                >
                  <div className="lineup-thumb-media">
                    {carro.assets?.cardImage && (
                      <img src={carro.assets.cardImage} alt={`${carro.brandName} ${carro.name}`} />
                    )}
                  </div>
                  <span className="lineup-thumb-brand">{carro.brandName}</span>
                  <span className="lineup-thumb-name">{carro.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 2. PISO BRANCO GELO (TRANSIÇÃO AUTOMÁTICA DE FUNDO NA ROLAGEM) */}
      <section className="home-light-showroom" data-atmosphere-section="light">
        <div className="container">
          <div className="section-split-header" data-reveal="up">
            <div>
              <span className="page-eyebrow">Gama Multimarcas</span>
              <h2 className="page-title">Escolha sua Máquina</h2>
            </div>
            <Link to="/collection" className="btn btn-outline">
              Ver Todos os 8 Modelos →
            </Link>
          </div>

          <div className="home-brand-pills" data-reveal="up">
            <button
              type="button"
              className={`home-brand-pill ${marcaFiltro === '' ? 'is-active' : ''}`}
              onClick={() => setMarcaFiltro('')}
            >
              Destaques
            </button>
            {marcas.map((marca) => (
              <button
                key={marca.slug}
                type="button"
                className={`home-brand-pill ${marcaFiltro === marca.slug ? 'is-active' : ''}`}
                onClick={() => setMarcaFiltro(marca.slug)}
              >
                {marca.name}
              </button>
            ))}
          </div>

          <div className="home-showcase-grid">
            {veiculosVitrine.map((veiculo, idx) => (
              <VehicleCard key={veiculo.slug} veiculo={veiculo} indice={idx} />
            ))}
          </div>
        </div>
      </section>

      {/* 3. PISO GRAFITE ESCURO — DESTAQUES DE ENGENHARIA EM CARROSSEL */}
      <section className="home-engineering-band" data-atmosphere-section="graphite">
        <div className="container">
          <div className="section-split-header" data-reveal="up">
            <div>
              <span className="page-eyebrow">Engenharia Aplicada</span>
              <h2 className="page-title">Cada Carro, Uma Assinatura</h2>
              <p className="page-lead">
                Arraste horizontalmente para inspecionar as soluções mecânicas e
                aerodinâmicas exclusivas de cada modelo do catálogo.
              </p>
            </div>
          </div>

          <div className="editorial-rail" data-reveal="up">
            {veiculos.map((carro) => {
              const itemDestaque = carro.highlights?.[0];
              const foto = carro.assets?.gallery?.[1] || carro.assets?.cardImage;
              if (!itemDestaque) return null;

              return (
                <Link
                  key={carro.slug}
                  to={`/vehicle/${carro.slug}`}
                  className="engineering-card"
                >
                  <div className="engineering-card-photo">
                    {foto && <img src={foto} alt={`${carro.brandName} ${carro.name}`} loading="lazy" />}
                  </div>
                  <div className="engineering-card-body">
                    <span className="engineering-card-tag">
                      {carro.brandName} {carro.name} • {itemDestaque.tag}
                    </span>
                    <h3 className="engineering-card-title">{itemDestaque.title}</h3>
                    <p className="engineering-card-desc">{itemDestaque.description}</p>
                    <span className="engineering-card-footer">Inspecionar Detalhes →</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. CHAMADA PARA O ESTÚDIO INTERATIVO 3D / 360° */}
      <section className="home-studio-banner" data-atmosphere-section="dark">
        <div className="container">
          <div className="studio-banner-box" data-reveal="scale">
            <div>
              <span className="page-eyebrow">Experiência Interativa</span>
              <h2 className="page-heading">
                De todas as perspectivas: Pintura de fábrica, rodas e visão 3D / 360°
              </h2>
              <p className="page-lead">
                Entre na página individual de qualquer veículo ou acesse o estúdio
                completo para personalizar cores originais e ângulos em tempo real.
              </p>
            </div>
            <div className="page-actions" style={{ marginTop: 0 }}>
              <Link to="/configurator" className="btn btn-primary">
                Ir para o Configurador
              </Link>
              <Link to="/collection" className="btn btn-outline">
                Explorar Catálogo
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;
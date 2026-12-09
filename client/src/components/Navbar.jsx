import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { buscarMarcas, buscarVeiculos } from '../services/api.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import './Navbar.css';

function FlagBR() {
  return (
    <svg
      className="p-flag-svg"
      viewBox="0 0 28 20"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="28" height="20" rx="2.5" fill="#009b3a" />
      <polygon points="14,2.4 25.2,10 14,17.6 2.8,10" fill="#fedf00" />
      <circle cx="14" cy="10" r="4.3" fill="#002776" />
      <path
        d="M9.9 9.3c2.6-.9 5.6-.7 8.2.8"
        stroke="#ffffff"
        strokeWidth="1.05"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

function FlagUS() {
  return (
    <svg
      className="p-flag-svg"
      viewBox="0 0 28 20"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="28" height="20" rx="2.5" fill="#ffffff" />
      <rect y="0" width="28" height="2.86" fill="#b22234" />
      <rect y="5.71" width="28" height="2.86" fill="#b22234" />
      <rect y="11.43" width="28" height="2.86" fill="#b22234" />
      <rect y="17.14" width="28" height="2.86" fill="#b22234" />
      <rect width="12.4" height="11.43" rx="1.5" fill="#3c3b6e" />
      <g fill="#ffffff">
        <circle cx="2.6" cy="2.5" r="0.7" />
        <circle cx="6.2" cy="2.5" r="0.7" />
        <circle cx="9.8" cy="2.5" r="0.7" />
        <circle cx="4.4" cy="5.6" r="0.7" />
        <circle cx="8.0" cy="5.6" r="0.7" />
        <circle cx="2.6" cy="8.7" r="0.7" />
        <circle cx="6.2" cy="8.7" r="0.7" />
        <circle cx="9.8" cy="8.7" r="0.7" />
      </g>
    </svg>
  );
}

function Navbar() {
  const location = useLocation();
  const { idioma, setIdioma, tx, traduzirVeiculo } = useLanguage();

  const [rolou, setRolou] = useState(false);
  const [gavetaAberta, setGavetaAberta] = useState(false);
  const [veiculos, setVeiculos] = useState([]);
  const [marcas, setMarcas] = useState([]);
  const [marcaFiltro, setMarcaFiltro] = useState('');

  const ehHome = location.pathname === '/';

  useEffect(() => {
    function verificarScroll() {
      setRolou(window.scrollY > 24);
    }
    verificarScroll();
    window.addEventListener('scroll', verificarScroll, { passive: true });
    return () => window.removeEventListener('scroll', verificarScroll);
  }, []);

  useEffect(() => {
    let ativo = true;

    async function carregarCatalogoMenu() {
      try {
        const [listaVeiculos, listaMarcas] = await Promise.all([
          buscarVeiculos(),
          buscarMarcas(),
        ]);
        if (!ativo) return;
        setVeiculos(listaVeiculos);
        setMarcas(listaMarcas);
      } catch {
        // Tentará novamente ao abrir o menu caso a API ainda esteja subindo
      }
    }

    carregarCatalogoMenu();
    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    if (!gavetaAberta || veiculos.length > 0) return;

    Promise.all([buscarVeiculos(), buscarMarcas()])
      .then(([listaVeiculos, listaMarcas]) => {
        setVeiculos(listaVeiculos);
        setMarcas(listaMarcas);
      })
      .catch(() => {});
  }, [gavetaAberta, veiculos.length]);

  useEffect(() => {
    setGavetaAberta(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!gavetaAberta) {
      document.body.style.overflow = '';
      return undefined;
    }

    document.body.style.overflow = 'hidden';

    function aoTeclar(e) {
      if (e.key === 'Escape') setGavetaAberta(false);
    }

    window.addEventListener('keydown', aoTeclar);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', aoTeclar);
    };
  }, [gavetaAberta]);

  const veiculosTraduzidos = useMemo(
    () => veiculos.map((v) => traduzirVeiculo(v)),
    [veiculos, traduzirVeiculo]
  );

  const veiculosExibidos = useMemo(() => {
    if (!marcaFiltro) return veiculosTraduzidos;
    return veiculosTraduzidos.filter((v) => v.brandSlug === marcaFiltro);
  }, [veiculosTraduzidos, marcaFiltro]);

  const marcaAtualObj = marcas.find((m) => m.slug === marcaFiltro);

  return (
    <>
      <header
        className={`p-header ${rolou ? 'is-scrolled' : 'is-at-top'} ${
          ehHome && !rolou ? 'is-hero-overlay' : ''
        }`}
      >
        <div className="container p-header-inner">
          {/* Esquerda: Gatilho ≡ Menu estilo Porsche */}
          <div className="p-header-left">
            <button
              type="button"
              className="p-menu-trigger"
              aria-expanded={gavetaAberta}
              aria-controls="velocity-porsche-drawer"
              onClick={() => setGavetaAberta(true)}
            >
              <span className="p-burger-lines" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              <span className="p-menu-label">Menu</span>
            </button>
          </div>

          {/* Centro: Wordmark arquitetônico */}
          <Link
            to="/"
            className="p-brand-wordmark"
            aria-label={tx('Velocity — Página inicial', 'Velocity — Home')}
          >
            VELOCITY
          </Link>

          {/* Direita: Atalhos rápidos + Seletor Bilíngue com Bandeiras BR / US */}
          <div className="p-header-right">
            <nav
              className="p-quick-nav"
              aria-label={tx('Navegação rápida', 'Quick navigation')}
            >
              <NavLink to="/collection" className="p-quick-link">
                {tx('Coleção', 'Collection')}
              </NavLink>
              <NavLink to="/configurator" className="p-quick-link">
                {tx('Configurador 3D', '3D Studio')}
              </NavLink>
              <NavLink to="/about" className="p-quick-link is-desktop-only">
                {tx('Sobre', 'About')}
              </NavLink>
            </nav>

            <div
              className="p-lang-switch"
              role="group"
              aria-label={tx('Selecionar idioma', 'Select language')}
            >
              <button
                type="button"
                className={`p-lang-btn ${idioma === 'pt' ? 'is-active' : ''}`}
                title="Português (Brasil)"
                aria-pressed={idioma === 'pt'}
                onClick={() => setIdioma('pt')}
              >
                <FlagBR />
                <span>PT</span>
              </button>

              <button
                type="button"
                className={`p-lang-btn ${idioma === 'en' ? 'is-active' : ''}`}
                title="English (United States)"
                aria-pressed={idioma === 'en'}
                onClick={() => setIdioma('en')}
              >
                <FlagUS />
                <span>EN</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Espaçador invisível apenas fora da Home para manter sub-barras perfeitamente alinhadas */}
      {!ehHome && <div className="p-header-spacer" aria-hidden="true" />}

      {/* GAVETA LATERAL DUPLA PADRÃO PORSCHE BRASIL */}
      <div
        id="velocity-porsche-drawer"
        className={`p-drawer-backdrop ${gavetaAberta ? 'is-open' : ''}`}
        aria-hidden={!gavetaAberta}
        onClick={() => setGavetaAberta(false)}
      >
        <aside
          className="p-drawer-shell"
          role="dialog"
          aria-modal="true"
          aria-label={tx('Menu de modelos Velocity', 'Velocity models menu')}
          data-lenis-prevent
          onClick={(e) => e.stopPropagation()}
        >
          {/* Coluna 1: Marcas e Navegação Institucional */}
          <div className="p-drawer-rail" data-lenis-prevent>
            <div className="p-drawer-rail-top">
              <span className="p-drawer-wordmark">VELOCITY</span>
            </div>

            <div className="p-drawer-group">
              <span className="p-drawer-section-kicker">
                {tx('Modelos por Marca', 'Models by Brand')}
              </span>

              <div className="p-drawer-brand-list">
                <button
                  type="button"
                  className={`p-drawer-brand-btn ${
                    marcaFiltro === '' ? 'is-active' : ''
                  }`}
                  onClick={() => setMarcaFiltro('')}
                >
                  <span>{tx('Todos os Modelos', 'All Models')}</span>
                  <span className="p-drawer-chevron" aria-hidden="true">
                    ›
                  </span>
                </button>

                {marcas.map((marca) => (
                  <button
                    key={marca.slug}
                    type="button"
                    className={`p-drawer-brand-btn ${
                      marcaFiltro === marca.slug ? 'is-active' : ''
                    }`}
                    onClick={() => setMarcaFiltro(marca.slug)}
                  >
                    <span>{marca.name}</span>
                    <span className="p-drawer-chevron" aria-hidden="true">
                      ›
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="p-drawer-group p-drawer-nav-group">
              <span className="p-drawer-section-kicker">
                {tx('Experiência', 'Experience')}
              </span>

              <Link
                to="/"
                className="p-drawer-page-link"
                onClick={() => setGavetaAberta(false)}
              >
                <span>{tx('Início', 'Home')}</span>
                <span aria-hidden="true">→</span>
              </Link>

              <Link
                to="/collection"
                className="p-drawer-page-link"
                onClick={() => setGavetaAberta(false)}
              >
                <span>
                  {tx('Visão Geral da Coleção', 'Collection Overview')}
                </span>
                <span aria-hidden="true">→</span>
              </Link>

              <Link
                to="/configurator"
                className="p-drawer-page-link"
                onClick={() => setGavetaAberta(false)}
              >
                <span>{tx('Velocity Studio 3D', 'Velocity 3D Studio')}</span>
                <span aria-hidden="true">→</span>
              </Link>

              <Link
                to="/about"
                className="p-drawer-page-link"
                onClick={() => setGavetaAberta(false)}
              >
                <span>{tx('Sobre o Projeto', 'About the Project')}</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>

            <div className="p-drawer-rail-footer">
              <span className="p-drawer-section-kicker">
                {tx('Idioma / Language', 'Language / Idioma')}
              </span>
              <div className="p-drawer-lang-row">
                <button
                  type="button"
                  className={`p-drawer-lang-pill ${
                    idioma === 'pt' ? 'is-active' : ''
                  }`}
                  onClick={() => setIdioma('pt')}
                >
                  <FlagBR />
                  <span>Português</span>
                </button>
                <button
                  type="button"
                  className={`p-drawer-lang-pill ${
                    idioma === 'en' ? 'is-active' : ''
                  }`}
                  onClick={() => setIdioma('en')}
                >
                  <FlagUS />
                  <span>English</span>
                </button>
              </div>
            </div>
          </div>

          {/* Coluna 2: Vitrine de Veículos de Perfil com Slide-Forward no Hover */}
          <div className="p-drawer-showcase" data-lenis-prevent>
            <div className="p-drawer-showcase-header">
              <div>
                <span className="p-drawer-showcase-kicker">
                  {marcaAtualObj
                    ? marcaAtualObj.origin
                    : tx('Showroom Oficial Velocity', 'Official Velocity Showroom')}
                </span>
                <h2 className="p-drawer-showcase-title">
                  {marcaAtualObj
                    ? marcaAtualObj.name
                    : tx('Coleção Completa', 'Complete Lineup')}
                </h2>
              </div>

              <button
                type="button"
                className="p-drawer-close-btn"
                aria-label={tx('Fechar menu', 'Close menu')}
                onClick={() => setGavetaAberta(false)}
              >
                ✕
              </button>
            </div>

            <div className="p-drawer-models-grid">
              {veiculosExibidos.map((carro) => {
                const fotoPerfil =
                  carro.assets?.profileImage ||
                  carro.assets?.frontImage ||
                  carro.assets?.cardImage;
                const ehRecorteLimpo = Boolean(
                  carro.assets?.profileImage || carro.assets?.frontImage
                );

                return (
                  <article key={carro.slug} className="p-drawer-car-card">
                    <Link
                      to={`/vehicle/${carro.slug}`}
                      className="p-drawer-car-main-link"
                      onClick={() => setGavetaAberta(false)}
                    >
                      <div className="p-drawer-car-top">
                        <div>
                          <span className="p-drawer-car-brand">
                            {carro.brandName}
                          </span>
                          <h3 className="p-drawer-car-name">{carro.name}</h3>
                        </div>

                        <div className="p-drawer-car-right-meta">
                          {carro.telemetry?.powerCv && (
                            <span className="p-drawer-car-power">
                              {carro.telemetry.powerCv} {tx('cv', 'hp')}
                            </span>
                          )}
                          <span
                            className="p-drawer-car-arrow"
                            aria-hidden="true"
                          >
                            →
                          </span>
                        </div>
                      </div>

                      <div
                        className={`p-drawer-car-stage ${
                          ehRecorteLimpo ? 'is-cutout' : 'is-framed'
                        }`}
                      >
                        {fotoPerfil && (
                          <img
                            src={fotoPerfil}
                            alt={`${carro.brandName} ${carro.name}`}
                            className="p-drawer-car-img"
                            loading="lazy"
                          />
                        )}
                      </div>
                    </Link>

                    <div className="p-drawer-car-footer">
                      <span className="p-drawer-car-cat">{carro.category}</span>
                      <Link
                        to={`/configurator/${carro.slug}`}
                        className="p-drawer-config-pill"
                        onClick={() => setGavetaAberta(false)}
                      >
                        {tx('Configurar 3D', '3D Config')}
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}

export default Navbar;
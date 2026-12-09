import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';
import './Footer.css';

// Cole aqui os links diretos do seu perfil antes de publicar:
const LINKS_AUTOR = {
  linkedin: 'https://www.linkedin.com/',
  github: 'https://github.com/',
};

const FROTA_RODAPE = [
  { slug: 'porsche-911-gt3', brand: 'Porsche', name: '911 GT3 RS' },
  { slug: 'ferrari-812-gts', brand: 'Ferrari', name: '812 GTS' },
  { slug: 'lamborghini-aventador-svj', brand: 'Lamborghini', name: 'Aventador SVJ' },
  { slug: 'toyota-sw4', brand: 'Toyota', name: 'SW4 Diamond' },
  { slug: 'toyota-gr-supra', brand: 'Toyota', name: 'GR Supra' },
  { slug: 'bmw-x6', brand: 'BMW', name: 'X6' },
  { slug: 'mercedes-amg-sl-63', brand: 'Mercedes-AMG', name: 'SL 63' },
  { slug: 'audi-rs-7', brand: 'Audi', name: 'RS 7' },
];

function FlagBR() {
  return (
    <svg className="pf-flag" viewBox="0 0 28 20" aria-hidden="true">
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
    <svg className="pf-flag" viewBox="0 0 28 20" aria-hidden="true">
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

function IconLinkedIn() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19M18.5 18.5V13.2A3.26 3.26 0 0 0 15.24 9.94C14.39 9.94 13.4 10.46 12.92 11.24V10.13H10.13V18.5H12.92V13.57C12.92 12.8 13.54 12.17 14.31 12.17A1.4 1.4 0 0 1 15.71 13.57V18.5H18.5M6.88 8.56A1.68 1.68 0 0 0 8.56 6.88C8.56 5.95 7.81 5.19 6.88 5.19A1.69 1.69 0 0 0 5.19 6.88C5.19 7.81 5.95 8.56 6.88 8.56M8.27 18.5V10.13H5.5V18.5H8.27Z" />
    </svg>
  );
}

function IconGitHub() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2A10 10 0 0 0 2 12C2 16.42 4.87 20.17 8.84 21.5C9.34 21.58 9.5 21.27 9.5 21C9.5 20.77 9.5 20.14 9.5 19.31C6.73 19.91 6.14 17.97 6.14 17.97C5.68 16.81 5.03 16.5 5.03 16.5C4.12 15.88 5.1 15.9 5.1 15.9C6.1 15.97 6.63 16.93 6.63 16.93C7.5 18.45 8.97 18 9.54 17.76C9.63 17.11 9.89 16.67 10.17 16.42C7.95 16.17 5.62 15.31 5.62 11.5C5.62 10.39 6 9.5 6.65 8.79C6.55 8.54 6.2 7.5 6.75 6.15C6.75 6.15 7.59 5.88 9.5 7.17C10.29 6.95 11.15 6.84 12 6.84C12.85 6.84 13.71 6.95 14.5 7.17C16.41 5.88 17.25 6.15 17.25 6.15C17.8 7.5 17.45 8.54 17.35 8.79C18 9.5 18.38 10.39 18.38 11.5C18.38 15.32 16.04 16.16 13.81 16.41C14.17 16.72 14.5 17.33 14.5 18.26C14.5 19.6 14.5 20.68 14.5 21C14.5 21.27 14.66 21.59 15.17 21.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2Z" />
    </svg>
  );
}

function Footer() {
  const { idioma, setIdioma, tx } = useLanguage();
  const anoAtual = new Date().getFullYear();

  function voltarAoTopo() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <footer className="pf-footer" data-atmosphere-section="dark">
      <div className="container">
        {/* FAIXA SUPERIOR PADRÃO PORSCHE: REGIÃO / IDIOMA + CONEXÕES PROFISSIONAIS */}
        <div className="pf-top-bar">
          <div className="pf-region-block">
            <span className="pf-block-label">
              {tx('Região / Idioma Atual', 'Current Region / Language')}
            </span>

            <div className="pf-region-row">
              <div className="pf-current-locale">
                {idioma === 'pt' ? <FlagBR /> : <FlagUS />}
                <span>
                  {idioma === 'pt'
                    ? 'Brasil / Português (PT-BR)'
                    : 'International / English (EN-US)'}
                </span>
              </div>

              <div
                className="pf-locale-buttons"
                role="group"
                aria-label={tx('Trocar idioma', 'Change language')}
              >
                <button
                  type="button"
                  className={`pf-locale-btn ${idioma === 'pt' ? 'is-active' : ''}`}
                  onClick={() => setIdioma('pt')}
                >
                  PT
                </button>
                <button
                  type="button"
                  className={`pf-locale-btn ${idioma === 'en' ? 'is-active' : ''}`}
                  onClick={() => setIdioma('en')}
                >
                  EN
                </button>
              </div>
            </div>
          </div>

          <div className="pf-social-block">
            <span className="pf-block-label">
              {tx('Engenharia & Redes Profissionais', 'Developer & Code Repository')}
            </span>

            <div className="pf-social-actions">
              <a
                href={LINKS_AUTOR.linkedin}
                target="_blank"
                rel="noreferrer"
                className="pf-social-btn"
                aria-label="LinkedIn"
              >
                <IconLinkedIn />
                <span>LinkedIn</span>
              </a>

              <a
                href={LINKS_AUTOR.github}
                target="_blank"
                rel="noreferrer"
                className="pf-social-btn"
                aria-label="GitHub"
              >
                <IconGitHub />
                <span>GitHub</span>
              </a>

              <button
                type="button"
                className="pf-top-btn"
                onClick={voltarAoTopo}
                title={tx('Voltar ao topo', 'Back to top')}
              >
                ↑ {tx('Topo', 'Top')}
              </button>
            </div>
          </div>
        </div>

        {/* GRADE DE NAVEGAÇÃO ARQUITETÔNICA */}
        <div className="pf-nav-grid">
          <div className="pf-nav-col">
            <h3 className="pf-col-title">
              {tx('Superesportivos & Pista', 'Supercars & Track Icons')}
            </h3>
            <ul className="pf-link-list">
              {FROTA_RODAPE.slice(0, 4).map((item) => (
                <li key={item.slug}>
                  <Link to={`/vehicle/${item.slug}`}>
                    <span>{item.brand}</span> {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="pf-nav-col">
            <h3 className="pf-col-title">
              {tx('Gran Turismo & Performance', 'Grand Touring & Performance')}
            </h3>
            <ul className="pf-link-list">
              {FROTA_RODAPE.slice(4).map((item) => (
                <li key={item.slug}>
                  <Link to={`/vehicle/${item.slug}`}>
                    <span>{item.brand}</span> {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="pf-nav-col">
            <h3 className="pf-col-title">
              {tx('Experiência Digital', 'Digital Experience')}
            </h3>
            <ul className="pf-link-list">
              <li>
                <Link to="/">{tx('Apresentação Inicial', 'Flagship Home')}</Link>
              </li>
              <li>
                <Link to="/collection">
                  {tx('Visão Geral da Coleção', 'Collection Overview')}
                </Link>
              </li>
              <li>
                <Link to="/configurator">
                  {tx('Velocity Studio 3D (Velocity Code)', 'Velocity 3D Studio (Velocity Code)')}
                </Link>
              </li>
              <li>
                <Link to="/about">
                  {tx('Arquitetura & Manifesto Técnico', 'Architecture & Engineering Dossier')}
                </Link>
              </li>
            </ul>
          </div>

          <div className="pf-nav-col">
            <h3 className="pf-col-title">
              {tx('Arquitetura Full Stack', 'Full-Stack Engineering')}
            </h3>
            <p className="pf-tech-summary">
              {tx(
                'Renderização física WebGL em tempo real (Three.js + DRACO), câmara acústica PCM com análise FFT de 28 bandas e API REST Node.js com persistência de especificações.',
                'Real-time physical WebGL rendering (Three.js + DRACO), PCM acoustic chamber with 28-band FFT spectrum analysis and Node.js REST API build persistence.'
              )}
            </p>
            <div className="pf-stack-pills">
              <span>React 18</span>
              <span>Three.js</span>
              <span>Web Audio API</span>
              <span>Node.js REST</span>
            </div>
          </div>
        </div>

        {/* ASSINATURA LEGAL & WORDMARK MONUMENTAL */}
        <div className="pf-bottom-bar">
          <div className="pf-legal-row">
            <span>
              © {anoAtual} Velocity Automotive Portfolio.{' '}
              {tx(
                'Projeto autoral Full Stack para demonstração de engenharia de software.',
                'Original Full-Stack engineering portfolio project.'
              )}
            </span>
            <span>
              {tx(
                'Marcas, emblemas e denominações pertencem às suas respectivas fabricantes.',
                'Trademarks, crests and model designations belong to their respective manufacturers.'
              )}
            </span>
          </div>

          <div className="pf-wordmark-row">
            <Link to="/" className="pf-giant-wordmark">
              VELOCITY
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
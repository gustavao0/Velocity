import { Link } from 'react-router-dom';
import './Footer.css';

function Footer() {
  return (
    <footer className="site-footer" data-atmosphere-section="dark">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand-col">
            <Link to="/" className="footer-logo">
              <span className="footer-logo-mark" aria-hidden="true" />
              <span>VELOCITY</span>
            </Link>
            <p className="footer-summary">
              Plataforma automotiva full stack construída com React, Node.js e
              arquitetura editorial inspirada nas grandes vitrines de engenharia
              mundial.
            </p>
          </div>

          <div>
            <h3 className="footer-col-title">Modelos em Destaque</h3>
            <ul className="footer-list">
              <li><Link to="/vehicle/porsche-911-gt3">Porsche 911 GT3</Link></li>
              <li><Link to="/vehicle/ferrari-812-gts">Ferrari 812 GTS</Link></li>
              <li><Link to="/vehicle/lamborghini-aventador-svj">Aventador SVJ</Link></li>
              <li><Link to="/vehicle/toyota-sw4">Toyota SW4</Link></li>
              <li><Link to="/vehicle/toyota-gr-supra">Toyota GR Supra</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="footer-col-title">Navegação</h3>
            <ul className="footer-list">
              <li><Link to="/">Início</Link></li>
              <li><Link to="/collection">Coleção Completa (8)</Link></li>
              <li><Link to="/configurator">Configurador 3D / 360°</Link></li>
              <li><Link to="/about">Sobre a Arquitetura</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="footer-col-title">Contato & Portfólio</h3>
            <ul className="footer-list">
              <li>
                <a href="https://www.linkedin.com" target="_blank" rel="noreferrer">
                  LinkedIn Profissional ↗
                </a>
              </li>
              <li>
                <a href="https://github.com" target="_blank" rel="noreferrer">
                  Repositório GitHub ↗
                </a>
              </li>
              <li>
                <span className="footer-meta-item">Desenvolvimento Full Stack • UI/UX</span>
              </li>
              <li>
                <span className="footer-meta-item">Brasil • 2026</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>
            © 2026 Velocity. Projeto autoral de engenharia de software e design de
            interface, sem vínculo comercial com as fabricantes citadas.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
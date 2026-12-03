import { Link } from 'react-router-dom';
import './Footer.css';

function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div className="footer-brand-block">
          <span className="footer-logo">VELOCITY</span>
          <p className="footer-tagline">
            Vitrine automotiva digital focada em engenharia, design e personalização visual.
          </p>
        </div>

        <nav className="footer-links" aria-label="Links do rodapé">
          <Link to="/">Início</Link>
          <Link to="/collection">Coleção</Link>
          <Link to="/configurator">Configurador</Link>
          <Link to="/about">Sobre</Link>
        </nav>
      </div>

      <div className="container footer-bottom">
        <p className="footer-disclaimer">
          Projeto conceitual de portfólio, sem fins comerciais. Marcas, nomes e modelos
          citados pertencem a seus respectivos proprietários, sem afiliação oficial.
        </p>
      </div>
    </footer>
  );
}

export default Footer;
import { useEffect, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import './Navbar.css';

function Navbar() {
  const [rolouPagina, setRolouPagina] = useState(false);
  const [menuAberto, setMenuAberto] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setMenuAberto(false);
  }, [pathname]);

  useEffect(() => {
    function aoRolar() {
      setRolouPagina(window.scrollY > 24);
    }

    aoRolar();
    window.addEventListener('scroll', aoRolar, { passive: true });
    return () => window.removeEventListener('scroll', aoRolar);
  }, []);

  return (
    <header className={`site-navbar ${rolouPagina ? 'is-scrolled' : ''}`}>
      <div className="container navbar-inner">
        <Link to="/" className="navbar-brand" aria-label="Velocity - Página inicial">
          <span className="navbar-brand-mark" aria-hidden="true" />
          <span className="navbar-brand-text">VELOCITY</span>
        </Link>

        <button
          type="button"
          className="navbar-toggle"
          aria-expanded={menuAberto}
          aria-label="Alternar menu de navegação"
          onClick={() => setMenuAberto((aberto) => !aberto)}
        >
          {menuAberto ? 'Fechar' : 'Menu'}
        </button>

        <nav className={`navbar-links ${menuAberto ? 'is-open' : ''}`} aria-label="Navegação principal">
          <NavLink to="/" end className="navbar-link">
            Início
          </NavLink>
          <NavLink to="/collection" className="navbar-link">
            Coleção
          </NavLink>
          <NavLink to="/configurator" className="navbar-link">
            Configurador
          </NavLink>
          <NavLink to="/about" className="navbar-link">
            Sobre
          </NavLink>
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
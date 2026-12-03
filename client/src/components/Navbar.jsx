import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import './Navbar.css';

function Navbar() {
  // useState guarda se o menu mobile está aberto (true) ou fechado (false)
  const [menuAberto, setMenuAberto] = useState(false);

  function fecharMenu() {
    setMenuAberto(false);
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="navbar-brand" onClick={fecharMenu}>
          <span className="navbar-brand-mark" aria-hidden="true" />
          <span className="navbar-brand-text">VELOCITY</span>
        </Link>

        {/* Botão visível apenas em telas menores (celular) */}
        <button
          type="button"
          className="navbar-toggle"
          aria-expanded={menuAberto}
          aria-controls="menu-principal"
          aria-label={menuAberto ? 'Fechar menu de navegação' : 'Abrir menu de navegação'}
          onClick={() => setMenuAberto((aberto) => !aberto)}
        >
          <span className="navbar-toggle-line" />
          <span className="navbar-toggle-line" />
        </button>

        <nav
          id="menu-principal"
          className={`navbar-nav ${menuAberto ? 'is-open' : ''}`}
          aria-label="Navegação principal"
        >
          {/* O atributo "end" garante que Início fique ativo só na rota exata "/" */}
          <NavLink to="/" end className="navbar-link" onClick={fecharMenu}>
            Início
          </NavLink>
          <NavLink to="/collection" className="navbar-link" onClick={fecharMenu}>
            Coleção
          </NavLink>
          <NavLink to="/configurator" className="navbar-link" onClick={fecharMenu}>
            Configurador
          </NavLink>
          <NavLink to="/about" className="navbar-link" onClick={fecharMenu}>
            Sobre
          </NavLink>
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
import { Link, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import Home from './pages/Home.jsx';
import Collection from './pages/Collection.jsx';
import VehicleDetails from './pages/VehicleDetails.jsx';
import Configurator from './pages/Configurator.jsx';
import About from './pages/About.jsx';
import './pages/Pages.css';

function NotFound() {
  return (
    <section className="page-section">
      <div className="container">
        <span className="page-eyebrow">Erro 404</span>
        <h1 className="page-title">Página não encontrada</h1>
        <p className="page-lead">
          O endereço acessado não existe na Velocity. Volte ao início para continuar explorando.
        </p>
        <div className="page-actions">
          <Link to="/" className="btn btn-primary">
            Voltar ao Início
          </Link>
        </div>
      </div>
    </section>
  );
}

function App() {
  return (
    <div className="app-layout">
      <Navbar />

      <main className="page-main">
        {/* Routes escolhe apenas a primeira rota que combina com a URL atual */}
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/collection" element={<Collection />} />
          <Route path="/vehicle/:slug" element={<VehicleDetails />} />
          <Route path="/configurator" element={<Configurator />} />
          <Route path="/about" element={<About />} />
          {/* O asterisco "*" captura qualquer endereço inválido */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <Footer />
    </div>
  );
}

export default App;
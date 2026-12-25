import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import Home from './pages/Home.jsx';
import Collection from './pages/Collection.jsx';
import VehicleDetails from './pages/VehicleDetails.jsx';
import Configurator from './pages/Configurator.jsx';
import About from './pages/About.jsx';
import { LanguageProvider } from './context/LanguageContext.jsx';
import { useGlobalDragScroll, useSmoothScroll } from './hooks/useMotionEngine.js';
import './App.css';
import './pages/Pages.css';

const CHAVE_CORRECAO_FRONTAL = 'velocity_front_812_svj_fixed_v1';

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  return null;
}

function App() {
  useSmoothScroll();
  useGlobalDragScroll();

  useEffect(() => {
    if (import.meta.env.VITE_STATIC_API === 'true') return;
    try {
      if (localStorage.getItem(CHAVE_CORRECAO_FRONTAL) === 'ok') return;
    } catch {
      return;
    }

    let cancelado = false;
    import('./utils/studioMediaBaker.js').then((m) => m.repararRecortesDeCostas(['ferrari-812-gts', 'lamborghini-aventador-svj']))
      .then((qtd) => {
        if (!cancelado && qtd > 0) {
          try {
            localStorage.setItem(CHAVE_CORRECAO_FRONTAL, 'ok');
          } catch {
            // Ignora bloqueio de storage
          }
        }
      })
      .catch(() => {});

    return () => {
      cancelado = true;
    };
  }, []);

  return (
    <LanguageProvider>
      <div className="app-shell atmosphere-canvas">
        <ScrollToTop />
        <Navbar />
        <main className="app-main">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/collection" element={<Collection />} />
            <Route path="/vehicle/:slug" element={<VehicleDetails />} />
            <Route path="/configurator" element={<Configurator />} />
            <Route path="/configurator/:slug" element={<Configurator />} />
            <Route path="/about" element={<About />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </LanguageProvider>
  );
}

export default App;
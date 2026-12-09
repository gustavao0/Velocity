import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import StudioSyncModal from './components/StudioSyncModal.jsx';
import Home from './pages/Home.jsx';
import Collection from './pages/Collection.jsx';
import VehicleDetails from './pages/VehicleDetails.jsx';
import Configurator from './pages/Configurator.jsx';
import About from './pages/About.jsx';
import { LanguageProvider } from './context/LanguageContext.jsx';
import { useGlobalDragScroll, useSmoothScroll } from './hooks/useMotionEngine.js';
import './App.css';
import './pages/Pages.css';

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
        <StudioSyncModal />
      </div>
    </LanguageProvider>
  );
}

export default App;
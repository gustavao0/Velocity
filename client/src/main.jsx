import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* BrowserRouter habilita a navegação entre páginas dentro do React */}
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
import { useEffect, useState } from 'react';
import { buscarMarcas, buscarVeiculos } from '../services/api.js';
import { useAtmosphereObserver, useScrollReveal } from '../hooks/useMotionEngine.js';
import VehicleCard from '../components/VehicleCard.jsx';
import './Collection.css';

function Collection() {
  const [marcas, setMarcas] = useState([]);
  const [veiculos, setVeiculos] = useState([]);
  const [marcaAtiva, setMarcaAtiva] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);

  useAtmosphereObserver(`${marcaAtiva}-${veiculos.length}`);
  useScrollReveal(`${marcaAtiva}-${veiculos.length}-${carregando}`);

  useEffect(() => {
    let ativo = true;

    buscarMarcas()
      .then((dados) => {
        if (ativo) setMarcas(dados);
      })
      .catch(() => {});

    return () => {
      ativo = false;
    };
  }, [tentativa]);

  useEffect(() => {
    let ativo = true;

    async function carregarVeiculos() {
      setCarregando(true);
      setErro('');

      try {
        const dados = await buscarVeiculos(marcaAtiva);
        if (ativo) setVeiculos(dados);
      } catch {
        if (ativo) {
          setErro(
            'Não foi possível conectar à API local (porta 3001). Confirme se o inicializador (iniciar.bat / dev.mjs) está em execução.'
          );
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    carregarVeiculos();
    return () => {
      ativo = false;
    };
  }, [marcaAtiva, tentativa]);

  const marcaSelecionada = marcas.find((item) => item.slug === marcaAtiva);

  return (
    <div className="collection-experience">
      {/* Abertura escura dramática */}
      <section className="collection-hero-band" data-atmosphere-section="dark">
        <div className="container">
          <span className="page-eyebrow">Showroom Multimarcas • 8 Ícones Oficiais</span>
          <h1 className="page-title">Visão Geral dos Modelos</h1>
          <p className="page-lead">
            Cada veículo possui telemetria verificada, paleta original de fábrica
            e palco individual preparado para experiência interativa 3D e 360°.
          </p>

          <div className="collection-filters" role="group" aria-label="Filtrar veículos por fabricante">
            <button
              type="button"
              className={`filter-chip ${marcaAtiva === '' ? 'is-active' : ''}`}
              aria-pressed={marcaAtiva === ''}
              onClick={() => setMarcaAtiva('')}
            >
              Todas as Marcas
            </button>

            {marcas.map((marca) => (
              <button
                key={marca.slug}
                type="button"
                className={`filter-chip ${marcaAtiva === marca.slug ? 'is-active' : ''}`}
                aria-pressed={marcaAtiva === marca.slug}
                onClick={() => setMarcaAtiva(marca.slug)}
              >
                {marca.name}
              </button>
            ))}
          </div>

          {marcaSelecionada && (
            <div className="brand-spotlight">
              <span className="brand-spotlight-origin">{marcaSelecionada.origin}</span>
              <p className="brand-spotlight-text">{marcaSelecionada.identity}</p>
            </div>
          )}
        </div>
      </section>

      {/* Piso de galeria claro estilo Porsche: muda a cor da página automaticamente na rolagem */}
      <section className="collection-showroom-band" data-atmosphere-section="light">
        <div className="container">
          <div className="collection-count-bar">
            <span className="collection-count-text">
              {carregando
                ? 'Sincronizando catálogo...'
                : `${veiculos.length} ${veiculos.length === 1 ? 'modelo em exibição' : 'modelos em exibição'}`}
            </span>
            <span className="collection-count-hint">
              Passe o cursor sobre um modelo ou teste as pinturas de fábrica
            </span>
          </div>

          {carregando && (
            <div className="stage-placeholder" aria-live="polite">
              <span className="stage-status">Sincronizando</span>
              <h2 className="page-heading">Carregando veículos da coleção...</h2>
            </div>
          )}

          {!carregando && erro && (
            <div className="stage-placeholder" role="alert">
              <span className="stage-status">Conexão Indisponível</span>
              <h2 className="page-heading">Servidor backend não detectado</h2>
              <p className="pillar-text">{erro}</p>
              <div className="page-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setTentativa((valor) => valor + 1)}
                >
                  Tentar Novamente
                </button>
              </div>
            </div>
          )}

          {!carregando && !erro && (
            <div className="vehicles-grid">
              {veiculos.map((veiculo, indice) => (
                <VehicleCard key={veiculo.slug} veiculo={veiculo} indice={indice} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default Collection;
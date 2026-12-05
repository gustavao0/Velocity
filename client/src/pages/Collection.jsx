import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { buscarMarcas, buscarVeiculos } from '../services/api.js';
import './Collection.css';

function Collection() {
  const [marcas, setMarcas] = useState([]);
  const [veiculos, setVeiculos] = useState([]);
  const [marcaAtiva, setMarcaAtiva] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);

  // Carrega a lista de marcas para montar os botões de filtro
  useEffect(() => {
    let ativo = true;

    buscarMarcas()
      .then((dados) => {
        if (ativo) setMarcas(dados);
      })
      .catch(() => {
        // Caso a API esteja desligada, o bloco principal abaixo já exibe o aviso
      });

    return () => {
      ativo = false;
    };
  }, [tentativa]);

  // Carrega os veículos sempre que o usuário troca a marca ativa
  useEffect(() => {
    let ativo = true;

    async function carregarVeiculos() {
      setCarregando(true);
      setErro('');

      try {
        const dados = await buscarVeiculos(marcaAtiva);
        if (ativo) {
          setVeiculos(dados);
        }
      } catch {
        if (ativo) {
          setErro(
            'Não foi possível conectar à API local (porta 3001). Confirme se o terminal do servidor está em execução.'
          );
        }
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    carregarVeiculos();

    return () => {
      ativo = false;
    };
  }, [marcaAtiva, tentativa]);

  const marcaSelecionada = marcas.find((item) => item.slug === marcaAtiva);

  return (
    <section className="page-section">
      <div className="container">
        <span className="page-eyebrow">Explorar Marcas e Modelos</span>
        <h1 className="page-title">Coleção</h1>
        <p className="page-lead">
          Curadoria multimarcas alimentada em tempo real pela API da Velocity.
          Filtre por fabricante para inspecionar a arquitetura de cada modelo.
        </p>

        <div className="collection-filters" role="group" aria-label="Filtrar veículos por marca">
          <button
            type="button"
            className={`filter-chip ${marcaAtiva === '' ? 'is-active' : ''}`}
            aria-pressed={marcaAtiva === ''}
            onClick={() => setMarcaAtiva('')}
          >
            Todas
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
            {veiculos.map((veiculo) => (
              <article key={veiculo.slug} className="vehicle-card">
                <div className="vehicle-card-media">
                  <span className="vehicle-card-generation">{veiculo.generation}</span>
                  <span className="vehicle-card-media-note">
                    Quadro reservado • Mídia na Fase 3
                  </span>
                </div>

                <div className="vehicle-card-body">
                  <div>
                    <span className="vehicle-card-meta">
                      {veiculo.brandName} • {veiculo.category}
                    </span>
                    <h2 className="vehicle-card-title">{veiculo.name}</h2>
                  </div>

                  <p className="vehicle-card-summary">{veiculo.summary}</p>

                  <div className="vehicle-card-specs">
                    <div className="vehicle-spec-row">
                      <span className="vehicle-spec-label">Motor</span>
                      <span className="vehicle-spec-value">{veiculo.engine}</span>
                    </div>
                    <div className="vehicle-spec-row">
                      <span className="vehicle-spec-label">Tração</span>
                      <span className="vehicle-spec-value">{veiculo.drivetrain}</span>
                    </div>
                  </div>

                  <Link
                    to={`/vehicle/${veiculo.slug}`}
                    className="btn btn-outline vehicle-card-link"
                  >
                    Explorar Modelo
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default Collection;
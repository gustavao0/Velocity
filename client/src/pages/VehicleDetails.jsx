import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { buscarVeiculoPorSlug } from '../services/api.js';
import './VehicleDetails.css';

function VehicleDetails() {
  const { slug } = useParams();
  const [veiculo, setVeiculo] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [naoEncontrado, setNaoEncontrado] = useState(false);
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;

    async function carregarDetalhes() {
      setCarregando(true);
      setNaoEncontrado(false);
      setErro('');

      try {
        const dados = await buscarVeiculoPorSlug(slug);
        if (ativo) {
          setVeiculo(dados);
        }
      } catch (err) {
        if (!ativo) return;

        if (err.message.includes('404')) {
          setNaoEncontrado(true);
        } else {
          setErro(
            'Não foi possível conectar à API local (porta 3001). Confirme se o servidor backend está em execução.'
          );
        }
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    carregarDetalhes();

    return () => {
      ativo = false;
    };
  }, [slug, tentativa]);

  if (carregando) {
    return (
      <section className="page-section">
        <div className="container">
          <div className="stage-placeholder" aria-live="polite">
            <span className="stage-status">Sincronizando</span>
            <h1 className="page-heading">Carregando detalhes do veículo...</h1>
          </div>
        </div>
      </section>
    );
  }

  if (naoEncontrado) {
    return (
      <section className="page-section">
        <div className="container">
          <span className="page-eyebrow">Modelo Indisponível</span>
          <h1 className="page-title">Veículo não encontrado</h1>
          <p className="page-lead">
            Nenhum modelo com o identificador <strong>{slug}</strong> está
            cadastrado na coleção atual da Velocity.
          </p>
          <div className="page-actions">
            <Link to="/collection" className="btn btn-primary">
              Voltar para a Coleção
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (erro || !veiculo) {
    return (
      <section className="page-section">
        <div className="container">
          <div className="stage-placeholder" role="alert">
            <span className="stage-status">Conexão Indisponível</span>
            <h1 className="page-heading">Servidor backend não detectado</h1>
            <p className="pillar-text">{erro}</p>
            <div className="page-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setTentativa((valor) => valor + 1)}
              >
                Tentar Novamente
              </button>
              <Link to="/collection" className="btn btn-outline">
                Voltar para a Coleção
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="page-section">
      <div className="container">
        <Link to="/collection" className="vehicle-back-link">
          ← Voltar para a Coleção
        </Link>

        <span className="page-eyebrow">
          {veiculo.brandName} • {veiculo.category}
        </span>

        <div className="vehicle-header-row">
          <h1 className="page-title">{veiculo.name}</h1>
          <span className="vehicle-generation-badge">
            Geração {veiculo.generation}
          </span>
        </div>

        <p className="page-lead">{veiculo.summary}</p>

        <div className="vehicle-stage">
          <span className="stage-status">
            Palco do Veículo • {veiculo.specsStatus}
          </span>
          <p className="vehicle-stage-caption">
            Espaço pronto para receber a apresentação visual da Fase 3:
            fotografia em alta definição, animações editoriais e visualizador
            interativo 3D / 360°.
          </p>
        </div>

        <div className="vehicle-specs-grid">
          <div className="vehicle-spec-box">
            <span className="vehicle-spec-box-label">Fabricante</span>
            <span className="vehicle-spec-box-value">{veiculo.brandName}</span>
          </div>

          <div className="vehicle-spec-box">
            <span className="vehicle-spec-box-label">Motorização</span>
            <span className="vehicle-spec-box-value">{veiculo.engine}</span>
          </div>

          <div className="vehicle-spec-box">
            <span className="vehicle-spec-box-label">Tração</span>
            <span className="vehicle-spec-box-value">{veiculo.drivetrain}</span>
          </div>
        </div>

        <div className="vehicle-footer-actions">
          <Link to="/configurator" className="btn btn-primary">
            Abrir no Configurador
          </Link>
          <Link to="/collection" className="btn btn-outline">
            Explorar Outros Modelos
          </Link>
        </div>
      </div>
    </section>
  );
}

export default VehicleDetails;
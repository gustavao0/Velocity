import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { buscarVeiculos } from '../services/api.js';
import VehicleStudio3D from '../components/VehicleStudio3D.jsx';
import './Configurator.css';

function Configurator() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [veiculos, setVeiculos] = useState([]);
  const [veiculoAtivo, setVeiculoAtivo] = useState(null);
  const [corAtiva, setCorAtiva] = useState(null);
  const [rodaAtiva, setRodaAtiva] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    let ativo = true;

    buscarVeiculos()
      .then((lista) => {
        if (!ativo) return;
        setVeiculos(lista);

        const inicial =
          lista.find((item) => item.slug === slug) || lista[0] || null;
        if (inicial) {
          setVeiculoAtivo(inicial);
          setCorAtiva(inicial.colors?.[0] || null);
          setRodaAtiva(inicial.wheels?.[0] || null);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [slug]);

  function trocarVeiculo(novoVeiculo) {
    setVeiculoAtivo(novoVeiculo);
    setCorAtiva(novoVeiculo.colors?.[0] || null);
    setRodaAtiva(novoVeiculo.wheels?.[0] || null);
    setCopiado(false);
    navigate(`/configurator/${novoVeiculo.slug}`, { replace: true });
  }

  function copiarEspecificacao() {
    if (!veiculoAtivo) return;
    const resumo = `${veiculoAtivo.brandName} ${veiculoAtivo.name} | Pintura: ${corAtiva?.name || 'Padrão'} (${corAtiva?.finish || ''}) | Rodas: ${rodaAtiva?.name || 'Padrão'}`;
    navigator.clipboard?.writeText(resumo).then(() => {
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    });
  }

  if (carregando) {
    return (
      <section className="cfg-page">
        <div className="container">
          <p className="page-eyebrow">Inicializando WebGL</p>
          <h1 className="page-heading">Preparando estúdio 3D em tempo real...</h1>
        </div>
      </section>
    );
  }

  if (!veiculoAtivo) {
    return (
      <section className="cfg-page">
        <div className="container">
          <p className="page-eyebrow">API Indisponível</p>
          <h1 className="page-heading">Ligue o servidor para carregar os 8 veículos no estúdio 3D.</h1>
        </div>
      </section>
    );
  }

  return (
    <section className="cfg-page">
      <div className="container">
        {/* Seletor rápido entre todos os 8 veículos */}
        <div className="cfg-model-switcher" role="tablist" aria-label="Escolher veículo no configurador">
          {veiculos.map((carro) => (
            <button
              key={carro.slug}
              type="button"
              role="tab"
              aria-selected={carro.slug === veiculoAtivo.slug}
              className={`cfg-model-pill ${carro.slug === veiculoAtivo.slug ? 'is-active' : ''}`}
              onClick={() => trocarVeiculo(carro)}
            >
              {carro.brandName} {carro.name}
            </button>
          ))}
        </div>

        <div className="cfg-workspace">
          {/* Coluna principal: Estúdio WebGL 3D + Telemetria */}
          <div className="cfg-stage-column">
            <VehicleStudio3D
              veiculo={veiculoAtivo}
              corSelecionada={corAtiva}
              rodaSelecionada={rodaAtiva}
              alturaMinima="600px"
            />

            <div className="cfg-telemetry-ribbon">
              <div className="cfg-ribbon-item">
                <span>Motorização</span>
                <strong>{veiculoAtivo.engine}</strong>
              </div>
              <div className="cfg-ribbon-item">
                <span>0 – 100 km/h</span>
                <strong>
                  {veiculoAtivo.telemetry?.zeroToHundred.toLocaleString('pt-BR', {
                    minimumFractionDigits: 1,
                  })}{' '}
                  s
                </strong>
              </div>
              <div className="cfg-ribbon-item">
                <span>Potência</span>
                <strong>{veiculoAtivo.telemetry?.powerCv} cv</strong>
              </div>
              <div className="cfg-ribbon-item">
                <span>Velocidade Máx.</span>
                <strong>{veiculoAtivo.telemetry?.topSpeedKmh} km/h</strong>
              </div>
            </div>
          </div>

          {/* Barra lateral de pintura e rodas */}
          <aside className="cfg-sidebar">
            <div>
              <span className="cfg-sidebar-brand">
                {veiculoAtivo.brandName} · Geração {veiculoAtivo.generation}
              </span>
              <h1 className="cfg-sidebar-title">{veiculoAtivo.name}</h1>
            </div>

            <div className="cfg-group">
              <span className="cfg-group-title">Pintura Exterior de Fábrica</span>
              <div className="cfg-paint-grid">
                {(veiculoAtivo.colors || []).map((cor) => (
                  <button
                    key={cor.id}
                    type="button"
                    className={`cfg-paint-swatch ${corAtiva?.id === cor.id ? 'is-selected' : ''}`}
                    style={{ backgroundColor: cor.hex }}
                    title={`${cor.name} (${cor.finish})`}
                    aria-label={cor.name}
                    onClick={() => setCorAtiva(cor)}
                  />
                ))}
              </div>
              {corAtiva && (
                <div className="cfg-selected-meta">
                  <strong>{corAtiva.name}</strong>
                  <small>{corAtiva.finish}</small>
                </div>
              )}
            </div>

            {(veiculoAtivo.wheels || []).length > 0 && (
              <div className="cfg-group">
                <span className="cfg-group-title">Rodas e Acabamento</span>
                <div className="cfg-wheel-cards">
                  {veiculoAtivo.wheels.map((roda) => (
                    <button
                      key={roda.id}
                      type="button"
                      className={`cfg-wheel-card ${rodaAtiva?.id === roda.id ? 'is-selected' : ''}`}
                      onClick={() => setRodaAtiva(roda)}
                    >
                      <span
                        className="cfg-wheel-chip"
                        style={{ backgroundColor: roda.hex }}
                        aria-hidden="true"
                      />
                      <span className="cfg-wheel-text">
                        <strong>{roda.name}</strong>
                        <small>Aro {roda.size}</small>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="cfg-summary-box">
              <strong>Resumo da Configuração:</strong>
              <br />
              {veiculoAtivo.brandName} {veiculoAtivo.name} em{' '}
              <strong>{corAtiva?.name}</strong> com rodas{' '}
              <strong>{rodaAtiva?.name}</strong>.
            </div>

            <div className="cfg-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={copiarEspecificacao}
              >
                {copiado ? 'Especificação Copiada!' : 'Salvar / Copiar Especificação'}
              </button>
              <Link
                to={`/vehicle/${veiculoAtivo.slug}`}
                className="btn btn-outline"
              >
                Voltar ao Dossiê do {veiculoAtivo.name}
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

export default Configurator;
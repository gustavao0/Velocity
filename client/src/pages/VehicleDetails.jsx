import { Link, useParams } from 'react-router-dom';

function VehicleDetails() {
  // useParams lê o trecho variável ":slug" do endereço (ex.: /vehicle/piloto)
  const { slug } = useParams();

  return (
    <section className="page-section">
      <div className="container">
        <span className="page-eyebrow">Experiência do Veículo</span>
        <h1 className="page-title">{slug}</h1>
        <p className="page-lead">
          Rota dinâmica ativa. Na Fase 3, este espaço exibirá a fotografia em tela ampla,
          a narrativa autoral e a ficha técnica verificada do nosso veículo piloto.
        </p>

        <div className="stage-placeholder">
          <span className="stage-status">Esqueleto de Rota • Fase 1</span>
          <h2 className="page-heading">Espaço reservado para mídia oficial ou livre</h2>
          <p className="pillar-text">
            Identificador lido da URL: <strong>{slug}</strong>. Quando a API estiver no ar,
            usaremos esse identificador para buscar os dados exatos deste carro.
          </p>
          <div className="page-actions">
            <Link to="/configurator" className="btn btn-primary">
              Ir para o Configurador
            </Link>
            <Link to="/collection" className="btn btn-outline">
              Voltar para a Coleção
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default VehicleDetails;
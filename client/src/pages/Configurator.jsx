import { Link } from 'react-router-dom';

function Configurator() {
  return (
    <section className="page-section">
      <div className="container">
        <span className="page-eyebrow">Personalização • Nível 1</span>
        <h1 className="page-title">Configurador</h1>
        <p className="page-lead">
          Base estrutural do configurador visual. A lógica interativa de escolhas e
          resumo com valores ilustrativos entra junto com o veículo piloto na Fase 3.
        </p>

        <div className="config-layout">
          <div className="config-viewport">
            <span className="stage-status">Pré-visualização • Aguardando Mídia</span>
            <h2 className="page-heading">Área de exibição do veículo</h2>
            <p className="pillar-text">
              Espaço reservado para visualização demonstrativa por imagens (Nível 1),
              com troca imediata quando os ativos licenciados forem adicionados.
            </p>
          </div>

          <aside className="config-panel" aria-label="Categorias planejadas do configurador">
            <h2 className="pillar-title">Categorias planejadas</h2>
            <ul className="config-category-list">
              <li className="config-category-item">
                <span>Pintura exterior</span>
                <span className="config-category-tag">Fase 3</span>
              </li>
              <li className="config-category-item">
                <span>Rodas</span>
                <span className="config-category-tag">Fase 3</span>
              </li>
              <li className="config-category-item">
                <span>Interior</span>
                <span className="config-category-tag">Fase 3</span>
              </li>
              <li className="config-category-item">
                <span>Acabamentos e opcionais</span>
                <span className="config-category-tag">Fase 3</span>
              </li>
            </ul>
            <Link to="/collection" className="btn btn-outline">
              Ver Coleção
            </Link>
          </aside>
        </div>
      </div>
    </section>
  );
}

export default Configurator;
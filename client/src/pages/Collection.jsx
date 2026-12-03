import { Link } from 'react-router-dom';

function Collection() {
  return (
    <section className="page-section">
      <div className="container">
        <span className="page-eyebrow">Explorar Marcas e Modelos</span>
        <h1 className="page-title">Coleção</h1>
        <p className="page-lead">
          Aqui ficarão reunidas as marcas e categorias da Velocity. A listagem real
          será carregada da nossa API Node.js + Express a partir da Fase 2.
        </p>

        <div className="stage-placeholder">
          <span className="stage-status">Aguardando API • Fase 2</span>
          <h2 className="page-heading">Estrutura de navegação pronta</h2>
          <p className="pillar-text">
            Nenhum dado técnico inventado foi colocado aqui. Use o botão abaixo para
            testar desde já a rota dinâmica da página individual de veículo.
          </p>
          <div className="page-actions">
            <Link to="/vehicle/piloto" className="btn btn-outline">
              Testar Página de Veículo (/vehicle/piloto)
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Collection;
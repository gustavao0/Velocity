import { Link } from 'react-router-dom';

function Home() {
  return (
    <section className="page-section">
      <div className="container">
        <span className="page-eyebrow">Plataforma Automotiva Multimarcas</span>
        <h1 className="page-title">VELOCITY</h1>
        <p className="page-lead">
          Uma vitrine digital dedicada a veículos icônicos. Explore a engenharia,
          a identidade visual e a personalização de máquinas marcantes em um só lugar.
        </p>

        <div className="page-actions">
          <Link to="/collection" className="btn btn-primary">
            Explorar Coleção
          </Link>
          <Link to="/configurator" className="btn btn-outline">
            Abrir Configurador
          </Link>
        </div>

        <div className="pillars-grid">
          <article className="pillar-item">
            <span className="pillar-index">01</span>
            <h2 className="pillar-title">Curadoria Multimarcas</h2>
            <p className="pillar-text">
              Um modelo emblemático por fabricante, com dados verificados e apresentação
              dedicada à personalidade de cada projeto.
            </p>
          </article>

          <article className="pillar-item">
            <span className="pillar-index">02</span>
            <h2 className="pillar-title">Experiência Editorial</h2>
            <p className="pillar-text">
              Cada veículo ganha sua própria narrativa visual, destacando aerodinâmica,
              proporções, interior e especificações reais.
            </p>
          </article>

          <article className="pillar-item">
            <span className="pillar-index">03</span>
            <h2 className="pillar-title">Personalização Visual</h2>
            <p className="pillar-text">
              Configurador modular projetado para evoluir por níveis, com resumo claro
              de escolhas e valores ilustrativos transparentes.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}

export default Home;
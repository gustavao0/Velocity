import { Link } from 'react-router-dom';

function About() {
  return (
    <section className="page-section">
      <div className="container">
        <span className="page-eyebrow">Manifesto e Transparência</span>
        <h1 className="page-title">Sobre a Velocity</h1>
        <p className="page-lead">
          A Velocity nasce como um estúdio digital fictício voltado a entusiastas de
          design e engenharia automotiva, construído do zero em arquitetura full stack.
        </p>

        <div className="about-grid">
          <article className="about-block">
            <h2 className="pillar-title">Identidade própria</h2>
            <p>
              Inspirada em princípios de ritmo visual e clareza técnica do setor
              automotivo, a plataforma evita modelos prontos e prioriza foco total no
              veículo, contraste limpo e navegação acessível.
            </p>
          </article>

          <article className="about-block">
            <h2 className="pillar-title">Aviso conceitual</h2>
            <p>
              Este é um projeto de portfólio e estudo sem fins comerciais. A Velocity não
              vende veículos reais; nomes, marcas e modelos pertencem aos seus
              respectivos proprietários, sem qualquer afiliação oficial.
            </p>
          </article>
        </div>

        <div className="page-actions">
          <Link to="/" className="btn btn-outline">
            Voltar ao Início
          </Link>
        </div>
      </div>
    </section>
  );
}

export default About;
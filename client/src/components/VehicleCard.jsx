import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import './VehicleCard.css';

function VehicleCard({ veiculo, indice = 0 }) {
  const cores = veiculo.colors || [];
  const [corSelecionada, setCorSelecionada] = useState(cores[0] || null);
  const [imagemFalhou, setImagemFalhou] = useState(false);
  const [emHover, setEmHover] = useState(false);
  const videoRef = useRef(null);

  const fotoPrincipal = !imagemFalhou ? veiculo.assets?.cardImage : null;
  const videoHover = veiculo.assets?.hoverVideo || null;
  const corDestaque = corSelecionada?.hex || '#d5001c';

  function iniciarHover() {
    setEmHover(true);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {});
    }
  }

  function encerrarHover() {
    setEmHover(false);
    if (videoRef.current) {
      videoRef.current.pause();
    }
  }

  return (
    <article
      className={`porsche-card ${emHover ? 'is-hovered' : ''}`}
      data-reveal="up"
      style={{
        '--reveal-delay': `${(indice % 3) * 85}ms`,
        '--vehicle-accent': corDestaque,
      }}
      onMouseEnter={iniciarHover}
      onMouseLeave={encerrarHover}
    >
      <Link
        to={`/vehicle/${veiculo.slug}`}
        className="porsche-card-stage"
        aria-label={`Explorar ${veiculo.brandName} ${veiculo.name}`}
      >
        {fotoPrincipal ? (
          <img
            src={fotoPrincipal}
            alt={`${veiculo.brandName} ${veiculo.name}`}
            className="porsche-card-img"
            loading="lazy"
            onError={() => setImagemFalhou(true)}
          />
        ) : (
          <div className="porsche-card-studio-fallback">
            <span className="porsche-card-watermark">{veiculo.heroBadge || veiculo.name}</span>
          </div>
        )}

        {videoHover && (
          <video
            ref={videoRef}
            src={videoHover}
            className="porsche-card-video"
            muted
            loop
            playsInline
            preload="metadata"
          />
        )}

        <div className="porsche-card-scrim" />

        <div className="porsche-card-top-badges">
          <span className="porsche-badge-pill">{veiculo.generation}</span>
          <span className="porsche-badge-pill is-subtle">{veiculo.drivetrain.split(' ')[1] || veiculo.category}</span>
        </div>

        <div className="porsche-card-stage-heading">
          <span className="porsche-card-brand">{veiculo.brandName}</span>
          <h2 className="porsche-card-model">{veiculo.name}</h2>
        </div>
      </Link>

      <div className="porsche-card-content">
        <p className="porsche-card-tagline">{veiculo.tagline || veiculo.summary}</p>

        {veiculo.telemetry && (
          <div className="porsche-card-telemetry">
            <div className="telemetry-cell">
              <span className="telemetry-number">
                {veiculo.telemetry.zeroToHundred.toLocaleString('pt-BR', { minimumFractionDigits: 1 })} s
              </span>
              <span className="telemetry-caption">0 – 100 km/h</span>
            </div>
            <div className="telemetry-cell">
              <span className="telemetry-number">{veiculo.telemetry.powerCv} cv</span>
              <span className="telemetry-caption">Potência</span>
            </div>
            <div className="telemetry-cell">
              <span className="telemetry-number">{veiculo.telemetry.topSpeedKmh} km/h</span>
              <span className="telemetry-caption">Vel. Máx.</span>
            </div>
          </div>
        )}

        {cores.length > 0 && (
          <div className="porsche-card-paints">
            <div className="paints-swatches" role="group" aria-label={`Cores de fábrica do ${veiculo.name}`}>
              {cores.map((cor) => (
                <button
                  key={cor.id}
                  type="button"
                  className={`paint-dot ${corSelecionada?.id === cor.id ? 'is-selected' : ''}`}
                  style={{ backgroundColor: cor.hex }}
                  title={`${cor.name} (${cor.finish})`}
                  aria-label={`Selecionar cor ${cor.name}`}
                  onClick={() => setCorSelecionada(cor)}
                />
              ))}
            </div>
            <span className="paints-label">{corSelecionada?.name}</span>
          </div>
        )}

        <div className="porsche-card-actions">
          <Link to={`/vehicle/${veiculo.slug}`} className="porsche-btn-primary">
            Explorar Modelo
          </Link>
          <Link to={`/configurator/${veiculo.slug}`} className="porsche-btn-secondary">
            Configurar →
          </Link>
        </div>
      </div>
    </article>
  );
}

export default VehicleCard;
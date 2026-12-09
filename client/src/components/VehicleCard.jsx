import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';
import BrandLogo from './BrandLogo.jsx';
import './VehicleCard.css';

function VehicleCard({ veiculo, indice = 0 }) {
  const { tx, ehIngles, traduzirVeiculo } = useLanguage();
  const localeNum = ehIngles ? 'en-US' : 'pt-BR';

  const dados = traduzirVeiculo(veiculo);
  const cores = dados.colors || [];

  const [corSelecionadaId, setCorSelecionadaId] = useState(
    cores[0]?.id || null
  );
  const [imagemFalhou, setImagemFalhou] = useState(false);
  const [emHover, setEmHover] = useState(false);
  const videoRef = useRef(null);

  useEffect(() => {
    setImagemFalhou(false);
  }, [dados.assets?.cardImage]);

  useEffect(() => {
    if (!cores.some((c) => c.id === corSelecionadaId)) {
      setCorSelecionadaId(cores[0]?.id || null);
    }
  }, [cores, corSelecionadaId]);

  const corSelecionada =
    cores.find((c) => c.id === corSelecionadaId) || cores[0] || null;

  const fotoPrincipal = !imagemFalhou ? dados.assets?.cardImage : null;
  const videoHover = dados.assets?.hoverVideo || null;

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
      className={`p-model-card ${emHover ? 'is-hovered' : ''}`}
      data-reveal="up"
      style={{ '--reveal-delay': `${(indice % 2) * 85}ms` }}
      onMouseEnter={iniciarHover}
      onMouseLeave={encerrarHover}
    >
      {/* Palco fotográfico limpo de estúdio escuro + vídeo silencioso no hover */}
      <Link
        to={`/vehicle/${dados.slug}`}
        className="p-model-media"
        aria-label={tx(
          `Explorar ${dados.brandName} ${dados.name}`,
          `Explore ${dados.brandName} ${dados.name}`
        )}
      >
        {fotoPrincipal ? (
          <img
            src={fotoPrincipal}
            alt={`${dados.brandName} ${dados.name}`}
            className="p-model-img"
            loading="lazy"
            onError={() => setImagemFalhou(true)}
          />
        ) : (
          <div className="p-model-fallback">
            <span>{dados.heroBadge || dados.name}</span>
          </div>
        )}

        {videoHover && (
          <video
            ref={videoRef}
            src={videoHover}
            className="p-model-video"
            muted
            loop
            playsInline
            preload="metadata"
          />
        )}

        <div className="p-model-top-tags">
          <span className="p-model-chip">{dados.generation}</span>
          <span className="p-model-chip">{dados.category}</span>
        </div>
      </Link>

      {/* Corpo branco arquitetônico padrão Porsche Showroom */}
      <div className="p-model-body">
        <div className="p-model-heading-row">
          <div>
            <div className="p-model-brand-line">
              <BrandLogo slug={dados.brandSlug} size={16} />
              <span className="p-model-brand">{dados.brandName}</span>
            </div>
            <h2 className="p-model-title">
              <Link to={`/vehicle/${dados.slug}`}>{dados.name}</Link>
            </h2>
          </div>

          <Link
            to={`/vehicle/${dados.slug}`}
            className="p-model-arrow"
            aria-hidden="true"
            tabIndex={-1}
          >
            →
          </Link>
        </div>

        <p className="p-model-tagline">{dados.tagline || dados.summary}</p>

        {dados.telemetry && (
          <div className="p-model-metrics">
            <div className="p-metric-col">
              <strong>
                {dados.telemetry.zeroToHundred.toLocaleString(localeNum, {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })}{' '}
                s
              </strong>
              <span>0 – 100 km/h</span>
            </div>
            <div className="p-metric-col">
              <strong>
                {dados.telemetry.powerCv} {tx('cv', 'hp')}
              </strong>
              <span>{tx('Potência', 'Output')}</span>
            </div>
            <div className="p-metric-col">
              <strong>{dados.telemetry.topSpeedKmh} km/h</strong>
              <span>{tx('Vel. máxima', 'Top speed')}</span>
            </div>
          </div>
        )}

        {cores.length > 0 && (
          <div className="p-model-paints">
            <div
              className="p-swatches-list"
              role="group"
              aria-label={tx(
                `Pinturas originais do ${dados.name}`,
                `Factory paints for ${dados.name}`
              )}
            >
              {cores.map((cor) => (
                <button
                  key={cor.id}
                  type="button"
                  className={`p-paint-swatch ${
                    corSelecionada?.id === cor.id ? 'is-selected' : ''
                  }`}
                  style={{ backgroundColor: cor.hex }}
                  title={`${cor.name} (${cor.finish})`}
                  aria-label={`${tx('Cor', 'Color')} ${cor.name}`}
                  onClick={() => setCorSelecionadaId(cor.id)}
                />
              ))}
            </div>
            <span className="p-paint-name">
              {corSelecionada
                ? `${corSelecionada.name} · ${corSelecionada.finish}`
                : ''}
            </span>
          </div>
        )}

        <div className="p-model-actions">
          <Link to={`/vehicle/${dados.slug}`} className="p-btn-dark">
            {tx('Explorar modelo', 'Explore model')}
          </Link>
          <Link to={`/configurator/${dados.slug}`} className="p-btn-outline">
            {tx('Configurar 3D', '3D Studio')}
          </Link>
        </div>
      </div>
    </article>
  );
}

export default VehicleCard;
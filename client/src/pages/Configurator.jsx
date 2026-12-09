import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  buscarConfiguracaoPorCodigo,
  buscarVeiculos,
  excluirConfiguracao,
  listarConfiguracoes,
  salvarConfiguracao,
} from '../services/api.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import {
  useAtmosphereObserver,
  useScrollReveal,
} from '../hooks/useMotionEngine.js';
import BrandLogo from '../components/BrandLogo.jsx';
import './Configurator.css';

const VehicleStudio3D = lazy(() => import('../components/VehicleStudio3D.jsx'));

function Configurator() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { tx, ehIngles, traduzirVeiculo } = useLanguage();
  const localeNum = ehIngles ? 'en-US' : 'pt-BR';

  const [frotaBruta, setFrotaBruta] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erroApi, setErroApi] = useState('');

  const [corAtivaId, setCorAtivaId] = useState(null);
  const [rodaAtivaId, setRodaAtivaId] = useState(null);
  const [nomeBuild, setNomeBuild] = useState('');

  const [garagemSalva, setGaragemSalva] = useState([]);
  const [buildRecente, setBuildRecente] = useState(null);
  const [salvandoBuild, setSalvandoBuild] = useState(false);
  const [codigoBusca, setCodigoBusca] = useState('');
  const [feedback, setFeedback] = useState('');
  const [copiadoTipo, setCopiadoTipo] = useState('');

  const frota = useMemo(
    () => frotaBruta.map((item) => traduzirVeiculo(item)),
    [frotaBruta, traduzirVeiculo]
  );

  const veiculo = useMemo(() => {
    if (!frota.length) return null;
    if (slug) {
      return (
        frota.find((item) => item.slug === slug.toLowerCase()) || frota[0]
      );
    }
    return frota[0];
  }, [frota, slug]);

  useAtmosphereObserver(`${veiculo?.slug || ''}-${frota.length}`);
  useScrollReveal(`${veiculo?.slug || ''}-${carregando}`);

  // Carrega os 8 veículos e a garagem salva na API
  useEffect(() => {
    let ativo = true;

    async function inicializarEstudio() {
      setCarregando(true);
      setErroApi('');

      try {
        const [listaVeiculos, listaConfigs] = await Promise.all([
          buscarVeiculos(),
          listarConfiguracoes().catch(() => []),
        ]);

        if (!ativo) return;
        setFrotaBruta(listaVeiculos);
        setGaragemSalva(listaConfigs);
      } catch {
        if (ativo) {
          setErroApi(
            tx(
              'Não foi possível conectar à API local na porta 3001. Verifique se o iniciar.bat / dev.mjs está ativo.',
              'Could not connect to local API on port 3001. Please make sure iniciar.bat / dev.mjs is running.'
            )
          );
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    inicializarEstudio();
    return () => {
      ativo = false;
    };
  }, []);

  // Sincroniza cor e roda padrão ao trocar de veículo (sem resetar se veio de um Velocity Code)
  useEffect(() => {
    if (!veiculo) return;
    const cores = veiculo.colors || [];
    const rodas = veiculo.wheels || [];

    setCorAtivaId((atual) =>
      cores.some((c) => c.id === atual) ? atual : cores[0]?.id || null
    );
    setRodaAtivaId((atual) =>
      rodas.some((r) => r.id === atual) ? atual : rodas[0]?.id || null
    );
  }, [veiculo?.slug]);

  // Suporte a link compartilhável (?code=VEL-XXXX-XXXX)
  useEffect(() => {
    const codeParam = searchParams.get('code');
    if (!codeParam || !frotaBruta.length) return;

    buscarConfiguracaoPorCodigo(codeParam)
      .then((cfg) => {
        aplicarConfiguracaoCarregada(cfg, false);
      })
      .catch(() => {});
  }, [frotaBruta.length]);

  const corAtiva = useMemo(() => {
    const lista = veiculo?.colors || [];
    return lista.find((c) => c.id === corAtivaId) || lista[0] || null;
  }, [veiculo, corAtivaId]);

  const rodaAtiva = useMemo(() => {
    const lista = veiculo?.wheels || [];
    return lista.find((r) => r.id === rodaAtivaId) || lista[0] || null;
  }, [veiculo, rodaAtivaId]);

  function selecionarVeiculoNaDoca(alvoVeiculo) {
    setBuildRecente(null);
    setFeedback('');
    setSearchParams({});
    navigate(`/configurator/${alvoVeiculo.slug}`);
  }

  function aplicarConfiguracaoCarregada(cfg, atualizarUrl = true) {
    if (!cfg) return;
    setBuildRecente(cfg);
    setCorAtivaId(cfg.colorId);
    setRodaAtivaId(cfg.wheelId);
    setNomeBuild(cfg.customLabel || '');
    setFeedback(
      tx(
        `Configuração ${cfg.code} aplicada ao estúdio.`,
        `Configuration ${cfg.code} loaded into studio.`
      )
    );

    if (cfg.vehicleSlug && cfg.vehicleSlug !== veiculo?.slug) {
      navigate(
        atualizarUrl
          ? `/configurator/${cfg.vehicleSlug}?code=${cfg.code}`
          : `/configurator/${cfg.vehicleSlug}`
      );
    } else if (atualizarUrl) {
      setSearchParams({ code: cfg.code });
    }
  }

  async function aoSalvarBuild(e) {
    e.preventDefault();
    if (!veiculo || salvandoBuild) return;

    setSalvandoBuild(true);
    setFeedback('');

    try {
      const criada = await salvarConfiguracao({
        vehicleSlug: veiculo.slug,
        colorId: corAtiva?.id,
        wheelId: rodaAtiva?.id,
        customLabel: nomeBuild.trim(),
      });

      setBuildRecente(criada);
      setGaragemSalva((atual) => [
        criada,
        ...atual.filter((item) => item.id !== criada.id),
      ]);
      setSearchParams({ code: criada.code });
      setFeedback(
        tx(
          `Build gravada com sucesso! Velocity Code: ${criada.code}`,
          `Build saved to API! Velocity Code: ${criada.code}`
        )
      );
    } catch (err) {
      setFeedback(err.message);
    } finally {
      setSalvandoBuild(false);
    }
  }

  async function aoCarregarPorCodigo(e) {
    e.preventDefault();
    const limpo = codigoBusca.trim();
    if (!limpo) return;

    try {
      const encontrada = await buscarConfiguracaoPorCodigo(limpo);
      aplicarConfiguracaoCarregada(encontrada, true);
      setCodigoBusca('');
    } catch {
      setFeedback(
        tx(
          `Nenhum registro encontrado para o código "${limpo.toUpperCase()}".`,
          `No saved configuration found for code "${limpo.toUpperCase()}".`
        )
      );
    }
  }

  async function aoRemoverDaGaragem(idOuCodigo) {
    try {
      const resp = await excluirConfiguracao(idOuCodigo);
      if (Array.isArray(resp?.configurations)) {
        setGaragemSalva(resp.configurations);
      } else {
        setGaragemSalva((atual) =>
          atual.filter((c) => c.id !== idOuCodigo && c.code !== idOuCodigo)
        );
      }
      if (buildRecente?.id === idOuCodigo || buildRecente?.code === idOuCodigo) {
        setBuildRecente(null);
      }
    } catch {
      // Silencioso caso já tenha sido removido
    }
  }

  async function copiarParaAreaTransferencia(texto, tipo) {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiadoTipo(tipo);
      setTimeout(() => setCopiadoTipo(''), 2200);
    } catch {
      // Ignora caso o navegador bloqueie clipboard sem HTTPS
    }
  }

  if (carregando) {
    return (
      <section className="cfg-status-screen" data-atmosphere-section="dark">
        <div className="container">
          <p className="cfg-kicker">Velocity Studio 3D</p>
          <h1 className="cfg-status-title">
            {tx('Preparando estúdio 3D...', 'Preparing 3D studio...')}
          </h1>
        </div>
      </section>
    );
  }

  if (erroApi || !veiculo) {
    return (
      <section className="cfg-status-screen" data-atmosphere-section="dark">
        <div className="container">
          <p className="cfg-kicker">{tx('Estúdio Offline', 'Studio Offline')}</p>
          <h1 className="cfg-status-title">
            {tx('Servidor local não detectado', 'Local API not detected')}
          </h1>
          <p className="cfg-status-copy">{erroApi}</p>
        </div>
      </section>
    );
  }

  const linkCompartilhavel = buildRecente
    ? `${window.location.origin}/configurator/${buildRecente.vehicleSlug}?code=${buildRecente.code}`
    : '';

  return (
    <div className="cfg-page">
      {/* 1. DOCA SUPERIOR DOS 8 VEÍCULOS DE PERFIL PURO PADRÃO PORSCHE */}
      <section className="cfg-lineup-header" data-atmosphere-section="dark">
        <div className="container">
          <div className="cfg-lineup-top-row">
            <div>
              <span className="cfg-kicker">Velocity Car Configurator</span>
              <h1 className="cfg-main-heading">
                {veiculo.brandName} <strong>{veiculo.name}</strong>
              </h1>
            </div>

            <form className="cfg-code-loader" onSubmit={aoCarregarPorCodigo}>
              <input
                type="text"
                value={codigoBusca}
                onChange={(e) => setCodigoBusca(e.target.value)}
                placeholder={tx(
                  'Carregar Velocity Code (ex: VEL-...)',
                  'Load Velocity Code (e.g. VEL-...)'
                )}
                aria-label={tx(
                  'Carregar configuração por código',
                  'Load build by Velocity Code'
                )}
              />
              <button type="button" onClick={aoCarregarPorCodigo}>
                {tx('Carregar', 'Load')}
              </button>
            </form>
          </div>

          <div
            className="cfg-models-dock"
            role="tablist"
            aria-label={tx(
              'Selecionar veículo no configurador',
              'Select vehicle in configurator'
            )}
          >
            {frota.map((carro) => {
              const ativo = carro.slug === veiculo.slug;
              const miniatura =
                carro.assets?.profileImage || carro.assets?.cardImage;
              const ehRecorte = Boolean(carro.assets?.profileImage);

              return (
                <button
                  key={carro.slug}
                  type="button"
                  role="tab"
                  aria-selected={ativo}
                  className={`cfg-dock-card ${ativo ? 'is-active' : ''}`}
                  onClick={() => selecionarVeiculoNaDoca(carro)}
                >
                  <div
                    className={`cfg-dock-thumb ${
                      ehRecorte ? 'is-cutout' : 'is-photo'
                    }`}
                  >
                    {miniatura && (
                      <img
                        src={miniatura}
                        alt={`${carro.brandName} ${carro.name}`}
                        loading="lazy"
                      />
                    )}
                  </div>
                  <div className="cfg-dock-meta">
                    <span>
                      <BrandLogo slug={carro.brandSlug} size={13} />
                      {carro.brandName}
                    </span>
                    <strong>{carro.name}</strong>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. WORKSPACE PRINCIPAL: PALCO 3D STICKY À ESQUERDA + PAINEL PORSCHE À DIREITA */}
      <section className="cfg-workspace-floor" data-atmosphere-section="light">
        <div className="container cfg-workspace-grid">
          {/* Coluna Esquerda: Palco WebGL 3D + Telemetria Oficial */}
          <div className="cfg-stage-column">
            <Suspense
              fallback={
                <div className="cfg-stage-fallback">
                  <span>
                    {tx(
                      'Inicializando motor WebGL 3D...',
                      'Initializing WebGL 3D engine...'
                    )}
                  </span>
                </div>
              }
            >
              <VehicleStudio3D
                veiculo={veiculo}
                corSelecionada={corAtiva}
                rodaSelecionada={rodaAtiva}
                alturaMinima="560px"
              />
            </Suspense>

            <div className="cfg-telemetry-bar">
              <div className="cfg-tel-item">
                <span>{tx('Potência', 'Output')}</span>
                <strong>
                  {veiculo.telemetry?.powerCv} {tx('cv', 'hp')}
                </strong>
              </div>
              <div className="cfg-tel-item">
                <span>0 – 100 km/h</span>
                <strong>
                  {veiculo.telemetry?.zeroToHundred.toLocaleString(localeNum, {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })}{' '}
                  s
                </strong>
              </div>
              <div className="cfg-tel-item">
                <span>{tx('Torque', 'Torque')}</span>
                <strong>{veiculo.telemetry?.torqueNm} Nm</strong>
              </div>
              <div className="cfg-tel-item">
                <span>{tx('Vel. Máxima', 'Top Speed')}</span>
                <strong>{veiculo.telemetry?.topSpeedKmh} km/h</strong>
              </div>

              <Link
                to={`/vehicle/${veiculo.slug}`}
                className="cfg-dossier-link"
              >
                {tx('Ver dossiê e som real →', 'View dossier & real sound →')}
              </Link>
            </div>
          </div>

          {/* Coluna Direita: Seletores de Fábrica + Persistência Velocity Code */}
          <aside className="cfg-sidebar">
            <div className="cfg-panel-card">
              <div className="cfg-panel-brand-head">
                <BrandLogo slug={veiculo.brandSlug} size={22} />
                <div>
                  <span className="cfg-panel-gen">
                    {veiculo.brandName} · {veiculo.generation}
                  </span>
                  <h2 className="cfg-panel-model">{veiculo.name}</h2>
                </div>
              </div>
              <p className="cfg-panel-cat">
                {veiculo.category} · {veiculo.engine}
              </p>
            </div>

            {/* 01. Pinturas Exteriores */}
            <div className="cfg-panel-card">
              <div className="cfg-step-header">
                <span className="cfg-step-num">01</span>
                <h3>
                  {tx(
                    'Pintura Exterior de Fábrica',
                    'Factory Exterior Paint'
                  )}
                </h3>
              </div>

              <div
                className="cfg-swatches-grid"
                role="radiogroup"
                aria-label={tx('Cores exteriores', 'Exterior colors')}
              >
                {(veiculo.colors || []).map((cor) => {
                  const selecionada = corAtiva?.id === cor.id;
                  return (
                    <button
                      key={cor.id}
                      type="button"
                      role="radio"
                      aria-checked={selecionada}
                      className={`cfg-color-swatch ${
                        selecionada ? 'is-selected' : ''
                      }`}
                      style={{ backgroundColor: cor.hex }}
                      title={`${cor.name} (${cor.finish})`}
                      onClick={() => setCorAtivaId(cor.id)}
                    />
                  );
                })}
              </div>

              {corAtiva && (
                <div className="cfg-active-selection-box">
                  <div>
                    <strong>{corAtiva.name}</strong>
                    <span>{corAtiva.finish}</span>
                  </div>
                  <code>{corAtiva.hex.toUpperCase()}</code>
                </div>
              )}
            </div>

            {/* 02. Conjunto de Rodas */}
            <div className="cfg-panel-card">
              <div className="cfg-step-header">
                <span className="cfg-step-num">02</span>
                <h3>{tx('Conjunto de Rodas', 'Wheel Sets')}</h3>
              </div>

              <div className="cfg-wheels-stack">
                {(veiculo.wheels || []).map((roda) => {
                  const selecionada = rodaAtiva?.id === roda.id;
                  return (
                    <button
                      key={roda.id}
                      type="button"
                      className={`cfg-wheel-card ${
                        selecionada ? 'is-selected' : ''
                      }`}
                      onClick={() => setRodaAtivaId(roda.id)}
                    >
                      <span
                        className="cfg-wheel-swatch"
                        style={{ backgroundColor: roda.hex }}
                        aria-hidden="true"
                      />
                      <span className="cfg-wheel-copy">
                        <strong>{roda.name}</strong>
                        <small>
                          {tx('Aro', 'Size')} {roda.size}
                        </small>
                      </span>
                      <span className="cfg-wheel-check" aria-hidden="true">
                        {selecionada ? '●' : '○'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 03. Salvar Configuração Full Stack (Velocity Code) */}
            <form className="cfg-panel-card" onSubmit={aoSalvarBuild}>
              <div className="cfg-step-header">
                <span className="cfg-step-num">03</span>
                <h3>
                  {tx(
                    'Salvar Especificação (Velocity Code)',
                    'Save Specification (Velocity Code)'
                  )}
                </h3>
              </div>

              <label className="cfg-input-label" htmlFor="cfg-build-title">
                {tx(
                  'Assinatura do projeto (opcional)',
                  'Project signature (optional)'
                )}
              </label>
              <input
                id="cfg-build-title"
                type="text"
                className="cfg-text-input"
                maxLength={48}
                value={nomeBuild}
                onChange={(e) => setNomeBuild(e.target.value)}
                placeholder={tx(
                  `Ex.: Meu ${veiculo.name} Track Spec`,
                  `e.g. My ${veiculo.name} Track Spec`
                )}
              />

              <button
                type="submit"
                disabled={salvandoBuild}
                className="cfg-save-primary-btn"
              >
                {salvandoBuild
                  ? tx('Gravando na API...', 'Saving to API...')
                  : tx(
                      'Salvar Configuração & Gerar Código',
                      'Save Build & Generate Velocity Code'
                    )}
              </button>

              {feedback && <p className="cfg-feedback-note">{feedback}</p>}

              {buildRecente && (
                <div className="cfg-code-ticket">
                  <div className="cfg-code-ticket-top">
                    <span>Velocity Code</span>
                    <strong>{buildRecente.code}</strong>
                  </div>
                  <div className="cfg-code-ticket-actions">
                    <button
                      type="button"
                      onClick={() =>
                        copiarParaAreaTransferencia(buildRecente.code, 'code')
                      }
                    >
                      {copiadoTipo === 'code'
                        ? tx('Código copiado!', 'Code copied!')
                        : tx('Copiar código', 'Copy code')}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        copiarParaAreaTransferencia(linkCompartilhavel, 'link')
                      }
                    >
                      {copiadoTipo === 'link'
                        ? tx('Link copiado!', 'Link copied!')
                        : tx('Copiar link direto', 'Copy direct link')}
                    </button>
                  </div>
                </div>
              )}
            </form>

            {/* 04. Garagem Salva no Servidor */}
            {garagemSalva.length > 0 && (
              <div className="cfg-panel-card">
                <div className="cfg-garage-head">
                  <h3>
                    {tx('Garagem Salva na API', 'Saved API Garage')} (
                    {garagemSalva.length})
                  </h3>
                </div>

                <div className="cfg-garage-list">
                  {garagemSalva.slice(0, 6).map((item) => (
                    <div key={item.id} className="cfg-garage-item">
                      <button
                        type="button"
                        className="cfg-garage-load-btn"
                        onClick={() => aplicarConfiguracaoCarregada(item, true)}
                      >
                        <div className="cfg-garage-dots" aria-hidden="true">
                          <span style={{ backgroundColor: item.colorHex }} />
                          <span style={{ backgroundColor: item.wheelHex }} />
                        </div>
                        <div className="cfg-garage-info">
                          <strong>
                            {item.brandName} {item.vehicleName}
                          </strong>
                          <small>
                            {item.colorName} · {item.code}
                          </small>
                        </div>
                      </button>

                      <button
                        type="button"
                        className="cfg-garage-del-btn"
                        title={tx('Excluir configuração', 'Delete build')}
                        aria-label={tx('Excluir configuração', 'Delete build')}
                        onClick={() => aoRemoverDaGaragem(item.id)}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </section>
    </div>
  );
}

export default Configurator;
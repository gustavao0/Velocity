import { useEffect, useState } from 'react';
import { buscarMarcas, buscarVeiculos } from '../services/api.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import {
  useAtmosphereObserver,
  useScrollReveal,
} from '../hooks/useMotionEngine.js';
import BrandLogo from '../components/BrandLogo.jsx';
import VehicleCard from '../components/VehicleCard.jsx';
import './Collection.css';

const NOTAS_MARCAS_EN = {
  porsche: {
    origin: 'Stuttgart-Zuffenhausen, Germany',
    identity:
      'Precision motorsport engineering, naturally aspirated flat-six icons and active track aerodynamics.',
  },
  ferrari: {
    origin: 'Maranello, Italy',
    identity:
      'High-revving V12 grand touring heritage sculpted in the wind tunnel with Formula 1 pedigree.',
  },
  lamborghini: {
    origin: 'Sant’Agata Bolognese, Italy',
    identity:
      'Carbon-fiber supercars uniting extreme wedge proportions, active ALA aerodynamics and V12 drama.',
  },
  toyota: {
    origin: 'Toyota City, Japan',
    identity:
      'From unstoppable body-on-frame 4x4 durability to Gazoo Racing’s pure rear-wheel-drive sports cars.',
  },
  bmw: {
    origin: 'Munich, Germany',
    identity:
      'Pioneering SUV Coupé presence powered by M TwinPower V8 torque and rear-biased M xDrive agility.',
  },
  'mercedes-amg': {
    origin: 'Affalterbach, Germany',
    identity:
      'Handcrafted "One Man, One Engine" V8 performance paired with bespoke aluminum roadster architecture.',
  },
  audi: {
    origin: 'Neckarsulm, Germany',
    identity:
      'Audi Sport widebody design, permanent quattro traction and twin-turbo V8 grand-touring authority.',
  },
};

function Collection() {
  const { tx, ehIngles } = useLanguage();

  const [marcas, setMarcas] = useState([]);
  const [veiculos, setVeiculos] = useState([]);
  const [totalColecao, setTotalColecao] = useState(8);
  const [marcaAtiva, setMarcaAtiva] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);

  useAtmosphereObserver(`${marcaAtiva}-${veiculos.length}`);
  useScrollReveal(`${marcaAtiva}-${veiculos.length}-${carregando}`);

  useEffect(() => {
    let ativo = true;

    buscarMarcas()
      .then((dados) => {
        if (ativo) setMarcas(dados);
      })
      .catch(() => {});

    return () => {
      ativo = false;
    };
  }, [tentativa]);

  useEffect(() => {
    let ativo = true;

    async function carregarVeiculos() {
      setCarregando(true);
      setErro('');

      try {
        const dados = await buscarVeiculos(marcaAtiva);
        if (!ativo) return;
        setVeiculos(dados);
        if (!marcaAtiva && dados.length > 0) {
          setTotalColecao(dados.length);
        }
      } catch {
        if (ativo) {
          setErro(
            tx(
              'Não foi possível conectar à API local (porta 3001). Confirme se o inicializador (iniciar.bat / dev.mjs) está em execução.',
              'Could not connect to the local API (port 3001). Please ensure the launcher (iniciar.bat / dev.mjs) is running.'
            )
          );
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    carregarVeiculos();
    return () => {
      ativo = false;
    };
  }, [marcaAtiva, tentativa, tx]);

  const marcaSelecionada = marcas.find((item) => item.slug === marcaAtiva);
  const notaMarcaEn = marcaSelecionada
    ? NOTAS_MARCAS_EN[marcaSelecionada.slug]
    : null;

  return (
    <div className="p-collection-page">
      {/* Cabeçalho editorial escuro integrado ao Header transparente */}
      <section className="p-collection-header" data-atmosphere-section="dark">
        <div className="container">
          <p className="p-collection-kicker">
            {tx('Modelos Velocity', 'Velocity Lineup')}
          </p>
          <h1 className="p-collection-title">
            {tx('Visão geral da coleção.', 'Collection overview.')}
          </h1>
          <p className="p-collection-lead">
            {tx(
              'Oito máquinas selecionadas com telemetria oficial verificada, pinturas originais de fábrica e estúdio 3D interativo em tempo real.',
              'Eight curated machines featuring verified factory telemetry, OEM paint finishes and a real-time interactive 3D studio.'
            )}
          </p>

          <div
            className="p-collection-filters"
            role="group"
            aria-label={tx(
              'Filtrar modelos por fabricante',
              'Filter models by manufacturer'
            )}
          >
            <button
              type="button"
              className={`p-filter-pill ${marcaAtiva === '' ? 'is-active' : ''}`}
              aria-pressed={marcaAtiva === ''}
              onClick={() => setMarcaAtiva('')}
            >
              <span>
                {tx(`Todos (${totalColecao})`, `All Models (${totalColecao})`)}
              </span>
            </button>

            {marcas.map((marca) => (
              <button
                key={marca.slug}
                type="button"
                className={`p-filter-pill ${
                  marcaAtiva === marca.slug ? 'is-active' : ''
                }`}
                aria-pressed={marcaAtiva === marca.slug}
                onClick={() => setMarcaAtiva(marca.slug)}
              >
                <BrandLogo
                  slug={marca.slug}
                  size={17}
                  className="p-filter-brand-logo"
                />
                <span>{marca.name}</span>
              </button>
            ))}
          </div>

          {marcaSelecionada && (
            <div className="p-brand-note">
              <div className="p-brand-note-logo">
                <BrandLogo slug={marcaSelecionada.slug} size={26} />
              </div>
              <div className="p-brand-note-copy">
                <span>
                  {ehIngles && notaMarcaEn
                    ? notaMarcaEn.origin
                    : marcaSelecionada.origin}
                </span>
                <p>
                  {ehIngles && notaMarcaEn
                    ? notaMarcaEn.identity
                    : marcaSelecionada.identity}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Piso claro com fusão suave no scroll e grade ampla em 2 colunas */}
      <section className="p-collection-floor" data-atmosphere-section="light">
        <div className="container">
          <div className="p-collection-meta-bar">
            <span>
              {carregando
                ? tx('Sincronizando modelos...', 'Syncing models...')
                : `${veiculos.length} ${
                    veiculos.length === 1
                      ? tx('modelo disponível', 'model available')
                      : tx('modelos disponíveis', 'models available')
                  }`}
            </span>
            <span>
              {tx(
                'Passe o mouse para prévia em movimento ou selecione uma pintura',
                'Hover for motion preview or select a factory paint'
              )}
            </span>
          </div>

          {carregando && (
            <div className="stage-placeholder" aria-live="polite">
              <h2 className="page-heading">
                {tx('Carregando coleção...', 'Loading collection...')}
              </h2>
            </div>
          )}

          {!carregando && erro && (
            <div className="stage-placeholder" role="alert">
              <h2 className="page-heading">
                {tx('Servidor local offline', 'Local server offline')}
              </h2>
              <p className="pillar-text">{erro}</p>
              <div className="page-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setTentativa((v) => v + 1)}
                >
                  {tx('Tentar novamente', 'Try again')}
                </button>
              </div>
            </div>
          )}

          {!carregando && !erro && (
            <div className="p-collection-grid">
              {veiculos.map((veiculo, indice) => (
                <VehicleCard
                  key={veiculo.slug}
                  veiculo={veiculo}
                  indice={indice}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default Collection;
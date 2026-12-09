import { useEffect, useState } from 'react';
import { buscarVeiculos } from '../services/api.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import { gerarMidiaEstudioFrota } from '../utils/studioMediaBaker.js';

function StudioSyncModal() {
  const { tx } = useLanguage();
  const [veiculos, setVeiculos] = useState([]);
  const [faltamAssets, setFaltamAssets] = useState(false);
  const [minimizado, setMinimizado] = useState(false);
  const [painelAberto, setPainelAberto] = useState(false);
  const [executando, setExecutando] = useState(false);
  const [statusTexto, setStatusTexto] = useState('');
  const [progressoPct, setProgressoPct] = useState(0);
  const [concluidoAgora, setConcluidoAgora] = useState(false);

  async function verificarCatalogo() {
    try {
      const lista = await buscarVeiculos();
      setVeiculos(lista);

      const com3dSemRecorte = lista.some(
        (v) =>
          v.assets?.model3d &&
          (!v.assets?.profileImage || !v.assets?.frontImage || !v.assets?.hoverVideo)
      );
      setFaltamAssets(com3dSemRecorte);
      if (com3dSemRecorte) {
        setPainelAberto(true);
      }
    } catch {
      // Silencioso caso a API esteja iniciando
    }
  }

  useEffect(() => {
    verificarCatalogo();
  }, []);

  async function iniciarGeracaoCompleta() {
    const alvos = veiculos.filter((v) => v.assets?.model3d);
    if (!alvos.length || executando) return;

    setExecutando(true);
    setConcluidoAgora(false);
    setProgressoPct(5);

    try {
      await gerarMidiaEstudioFrota(alvos, {
        incluirVideo: true,
        aoProgresso: ({ indice, total, veiculo, etapa }) => {
          setStatusTexto(`[${indice}/${total}] ${veiculo.brandName} ${veiculo.name} — ${etapa}`);
          setProgressoPct(Math.round(((indice - 0.5) / total) * 100));
        },
      });

      const atualizados = await buscarVeiculos();
      setVeiculos(atualizados);
      setFaltamAssets(false);
      setProgressoPct(100);
      setConcluidoAgora(true);
      setStatusTexto(
        tx(
          'Todos os 8 veículos foram fotografados (perfil + frente sem fundo + vídeos de hover)!',
          'All 8 vehicles captured (transparent profile + front + hover videos)!'
        )
      );
    } catch (err) {
      setStatusTexto(`Erro: ${err.message}`);
    } finally {
      setExecutando(false);
    }
  }

  async function inverterVeiculoUnico(carro) {
    if (executando) return;
    setExecutando(true);
    setStatusTexto(
      tx(
        `Girando ${carro.name} em 180° e regravando recortes...`,
        `Flipping ${carro.name} 180° and re-saving cutouts...`
      )
    );

    try {
      await gerarMidiaEstudioFrota([carro], {
        inverter180: true,
        incluirVideo: true,
      });
      const atualizados = await buscarVeiculos();
      setVeiculos(atualizados);
      setStatusTexto(
        tx(`${carro.name} atualizado com sucesso!`, `${carro.name} updated!`)
      );
    } catch (err) {
      setStatusTexto(`Erro: ${err.message}`);
    } finally {
      setExecutando(false);
    }
  }

  if (!painelAberto && !faltamAssets) return null;

  if (minimizado) {
    return (
      <button
        type="button"
        onClick={() => setMinimizado(false)}
        style={{
          position: 'fixed',
          right: '1.25rem',
          bottom: '1.25rem',
          zIndex: 210,
          padding: '0.65rem 1.05rem',
          borderRadius: '999px',
          border: '1px solid rgba(255,255,255,0.22)',
          background: 'rgba(12, 14, 18, 0.92)',
          color: '#ffffff',
          fontSize: '0.78rem',
          fontWeight: 600,
          cursor: 'pointer',
          boxShadow: '0 12px 30px rgba(0,0,0,0.35)',
        }}
      >
        {tx('Estúdio 3D → Fotos & Vídeos', '3D Studio → Photos & Videos')}
      </button>
    );
  }

  return (
    <div
      style={{
        position: 'fixed',
        right: '1.25rem',
        bottom: '1.25rem',
        zIndex: 210,
        width: 'min(430px, calc(100vw - 2.5rem))',
        padding: '1.25rem 1.35rem',
        borderRadius: '14px',
        background: 'rgba(13, 15, 20, 0.95)',
        backdropFilter: 'blur(18px)',
        border: '1px solid rgba(255, 255, 255, 0.16)',
        color: '#f5f6f8',
        boxShadow: '0 24px 56px rgba(0, 0, 0, 0.45)',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          marginBottom: '0.55rem',
        }}
      >
        <span
          style={{
            fontSize: '0.72rem',
            fontWeight: 700,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: '#19c37d',
          }}
        >
          {tx('Estúdio Fotográfico Automático', 'Automated Photo Studio')}
        </span>

        <div style={{ display: 'flex', gap: '0.4rem' }}>
          <button
            type="button"
            onClick={() => setMinimizado(true)}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#9ca3b0',
              cursor: 'pointer',
              fontSize: '0.85rem',
            }}
            title={tx('Minimizar', 'Minimize')}
          >
            —
          </button>
          {!faltamAssets && (
            <button
              type="button"
              onClick={() => {
                setPainelAberto(false);
                window.location.reload();
              }}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#ffffff',
                cursor: 'pointer',
                fontSize: '0.85rem',
              }}
              title={tx('Fechar e aplicar', 'Close & apply')}
            >
              ✕
            </button>
          )}
        </div>
      </div>

      <h3
        style={{
          margin: '0 0 0.45rem',
          fontSize: '1.05rem',
          fontWeight: 700,
          lineHeight: 1.25,
        }}
      >
        {concluidoAgora
          ? tx('Frota moderna sincronizada!', 'Modern fleet synced!')
          : tx(
              'Substituir fotos antigas por recortes 3D sem fundo + vídeos de hover',
              'Replace old street photos with 3D transparent cutouts + hover videos'
            )}
      </h3>

      <p
        style={{
          margin: '0 0 0.95rem',
          fontSize: '0.8rem',
          lineHeight: 1.55,
          color: '#b4bac6',
        }}
      >
        {concluidoAgora
          ? tx(
              'Se algum modelo abaixo ficou virado para a esquerda no perfil, clique em "↺ 180°" nele antes de aplicar.',
              'If any model below faces left in side profile, click "↺ 180°" on it before applying.'
            )
          : tx(
              'Gera profile.png (perfil puro), front.png (frente pura), fotos em estúdio escuro e hover.webm direto dos seus 8 modelos 3D atuais.',
              'Generates profile.png, front.png, dark studio shots and hover.webm directly from your 8 modern 3D models.'
            )}
      </p>

      {executando && (
        <div style={{ marginBottom: '0.9rem' }}>
          <div
            style={{
              height: '4px',
              borderRadius: '999px',
              background: 'rgba(255,255,255,0.14)',
              overflow: 'hidden',
              marginBottom: '0.45rem',
            }}
          >
            <div
              style={{
                width: `${progressoPct}%`,
                height: '100%',
                background: '#ffffff',
                transition: 'width 0.25s ease',
              }}
            />
          </div>
          <span style={{ fontSize: '0.75rem', color: '#cfd5e2' }}>
            {statusTexto}
          </span>
        </div>
      )}

      {!executando && statusTexto && (
        <p style={{ margin: '0 0 0.8rem', fontSize: '0.76rem', color: '#cfd5e2' }}>
          {statusTexto}
        </p>
      )}

      {concluidoAgora && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: '0.45rem',
            maxHeight: '210px',
            overflowY: 'auto',
            marginBottom: '0.9rem',
          }}
        >
          {veiculos.map((v) => (
            <div
              key={v.slug}
              style={{
                padding: '0.4rem 0.5rem',
                borderRadius: '8px',
                background: 'rgba(255,255,255,0.06)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.25rem',
              }}
            >
              {v.assets?.profileImage && (
                <img
                  src={v.assets.profileImage}
                  alt={v.name}
                  style={{
                    width: '100%',
                    height: '42px',
                    objectFit: 'contain',
                  }}
                />
              )}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span style={{ fontSize: '0.68rem', fontWeight: 600 }}>
                  {v.name}
                </span>
                <button
                  type="button"
                  onClick={() => inverterVeiculoUnico(v)}
                  style={{
                    padding: '0.12rem 0.36rem',
                    borderRadius: '4px',
                    border: '1px solid rgba(255,255,255,0.25)',
                    background: 'transparent',
                    color: '#ffffff',
                    fontSize: '0.65rem',
                    cursor: 'pointer',
                  }}
                >
                  ↺ 180°
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', gap: '0.55rem' }}>
        {!concluidoAgora ? (
          <button
            type="button"
            disabled={executando}
            onClick={iniciarGeracaoCompleta}
            style={{
              flex: 1,
              padding: '0.72rem 1rem',
              borderRadius: '6px',
              border: '1px solid #ffffff',
              background: '#ffffff',
              color: '#0e0f12',
              fontSize: '0.83rem',
              fontWeight: 700,
              cursor: executando ? 'wait' : 'pointer',
            }}
          >
            {executando
              ? tx('Fotografando os 8 carros...', 'Capturing all 8 cars...')
              : tx('Gerar Recortes & Vídeos dos 8 Carros', 'Generate Cutouts & Videos (8 Cars)')}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              flex: 1,
              padding: '0.72rem 1rem',
              borderRadius: '6px',
              border: '1px solid #ffffff',
              background: '#ffffff',
              color: '#0e0f12',
              fontSize: '0.83rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {tx('Aplicar Tudo na Página Agora', 'Apply Everything Now')}
          </button>
        )}
      </div>
    </div>
  );
}

export default StudioSyncModal;
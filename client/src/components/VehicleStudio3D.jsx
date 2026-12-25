import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { enviarAssetVeiculo } from '../services/api.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import {
  aplicarAcabamentoPintura,
  criarTexturaSombraContato,
  prepararModeloGLB,
} from '../utils/vehicle3dProfiles.js';
import './VehicleStudio3D.css';

THREE.Cache.enabled = true;

let dracoCompartilhado = null;
function obterDracoLoader() {
  if (!dracoCompartilhado) {
    dracoCompartilhado = new DRACOLoader();
    dracoCompartilhado.setDecoderPath(`${import.meta.env.BASE_URL}draco/`);
    dracoCompartilhado.preload();
  }
  return dracoCompartilhado;
}

function limparGrupoModelo(grupo) {
  grupo.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      const lista = Array.isArray(obj.material) ? obj.material : [obj.material];
      lista.forEach((m) => {
        ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap'].forEach((k) => {
          if (m[k]) m[k].dispose();
        });
        m.dispose();
      });
    }
  });
  grupo.clear();
}

const PRESETS_CAMERA = [
  { id: 'front34', pt: '3/4 Dianteira', en: 'Front 3/4', pos: [3.85, 1.32, 3.25], target: [0, 0.52, 0] },
  { id: 'profile', pt: 'Perfil', en: 'Profile', pos: [0.0, 1.08, 4.95], target: [0, 0.52, 0] },
  { id: 'rear34', pt: '3/4 Traseira', en: 'Rear 3/4', pos: [-3.95, 1.38, 3.15], target: [0, 0.52, 0] },
  { id: 'top', pt: 'Superior', en: 'Top View', pos: [0.35, 5.1, 0.55], target: [0, 0.3, 0] },
  { id: 'wheel', pt: 'Detalhe Roda', en: 'Wheel Detail', pos: [1.45, 0.56, 2.22], target: [1.32, 0.36, 0.85] },
];

const TERMOS_BUSCA_3D = {
  'porsche-911-gt3': 'Porsche 911 GT3 RS 992',
  'ferrari-812-gts': 'Ferrari 812 GTS',
  'lamborghini-aventador-svj': 'Lamborghini Aventador SVJ',
  'toyota-gr-supra': 'Toyota GR Supra A90',
  'bmw-x6': 'BMW X6 G06',
  'mercedes-amg-sl-63': 'Mercedes AMG SL 63',
  'audi-rs-7': 'Audi RS7 Sportback',
};

function VehicleStudio3D({
  veiculo,
  corSelecionada,
  rodaSelecionada,
  alturaMinima = '540px',
}) {
  const { tx, ehIngles } = useLanguage();

  const shellRef = useRef(null);
  const containerRef = useRef(null);
  const inputGlbRef = useRef(null);
  const cenaApiRef = useRef(null);
  const reqIdRef = useRef(0);

  const [cameraAtiva, setCameraAtiva] = useState('front34');
  const [giroAutomatico, setGiroAutomatico] = useState(false);
  const [ambienteClaro, setAmbienteClaro] = useState(false);
  const [frenteInvertida, setFrenteInvertida] = useState(false);

  const [iniciouWebgl, setIniciouWebgl] = useState(false);
  const [progressoGlb, setProgressoGlb] = useState(0);
  const [modeloPronto, setModeloPronto] = useState(false);

  const [urlModeloSalvo, setUrlModeloSalvo] = useState(null);
  const [urlBlobTemp, setUrlBlobTemp] = useState(null);
  const [carregandoGlb, setCarregandoGlb] = useState(false);
  const [salvandoNoDisco, setSalvandoNoDisco] = useState(false);
  const [erroGlb, setErroGlb] = useState('');
  const [mensagemStatus, setMensagemStatus] = useState('');
  const [arrastandoArquivo, setArrastandoArquivo] = useState(false);

  const corHex = corSelecionada?.hex || veiculo?.colors?.[0]?.hex || '#d5001c';
  const acabamento = corSelecionada?.finish || veiculo?.colors?.[0]?.finish || 'Met\u00e1lico';
  const rodaHex = rodaSelecionada?.hex || veiculo?.wheels?.[0]?.hex || '#cfd4d9';

  const propsAtuaisRef = useRef({
    corHex,
    acabamento,
    rodaHex,
    frenteInvertida,
    giroAutomatico,
    ambienteClaro,
  });
  propsAtuaisRef.current = {
    corHex,
    acabamento,
    rodaHex,
    frenteInvertida,
    giroAutomatico,
    ambienteClaro,
  };

  const urlGlbAtiva = urlBlobTemp || urlModeloSalvo || veiculo?.assets?.model3d || null;

  const linkBuscaSketchfab = useMemo(() => {
    const termo =
      TERMOS_BUSCA_3D[veiculo?.slug] ||
      ((veiculo?.brandName || '') + ' ' + (veiculo?.name || '')).trim();
    return (
      'https://sketchfab.com/search?features=downloadable&q=' +
      encodeURIComponent(termo) +
      '&type=models'
    );
  }, [veiculo?.slug, veiculo?.brandName, veiculo?.name]);

  useEffect(() => {
    setFrenteInvertida(false);
    setCameraAtiva('front34');
    setErroGlb('');
    setMensagemStatus('');
    setProgressoGlb(0);
    setModeloPronto(false);
    setUrlModeloSalvo(veiculo?.assets?.model3d || null);
    setUrlBlobTemp((anterior) => {
      if (anterior) URL.revokeObjectURL(anterior);
      return null;
    });
  }, [veiculo?.slug, veiculo?.assets?.model3d]);

  // Antecipa a ativacao do WebGL a 900px do palco para ja transmitir o .GLB durante a rolagem
  useEffect(() => {
    const shell = shellRef.current;
    if (!shell || iniciouWebgl || !urlGlbAtiva) return undefined;

    obterDracoLoader();

    const observer = new IntersectionObserver(
      (entradas) => {
        if (entradas[0]?.isIntersecting) {
          setIniciouWebgl(true);
          observer.disconnect();
        }
      },
      { rootMargin: '900px 0px', threshold: 0.01 }
    );

    observer.observe(shell);
    return () => observer.disconnect();
  }, [iniciouWebgl, urlGlbAtiva, veiculo?.slug]);

  // 1. Inicializa o contexto WebGL / HDRI / OrbitControls UMA UNICA VEZ (troca de carro sem recriar GPU)
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !iniciouWebgl || ! Boolean(urlGlbAtiva)) return undefined;
    if (cenaApiRef.current) return undefined;

    let desmontado = false;
    let visivelNaTela = true;
    let rafId = null;

    const {
      corHex: corIni,
      rodaHex: rodaIni,
      ambienteClaro: claroIni,
      giroAutomatico: giroIni,
    } = propsAtuaisRef.current;

    const corFundoInicial = claroIni ? '#ecece9' : '#0b0c10';
    const corPisoInicial = claroIni ? '#e3e3de' : '#101217';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(corFundoInicial);
    scene.fog = new THREE.Fog(corFundoInicial, 8.5, 19);

    const camera = new THREE.PerspectiveCamera(
      38,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    camera.position.set(3.85, 1.32, 3.25);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envCena = new RoomEnvironment();
    const envRT = pmrem.fromScene(envCena, 0.04);
    scene.environment = envRT.texture;
    envCena.dispose();

    const luzHemisferica = new THREE.HemisphereLight(0xffffff, 0x181b22, 0.88);
    const luzPrincipal = new THREE.DirectionalLight(0xffffff, 2.2);
    luzPrincipal.position.set(5.5, 8.5, 5);
    const luzContorno = new THREE.DirectionalLight(0xdce7ff, 1.18);
    luzContorno.position.set(-6, 4.2, -4.5);
    scene.add(luzHemisferica, luzPrincipal, luzContorno);

    const matPiso = new THREE.MeshStandardMaterial({
      color: corPisoInicial,
      roughness: 0.76,
      metalness: 0.14,
    });
    const piso = new THREE.Mesh(new THREE.CircleGeometry(24, 64), matPiso);
    piso.rotation.x = -Math.PI / 2;
    piso.position.y = -0.004;
    scene.add(piso);

    const anelTurntable = new THREE.Mesh(
      new THREE.RingGeometry(2.72, 2.75, 80),
      new THREE.MeshBasicMaterial({
        color: claroIni ? '#111318' : '#ffffff',
        transparent: true,
        opacity: 0.15,
        side: THREE.DoubleSide,
      })
    );
    anelTurntable.rotation.x = -Math.PI / 2;
    anelTurntable.position.y = 0.002;
    scene.add(anelTurntable);

    const texSombra = criarTexturaSombraContato();
    const sombra = new THREE.Mesh(
      new THREE.PlaneGeometry(5.5, 2.65),
      new THREE.MeshBasicMaterial({
        map: texSombra,
        transparent: true,
        depthWrite: false,
      })
    );
    sombra.rotation.x = -Math.PI / 2;
    sombra.position.y = 0.003;
    scene.add(sombra);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.enablePan = false;
    controls.minDistance = 1.65;
    controls.maxDistance = 8.0;
    controls.maxPolarAngle = Math.PI / 2 - 0.025;
    controls.target.set(0, 0.52, 0);
    controls.autoRotate = giroIni;
    controls.autoRotateSpeed = 1.5;

    const palcoCarro = new THREE.Group();
    scene.add(palcoCarro);

    const estadoCena = {
      modelo: null,
      palcoCarro,
      corAlvo: new THREE.Color(corIni),
      rodaAlvo: new THREE.Color(rodaIni),
      transicaoCamera: null,
      scene,
      renderer,
      matPiso,
      anelTurntable,
      controls,
      camera,
    };

    cenaApiRef.current = estadoCena;

    const visibilidadeObserver = new IntersectionObserver(
      (entradas) => {
        visivelNaTela = Boolean(entradas[0]?.isIntersecting);
      },
      { threshold: 0.03 }
    );
    visibilidadeObserver.observe(container);

    const resizeObserver = new ResizeObserver(() => {
      if (!container || desmontado) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    function animar() {
      rafId = requestAnimationFrame(animar);
      if (!visivelNaTela) return;

      const mod = estadoCena.modelo;
      if (mod) {
        mod.paintMaterials.forEach((m) => {
          if (m.color) m.color.lerp(estadoCena.corAlvo, 0.16);
        });
        mod.wheelMaterials.forEach((m) => {
          if (m.color) m.color.lerp(estadoCena.rodaAlvo, 0.18);
        });
      }

      if (estadoCena.transicaoCamera) {
        const tc = estadoCena.transicaoCamera;
        camera.position.lerp(tc.pos, 0.09);
        controls.target.lerp(tc.target, 0.09);
        if (camera.position.distanceTo(tc.pos) < 0.035) {
          estadoCena.transicaoCamera = null;
        }
      }

      controls.update();
      renderer.render(scene, camera);
    }

    animar();

    return () => {
      desmontado = true;
      if (rafId) cancelAnimationFrame(rafId);
      visibilidadeObserver.disconnect();
      resizeObserver.disconnect();
      controls.dispose();
      limparGrupoModelo(palcoCarro);

      piso.geometry.dispose();
      matPiso.dispose();
      anelTurntable.geometry.dispose();
      anelTurntable.material.dispose();
      sombra.geometry.dispose();
      sombra.material.dispose();
      texSombra.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      cenaApiRef.current = null;
    };
  }, [iniciouWebgl, Boolean(urlGlbAtiva)]);

  // 2. Troca rapida apenas da malha .GLB no palco persistente
  useEffect(() => {
    const api = cenaApiRef.current;
    if (!api || !veiculo || !urlGlbAtiva || !iniciouWebgl) return undefined;

    let cancelado = false;
    const reqAtual = reqIdRef.current + 1;
    reqIdRef.current = reqAtual;

    setCarregandoGlb(true);
    setModeloPronto(false);
    setProgressoGlb(0);
    setErroGlb('');

    const slugAtual = veiculo.slug;
    const loader = new GLTFLoader();
    loader.setDRACOLoader(obterDracoLoader());

    loader.load(
      urlGlbAtiva,
      (gltf) => {
        if (cancelado || reqIdRef.current !== reqAtual) return;

        requestAnimationFrame(async () => {
          if (cancelado || reqIdRef.current !== reqAtual || !cenaApiRef.current) return;

          const {
            corHex: cHex,
            rodaHex: rHex,
            acabamento: acab,
            frenteInvertida: inv,
          } = propsAtuaisRef.current;

          limparGrupoModelo(api.palcoCarro);
          const preparado = prepararModeloGLB(
            gltf.scene,
            cHex,
            rHex,
            acab,
            gltf.animations || [],
            slugAtual
          );

          if (preparado.orientationGroup) {
            preparado.orientationGroup.rotation.y =
              (preparado.baseYaw || 0) + (inv ? Math.PI : 0);
          }

          api.corAlvo.set(cHex);
          api.rodaAlvo.set(rHex);
          api.palcoCarro.add(preparado.root);
          api.modelo = preparado;

          api.transicaoCamera = {
            pos: new THREE.Vector3(3.85, 1.32, 3.25),
            target: new THREE.Vector3(0, 0.52, 0),
          };

          if (typeof api.renderer.compileAsync === 'function') {
            try {
              await api.renderer.compileAsync(preparado.root, api.camera, api.scene);
            } catch {
              // Prossegue normalmente
            }
          }

          if (cancelado || reqIdRef.current !== reqAtual) return;
          setProgressoGlb(100);
          setCarregandoGlb(false);
          setModeloPronto(true);
        });
      },
      (evento) => {
        if (cancelado || reqIdRef.current !== reqAtual || !evento.total) return;
        const pct = Math.min(98, Math.round((evento.loaded / evento.total) * 100));
        setProgressoGlb(pct);
      },
      () => {
        if (cancelado || reqIdRef.current !== reqAtual) return;
        setCarregandoGlb(false);
        setErroGlb(
          tx(
            'N\u00e3o foi poss\u00edvel abrir este arquivo 3D. Verifique se \u00e9 um .glb v\u00e1lido.',
            'Could not open this 3D file. Please verify it is a valid .glb model.'
          )
        );
      }
    );

    return () => {
      cancelado = true;
    };
  }, [veiculo?.slug, urlGlbAtiva, iniciouWebgl]);

  useEffect(() => {
    const api = cenaApiRef.current;
    if (!api) return;
    api.corAlvo.set(corHex);
    if (api.modelo) {
      api.modelo.paintMaterials.forEach((mat) => {
        aplicarAcabamentoPintura(mat, null, acabamento);
      });
    }
  }, [corHex, acabamento]);

  useEffect(() => {
    const api = cenaApiRef.current;
    if (!api) return;
    api.rodaAlvo.set(rodaHex);
  }, [rodaHex]);

  useEffect(() => {
    const api = cenaApiRef.current;
    if (!api) return;
    api.controls.autoRotate = giroAutomatico;
  }, [giroAutomatico]);

  useEffect(() => {
    const api = cenaApiRef.current;
    if (!api) return;
    const fundoHex = ambienteClaro ? '#ecece9' : '#0b0c10';
    const pisoHex = ambienteClaro ? '#e3e3de' : '#101217';
    api.scene.background.set(fundoHex);
    if (api.scene.fog) api.scene.fog.color.set(fundoHex);
    api.matPiso.color.set(pisoHex);
    api.anelTurntable.material.color.set(ambienteClaro ? '#111318' : '#ffffff');
  }, [ambienteClaro]);

  useEffect(() => {
    const api = cenaApiRef.current;
    if (!api?.modelo?.orientationGroup) return;
    api.modelo.orientationGroup.rotation.y =
      (api.modelo.baseYaw || 0) + (frenteInvertida ? Math.PI : 0);
  }, [frenteInvertida]);

  function selecionarPresetCamera(preset) {
    setCameraAtiva(preset.id);
    const api = cenaApiRef.current;
    if (!api) return;
    api.transicaoCamera = {
      pos: new THREE.Vector3(...preset.pos),
      target: new THREE.Vector3(...preset.target),
    };
  }

  async function instalarArquivoGlb(arquivo) {
    if (!arquivo || !veiculo?.slug) return;

    const nome = arquivo.name.toLowerCase();
    if (!nome.endsWith('.glb') && !nome.endsWith('.gltf')) {
      setErroGlb(
        tx(
          'Selecione um arquivo 3D no formato .glb ou .gltf.',
          'Please select a 3D file in .glb or .gltf format.'
        )
      );
      return;
    }

    setErroGlb('');
    setSalvandoNoDisco(true);
    setIniciouWebgl(true);
    setMensagemStatus(tx('Instalando modelo 3D...', 'Installing 3D model...'));

    try {
      const resposta = await enviarAssetVeiculo(veiculo.slug, 'model', arquivo);
      const urlPermanente = resposta.savedPath + '?v=' + Date.now();
      setUrlBlobTemp((ant) => {
        if (ant) URL.revokeObjectURL(ant);
        return null;
      });
      setUrlModeloSalvo(urlPermanente);
      setMensagemStatus(
        tx(
          'Modelo 3D atualizado em ' + veiculo.name + '!',
          '3D model updated for ' + veiculo.name + '!'
        )
      );
      setTimeout(() => setMensagemStatus(''), 4000);
    } catch {
      const urlLocal = URL.createObjectURL(arquivo);
      setUrlBlobTemp((ant) => {
        if (ant) URL.revokeObjectURL(ant);
        return urlLocal;
      });
      setMensagemStatus(
        tx('Modelo 3D aberto localmente.', '3D model loaded locally.')
      );
      setTimeout(() => setMensagemStatus(''), 4000);
    } finally {
      setSalvandoNoDisco(false);
    }
  }

  function aoSelecionarInputGlb(e) {
    const arquivo = e.target.files?.[0];
    if (arquivo) instalarArquivoGlb(arquivo);
    e.target.value = '';
  }

  function aoSoltarArquivoNoPalco(e) {
    e.preventDefault();
    setArrastandoArquivo(false);
    const arquivo = e.dataTransfer?.files?.[0];
    if (arquivo) instalarArquivoGlb(arquivo);
  }

  const fotoEstudioFallback =
    veiculo?.assets?.profileImage ||
    veiculo?.assets?.frontImage ||
    veiculo?.assets?.cardImage ||
    null;

  return (
    <div
      ref={shellRef}
      className={
        'v3d-shell ' +
        (ambienteClaro ? 'is-light-studio ' : '') +
        (arrastandoArquivo ? 'is-drag-over' : '')
      }
      style={{ '--v3d-min-height': alturaMinima, '--studio-accent': corHex }}
      onDragOver={(e) => {
        e.preventDefault();
        setArrastandoArquivo(true);
      }}
      onDragLeave={() => setArrastandoArquivo(false)}
      onDrop={aoSoltarArquivoNoPalco}
    >
      <input
        ref={inputGlbRef}
        type="file"
        accept=".glb,.gltf"
        style={{ display: 'none' }}
        onChange={aoSelecionarInputGlb}
      />

      {urlGlbAtiva ? (
        <>
          <div className="v3d-hud-top">
            <div className="v3d-badge-group">
              <span className="v3d-live-pill">
                <span className="v3d-live-dot" />
                {salvandoNoDisco
                  ? tx('Salvando .GLB...', 'Saving .GLB...')
                  : carregandoGlb
                    ? tx('Preparando 3D', 'Loading 3D') +
                      (progressoGlb > 0 ? ' \u00b7 ' + progressoGlb + '%' : '...')
                    : tx('Est\u00fadio 3D Interativo', 'Interactive 3D Studio')}
              </span>
              {mensagemStatus && (
                <span className="v3d-source-note">{mensagemStatus}</span>
              )}
            </div>

            <div
              className="v3d-interactive-pills"
              role="group"
              aria-label={tx('Controles do est\u00fadio 3D', '3D studio controls')}
            >
              <button
                type="button"
                className={'v3d-action-btn ' + (giroAutomatico ? 'is-on' : '')}
                onClick={() => setGiroAutomatico((v) => !v)}
              >
                {tx('Giro 360\u00b0', '360\u00b0 Spin')}
              </button>

              <button
                type="button"
                className={'v3d-action-btn ' + (ambienteClaro ? 'is-on' : '')}
                onClick={() => setAmbienteClaro((v) => !v)}
              >
                {ambienteClaro
                  ? tx('Est\u00fadio Escuro', 'Dark Studio')
                  : tx('Est\u00fadio Claro', 'Light Studio')}
              </button>

              <button
                type="button"
                className={'v3d-action-btn ' + (frenteInvertida ? 'is-on' : '')}
                title={tx(
                  'Inverter orienta\u00e7\u00e3o do modelo em 180\u00b0',
                  'Flip model orientation by 180\u00b0'
                )}
                onClick={() => setFrenteInvertida((v) => !v)}
              >
                {'\u21ba 180\u00b0'}
              </button>
            </div>
          </div>

          <div
            ref={containerRef}
            className="v3d-canvas-mount"
            onPointerDown={() => {
              const api = cenaApiRef.current;
              if (api) api.transicaoCamera = null;
            }}
          />

          {!modeloPronto && !erroGlb && (
            <div className="v3d-loading-curtain" aria-live="polite">
              {fotoEstudioFallback && (
                <img
                  src={fotoEstudioFallback}
                  alt=""
                  className="v3d-loading-preview"
                />
              )}
              <div className="v3d-loading-box">
                <span className="v3d-loading-title">
                  {veiculo?.brandName} {veiculo?.name}
                </span>
                <div className="v3d-progress-track">
                  <div
                    className="v3d-progress-fill"
                    style={{ width: Math.max(12, progressoGlb) + '%' }}
                  />
                </div>
                <span className="v3d-loading-sub">
                  {iniciouWebgl
                    ? tx(
                        'Sincronizando malha 3D' +
                          (progressoGlb > 0 ? ' (' + progressoGlb + '%)' : '...'),
                        'Syncing 3D mesh' +
                          (progressoGlb > 0 ? ' (' + progressoGlb + '%)' : '...')
                      )
                    : tx('Est\u00fadio 3D pronto', '3D Studio ready')}
                </span>
              </div>
            </div>
          )}

          {erroGlb && <div className="v3d-error-toast">{erroGlb}</div>}

          <div className="v3d-hud-bottom">
            <div
              className="v3d-camera-bar"
              role="tablist"
              aria-label={tx('\u00c2ngulos de c\u00e2mera', 'Camera angles')}
            >
              {PRESETS_CAMERA.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  role="tab"
                  aria-selected={cameraAtiva === preset.id}
                  className={
                    'v3d-cam-btn ' + (cameraAtiva === preset.id ? 'is-active' : '')
                  }
                  onClick={() => selecionarPresetCamera(preset)}
                >
                  {ehIngles ? preset.en : preset.pt}
                </button>
              ))}
            </div>

            <span className="v3d-drag-hint">
              {tx(
                'Arraste para girar \u00b7 Scroll para zoom',
                'Drag to rotate \u00b7 Scroll to zoom'
              )}
            </span>
          </div>
        </>
      ) : (
        <div className="v3d-awaiting-stage">
          {fotoEstudioFallback && (
            <img
              src={fotoEstudioFallback}
              alt={(veiculo?.brandName || '') + ' ' + (veiculo?.name || '')}
              className="v3d-awaiting-backdrop"
            />
          )}
          <div className="v3d-awaiting-glow" aria-hidden="true" />
          <div className="v3d-awaiting-scrim" aria-hidden="true" />

          <div className="v3d-awaiting-card">
            <span className="v3d-awaiting-kicker">
              {tx('Est\u00fadio WebGL 3D', 'WebGL 3D Studio') +
                ' \u00b7 ' +
                (veiculo?.brandName || '') +
                ' ' +
                (veiculo?.name || '')}
            </span>
            <h3 className="v3d-awaiting-title">
              {tx(
                'Instale a malha 3D (.GLB) oficial deste ve\u00edculo.',
                'Install the official 3D mesh (.GLB) for this vehicle.'
              )}
            </h3>
            <p className="v3d-awaiting-copy">
              {tx(
                'Arraste um arquivo .glb para este palco para gravar em ',
                'Drag a .glb file onto this stage to save in '
              )}
              <code>public/media/{veiculo?.slug}/model.glb</code>.
            </p>

            {erroGlb && <p className="v3d-awaiting-error">{erroGlb}</p>}

            <div className="v3d-awaiting-actions">
              <a
                href={linkBuscaSketchfab}
                target="_blank"
                rel="noreferrer"
                className="v3d-sketchfab-link"
              >
                {tx(
                  'Buscar ' + (veiculo?.name || '') + ' no Sketchfab \u2197',
                  'Find ' + (veiculo?.name || '') + ' on Sketchfab \u2197'
                )}
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default VehicleStudio3D;

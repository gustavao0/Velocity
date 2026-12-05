import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  aplicarAcabamentoPintura,
  construirModelo3DParametrico,
  criarTexturaSombraContato,
  prepararModeloGLB,
} from '../utils/vehicle3dProfiles.js';
import './VehicleStudio3D.css';

const PRESETS_CAMERA = [
  { id: 'front34', label: '3/4 Dianteira', pos: [3.85, 1.42, 3.25], target: [0, 0.55, 0] },
  { id: 'profile', label: 'Perfil', pos: [0.0, 1.15, 4.95], target: [0, 0.55, 0] },
  { id: 'rear34', label: '3/4 Traseira', pos: [-3.95, 1.48, 3.15], target: [0, 0.55, 0] },
  { id: 'top', label: 'Superior', pos: [0.45, 5.15, 0.65], target: [0, 0.3, 0] },
  { id: 'wheel', label: 'Detalhe Roda', pos: [1.45, 0.62, 2.3], target: [1.28, 0.38, 0.85] },
];

function VehicleStudio3D({
  veiculo,
  corSelecionada,
  rodaSelecionada,
  alturaMinima = '540px',
}) {
  const containerRef = useRef(null);
  const inputGlbRef = useRef(null);
  const cenaApiRef = useRef(null);

  const [cameraAtiva, setCameraAtiva] = useState('front34');
  const [portasAbertas, setPortasAbertas] = useState(false);
  const [capoAberto, setCapoAberto] = useState(false);
  const [faroisAcesos, setFaroisAcesos] = useState(true);
  const [giroAutomatico, setGiroAutomatico] = useState(false);
  const [ambienteClaro, setAmbienteClaro] = useState(false);
  const [fonteModelo, setFonteModelo] = useState('parametrico');
  const [carregandoGlb, setCarregandoGlb] = useState(false);
  const [urlGlbLocal, setUrlGlbLocal] = useState(null);

  const corHex = corSelecionada?.hex || veiculo?.colors?.[0]?.hex || '#d5001c';
  const acabamento = corSelecionada?.finish || veiculo?.colors?.[0]?.finish || 'Metálico';
  const rodaHex = rodaSelecionada?.hex || veiculo?.wheels?.[0]?.hex || '#c8cdd2';

  // Reseta aberturas e arquivo temporário ao trocar de veículo
  useEffect(() => {
    setPortasAbertas(false);
    setCapoAberto(false);
    setCameraAtiva('front34');
    setUrlGlbLocal((anterior) => {
      if (anterior) URL.revokeObjectURL(anterior);
      return null;
    });
  }, [veiculo?.slug]);

  // Inicializa o motor WebGL Three.js com limpeza total de memória ao desmontar
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !veiculo) return undefined;

    let desmontado = false;
    let visivelNaTela = true;
    let rafId = null;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0c0d10');

    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    camera.position.set(3.85, 1.42, 3.25);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Reflexos realistas de estúdio automotivo (sem depender de download HDR externo)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envCena = new RoomEnvironment();
    const envRT = pmrem.fromScene(envCena, 0.04);
    scene.environment = envRT.texture;
    envCena.dispose();

    // Iluminação de estúdio automotivo em 3 pontos
    const luzAmbiente = new THREE.HemisphereLight(0xffffff, 0x1a1d24, 0.75);
    const luzPrincipal = new THREE.DirectionalLight(0xffffff, 2.2);
    luzPrincipal.position.set(5, 8, 5);
    const luzRecorte = new THREE.DirectionalLight(0xdbe6ff, 1.15);
    luzRecorte.position.set(-6, 4, -4);
    scene.add(luzAmbiente, luzPrincipal, luzRecorte);

    // Piso do estúdio + anel de turntable + sombra de contato sob o chassi
    const matPiso = new THREE.MeshStandardMaterial({
      color: '#111318',
      roughness: 0.72,
      metalness: 0.18,
    });
    const piso = new THREE.Mesh(new THREE.CircleGeometry(14, 64), matPiso);
    piso.rotation.x = -Math.PI / 2;
    piso.position.y = -0.005;
    scene.add(piso);

    const anelTurntable = new THREE.Mesh(
      new THREE.RingGeometry(2.75, 2.79, 72),
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
      })
    );
    anelTurntable.rotation.x = -Math.PI / 2;
    anelTurntable.position.y = 0.002;
    scene.add(anelTurntable);

    const texSombra = criarTexturaSombraContato();
    const sombra = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 2.7),
      new THREE.MeshBasicMaterial({
        map: texSombra,
        transparent: true,
        depthWrite: false,
      })
    );
    sombra.rotation.x = -Math.PI / 2;
    sombra.position.y = 0.004;
    scene.add(sombra);

    // OrbitControls suaves estilo configurador Ferrari
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 2.2;
    controls.maxDistance = 8.2;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.target.set(0, 0.55, 0);

    const palcoCarro = new THREE.Group();
    scene.add(palcoCarro);

    const estadoCena = {
      modelo: null,
      corAlvo: new THREE.Color(corHex),
      rodaAlvo: new THREE.Color(rodaHex),
      acabamentoAtual: acabamento,
      portasAlvo: 0,
      portasAtual: 0,
      capoAlvo: 0,
      capoAtual: 0,
      faroisLigados: true,
      transicaoCamera: null,
      scene,
      matPiso,
      anelTurntable,
      controls,
      camera,
    };

    cenaApiRef.current = estadoCena;

    // Monta imediatamente o mapa 3D específico do carro
    function montarFallbackParametrico() {
      palcoCarro.clear();
      const modeloConstruido = construirModelo3DParametrico(
        veiculo.slug,
        corHex,
        rodaHex,
        acabamento
      );
      palcoCarro.add(modeloConstruido.root);
      estadoCena.modelo = modeloConstruido;
      setFonteModelo('parametrico');
    }

    const urlGlbAlvo = urlGlbLocal || veiculo.assets?.model3d || null;

    if (urlGlbAlvo) {
      setCarregandoGlb(true);
      const draco = new DRACOLoader();
      draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
      const loader = new GLTFLoader();
      loader.setDRACOLoader(draco);

      loader.load(
        urlGlbAlvo,
        (gltf) => {
          draco.dispose();
          if (desmontado) return;
          palcoCarro.clear();
          const preparado = prepararModeloGLB(gltf.scene, corHex, rodaHex, acabamento);
          palcoCarro.add(preparado.root);
          estadoCena.modelo = preparado;
          setFonteModelo('glb');
          setCarregandoGlb(false);
        },
        undefined,
        () => {
          draco.dispose();
          if (desmontado) return;
          setCarregandoGlb(false);
          montarFallbackParametrico();
        }
      );
    } else {
      montarFallbackParametrico();
    }

    // Pausa o loop WebGL automaticamente quando a seção está fora da tela (economiza GPU/RAM)
    const visibilidadeObserver = new IntersectionObserver(
      (entradas) => {
        visivelNaTela = Boolean(entradas[0]?.isIntersecting);
      },
      { threshold: 0.05 }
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
        // Interpolação suave da pintura externa e das rodas
        mod.paintMaterials.forEach((m) => {
          if (m.color) m.color.lerp(estadoCena.corAlvo, 0.12);
        });
        mod.wheelMaterials.forEach((m) => {
          if (m.color) m.color.lerp(estadoCena.rodaAlvo, 0.14);
        });

        // Articulação suave das portas (padrão ou tesoura Lamborghini)
        estadoCena.portasAtual += (estadoCena.portasAlvo - estadoCena.portasAtual) * 0.1;
        const p = estadoCena.portasAtual;

        if (mod.leftDoorPivot && mod.rightDoorPivot) {
          if (mod.doorType === 'scissor') {
            mod.leftDoorPivot.rotation.z = -0.95 * p;
            mod.leftDoorPivot.rotation.y = -0.16 * p;
            mod.rightDoorPivot.rotation.z = -0.95 * p;
            mod.rightDoorPivot.rotation.y = 0.16 * p;
          } else {
            mod.leftDoorPivot.rotation.y = -0.92 * p;
            mod.rightDoorPivot.rotation.y = 0.92 * p;
          }
        }

        // Articulação suave do capô / tampa do motor
        estadoCena.capoAtual += (estadoCena.capoAlvo - estadoCena.capoAtual) * 0.1;
        if (mod.hoodPivot) {
          const sinalCapo = mod.enginePos === 'rear' || mod.enginePos === 'mid' ? -0.62 : 0.62;
          mod.hoodPivot.rotation.z = sinalCapo * estadoCena.capoAtual;
        }

        // Giro sutil das rodas quando o turntable automático está ligado
        if (controls.autoRotate && mod.wheels.length > 0) {
          mod.wheels.forEach((roda) => {
            roda.rotation.z -= 0.015;
          });
        }
      }

      // Transição cinematográfica entre os ângulos de câmera
      if (estadoCena.transicaoCamera) {
        const tc = estadoCena.transicaoCamera;
        camera.position.lerp(tc.pos, 0.09);
        controls.target.lerp(tc.target, 0.09);
        if (camera.position.distanceTo(tc.pos) < 0.04) {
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

      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (m.map) m.map.dispose();
            m.dispose();
          });
        }
      });

      texSombra.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      cenaApiRef.current = null;
    };
  }, [veiculo?.slug, urlGlbLocal]);

  // Sincroniza cor e acabamento em tempo real sem recriar a cena WebGL
  useEffect(() => {
    const api = cenaApiRef.current;
    if (!api) return;
    api.corAlvo.set(corHex);
    if (api.modelo) {
      api.modelo.paintMaterials.forEach((mat) => {
        aplicarAcabamentoPintura(mat, mat.color.getHexString ? `#${mat.color.getHexString()}` : corHex, acabamento);
      });
    }
  }, [corHex, acabamento]);

  // Sincroniza cor das rodas em tempo real
  useEffect(() => {
    const api = cenaApiRef.current;
    if (!api) return;
    api.rodaAlvo.set(rodaHex);
  }, [rodaHex]);

  // Sincroniza portas, capô, faróis, rotação automática e fundo do estúdio
  useEffect(() => {
    const api = cenaApiRef.current;
    if (!api) return;
    api.portasAlvo = portasAbertas ? 1 : 0;
  }, [portasAbertas]);

  useEffect(() => {
    const api = cenaApiRef.current;
    if (!api) return;
    api.capoAlvo = capoAberto ? 1 : 0;
  }, [capoAberto]);

  useEffect(() => {
    const api = cenaApiRef.current;
    if (!api || !api.modelo) return;
    api.modelo.headlightMaterials.forEach((m) => {
      m.emissiveIntensity = faroisAcesos ? 1.8 : 0.05;
    });
    api.modelo.taillightMaterials.forEach((m) => {
      m.emissiveIntensity = faroisAcesos ? 1.6 : 0.12;
    });
    api.modelo.headlightSpots.forEach((s) => {
      s.intensity = faroisAcesos ? 3.2 : 0;
    });
  }, [faroisAcesos]);

  useEffect(() => {
    const api = cenaApiRef.current;
    if (!api) return;
    api.controls.autoRotate = giroAutomatico;
    api.controls.autoRotateSpeed = 1.6;
  }, [giroAutomatico]);

  useEffect(() => {
    const api = cenaApiRef.current;
    if (!api) return;
    api.scene.background.set(ambienteClaro ? '#ecece9' : '#0c0d10');
    api.matPiso.color.set(ambienteClaro ? '#dfdfd9' : '#111318');
    api.anelTurntable.material.color.set(ambienteClaro ? '#111318' : '#ffffff');
  }, [ambienteClaro]);

  function selecionarPresetCamera(preset) {
    setCameraAtiva(preset.id);
    const api = cenaApiRef.current;
    if (!api) return;
    api.transicaoCamera = {
      pos: new THREE.Vector3(...preset.pos),
      target: new THREE.Vector3(...preset.target),
    };
  }

  function aoCarregarArquivoGlb(evento) {
    const arquivo = evento.target.files?.[0];
    if (!arquivo) return;
    const novaUrl = URL.createObjectURL(arquivo);
    setUrlGlbLocal((anterior) => {
      if (anterior) URL.revokeObjectURL(anterior);
      return novaUrl;
    });
  }

  return (
    <div
      className={`v3d-shell ${ambienteClaro ? 'is-light-studio' : ''}`}
      style={{ '--v3d-min-height': alturaMinima }}
    >
      {/* Topo do HUD: Identificação + Ações interativas estilo Ferrari */}
      <div className="v3d-hud-top">
        <div className="v3d-badge-group">
          <span className="v3d-live-pill">
            <span className="v3d-live-dot" />
            WebGL 3D Tempo Real
          </span>
          <span className="v3d-source-note">
            {carregandoGlb
              ? 'Carregando malha .glb...'
              : fonteModelo === 'glb'
                ? 'Malha .GLB Ativa'
                : `Mapa 3D ${veiculo?.name}`}
          </span>
        </div>

        <div className="v3d-interactive-pills" role="group" aria-label="Ações interativas no veículo">
          <button
            type="button"
            className={`v3d-action-btn ${portasAbertas ? 'is-on' : ''}`}
            onClick={() => setPortasAbertas((v) => !v)}
          >
            {portasAbertas ? 'Fechar Portas' : 'Abrir Portas'}
          </button>

          <button
            type="button"
            className={`v3d-action-btn ${capoAberto ? 'is-on' : ''}`}
            onClick={() => setCapoAberto((v) => !v)}
          >
            {capoAberto ? 'Fechar Capô' : 'Abrir Capô'}
          </button>

          <button
            type="button"
            className={`v3d-action-btn ${faroisAcesos ? 'is-on' : ''}`}
            onClick={() => setFaroisAcesos((v) => !v)}
          >
            Faróis LED
          </button>

          <button
            type="button"
            className={`v3d-action-btn ${giroAutomatico ? 'is-on' : ''}`}
            onClick={() => setGiroAutomatico((v) => !v)}
          >
            Giro 360°
          </button>

          <button
            type="button"
            className={`v3d-action-btn ${ambienteClaro ? 'is-on' : ''}`}
            onClick={() => setAmbienteClaro((v) => !v)}
          >
            {ambienteClaro ? 'Estúdio Escuro' : 'Estúdio Claro'}
          </button>

          <button
            type="button"
            className="v3d-action-btn"
            title="Testar um arquivo .glb/.gltf baixado do computador"
            onClick={() => inputGlbRef.current?.click()}
          >
            Testar .GLB
          </button>
          <input
            ref={inputGlbRef}
            type="file"
            accept=".glb,.gltf"
            style={{ display: 'none' }}
            onChange={aoCarregarArquivoGlb}
          />
        </div>
      </div>

      {/* Palco WebGL interativo (arrastar para girar 360° + scroll para zoom) */}
      <div
        ref={containerRef}
        className="v3d-canvas-mount"
        onPointerDown={() => {
          const api = cenaApiRef.current;
          if (api) api.transicaoCamera = null;
        }}
      />

      {/* Base do HUD: Seletor de Câmeras + Dica de Arraste */}
      <div className="v3d-hud-bottom">
        <div className="v3d-camera-bar" role="tablist" aria-label="Ângulos de câmera">
          {PRESETS_CAMERA.map((preset) => (
            <button
              key={preset.id}
              type="button"
              role="tab"
              aria-selected={cameraAtiva === preset.id}
              className={`v3d-cam-btn ${cameraAtiva === preset.id ? 'is-active' : ''}`}
              onClick={() => selecionarPresetCamera(preset)}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <span className="v3d-drag-hint">
          Arraste para girar em 3D · Role para zoom
        </span>
      </div>
    </div>
  );
}

export default VehicleStudio3D;
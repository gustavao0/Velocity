import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { enviarAssetVeiculo } from '../services/api.js';
import {
  criarTexturaSombraContato,
  prepararModeloGLB,
} from './vehicle3dProfiles.js';

const REGEX_PISTA_FRENTE =
  /headlight|head_light|front_light|drl|farol|grille|grill|kidney|windshield|windscreen|parabrisa|wiper|hood|bonnet|front_bumper|bumper_f|splitter|wheel_fl|wheel_fr|fl_wheel|fr_wheel|door_fl|door_fr/i;

const REGEX_PISTA_TRASEIRA =
  /taillight|tail_light|rear_light|brakelight|brake_light|lanterna|exhaust|muffler|tailpipe|escapamento|diffuser|difusor|spoiler|wing|aerofolio|trunk|boot|tailgate|rear_bumper|bumper_r|wheel_rl|wheel_rr|rl_wheel|rr_wheel/i;

function detectarDirecaoFrenteX(raizOrientada) {
  raizOrientada.updateMatrixWorld(true);
  let somaSinal = 0;

  raizOrientada.traverse((obj) => {
    if (!obj.visible || !obj.isMesh || !obj.geometry) return;
    const matNome = Array.isArray(obj.material)
      ? obj.material.map((m) => m?.name || '').join(' ')
      : obj.material?.name || '';
    const ctx = `${obj.name || ''} ${obj.parent?.name || ''} ${matNome}`.toLowerCase();

    const ehFrente = REGEX_PISTA_FRENTE.test(ctx);
    const ehTraseira = REGEX_PISTA_TRASEIRA.test(ctx);
    if (ehFrente === ehTraseira) return;

    const box = new THREE.Box3().setFromObject(obj);
    const ctr = new THREE.Vector3();
    box.getCenter(ctr);

    if (Math.abs(ctr.x) < 0.25) return;
    somaSinal += ehFrente ? ctr.x : -ctr.x;
  });

  return somaSinal < -0.15;
}

function canvasParaBlob(canvas, tipo, qualidade = 0.92) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Falha ao codificar imagem do estúdio.'));
      },
      tipo,
      qualidade
    );
  });
}

function carregarGltfAsync(url) {
  return new Promise((resolve, reject) => {
    const draco = new DRACOLoader();
    draco.setDecoderPath('/draco/');
    const loader = new GLTFLoader();
    loader.setDRACOLoader(draco);

    loader.load(
      url,
      (gltf) => {
        draco.dispose();
        resolve(gltf);
      },
      undefined,
      (err) => {
        draco.dispose();
        reject(err);
      }
    );
  });
}

function gravarVideoHoverShowroom({
  renderer,
  scene,
  camera,
  tamY,
  duracaoMs = 2100,
}) {
  return new Promise((resolve) => {
    if (
      typeof MediaRecorder === 'undefined' ||
      typeof renderer.domElement.captureStream !== 'function'
    ) {
      resolve(null);
      return;
    }

    const tipos = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ];
    const mimeType = tipos.find((t) => MediaRecorder.isTypeSupported(t)) || '';
    if (!mimeType) {
      resolve(null);
      return;
    }

    renderer.setSize(854, 480, false);
    camera.fov = 35;
    camera.aspect = 854 / 480;
    camera.updateProjectionMatrix();

    const stream = renderer.domElement.captureStream(30);
    const pedacos = [];
    let encerrado = false;

    let recorder;
    try {
      recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 2600000,
      });
    } catch {
      stream.getTracks().forEach((t) => t.stop());
      resolve(null);
      return;
    }

    const finalizar = (blobFinal) => {
      if (encerrado) return;
      encerrado = true;
      stream.getTracks().forEach((t) => t.stop());
      resolve(blobFinal);
    };

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) pedacos.push(e.data);
    };

    recorder.onstop = () => {
      if (pedacos.length === 0) {
        finalizar(null);
        return;
      }
      finalizar(new Blob(pedacos, { type: 'video/webm' }));
    };

    recorder.onerror = () => finalizar(null);

    const travaSeguranca = setTimeout(() => {
      try {
        if (recorder.state !== 'inactive') recorder.stop();
      } catch {
        finalizar(null);
      }
    }, duracaoMs + 1600);

    const alvo = new THREE.Vector3(0, tamY * 0.44, 0);
    const raio = 4.72;
    const inicio = performance.now();
    recorder.start();

    function quadro(agora) {
      if (encerrado) return;
      const t = Math.min(1, (agora - inicio) / duracaoMs);
      const suave = t * t * (3 - 2 * t);
      // Movimento cinematográfico de estúdio: desliza do 3/4 dianteiro rumo ao perfil
      const angulo = 0.64 + suave * 0.56;
      const altura = tamY * (0.78 - suave * 0.14);

      camera.position.set(
        Math.cos(angulo) * raio,
        altura,
        Math.sin(angulo) * raio
      );
      camera.lookAt(alvo);
      renderer.render(scene, camera);

      if (t < 1) {
        requestAnimationFrame(quadro);
      } else {
        clearTimeout(travaSeguranca);
        try {
          if (recorder.state !== 'inactive') recorder.stop();
        } catch {
          finalizar(null);
        }
      }
    }

    requestAnimationFrame(quadro);
  });
}

function limparMemoriaGrupo(grupo) {
  grupo.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      const lista = Array.isArray(obj.material) ? obj.material : [obj.material];
      lista.forEach((m) => {
        ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap'].forEach(
          (k) => {
            if (m[k]) m[k].dispose();
          }
        );
        m.dispose();
      });
    }
  });
  grupo.clear();
}

/**
 * Renderiza e grava no servidor os recortes sem fundo (profile.png e front.png),
 * as fotos de estúdio (card.jpg, gallery-1.jpg, gallery-2.jpg) e o vídeo de hover (hover.webm).
 */
export async function gerarMidiaEstudioFrota(
  listaVeiculos,
  { inverter180 = false, incluirVideo = true, aoProgresso } = {}
) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 16 / 9, 0.1, 100);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envCena = new RoomEnvironment();
  const envRT = pmrem.fromScene(envCena, 0.04);
  scene.environment = envRT.texture;
  envCena.dispose();

  const luzHemi = new THREE.HemisphereLight(0xffffff, 0x14171f, 0.88);
  const luzKey = new THREE.DirectionalLight(0xffffff, 2.35);
  luzKey.position.set(5.5, 8.8, 5.2);
  const luzRim = new THREE.DirectionalLight(0xdce8ff, 1.35);
  luzRim.position.set(-6.2, 4.5, -4.8);
  scene.add(luzHemi, luzKey, luzRim);

  const matPiso = new THREE.MeshStandardMaterial({
    color: '#0e1015',
    roughness: 0.72,
    metalness: 0.18,
  });
  const piso = new THREE.Mesh(new THREE.CircleGeometry(26, 64), matPiso);
  piso.rotation.x = -Math.PI / 2;
  piso.position.y = -0.004;
  scene.add(piso);

  const texSombra = criarTexturaSombraContato();
  const sombra = new THREE.Mesh(
    new THREE.PlaneGeometry(5.45, 2.62),
    new THREE.MeshBasicMaterial({
      map: texSombra,
      transparent: true,
      depthWrite: false,
    })
  );
  sombra.rotation.x = -Math.PI / 2;
  sombra.position.y = 0.003;
  scene.add(sombra);

  const palco = new THREE.Group();
  scene.add(palco);

  const resultados = [];

  try {
    for (let i = 0; i < listaVeiculos.length; i += 1) {
      const veiculo = listaVeiculos[i];
      const urlModelo = veiculo?.assets?.model3d;
      if (!urlModelo) continue;

      if (aoProgresso) {
        aoProgresso({
          indice: i + 1,
          total: listaVeiculos.length,
          veiculo,
          etapa: 'Carregando malha 3D...',
        });
      }

      const gltf = await carregarGltfAsync(urlModelo);
      const corPadrao = veiculo.colors?.[0]?.hex || '#d5001c';
      const acabamentoPadrao = veiculo.colors?.[0]?.finish || 'Metálico';
      const rodaPadrao = veiculo.wheels?.[0]?.hex || '#cfd4d9';

      const preparado = prepararModeloGLB(
        gltf.scene,
        corPadrao,
        rodaPadrao,
        acabamentoPadrao,
        []
      );

      const autoInverter = detectarDirecaoFrenteX(preparado.orientationGroup);
      const rotacaoFinal = (autoInverter ? Math.PI : 0) + (inverter180 ? Math.PI : 0);
      preparado.orientationGroup.rotation.y = rotacaoFinal % (Math.PI * 2);

      palco.add(preparado.root);

      const tamX = preparado.dimensions.x || 4.65;
      const tamY = Math.max(1.18, preparado.dimensions.y || 1.38);
      const tamZ = Math.max(1.85, preparado.dimensions.z || 2.02);

      // MODO 1: FUNDO TRANSPARENTE (profile.png e front.png sem fundo!)
      scene.background = null;
      scene.fog = null;
      piso.visible = false;
      renderer.setClearColor(0x000000, 0);

      // 1A. profile.png — 100% perfil puro apontando para a direita (+X)
      const wPerfil = 1360;
      const hPerfil = 600;
      const aspectPerfil = wPerfil / hPerfil;
      const tanPerfil = Math.tan(THREE.MathUtils.degToRad(9));
      const distPerfil = Math.max(
        (tamX * 1.15) / (2 * tanPerfil * aspectPerfil),
        (tamY * 1.42) / (2 * tanPerfil)
      );

      renderer.setSize(wPerfil, hPerfil, false);
      camera.fov = 18;
      camera.aspect = aspectPerfil;
      camera.updateProjectionMatrix();
      camera.position.set(0, tamY * 0.53, distPerfil);
      camera.lookAt(0, tamY * 0.48, 0);
      renderer.render(scene, camera);

      const blobPerfil = await canvasParaBlob(renderer.domElement, 'image/png');
      await enviarAssetVeiculo(
        veiculo.slug,
        'profile',
        new File([blobPerfil], 'profile.png', { type: 'image/png' })
      );

      // 1B. front.png — 100% frente pura simétrica sem fundo
      const wFrente = 1200;
      const hFrente = 720;
      const aspectFrente = wFrente / hFrente;
      const tanFrente = Math.tan(THREE.MathUtils.degToRad(10.5));
      const distFrente = Math.max(
        (tamZ * 1.38) / (2 * tanFrente * aspectFrente),
        (tamY * 1.44) / (2 * tanFrente)
      );

      renderer.setSize(wFrente, hFrente, false);
      camera.fov = 21;
      camera.aspect = aspectFrente;
      camera.updateProjectionMatrix();
      camera.position.set(tamX * 0.5 + distFrente, tamY * 0.56, 0);
      camera.lookAt(0, tamY * 0.47, 0);
      renderer.render(scene, camera);

      const blobFrente = await canvasParaBlob(renderer.domElement, 'image/png');
      await enviarAssetVeiculo(
        veiculo.slug,
        'front',
        new File([blobFrente], 'front.png', { type: 'image/png' })
      );

      // MODO 2: ESTÚDIO ESCURO INFINITO PORSCHE (card.jpg, gallery-1.jpg, gallery-2.jpg)
      const corEstudio = new THREE.Color('#0c0e13');
      scene.background = corEstudio;
      scene.fog = new THREE.Fog('#0c0e13', 8.2, 18.5);
      piso.visible = true;
      renderer.setClearColor(0x0c0e13, 1);

      renderer.setSize(1280, 720, false);
      camera.fov = 35;
      camera.aspect = 1280 / 720;
      camera.updateProjectionMatrix();

      // 2A. card.jpg — 3/4 Dianteira Showroom
      camera.position.set(3.68, tamY * 0.8, 2.95);
      camera.lookAt(0, tamY * 0.44, 0);
      renderer.render(scene, camera);
      const blobCard = await canvasParaBlob(renderer.domElement, 'image/jpeg', 0.92);
      await enviarAssetVeiculo(
        veiculo.slug,
        'card',
        new File([blobCard], 'card.jpg', { type: 'image/jpeg' })
      );

      // 2B. gallery-1.jpg — 3/4 Traseira Showroom
      camera.position.set(-3.75, tamY * 0.84, 2.88);
      camera.lookAt(0, tamY * 0.46, 0);
      renderer.render(scene, camera);
      const blobGal1 = await canvasParaBlob(renderer.domElement, 'image/jpeg', 0.91);
      await enviarAssetVeiculo(
        veiculo.slug,
        'gallery-1',
        new File([blobGal1], 'gallery-1.jpg', { type: 'image/jpeg' })
      );

      // 2C. gallery-2.jpg — Ângulo Baixo Frontal de Engenharia (para o carrossel)
      camera.position.set(3.18, tamY * 0.54, 2.18);
      camera.lookAt(0.28, tamY * 0.42, 0);
      renderer.render(scene, camera);
      const blobGal2 = await canvasParaBlob(renderer.domElement, 'image/jpeg', 0.91);
      const respFinal = await enviarAssetVeiculo(
        veiculo.slug,
        'gallery-2',
        new File([blobGal2], 'gallery-2.jpg', { type: 'image/jpeg' })
      );

      // MODO 3: VÍDEO SILENCIOSO EM MOVIMENTO (hover.webm)
      if (incluirVideo) {
        if (aoProgresso) {
          aoProgresso({
            indice: i + 1,
            total: listaVeiculos.length,
            veiculo,
            etapa: 'Gravando vídeo silencioso de hover...',
          });
        }

        const blobVideo = await gravarVideoHoverShowroom({
          renderer,
          scene,
          camera,
          tamY,
        });

        if (blobVideo) {
          await enviarAssetVeiculo(
            veiculo.slug,
            'hover',
            new File([blobVideo], 'hover.webm', { type: 'video/webm' })
          );
        }
      }

      resultados.push(respFinal?.vehicle || veiculo);
      limparMemoriaGrupo(palco);
    }
  } finally {
    limparMemoriaGrupo(palco);
    piso.geometry.dispose();
    matPiso.dispose();
    sombra.geometry.dispose();
    sombra.material.dispose();
    texSombra.dispose();
    envRT.dispose();
    pmrem.dispose();
    renderer.dispose();
  }

  return resultados;
}
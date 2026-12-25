import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buscarVeiculos, enviarAssetVeiculo } from '../services/api.js';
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
        else reject(new Error('Falha ao codificar recorte PNG.'));
      },
      tipo,
      qualidade
    );
  });
}

function carregarGltfAsync(url) {
  return new Promise((resolve, reject) => {
    const draco = new DRACOLoader();
    draco.setDecoderPath(`${import.meta.env.BASE_URL}draco/`);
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
 * Regrava exclusivamente profile.png e front.png (sem fundo) girados em 180°
 * para modelos cujo eixo original apontava para trás (Ferrari 812 GTS e Aventador SVJ).
 * Preserva intactas todas as fotografias reais (hero, card e gallery).
 */
export async function repararRecortesDeCostas(
  slugsAlvo = ['ferrari-812-gts', 'lamborghini-aventador-svj']
) {
  const todos = await buscarVeiculos();
  const lista = todos.filter(
    (v) => slugsAlvo.includes(v.slug) && Boolean(v.assets?.model3d)
  );
  if (!lista.length) return 0;

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.setClearColor(0x000000, 0);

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

  let corrigidos = 0;

  try {
    for (const veiculo of lista) {
      const gltf = await carregarGltfAsync(veiculo.assets.model3d);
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
      // Soma Math.PI (180°) para colocar a dianteira em +X (frente real e perfil apontando para a direita)
      preparado.orientationGroup.rotation.y =
        (typeof preparado.baseYaw === "number" ? preparado.baseYaw : ((autoInverter ? Math.PI : 0) + Math.PI) % (Math.PI * 2));

      palco.add(preparado.root);

      const tamX = preparado.dimensions.x || 4.65;
      const tamY = Math.max(1.18, preparado.dimensions.y || 1.35);
      const tamZ = Math.max(1.85, preparado.dimensions.z || 2.02);

      // 1. profile.png — perfil puro sem fundo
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

      // 2. front.png — dianteira simétrica sem fundo (faróis e grade de frente!)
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

      corrigidos += 1;
      limparMemoriaGrupo(palco);
    }
  } finally {
    limparMemoriaGrupo(palco);
    sombra.geometry.dispose();
    sombra.material.dispose();
    texSombra.dispose();
    envRT.dispose();
    pmrem.dispose();
    renderer.dispose();
  }

  return corrigidos;
}
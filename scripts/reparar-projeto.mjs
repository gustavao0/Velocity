import crypto from 'node:crypto';
import { mkdir, readFile, readdir, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

const RAIZ = process.cwd();
const PASTA_MEDIA = path.join(RAIZ, 'client/public/media');

const HEADERS = {
  'User-Agent':
    'VelocityAutomotiveShowroom/3.1 (http://localhost:3000; portfolio project)',
};

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

// =========================================================
// 1. CORRIGE A TAG </div> EXTRA EM VehicleDetails.jsx E App.jsx
// =========================================================
async function corrigirCodigoFonte() {
  const arqDetails = path.join(RAIZ, 'client/src/pages/VehicleDetails.jsx');
  let codigoDetails = await readFile(arqDetails, 'utf8');

  const padraoDivExtra =
    /(\}\)\}\s*<\/div>\s*<\/div>)\s*<\/div>(\s*<\/section>\s*\)\}\s*<\/div>\s*\);\s*\}\s*export default VehicleDetails;)/;

  if (padraoDivExtra.test(codigoDetails)) {
    codigoDetails = codigoDetails.replace(padraoDivExtra, '$1$2');
    await writeFile(arqDetails, codigoDetails, 'utf8');
    console.log('[1/4] VehicleDetails.jsx corrigido (removida a </div> extra da linha 1245)!');
  } else {
    console.log('[1/4] VehicleDetails.jsx verificado.');
  }

  // Otimiza App.jsx para carregar o studioMediaBaker sob demanda (code-splitting limpo)
  const arqApp = path.join(RAIZ, 'client/src/App.jsx');
  let codigoApp = await readFile(arqApp, 'utf8');
  if (codigoApp.includes("import { repararRecortesDeCostas } from './utils/studioMediaBaker.js';")) {
    codigoApp = codigoApp
      .replace("import { repararRecortesDeCostas } from './utils/studioMediaBaker.js';\n", '')
      .replace("import { repararRecortesDeCostas } from './utils/studioMediaBaker.js';\r\n", '')
      .replace(
        "repararRecortesDeCostas(['ferrari-812-gts', 'lamborghini-aventador-svj'])",
        "import('./utils/studioMediaBaker.js').then((m) => m.repararRecortesDeCostas(['ferrari-812-gts', 'lamborghini-aventador-svj']))"
      );
    await writeFile(arqApp, codigoApp, 'utf8');
  }
}

// =========================================================
// 2. ATUALIZA engineAudioSynth.js (GRAVAÇÃO LONGA NATURAL 1.0x)
// =========================================================
async function atualizarMotorAudio() {
  const codigoSynth = `const QTD_BARRAS_ESPECTRO = 28;

function detectarJanelaCompletaMotor(audioBuffer) {
  const duracao = audioBuffer.duration || 0;
  if (duracao <= 2.0) return { inicio: 0, fim: duracao };

  const dados = audioBuffer.getChannelData(0);
  const taxa = audioBuffer.sampleRate;
  const tamBloco = Math.max(256, Math.floor(taxa * 0.05));
  const totalBlocos = Math.floor(dados.length / tamBloco);
  if (totalBlocos < 8) return { inicio: 0, fim: duracao };

  const rmsBlocos = new Float32Array(totalBlocos);
  let picoRms = 0;

  for (let b = 0; b < totalBlocos; b += 1) {
    let somaQuad = 0;
    const offset = b * tamBloco;
    for (let i = 0; i < tamBloco; i += 4) {
      const amostra = dados[offset + i];
      somaQuad += amostra * amostra;
    }
    const rms = Math.sqrt(somaQuad / (tamBloco / 4));
    rmsBlocos[b] = rms;
    if (rms > picoRms) picoRms = rms;
  }

  if (picoRms < 0.002) return { inicio: 0, fim: duracao };

  const limiar = picoRms * 0.06;
  let blocoInicio = 0;
  for (let b = 0; b < totalBlocos; b += 1) {
    if (rmsBlocos[b] >= limiar) {
      blocoInicio = Math.max(0, b - 1);
      break;
    }
  }

  let blocoFim = totalBlocos - 1;
  for (let b = totalBlocos - 1; b > blocoInicio; b -= 1) {
    if (rmsBlocos[b] >= limiar) {
      blocoFim = Math.min(totalBlocos - 1, b + 1);
      break;
    }
  }

  const inicioSeg = (blocoInicio * tamBloco) / taxa;
  const fimSeg = Math.min(duracao, ((blocoFim + 1) * tamBloco) / taxa);
  if (fimSeg - inicioSeg < 2.2) return { inicio: 0, fim: duracao };

  return { inicio: inicioSeg, fim: fimSeg };
}

export function criarSintetizadorMotor(veiculo) {
  const redline =
    veiculo?.soundProfile?.redlineRpm || veiculo?.telemetry?.maxRpm || 7500;
  const idleRpm = redline > 8000 ? 1050 : 900;

  let urlAudio = veiculo?.assets?.engineAudio || null;
  let urlBlobTemporario = null;

  let audioCtx = null;
  let analyser = null;
  let gainNode = null;
  let sourceNode = null;
  let bufferDecodificado = null;
  let janelaLoop = { inicio: 0, fim: 0 };
  let promessaDecodificacao = null;
  let bufferFreq = null;
  let audioFallbackEl = null;

  let segurando = false;
  let destruido = false;
  let rpmAtual = idleRpm;
  let volumeFallback = 0;
  let animFrame = null;

  const barrasRepouso = Array.from(
    { length: QTD_BARRAS_ESPECTRO },
    (_, idx) => 15 + ((idx * 13) % 18)
  );

  function garantirContextoAudio() {
    if (audioCtx) return audioCtx;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;

    audioCtx = new Ctx();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.78;
    bufferFreq = new Uint8Array(analyser.frequencyBinCount);

    gainNode = audioCtx.createGain();
    gainNode.gain.value = 0.0001;
    gainNode.connect(analyser);
    analyser.connect(audioCtx.destination);
    return audioCtx;
  }

  function preCarregarBuffer(origem) {
    if (!origem || destruido) return null;

    promessaDecodificacao = (async () => {
      try {
        const ctx = garantirContextoAudio();
        if (!ctx) return null;

        const bytes =
          origem instanceof File || origem instanceof Blob
            ? await origem.arrayBuffer()
            : await fetch(origem).then((r) => {
                if (!r.ok) throw new Error(\`HTTP \${r.status}\`);
                return r.arrayBuffer();
              });

        if (destruido) return null;
        const decoded = await ctx.decodeAudioData(bytes.slice(0));
        if (destruido) return null;

        bufferDecodificado = decoded;
        janelaLoop = detectarJanelaCompletaMotor(decoded);
        return decoded;
      } catch {
        bufferDecodificado = null;
        return null;
      }
    })();

    return promessaDecodificacao;
  }

  if (urlAudio) preCarregarBuffer(urlAudio);

  function pararSourceAtual(imediato = false) {
    if (!sourceNode) return;
    const noAntigo = sourceNode;
    sourceNode = null;

    try {
      if (imediato || !audioCtx || !gainNode) {
        noAntigo.stop();
        noAntigo.disconnect();
      } else {
        const agora = audioCtx.currentTime;
        gainNode.gain.cancelScheduledValues(agora);
        gainNode.gain.setValueAtTime(Math.max(0.0001, gainNode.gain.value), agora);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, agora + 0.28);
        setTimeout(() => {
          try {
            noAntigo.stop();
            noAntigo.disconnect();
          } catch {}
        }, 300);
      }
    } catch {}
  }

  function dispararSourceDecodificado() {
    if (!bufferDecodificado || !audioCtx || !gainNode || !segurando) return;
    pararSourceAtual(true);

    const src = audioCtx.createBufferSource();
    src.buffer = bufferDecodificado;
    src.loop = true;
    src.loopStart = janelaLoop.inicio;
    src.loopEnd = janelaLoop.fim || bufferDecodificado.duration;
    src.playbackRate.value = 1.0;
    src.connect(gainNode);

    const agora = audioCtx.currentTime;
    gainNode.gain.cancelScheduledValues(agora);
    gainNode.gain.setValueAtTime(0.001, agora);
    gainNode.gain.linearRampToValueAtTime(0.95, agora + 0.08);

    src.start(0, janelaLoop.inicio);
    sourceNode = src;
  }

  function lerEspectroReal() {
    if (!analyser || !bufferFreq || !segurando) {
      return { barras: barrasRepouso, energia: 0 };
    }

    analyser.getByteFrequencyData(bufferFreq);
    const barras = new Array(QTD_BARRAS_ESPECTRO);
    const binsUteis = Math.min(bufferFreq.length, 44);
    let soma = 0;

    for (let i = 0; i < QTD_BARRAS_ESPECTRO; i += 1) {
      const binIdx = Math.min(
        binsUteis - 1,
        Math.floor((i / QTD_BARRAS_ESPECTRO) * binsUteis)
      );
      const val = bufferFreq[binIdx] || 0;
      soma += val;
      barras[i] = Math.min(98, Math.max(14, Math.round(14 + (val / 255) * 84)));
    }

    const energia = Math.min(1, soma / (QTD_BARRAS_ESPECTRO * 150));
    return { barras, energia };
  }

  function iniciarLoop(aoAtualizarRpm) {
    if (animFrame) cancelAnimationFrame(animFrame);

    function step() {
      if (destruido) return;

      const { barras, energia } = lerEspectroReal();
      const energiaEfetiva =
        segurando && audioFallbackEl && !bufferDecodificado ? 0.65 : energia;

      if (segurando && urlAudio) {
        if (audioFallbackEl && !bufferDecodificado) {
          volumeFallback = Math.min(1, volumeFallback + 0.09);
          audioFallbackEl.volume = volumeFallback;
        }

        const alvoRpm =
          idleRpm +
          (redline - idleRpm) *
            Math.max(0.74, Math.min(0.995, 0.48 + energiaEfetiva * 0.58));
        rpmAtual += (alvoRpm - rpmAtual) * 0.07 + 28;
        rpmAtual = Math.min(redline, rpmAtual);
      } else {
        if (audioFallbackEl) {
          volumeFallback = Math.max(0, volumeFallback - 0.08);
          audioFallbackEl.volume = volumeFallback;
          if (volumeFallback <= 0.01 && !audioFallbackEl.paused) {
            audioFallbackEl.pause();
          }
        }

        const queda = (rpmAtual - idleRpm) * 0.095 + 24;
        rpmAtual = Math.max(idleRpm, rpmAtual - queda);
      }

      const ativoAgora = segurando && Boolean(urlAudio);
      if (aoAtualizarRpm) {
        aoAtualizarRpm(
          Math.round(rpmAtual),
          ativoAgora,
          barras,
          ativoAgora ? Math.max(0.26, energiaEfetiva) : 0
        );
      }

      if (segurando || rpmAtual > idleRpm + 8 || volumeFallback > 0.01) {
        animFrame = requestAnimationFrame(step);
      } else {
        rpmAtual = idleRpm;
        if (aoAtualizarRpm) {
          aoAtualizarRpm(idleRpm, false, barrasRepouso, 0);
        }
      }
    }

    animFrame = requestAnimationFrame(step);
  }

  return {
    idleRpm,
    redline,
    temAudioReal() {
      return Boolean(urlAudio);
    },
    substituirArquivoLocal(arquivo) {
      if (!arquivo) return false;
      pararSourceAtual(true);
      if (audioFallbackEl) {
        audioFallbackEl.pause();
        audioFallbackEl = null;
      }
      if (urlBlobTemporario) URL.revokeObjectURL(urlBlobTemporario);
      urlBlobTemporario = URL.createObjectURL(arquivo);
      urlAudio = urlBlobTemporario;
      bufferDecodificado = null;
      preCarregarBuffer(arquivo);
      return true;
    },
    iniciar(aoAtualizarRpm) {
      if (!urlAudio) {
        if (aoAtualizarRpm) aoAtualizarRpm(idleRpm, false, barrasRepouso, 0);
        return false;
      }

      segurando = true;
      const ctx = garantirContextoAudio();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});

      if (bufferDecodificado) {
        dispararSourceDecodificado();
      } else {
        const promessa = promessaDecodificacao || preCarregarBuffer(urlAudio);
        Promise.resolve(promessa).then((decoded) => {
          if (!segurando || destruido) return;
          if (decoded) {
            dispararSourceDecodificado();
          } else {
            if (!audioFallbackEl) {
              audioFallbackEl = new Audio(urlAudio);
              audioFallbackEl.loop = true;
            }
            volumeFallback = 0.25;
            audioFallbackEl.volume = volumeFallback;
            audioFallbackEl.play().catch(() => {});
          }
        });
      }

      iniciarLoop(aoAtualizarRpm);
      return true;
    },
    parar(aoAtualizarRpm) {
      segurando = false;
      pararSourceAtual(false);
      iniciarLoop(aoAtualizarRpm);
    },
    destruir() {
      destruido = true;
      segurando = false;
      if (animFrame) cancelAnimationFrame(animFrame);
      pararSourceAtual(true);
      if (audioFallbackEl) {
        audioFallbackEl.pause();
        audioFallbackEl = null;
      }
      if (audioCtx) {
        audioCtx.close().catch(() => {});
        audioCtx = null;
      }
      if (urlBlobTemporario) {
        URL.revokeObjectURL(urlBlobTemporario);
        urlBlobTemporario = null;
      }
    },
  };
}
`;
  await writeFile(
    path.join(RAIZ, 'client/src/utils/engineAudioSynth.js'),
    codigoSynth,
    'utf8'
  );
  console.log('[2/4] engineAudioSynth.js atualizado!');
}

// =========================================================
// 3. COMPLETA AS FOTOS REAIS (FERRARI 812 GTS, SVJ, GR SUPRA)
// =========================================================
const REGEX_FOTOS_BANIDAS =
  /\b(lego|toy|diecast|minichamps|hot\s*wheels|drawing|sketch|logo|badge|emblem|crest|schriftzug|interior|cockpit|dashboard|lenkrad|steering|caliper|headlight|taillight|wreck|crash|accident|camouflage|erlkönig)\b/i;

const CATALOGO_FOTOS = [
  {
    slug: 'ferrari-812-gts',
    nome: 'Ferrari 812 GTS',
    slots: ['card', 'hero', 'gallery-1', 'gallery-2', 'gallery-3'],
    buscas: [
      'Ferrari 812 GTS',
      'Ferrari 812 Competizione',
      'Ferrari 812 Superfast',
      'Ferrari 812',
    ],
    regexExtra: null,
  },
  {
    slug: 'lamborghini-aventador-svj',
    nome: 'Lamborghini Aventador SVJ',
    slots: ['card', 'gallery-1', 'gallery-2', 'gallery-3'],
    buscas: [
      'Lamborghini Aventador SVJ',
      'Lamborghini Aventador LP 770',
      'Lamborghini Aventador S',
      'Lamborghini Aventador',
    ],
    regexExtra: null,
  },
  {
    slug: 'toyota-gr-supra',
    nome: 'Toyota GR Supra',
    slots: ['card', 'gallery-1', 'gallery-2', 'gallery-3'],
    buscas: [
      'Toyota GR Supra',
      'Toyota Supra J29',
      'Toyota Supra A90',
      'Toyota Supra 2020',
    ],
    regexExtra: /\b(a70|a80|mk3|mk4|celica|198\d|199\d|200[0-2])\b/i,
  },
  {
    slug: 'porsche-911-gt3',
    nome: 'Porsche 911 GT3 RS',
    slots: ['card', 'gallery-1', 'gallery-2', 'gallery-3'],
    buscas: ['Porsche 992 GT3 RS', 'Porsche 911 GT3 RS 992', 'Porsche 992 GT3'],
    regexExtra: /\b(996|997|991)\b/i,
  },
  {
    slug: 'bmw-x6',
    nome: 'BMW X6',
    slots: ['card', 'gallery-1', 'gallery-2', 'gallery-3'],
    buscas: ['BMW G06', 'BMW F96', 'BMW X6 G06'],
    regexExtra: /\b(e71|e72|f16|f86|200[7-9]|201[0-8])\b/i,
  },
  {
    slug: 'mercedes-amg-sl-63',
    nome: 'Mercedes-AMG SL 63',
    slots: ['card', 'gallery-1', 'gallery-2', 'gallery-3'],
    buscas: ['Mercedes-AMG R232', 'Mercedes-Benz R232', 'Mercedes-AMG SL 63'],
    regexExtra: /\b(r107|r129|r230|r231|w113)\b/i,
  },
  {
    slug: 'audi-rs-7',
    nome: 'Audi RS 7',
    slots: ['card', 'gallery-1', 'gallery-2', 'gallery-3'],
    buscas: ['Audi RS 7 C8', 'Audi RS7 C8', 'Audi RS 7 Sportback'],
    regexExtra: /\b(c7|4g8|201[3-7])\b/i,
  },
];

async function slotExiste(pasta, slot) {
  const arqs = await readdir(pasta).catch(() => []);
  return arqs.some((n) =>
    ['.jpg', '.jpeg', '.png', '.webp'].some((e) => n.toLowerCase() === `${slot}${e}`)
  );
}

async function buscarFotosWikimedia(termo, regexExtra) {
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrnamespace: '6',
    gsrlimit: '35',
    gsrsearch: `${termo} filetype:bitmap`,
    prop: 'imageinfo',
    iiprop: 'url|size|mime',
    iiurlwidth: '960',
    format: 'json',
  });

  const resp = await fetch(
    `https://commons.wikimedia.org/w/api.php?${params.toString()}`,
    { headers: HEADERS }
  );
  if (!resp.ok) return [];
  const dados = await resp.json();
  const paginas = dados?.query?.pages ? Object.values(dados.query.pages) : [];

  return paginas
    .map((p) => ({
      tituloOriginal: p.title || '',
      info: p.imageinfo?.[0],
    }))
    .filter(({ tituloOriginal, info }) => {
      if (!info) return false;
      const mime = (info.mime || '').toLowerCase();
      if (!mime.includes('jpeg') && !mime.includes('jpg') && !mime.includes('png')) {
        return false;
      }
      if ((info.width || 0) < 1000 || (info.height || 0) < 560) return false;
      const ratio = info.width / info.height;
      if (ratio < 1.2 || ratio > 2.4) return false;
      if (REGEX_FOTOS_BANIDAS.test(tituloOriginal)) return false;
      if (regexExtra && regexExtra.test(tituloOriginal)) return false;
      return true;
    })
    .sort((a, b) => {
      const score = (t) =>
        (/\b(rear|heck|back|arriere|arrière)\b/i.test(t) ? -35 : 0) +
        (/\b(front|vorne|gims|iaa|goodwood|geneva|paris)\b/i.test(t) ? 18 : 0);
      return score(b.tituloOriginal) - score(a.tituloOriginal);
    })
    .map(({ info }) => ({
      thumbUrl: info.thumburl || null,
      origUrl: info.url,
      sizeOrig: info.size || 0,
    }));
}

async function baixarFotoReal(cand) {
  const tentativasUrl = [];
  if (cand.thumbUrl) tentativasUrl.push(cand.thumbUrl);
  if (cand.origUrl && cand.sizeOrig < 24000000) tentativasUrl.push(cand.origUrl);

  for (const url of tentativasUrl) {
    try {
      const resp = await fetch(url, { headers: HEADERS });
      if (resp.status === 429 || resp.status === 503) {
        await esperar(900);
        continue;
      }
      if (!resp.ok) continue;
      const buf = Buffer.from(await resp.arrayBuffer());
      const ehJpg = buf.length > 18000 && buf[0] === 0xff && buf[1] === 0xd8;
      const ehPng = buf.length > 18000 && buf[0] === 0x89 && buf[1] === 0x50;
      if (ehJpg || ehPng) {
        return { buffer: buf, ext: ehPng ? '.png' : '.jpg' };
      }
    } catch {
      await esperar(400);
    }
  }
  return null;
}

async function completarFotosReais() {
  console.log('\n[3/4] Verificando e completando fotografias reais dos 7 veiculos...');
  const hashesUsados = new Set();
  const urlsUsadas = new Set();

  for (const carro of CATALOGO_FOTOS) {
    const pasta = path.join(PASTA_MEDIA, carro.slug);
    await mkdir(pasta, { recursive: true });

    const ultimoSlot = carro.slots[carro.slots.length - 1];
    const jaCompleto = await slotExiste(pasta, ultimoSlot);
    if (jaCompleto) {
      console.log(`  - ${carro.nome.padEnd(26)}: OK (fotos reais ja instaladas)`);
      continue;
    }

    const candidatos = [];
    for (const termo of carro.buscas) {
      const achados = await buscarFotosWikimedia(termo, carro.regexExtra);
      for (const item of achados) {
        if (!urlsUsadas.has(item.origUrl) && !candidatos.some((c) => c.origUrl === item.origUrl)) {
          candidatos.push(item);
        }
      }
      if (candidatos.length >= 16) break;
      await esperar(250);
    }

    let gravadas = 0;
    for (const cand of candidatos) {
      if (gravadas >= carro.slots.length) break;
      const baixada = await baixarFotoReal(cand);
      if (!baixada) continue;

      const hash = crypto.createHash('sha256').update(baixada.buffer).digest('hex');
      if (hashesUsados.has(hash)) continue;

      const slot = carro.slots[gravadas];
      const existentes = await readdir(pasta).catch(() => []);
      for (const n of existentes) {
        if (['.jpg', '.jpeg', '.png', '.webp'].some((e) => n.toLowerCase() === `${slot}${e}`)) {
          await unlink(path.join(pasta, n)).catch(() => {});
        }
      }

      await writeFile(path.join(pasta, `${slot}${baixada.ext}`), baixada.buffer);
      hashesUsados.add(hash);
      urlsUsadas.add(cand.origUrl);
      gravadas += 1;
      await esperar(250);
    }

    console.log(
      `  - ${carro.nome.padEnd(26)}: ${gravadas}/${carro.slots.length} novas fotos reais instaladas!`
    );
  }
}

// =========================================================
// 4. INSTALA OS 7 SONS REAIS LONGOS E DISTINTOS (V8 / V10 / V12)
// =========================================================
const REGEX_VOZ_DICIONARIO =
  /^file:(ll-q\d+|(en|de|fr|it|es|nl|pt|ru|pl|cs|sv|ja|zh|ar|ko|uk|ca)[-_\s])/i;

const REGEX_BANIDAS_AUDIO =
  /\b(lingua\s*libre|pronunciation|aussprache|prononciation|uttal|spoken|gesprochen|human\s*voice|speech|interview|podcast|lecture|wiktionary|musical|song|symphony|piano|organ|guitar|anthem|aircraft|airplane|aeroplane|aviation|luftwaffe|spitfire|messerschmitt|helicopter|locomotive|railway|railroad|tractor|traktor|lanz|submarine|motorcycle|motorbike|harley|ducati|scooter|vespa|chainsaw|lawnmower|siren|klaxon|alarm|blinker|wiper)\b/i;

const REGEX_AUTOMOTIVO =
  /\b(engine|engines|exhaust|auspuff|motor|automobile|automobiles|car|cars|supercar|goodwood|nurburgring|nürburgring|mans|race|racing|motorsport|porsche|ferrari|lamborghini|mercedes|amg|bmw|audi|lexus|corvette|mustang|maserati|aston|pagani|mclaren|jaguar|formula|v8|v10|v12|gt3|sls)\b/i;

const RESERVA_FAMILIA = {
  V8: [
    'Mercedes AMG Goodwood',
    'Corvette V8 Goodwood',
    'Maserati V8 sound',
    'Mustang V8 Goodwood',
    'Ferrari 458 Goodwood',
    'McLaren Goodwood',
    'V8 exhaust sound',
  ],
  V10: [
    'Porsche Carrera GT Goodwood',
    'Lexus LFA Goodwood',
    'Lamborghini Gallardo sound',
    'Lamborghini Huracan Goodwood',
    'Audi R8 V10',
    'Formula 1 V10',
    'V10 engine sound',
    'Goodwood supercar',
  ],
  V12: [
    'Ferrari V12 Goodwood',
    'Lamborghini Aventador sound',
    'Ferrari 599XX',
    'Ferrari F12 Goodwood',
    'Aston Martin V12 Goodwood',
    'Pagani Zonda Goodwood',
    'Matra V12',
    'Jaguar V12',
  ],
};

const FROTA_SONS = [
  {
    slug: 'bmw-x6',
    nome: 'BMW X6',
    familia: 'V8',
    buscas: ['BMW M8 Goodwood', 'BMW V8 sound', 'BMW Z4 GT3', 'BMW M3 V8'],
  },
  {
    slug: 'audi-rs-7',
    nome: 'Audi RS 7',
    familia: 'V8',
    buscas: ['Audi RS Goodwood', 'Audi V8 exhaust', 'Audi R8 sound', 'Audi race car'],
  },
  {
    slug: 'mercedes-amg-sl-63',
    nome: 'Mercedes-AMG SL 63',
    familia: 'V8',
    buscas: ['Mercedes AMG V8', 'SLS AMG Goodwood', 'Mercedes C63 AMG', 'Mercedes AMG GT'],
  },
  {
    slug: 'porsche-911-gt3',
    nome: 'Porsche 911 GT3 RS',
    familia: 'V10',
    buscas: ['Porsche Carrera GT', 'Williams V10', 'Formula 1 V10', 'Porsche GT3 Goodwood'],
  },
  {
    slug: 'toyota-gr-supra',
    nome: 'Toyota GR Supra',
    familia: 'V10',
    buscas: ['Lexus LFA', 'Audi R8 V10', 'Lamborghini Gallardo', 'Toyota Goodwood'],
  },
  {
    slug: 'lamborghini-aventador-svj',
    nome: 'Lamborghini Aventador SVJ',
    familia: 'V12',
    buscas: ['Lamborghini Aventador', 'Lamborghini Murcielago', 'Lamborghini V12', 'Pagani Zonda'],
  },
  {
    slug: 'ferrari-812-gts',
    nome: 'Ferrari 812 GTS',
    familia: 'V12',
    buscas: ['Ferrari V12', 'Ferrari F12', 'Ferrari FXX', 'Ferrari 599', 'LaFerrari'],
  },
];

function extrairExtAudio(titulo = '') {
  const lower = titulo.toLowerCase().trim();
  for (const ext of ['.ogg', '.oga', '.mp3', '.wav']) {
    if (lower.endsWith(ext)) return ext === '.oga' ? '.ogg' : ext;
  }
  return null;
}

function validarBytesAudio(buf) {
  if (!buf || buf.length < 80000) return false;
  const sig = buf.toString('utf8', 0, 4);
  if (sig === 'OggS' || sig === 'RIFF') return true;
  if (buf.toString('utf8', 0, 3) === 'ID3') return true;
  if (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0) return true;
  return false;
}

async function buscarAudiosLongos(termo, familia) {
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrnamespace: '6',
    gsrlimit: '30',
    gsrsearch: `${termo} filetype:audio`,
    prop: 'imageinfo',
    iiprop: 'url|mime|size|extmetadata',
    format: 'json',
  });

  const resp = await fetch(
    `https://commons.wikimedia.org/w/api.php?${params.toString()}`,
    { headers: HEADERS }
  );
  if (!resp.ok) return [];
  const dados = await resp.json();
  const paginas = dados?.query?.pages ? Object.values(dados.query.pages) : [];

  return paginas
    .map((p) => {
      const info = p.imageinfo?.[0];
      const tituloOriginal = p.title || '';
      const ext = extrairExtAudio(tituloOriginal);
      const cats = info?.extmetadata?.Categories?.value || '';
      const desc = info?.extmetadata?.ImageDescription?.value || '';
      const texto = `${tituloOriginal} ${cats} ${desc}`.replace(/<[^>]+>/g, ' ');
      return { tituloOriginal, ext, info, texto };
    })
    .filter(({ tituloOriginal, ext, info, texto }) => {
      if (!info || !ext || !info.url) return false;
      if (REGEX_VOZ_DICIONARIO.test(tituloOriginal)) return false;
      if (info.size < 90000 || info.size > 15000000) return false;
      if (REGEX_BANIDAS_AUDIO.test(texto)) return false;
      if (!REGEX_AUTOMOTIVO.test(texto)) return false;
      return true;
    })
    .sort((a, b) => {
      const pontuar = (item) => {
        let s = 0;
        if (item.texto.toLowerCase().includes(familia.toLowerCase())) s += 35;
        if (/goodwood|accelerat|exhaust|rev|flyby|pass|race/i.test(item.texto)) s += 25;
        if (item.info.size >= 220000 && item.info.size <= 6500000) s += 30;
        return s;
      };
      return pontuar(b) - pontuar(a);
    })
    .map(({ tituloOriginal, ext, info }) => ({
      titulo: tituloOriginal.replace(/^File:/i, ''),
      url: info.url,
      ext,
      size: info.size,
    }));
}

async function instalarSonsMotores() {
  console.log('\n[4/4] Instalando os 7 sons longos e exclusivos (V8 / V10 / V12)...');
  const urlsUsadas = new Set();
  const hashesUsados = new Set();

  for (const item of FROTA_SONS) {
    const pasta = path.join(PASTA_MEDIA, item.slug);
    await mkdir(pasta, { recursive: true });

    const fila = [...item.buscas, ...(RESERVA_FAMILIA[item.familia] || [])];
    let ok = false;

    for (const termo of fila) {
      const cands = await buscarAudiosLongos(termo, item.familia);
      for (const cand of cands.slice(0, 5)) {
        if (urlsUsadas.has(cand.url)) continue;
        try {
          const resp = await fetch(cand.url, { headers: HEADERS });
          if (!resp.ok) continue;
          const buf = Buffer.from(await resp.arrayBuffer());
          if (!validarBytesAudio(buf)) continue;

          const hash = crypto.createHash('sha256').update(buf).digest('hex');
          if (hashesUsados.has(hash)) continue;

          const existentes = await readdir(pasta).catch(() => []);
          for (const n of existentes) {
            if (['.mp3', '.wav', '.ogg', '.oga', '.m4a'].some((e) => n.toLowerCase() === `engine${e}`)) {
              await unlink(path.join(pasta, n)).catch(() => {});
            }
          }

          const nomeArq = `engine${cand.ext}`;
          await writeFile(path.join(pasta, nomeArq), buf);
          urlsUsadas.add(cand.url);
          hashesUsados.add(hash);
          ok = true;

          console.log(
            `  - [${item.familia.padEnd(3)}] ${item.nome.padEnd(26)} -> ${nomeArq} (${Math.round(buf.length / 1024)} KB) | "${cand.titulo}"`
          );
          break;
        } catch {}
      }
      if (ok) break;
      await esperar(240);
    }
  }
}

async function main() {
  await corrigirCodigoFonte();
  await atualizarMotorAudio();
  await completarFotosReais();
  await instalarSonsMotores();
}

main();

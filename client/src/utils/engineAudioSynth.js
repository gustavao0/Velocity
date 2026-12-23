const QTD_BARRAS_ESPECTRO = 28;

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
                if (!r.ok) throw new Error(`HTTP ${r.status}`);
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

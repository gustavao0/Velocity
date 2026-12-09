const QTD_BARRAS_ESPECTRO = 28;

/**
 * Analisa as amostras PCM da gravação real do motor para pular qualquer
 * silêncio inicial (0.5s – 3s) e encontrar a janela de maior energia acústica.
 */
function detectarJanelaAtivaMotor(audioBuffer) {
  const duracao = audioBuffer.duration || 0;
  if (duracao <= 1.6) {
    return { inicio: 0, fim: duracao };
  }

  const dados = audioBuffer.getChannelData(0);
  const taxa = audioBuffer.sampleRate;
  const tamBloco = Math.max(256, Math.floor(taxa * 0.04));
  const totalBlocos = Math.floor(dados.length / tamBloco);

  if (totalBlocos < 6) {
    return { inicio: 0, fim: duracao };
  }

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

  if (picoRms < 0.002) {
    return { inicio: 0, fim: duracao };
  }

  const limiarEntrada = picoRms * 0.2;
  const limiarSaida = picoRms * 0.14;

  let blocoInicio = 0;
  for (let b = 0; b < totalBlocos; b += 1) {
    if (rmsBlocos[b] >= limiarEntrada) {
      blocoInicio = Math.max(0, b - 1);
      break;
    }
  }

  let blocoFim = totalBlocos - 1;
  for (let b = totalBlocos - 1; b > blocoInicio; b -= 1) {
    if (rmsBlocos[b] >= limiarSaida) {
      blocoFim = Math.min(totalBlocos - 1, b + 1);
      break;
    }
  }

  let inicioSeg = (blocoInicio * tamBloco) / taxa;
  let fimSeg = Math.min(duracao, ((blocoFim + 1) * tamBloco) / taxa);

  if (fimSeg - inicioSeg < 1.4) {
    inicioSeg = 0;
    fimSeg = duracao;
  }

  return { inicio: inicioSeg, fim: fimSeg };
}

/**
 * Motor Acústico Real Velocity (Zero sintetizador artificial).
 * Decodifica antecipadamente a gravação real do veículo para disparo instantâneo,
 * corta silêncios iniciais e entrega espectro real de 28 frequências + energia física.
 */
export function criarSintetizadorMotor(veiculo) {
  const redline =
    veiculo?.soundProfile?.redlineRpm || veiculo?.telemetry?.maxRpm || 7000;
  const idleRpm = redline > 8000 ? 1050 : redline < 5000 ? 780 : 900;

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

  // Fallback HTML5 Audio caso algum codec externo não decodifique via Web Audio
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
    analyser.smoothingTimeConstant = 0.76;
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
        const copiaBytes = bytes.slice(0);
        const decoded = await ctx.decodeAudioData(copiaBytes);
        if (destruido) return null;

        bufferDecodificado = decoded;
        janelaLoop = detectarJanelaAtivaMotor(decoded);
        return decoded;
      } catch {
        bufferDecodificado = null;
        return null;
      }
    })();

    return promessaDecodificacao;
  }

  if (urlAudio) {
    preCarregarBuffer(urlAudio);
  }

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
        gainNode.gain.exponentialRampToValueAtTime(0.0001, agora + 0.24);
        setTimeout(() => {
          try {
            noAntigo.stop();
            noAntigo.disconnect();
          } catch {
            // Já encerrado
          }
        }, 260);
      }
    } catch {
      // Ignora caso já tenha parado
    }
  }

  function dispararSourceDecodificado() {
    if (!bufferDecodificado || !audioCtx || !gainNode || !segurando) return;
    pararSourceAtual(true);

    const src = audioCtx.createBufferSource();
    src.buffer = bufferDecodificado;
    src.loop = true;
    src.loopStart = janelaLoop.inicio;
    src.loopEnd = janelaLoop.fim || bufferDecodificado.duration;
    src.playbackRate.value = 0.96;
    src.connect(gainNode);

    const agora = audioCtx.currentTime;
    gainNode.gain.cancelScheduledValues(agora);
    gainNode.gain.setValueAtTime(0.001, agora);
    gainNode.gain.linearRampToValueAtTime(0.96, agora + 0.065);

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

    const energia = Math.min(1, soma / (QTD_BARRAS_ESPECTRO * 155));
    return { barras, energia };
  }

  function iniciarLoop(aoAtualizarRpm) {
    if (animFrame) cancelAnimationFrame(animFrame);

    function step() {
      if (destruido) return;

      const { barras, energia } = lerEspectroReal();
      const energiaEfetiva =
        segurando && audioFallbackEl && !bufferDecodificado ? 0.62 : energia;

      if (segurando && urlAudio) {
        if (audioFallbackEl && !bufferDecodificado) {
          volumeFallback = Math.min(1, volumeFallback + 0.1);
          audioFallbackEl.volume = volumeFallback;
        }

        const alvoRpm =
          idleRpm +
          (redline - idleRpm) *
            Math.max(0.76, Math.min(0.995, 0.52 + energiaEfetiva * 0.55));
        rpmAtual += (alvoRpm - rpmAtual) * 0.075 + 32;
        rpmAtual = Math.min(redline, rpmAtual);

        // Variação sutil de ±4% acompanhando a subida de giro sem alterar o timbre real
        if (sourceNode && audioCtx) {
          const progressoGiro = (rpmAtual - idleRpm) / Math.max(1, redline - idleRpm);
          sourceNode.playbackRate.value = 0.96 + progressoGiro * 0.08;
        }
      } else {
        if (audioFallbackEl) {
          volumeFallback = Math.max(0, volumeFallback - 0.09);
          audioFallbackEl.volume = volumeFallback;
          if (volumeFallback <= 0.01 && !audioFallbackEl.paused) {
            audioFallbackEl.pause();
          }
        }

        const queda = (rpmAtual - idleRpm) * 0.1 + 26;
        rpmAtual = Math.max(idleRpm, rpmAtual - queda);
      }

      const ativoAgora = segurando && Boolean(urlAudio);
      if (aoAtualizarRpm) {
        aoAtualizarRpm(
          Math.round(rpmAtual),
          ativoAgora,
          barras,
          ativoAgora ? Math.max(0.28, energiaEfetiva) : 0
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
      if (urlBlobTemporario) {
        URL.revokeObjectURL(urlBlobTemporario);
      }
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
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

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
      if (sourceNode && audioCtx) {
        try {
          sourceNode.playbackRate.setTargetAtTime(0.91, audioCtx.currentTime, 0.08);
        } catch {
          // Ignora
        }
      }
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
/**
 * Gerencia o som interativo do módulo "Mantenha pressionado para ouvir o motor".
 * Se houver um arquivo real em /public/media/<slug>/engine.mp3, reproduz o arquivo.
 * Caso contrário, sintetiza via Web Audio API os harmônicos específicos de cada motor
 * (Boxer 6, V12, V8 cross-plane, 6 em linha ou 4 cil. Turbodiesel) em tempo real.
 */
export function detectarPerfilAcustico(veiculo) {
  const texto = `${veiculo?.engine || ''} ${veiculo?.soundProfile?.architecture || ''}`.toLowerCase();

  if (texto.includes('v12')) return 'v12';
  if (texto.includes('boxer')) return 'boxer6';
  if (texto.includes('v8')) return 'v8';
  if (texto.includes('diesel')) return 'diesel4';
  return 'inline6';
}

export function criarSintetizadorMotor(veiculo) {
  const redline = veiculo?.soundProfile?.redlineRpm || veiculo?.telemetry?.maxRpm || 7000;
  const idleRpm = redline > 8000 ? 1050 : redline < 5000 ? 780 : 900;
  const perfil = detectarPerfilAcustico(veiculo);
  const urlAudioReal = veiculo?.assets?.engineAudio || null;

  let ctx = null;
  let ganhoMestre = null;
  let oscPrincipal = null;
  let oscSub = null;
  let oscHarmonico = null;
  let filtro = null;
  let audioElemento = null;
  let acelerando = false;
  let rpmAtual = idleRpm;
  let animFrame = null;

  function calcularFrequenciaBase(rpm) {
    const rotacoesPorSegundo = rpm / 60;
    switch (perfil) {
      case 'v12':
        return rotacoesPorSegundo * 6;
      case 'v8':
        return rotacoesPorSegundo * 4;
      case 'diesel4':
        return rotacoesPorSegundo * 2;
      case 'boxer6':
      case 'inline6':
      default:
        return rotacoesPorSegundo * 3;
    }
  }

  function inicializarWebAudio() {
    if (ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    ctx = new AudioCtx();
    ganhoMestre = ctx.createGain();
    ganhoMestre.gain.value = 0.0001;

    filtro = ctx.createBiquadFilter();
    filtro.type = 'bandpass';
    filtro.frequency.value = 220;
    filtro.Q.value = perfil === 'v12' ? 2.4 : perfil === 'boxer6' ? 1.9 : 1.3;

    oscPrincipal = ctx.createOscillator();
    oscSub = ctx.createOscillator();
    oscHarmonico = ctx.createOscillator();

    oscPrincipal.type = 'sawtooth';
    oscSub.type = perfil === 'v8' || perfil === 'diesel4' ? 'square' : 'triangle';
    oscHarmonico.type = perfil === 'v12' ? 'sawtooth' : 'triangle';

    const ganhoSub = ctx.createGain();
    const ganhoHarm = ctx.createGain();
    ganhoSub.gain.value = perfil === 'v8' ? 0.55 : perfil === 'diesel4' ? 0.65 : 0.32;
    ganhoHarm.gain.value = perfil === 'v12' ? 0.42 : 0.25;

    oscPrincipal.connect(filtro);
    oscSub.connect(ganhoSub);
    ganhoSub.connect(filtro);
    oscHarmonico.connect(ganhoHarm);
    ganhoHarm.connect(filtro);

    filtro.connect(ganhoMestre);
    ganhoMestre.connect(ctx.destination);

    oscPrincipal.start();
    oscSub.start();
    oscHarmonico.start();
  }

  function atualizarParametrosAudio(rpm) {
    if (!ctx || !oscPrincipal || !filtro || !ganhoMestre) return;

    const freq = calcularFrequenciaBase(rpm);
    const progresso = (rpm - idleRpm) / Math.max(1, redline - idleRpm);
    const agora = ctx.currentTime;

    oscPrincipal.frequency.setTargetAtTime(freq, agora, 0.03);
    oscSub.frequency.setTargetAtTime(
      perfil === 'v8' ? freq * 0.52 : freq * 0.5,
      agora,
      0.03
    );
    oscHarmonico.frequency.setTargetAtTime(
      perfil === 'boxer6' ? freq * 1.51 : freq * 2,
      agora,
      0.03
    );

    const corte = 160 + progresso * (perfil === 'v12' ? 2400 : perfil === 'diesel4' ? 780 : 1650);
    filtro.frequency.setTargetAtTime(corte, agora, 0.04);

    const volumeAlvo = acelerando ? 0.08 + progresso * 0.11 : 0.0;
    ganhoMestre.gain.setTargetAtTime(volumeAlvo, agora, acelerando ? 0.05 : 0.14);
  }

  function iniciarLoop(aoAtualizarRpm) {
    if (animFrame) cancelAnimationFrame(animFrame);

    function step() {
      if (acelerando) {
        const subida = (redline - rpmAtual) * 0.048 + 38;
        rpmAtual = Math.min(redline, rpmAtual + subida);
        // Leve oscilação do limitador de giro no corte (redline)
        if (rpmAtual >= redline - 35) {
          rpmAtual = redline - Math.random() * 130;
        }
      } else {
        const queda = (rpmAtual - idleRpm) * 0.085 + 24;
        rpmAtual = Math.max(idleRpm, rpmAtual - queda);
      }

      atualizarParametrosAudio(rpmAtual);
      if (aoAtualizarRpm) {
        aoAtualizarRpm(Math.round(rpmAtual), acelerando);
      }

      if (acelerando || rpmAtual > idleRpm + 8) {
        animFrame = requestAnimationFrame(step);
      } else {
        rpmAtual = idleRpm;
        if (aoAtualizarRpm) aoAtualizarRpm(idleRpm, false);
      }
    }

    animFrame = requestAnimationFrame(step);
  }

  return {
    idleRpm,
    redline,
    iniciar(aoAtualizarRpm) {
      acelerando = true;

      if (urlAudioReal) {
        if (!audioElemento) {
          audioElemento = new Audio(urlAudioReal);
          audioElemento.loop = true;
        }
        audioElemento.currentTime = 0;
        audioElemento.play().catch(() => {});
      } else {
        inicializarWebAudio();
        if (ctx && ctx.state === 'suspended') {
          ctx.resume();
        }
      }

      iniciarLoop(aoAtualizarRpm);
    },

    parar(aoAtualizarRpm) {
      acelerando = false;
      if (audioElemento) {
        audioElemento.pause();
      }
      iniciarLoop(aoAtualizarRpm);
    },

    destruir() {
      acelerando = false;
      if (animFrame) cancelAnimationFrame(animFrame);
      if (audioElemento) {
        audioElemento.pause();
        audioElemento = null;
      }
      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
      }
    },
  };
}
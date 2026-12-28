/**
 * EQUINOX — Efectos de sonido medievales y cósmicos sintetizados con Web Audio API.
 * Mezcla timbres de laúd/arpa, tambores, acero y cuernos con armónicos celestiales.
 */

let contextoAudio: AudioContext | null = null;

export function obtenerContexto(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!contextoAudio) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    contextoAudio = new AudioCtx();
  }
  if (contextoAudio.state === 'suspended') {
    contextoAudio.resume().catch(() => {});
  }
  return contextoAudio;
}

let salidaMaestra: GainNode | null = null;

/** Salida común: compresor y una reverberación de sala grande para dar cuerpo. */
export function obtenerSalida(): AudioNode | null {
  const ctx = obtenerContexto();
  if (!ctx) return null;
  if (!salidaMaestra) {
    salidaMaestra = ctx.createGain();
    const compresor = ctx.createDynamicsCompressor();
    compresor.connect(ctx.destination);
    salidaMaestra.connect(compresor);

    const reverb = ctx.createConvolver();
    const largo = Math.floor(ctx.sampleRate * 2.2);
    const impulso = ctx.createBuffer(2, largo, ctx.sampleRate);
    for (let canal = 0; canal < 2; canal++) {
      const datos = impulso.getChannelData(canal);
      for (let i = 0; i < largo; i++) {
        datos[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / largo, 3);
      }
    }
    reverb.buffer = impulso;
    const mezcla = ctx.createGain();
    mezcla.gain.value = 0.22;
    salidaMaestra.connect(reverb);
    reverb.connect(mezcla);
    mezcla.connect(compresor);
  }
  return salidaMaestra;
}

/** Pulso con envolvente suave (arpa/laúd/campana cósmica). */
function tono(
  frecuencia: number,
  duracion: number,
  tipo: OscillatorType = 'sine',
  volumen = 0.05,
  retraso = 0,
  frecuenciaFinal?: number,
  filtroHz?: number
): void {
  const ctx = obtenerContexto();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const inicio = ctx.currentTime + retraso;

  osc.type = tipo;
  osc.frequency.setValueAtTime(frecuencia, inicio);
  if (frecuenciaFinal !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, frecuenciaFinal), inicio + duracion);
  }

  gain.gain.setValueAtTime(0.0001, inicio);
  gain.gain.exponentialRampToValueAtTime(volumen, inicio + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.0001, inicio + duracion);

  if (filtroHz) {
    const filtro = ctx.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.frequency.setValueAtTime(filtroHz, inicio);
    osc.connect(filtro);
    filtro.connect(gain);
  } else {
    osc.connect(gain);
  }

  gain.connect(obtenerSalida() ?? ctx.destination);
  osc.start(inicio);
  osc.stop(inicio + duracion + 0.04);
}

/** Ruido corto filtrado (golpe de espada, brasa cósmica o pergamino). */
function ruido(
  duracion: number,
  frecuencia: number,
  q = 2,
  volumen = 0.035,
  retraso = 0,
  tipoFiltro: BiquadFilterType = 'bandpass'
): void {
  const ctx = obtenerContexto();
  if (!ctx) return;

  const bufferSize = Math.floor(ctx.sampleRate * duracion);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }

  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filtro = ctx.createBiquadFilter();
  filtro.type = tipoFiltro;
  filtro.frequency.setValueAtTime(frecuencia, ctx.currentTime + retraso);
  filtro.Q.setValueAtTime(q, ctx.currentTime + retraso);

  const gain = ctx.createGain();
  const inicio = ctx.currentTime + retraso;
  gain.gain.setValueAtTime(0.0001, inicio);
  gain.gain.exponentialRampToValueAtTime(volumen, inicio + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, inicio + duracion);

  src.connect(filtro);
  filtro.connect(gain);
  gain.connect(obtenerSalida() ?? ctx.destination);
  src.start(inicio);
  src.stop(inicio + duracion + 0.02);
}

export type SonidoJuego =
  | 'seleccionar'
  | 'invocar'
  | 'ataque'
  | 'dano'
  | 'escudo'
  | 'curar'
  | 'talisman'
  | 'fase'
  | 'sacrificio'
  | 'victoria'
  | 'derrota';

export function reproducirSonido(sonido: SonidoJuego, habilitado: boolean): void {
  if (!habilitado) return;
  try {
    switch (sonido) {
      case 'seleccionar':
        // Toque suave de cristal sobre madera
        tono(622, 0.08, 'sine', 0.025);
        tono(932, 0.09, 'triangle', 0.014, 0.02);
        break;

      case 'invocar':
        // Portal cósmico: ascenso estelar, campanas de cristal y eco profundo
        tono(110, 0.9, 'sine', 0.07, 0, 440);
        tono(164.81, 0.9, 'triangle', 0.04, 0, 659.25, 1800);
        ruido(0.7, 5200, 6, 0.03, 0.05, 'bandpass');
        [1318.5, 1760, 2093, 2637, 3136].forEach((f, k) =>
          tono(f, 0.7, 'sine', 0.018, 0.12 + k * 0.07, f * 1.01)
        );
        tono(55, 0.8, 'sine', 0.1, 0.3, 40);
        break;

      case 'ataque':
        // Tambor grave + choque metálico de acero y energía estelar
        ruido(0.22, 900, 0.7, 0.07, 0, 'bandpass');
        tono(70, 0.45, 'sine', 0.18, 0.05, 32);
        tono(115, 0.22, 'triangle', 0.1, 0.04, 48);
        ruido(0.14, 2400, 3.2, 0.045, 0.01, 'bandpass');
        tono(740, 0.18, 'sawtooth', 0.022, 0.015, 390, 2100);
        tono(1480, 0.2, 'sine', 0.015, 0.03, 980);
        break;

      case 'dano':
        tono(90, 0.35, 'sine', 0.16, 0, 34);
        tono(130, 0.18, 'triangle', 0.08, 0, 56);
        ruido(0.1, 680, 1.5, 0.032);
        break;

      case 'escudo':
        // Campana de bronce medieval + armónico cristalino lunar
        tono(392, 0.34, 'triangle', 0.042, 0, undefined, 1400);
        tono(587.33, 0.38, 'sine', 0.036, 0.03);
        tono(1174.66, 0.42, 'sine', 0.02, 0.06);
        break;

      case 'curar':
        // Arpegio ascendente de arpa celestial
        tono(392, 0.24, 'sine', 0.038, 0);
        tono(493.88, 0.26, 'sine', 0.036, 0.06);
        tono(587.33, 0.28, 'sine', 0.036, 0.12);
        tono(783.99, 0.4, 'triangle', 0.03, 0.18, undefined, 2200);
        tono(1174.66, 0.44, 'sine', 0.018, 0.22);
        break;

      case 'talisman':
        // Gong cósmico resonante + quinta ancestral
        tono(196, 0.56, 'triangle', 0.055, 0, 192, 950);
        tono(293.66, 0.52, 'sine', 0.038, 0.04);
        tono(587.33, 0.62, 'sine', 0.028, 0.08);
        tono(880, 0.55, 'sine', 0.016, 0.14);
        ruido(0.28, 3200, 4, 0.015, 0.04, 'highpass');
        break;

      case 'fase':
        // Cuerno medieval en quinta + aura cósmica expansiva
        tono(146.83, 0.68, 'sawtooth', 0.032, 0, 148, 620);
        tono(220, 0.72, 'triangle', 0.045, 0.08, undefined, 1100);
        tono(440, 0.78, 'sine', 0.03, 0.16);
        tono(659.25, 0.8, 'sine', 0.018, 0.24);
        break;

      case 'sacrificio':
        // Campana fúnebre descendente + destello de arena/brasa
        tono(293.66, 0.34, 'triangle', 0.045, 0, 220, 1000);
        tono(146.83, 0.46, 'sine', 0.048, 0.06, 110);
        ruido(0.26, 980, 1.4, 0.026, 0.04, 'bandpass');
        tono(880, 0.28, 'sine', 0.015, 0.12, 659.25);
        break;

      case 'victoria':
        // Fanfarria medieval-cósmica luminosa
        tono(293.66, 0.24, 'triangle', 0.048, 0, undefined, 1600);
        tono(369.99, 0.24, 'triangle', 0.046, 0.11, undefined, 1800);
        tono(440, 0.26, 'triangle', 0.046, 0.22, undefined, 2000);
        tono(587.33, 0.6, 'sine', 0.052, 0.33);
        tono(880, 0.68, 'sine', 0.028, 0.38);
        break;

      case 'derrota':
        // Cadencia solemne de laúd y cuerno grave
        tono(293.66, 0.3, 'triangle', 0.045, 0, undefined, 900);
        tono(261.63, 0.34, 'triangle', 0.042, 0.15, undefined, 800);
        tono(220, 0.42, 'sine', 0.044, 0.3);
        tono(146.83, 0.6, 'sine', 0.04, 0.44);
        break;
    }
  } catch {
    // Si el navegador bloquea el audio, ignoramos silenciosamente.
  }
}

/** Quejido sintetizado: una voz (diente de sierra) filtrada por los formantes de una «a». */
export function reproducirQuejido(habilitado: boolean, grave = Math.random() < 0.5): void {
  if (!habilitado) return;
  const ctx = obtenerContexto();
  const salida = obtenerSalida();
  if (!ctx || !salida) return;
  const t = ctx.currentTime + 0.08;
  const base = (grave ? 78 : 108) * (0.9 + Math.random() * 0.2);
  const duracion = 0.45 + Math.random() * 0.15;

  const voz = ctx.createOscillator();
  voz.type = 'sawtooth';
  voz.frequency.setValueAtTime(base * 1.25, t);
  voz.frequency.linearRampToValueAtTime(base * 1.4, t + 0.07);
  voz.frequency.exponentialRampToValueAtTime(base * 0.6, t + duracion);

  const envolvente = ctx.createGain();
  envolvente.gain.setValueAtTime(0.0001, t);
  envolvente.gain.exponentialRampToValueAtTime(0.5, t + 0.04);
  envolvente.gain.exponentialRampToValueAtTime(0.0001, t + duracion);
  envolvente.connect(salida);

  [[520, 6, 1], [850, 7, 0.6], [1900, 8, 0.1]].forEach(([frecuencia, q, nivel]) => {
    const formante = ctx.createBiquadFilter();
    formante.type = 'bandpass';
    formante.frequency.value = frecuencia * (grave ? 0.85 : 1);
    formante.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = nivel;
    voz.connect(formante).connect(gain).connect(envolvente);
  });
  voz.start(t);
  voz.stop(t + duracion + 0.05);
}

/** Zumbido eléctrico que acompaña el temblor de toda la pantalla. */
export function reproducirZumbido(habilitado: boolean): void {
  if (!habilitado) return;
  tono(55, 0.55, 'square', 0.07, 0, 50, 700);
  tono(58, 0.55, 'sawtooth', 0.06, 0, 53, 900);
  ruido(0.45, 180, 1, 0.05);
  navigator.vibrate?.([90, 40, 140]);
}

/**
 * EQUINOX — Música de fondo épica generada en tiempo real con Web Audio API.
 * No usa archivos de audio: cuerdas, coro grave, cuernos, arpa y tambores sintetizados.
 */
import { obtenerContexto, obtenerSalida } from './audio';

export type AmbienteMusical = 'titulo' | 'dia' | 'noche' | 'batalla';

// Progresión en re menor (i - VI - III - VII · i - VI - iv - V), en notas MIDI.
const ACORDES = [
  [50, 57, 62, 65], [46, 53, 58, 62], [53, 57, 60, 65], [48, 55, 60, 64],
  [50, 57, 62, 65], [46, 53, 58, 62], [43, 55, 58, 62], [45, 52, 57, 61],
];

// Melodía de cuerno: [pulso dentro del compás, nota, duración en pulsos].
const MELODIA: [number, number, number][][] = [
  [[0, 74, 2], [2, 77, 1], [3, 76, 1]], [[0, 74, 3], [3, 70, 1]],
  [[0, 72, 2], [2, 77, 2]], [[0, 76, 3], [3, 72, 1]],
  [[0, 74, 1], [1, 77, 1], [2, 81, 2]], [[0, 82, 2], [2, 81, 1], [3, 77, 1]],
  [[0, 79, 2], [2, 74, 2]], [[0, 76, 2], [2, 73, 2]],
];

const ESTILOS = {
  titulo: { bpm: 88, tambor: 0.7, cuerno: true, arpa: 0.5 },
  dia: { bpm: 96, tambor: 0.6, cuerno: true, arpa: 0.7 },
  noche: { bpm: 76, tambor: 0.3, cuerno: false, arpa: 1 },
  batalla: { bpm: 124, tambor: 1, cuerno: true, arpa: 0.4 },
};

let ambiente: AmbienteMusical = 'titulo';
let temporizador: number | null = null;
let volumenMusica: GainNode | null = null;
let siguienteTiempo = 0;
let compas = 0;

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

function nota(
  ctx: AudioContext, destino: AudioNode, midi: number, inicio: number, duracion: number,
  tipo: OscillatorType, volumen: number, ataque: number, filtroHz: number, desafinado = 0
): void {
  const osc = ctx.createOscillator();
  const filtro = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc.type = tipo;
  osc.frequency.value = hz(midi);
  osc.detune.value = desafinado;
  filtro.type = 'lowpass';
  filtro.frequency.value = filtroHz;
  gain.gain.setValueAtTime(0.0001, inicio);
  gain.gain.linearRampToValueAtTime(volumen, inicio + ataque);
  gain.gain.setValueAtTime(volumen, inicio + Math.max(ataque, duracion * 0.7));
  gain.gain.exponentialRampToValueAtTime(0.0001, inicio + duracion);
  osc.connect(filtro).connect(gain).connect(destino);
  osc.start(inicio);
  osc.stop(inicio + duracion + 0.05);
}

function tambor(ctx: AudioContext, destino: AudioNode, inicio: number, fuerza: number): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.setValueAtTime(130, inicio);
  osc.frequency.exponentialRampToValueAtTime(42, inicio + 0.28);
  gain.gain.setValueAtTime(0.0001, inicio);
  gain.gain.exponentialRampToValueAtTime(0.28 * fuerza, inicio + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.5);
  osc.connect(gain).connect(destino);
  osc.start(inicio);
  osc.stop(inicio + 0.55);
}

function programarCompas(ctx: AudioContext, destino: AudioNode, t: number): number {
  const estilo = ESTILOS[ambiente];
  const pulso = 60 / estilo.bpm;
  const largo = pulso * 4;
  const i = compas % ACORDES.length;
  const acorde = ACORDES[i];
  const vuelta = Math.floor(compas / ACORDES.length);

  // Cuerdas anchas (dos osciladores desafinados por nota)
  acorde.forEach((m) => {
    nota(ctx, destino, m, t, largo * 1.08, 'sawtooth', 0.016, largo * 0.3, 1100, -8);
    nota(ctx, destino, m, t, largo * 1.08, 'sawtooth', 0.016, largo * 0.3, 1100, 8);
  });
  nota(ctx, destino, acorde[0] - 12, t, largo, 'triangle', 0.11, 0.08, 400);

  // Arpa en corcheas
  [1, 2, 3, 2, 1, 2, 3, 2].forEach((n, k) => {
    nota(ctx, destino, acorde[n] + 12, t + k * pulso * 0.5, pulso * 0.9, 'triangle',
      0.028 * estilo.arpa, 0.008, 2600);
  });

  // Cuerno heroico: en la segunda vuelta de cada dos (o siempre en batalla)
  if (estilo.cuerno && (ambiente === 'batalla' || vuelta % 2 === 1)) {
    MELODIA[i].forEach(([p, m, d]) => {
      nota(ctx, destino, m - 12, t + p * pulso, d * pulso * 0.95, 'sawtooth', 0.05, 0.09, 1500);
      nota(ctx, destino, m, t + p * pulso, d * pulso * 0.95, 'triangle', 0.022, 0.1, 2400, 6);
    });
  }

  // Tambores de guerra
  const golpes = ambiente === 'batalla' ? [0, 0.75, 1, 2, 2.75, 3, 3.5] : [0, 1.5, 2, 3.5];
  golpes.forEach((p) => tambor(ctx, destino, t + p * pulso, estilo.tambor * (p === 0 ? 1 : 0.6)));

  compas += 1;
  return largo;
}

function planificar(): void {
  const ctx = obtenerContexto();
  if (!ctx || !volumenMusica || ctx.state !== 'running') return;
  if (siguienteTiempo < ctx.currentTime) siguienteTiempo = ctx.currentTime + 0.1;
  while (siguienteTiempo < ctx.currentTime + 1.2) {
    siguienteTiempo += programarCompas(ctx, volumenMusica, siguienteTiempo);
  }
}

export function cambiarAmbiente(nuevo: AmbienteMusical): void {
  ambiente = nuevo;
}

export function iniciarMusica(): void {
  const ctx = obtenerContexto();
  const salida = obtenerSalida();
  if (!ctx || !salida || temporizador !== null) return;
  volumenMusica = ctx.createGain();
  volumenMusica.gain.setValueAtTime(0.0001, ctx.currentTime);
  volumenMusica.gain.exponentialRampToValueAtTime(0.55, ctx.currentTime + 2);
  volumenMusica.connect(salida);
  siguienteTiempo = 0;
  temporizador = window.setInterval(planificar, 200);
  planificar();
}

export function detenerMusica(): void {
  if (temporizador !== null) window.clearInterval(temporizador);
  temporizador = null;
  const ctx = obtenerContexto();
  const anterior = volumenMusica;
  volumenMusica = null;
  if (ctx && anterior) {
    anterior.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.1);
    window.setTimeout(() => anterior.disconnect(), 600);
  }
}

import React from 'react';
import { BookOpen, Music } from 'lucide-react';
import { Atmosfera } from './Atmosfera';
import {
  EstadisticasLocales,
  EstiloVisual,
  NombreLider,
  REGLAS,
} from '../game';

interface TitleScreenProps {
  lider: NombreLider;
  estilo: EstiloVisual;
  estadisticas: EstadisticasLocales;
  onCambiarLider: (l: NombreLider) => void;
  onCambiarEstilo: (e: EstiloVisual) => void;
  onIniciar: () => void;
  onAbrirReglas: () => void;
  musicaActiva: boolean;
  onAlternarMusica: () => void;
}

const OPCIONES_LIDER: {
  nombre: NombreLider;
  imagen: string;
  subtitulo: string;
  naturaleza: string;
  premio: string;
}[] = [
  {
    nombre: 'Kopos',
    imagen: '/src/assets/images/kopos_solar_leader_1798400815054.jpg',
    subtitulo: 'Legendario Solar · Hijo de Neevas',
    naturaleza: 'Perro legendario blanco del Sol · Hadas Mia y Lua (+ataque)',
    premio: 'Premio de Equinoccio: 3 cartas de ataque',
  },
  {
    nombre: 'Neevas',
    imagen: '/src/assets/images/neevas_lunar_leader_1798400813852.jpg',
    subtitulo: 'Legendario Lunar · Progenitor de Kopos',
    naturaleza: 'Perro legendario blanco de la Luna · Hadas Midna y Nina (+escudo)',
    premio: 'Premio de Equinoccio: 2 de ataque y 1 de protección',
  },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  lider,
  estilo,
  estadisticas,
  onCambiarLider,
  onCambiarEstilo,
  onIniciar,
  onAbrirReglas,
  musicaActiva,
  onAlternarMusica,
}) => {
  return (
    <div className="relative min-h-screen flex items-center justify-center p-6 overflow-hidden">
      {/* Fondo dividido Solar (Fuego) / Lunar (Hielo) */}
      <div
        className="absolute inset-0 bg-cover bg-center eq-fondo-vivo"
        style={{
          backgroundImage: `url('/src/assets/images/arena_lunar_ice_1798398334381.jpg')`,
        }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-cover bg-center eq-fondo-vivo"
        style={{
          backgroundImage: `url('/src/assets/images/arena_solar_fire_1798398334453.jpg')`,
          clipPath: 'polygon(0 0, 56% 0, 44% 100%, 0 100%)',
        }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-b from-[#090d1f]/68 via-[#0d142c]/62 to-[#090d1f]/82"
        aria-hidden="true"
      />

      <Atmosfera tipo="mixta" />

      <div className="eq-marco-titulo relative z-10 w-full max-w-[920px] rounded-2xl border border-[#e2c680]/30 bg-[#101830]/86 backdrop-blur-md p-6 md:p-10 text-[#f8f5ec]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#e2c680]/20 pb-6">
          <div>
            <p className="text-[12px] tracking-wide text-[#e5b34c] font-medium">
              Juego de cartas astrológico
            </p>
            <h1 className="font-display text-4xl md:text-5xl font-bold tracking-wider mt-1">
              <span className="eq-titulo-oro">EQUINOX</span>
              <span className="ml-3 align-middle rounded-full bg-[#e5b34c] px-2.5 py-0.5 font-sans text-[12px] tracking-wide text-[#1a1204]">
                BETA
              </span>
            </h1>
            <p className="mt-2 text-[15px] text-[#c8cde0] max-w-[54ch] leading-relaxed">
              Domina las cuatro fases entre Día y Noche, protege tu pueblo de{' '}
              {REGLAS.pvPuebloInicial} PV y desata la Batalla Astral entre legendarios en cada Equinoccio.
            </p>
          </div>

          <button
            type="button"
            onClick={onAlternarMusica}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-[#e2c680]/40 text-[13px] font-medium hover:bg-white/10 self-start md:self-auto whitespace-nowrap"
          >
            <Music className="w-4 h-4" />
            {musicaActiva ? 'Música: sí' : 'Música: no'}
          </button>
          <button
            type="button"
            onClick={onAbrirReglas}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-[#e2c680]/40 text-[13px] font-medium text-[#f8f5ec] hover:bg-white/10 transition-colors self-start md:self-auto whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4" />
            Reglamento
          </button>
        </div>

        <div className="mt-6">
          <p className="text-[13px] font-semibold text-[#e2c680] mb-3">
            Elige tu líder
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            {OPCIONES_LIDER.map((op) => {
              const seleccionado = lider === op.nombre;
              return (
                <button
                  key={op.nombre}
                  type="button"
                  onClick={() => onCambiarLider(op.nombre)}
                  className={`flex items-center gap-4 text-left rounded-xl border p-4 transition-colors ${
                    seleccionado
                      ? 'border-[#e5b34c] bg-[#e5b34c]/14'
                      : 'border-[#e2c680]/22 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <div className="w-20 h-20 rounded-xl overflow-hidden border border-[#e2c680]/40 shrink-0">
                    <img
                      src={op.imagen}
                      alt={op.nombre}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-lg font-semibold leading-tight">{op.nombre}</div>
                    <div className="text-[11px] font-semibold text-[#e5b34c] mt-0.5">{op.subtitulo}</div>
                    <p className="text-[12px] text-[#c8cde0] mt-1">{op.naturaleza}</p>
                    <p className="text-[11px] text-[#d9c18a] mt-0.5">{op.premio}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-5 border-t border-[#e2c680]/20">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2 text-[13px] text-[#c8cde0]">
              <span>Estilo visual</span>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-white/10">
                <button
                  type="button"
                  onClick={() => onCambiarEstilo('astrologico')}
                  className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors ${
                    estilo === 'astrologico'
                      ? 'bg-[#e5b34c] text-[#1a1204]'
                      : 'text-[#f8f5ec] hover:bg-white/10'
                  }`}
                >
                  Astrológico
                </button>
                <button
                  type="button"
                  onClick={() => onCambiarEstilo('clasico')}
                  className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors ${
                    estilo === 'clasico'
                      ? 'bg-[#e5b34c] text-[#1a1204]'
                      : 'text-[#f8f5ec] hover:bg-white/10'
                  }`}
                >
                  Clásico
                </button>
              </div>
            </div>

            {estadisticas.partidasJugadas > 0 && (
              <div className="text-[12px] text-[#c8cde0] tabular-nums">
                Historial: {estadisticas.victorias}V · {estadisticas.derrotas}D · {estadisticas.empates}E
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onIniciar}
            className="eq-boton-epico px-7 py-3 rounded-xl bg-[#e5b34c] hover:bg-[#f0c56a] text-[#1a1204] text-[15px] font-bold transition-colors whitespace-nowrap"
          >
            Jugar partida
          </button>
        </div>
      </div>
    </div>
  );
};

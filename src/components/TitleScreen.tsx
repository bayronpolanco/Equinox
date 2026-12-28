import React, { useEffect, useState } from 'react';
import { BookOpen, Layers, Moon, Sun, Swords } from 'lucide-react';
import {
  EstadisticasLocales,
  EstiloVisual,
  IdCarta,
  NATURALEZA_LIDER,
  NombreLider,
  REGLAS,
  expandirRecetaMazo,
  recetaMazoPorDefecto,
} from '../game';
import { DeckBuilderModal } from './DeckBuilderModal';

interface TitleScreenProps {
  lider: NombreLider;
  estilo: EstiloVisual;
  estadisticas: EstadisticasLocales;
  onCambiarLider: (l: NombreLider) => void;
  onCambiarEstilo: (e: EstiloVisual) => void;
  onIniciar: (mazoPersonalizado?: IdCarta[]) => void;
  onAbrirReglas: () => void;
}

const OPCIONES_LIDER: {
  nombre: NombreLider;
  imagen: string;
  subtitulo: string;
  faceta: 'Solar' | 'Lunar';
  detalle: string;
  premio: string;
}[] = [
  {
    nombre: 'Kopos',
    imagen: '/src/assets/images/kopos_solar_leader_1798400815054.jpg',
    subtitulo: 'Legendario Solar · Hijo de Neevas',
    faceta: 'Solar',
    detalle: 'Hadas Mia y Lua (entran + 2 daño)',
    premio: 'Premio de Equinoccio: 3 cartas de ataque',
  },
  {
    nombre: 'Neevas',
    imagen: '/src/assets/images/neevas_lunar_leader_1798400813852.jpg',
    subtitulo: 'Legendario Lunar · Progenitor de Kopos',
    faceta: 'Lunar',
    detalle: 'Hadas Midna y Nina (entran + 2 daño)',
    premio: 'Premio de Equinoccio: 2 de ataque y 1 de protección',
  },
];

const HERO_BACKDROP = '/src/assets/images/equinox_hero_splash_1798474008090.jpg';

export const TitleScreen: React.FC<TitleScreenProps> = ({
  lider,
  estilo,
  estadisticas,
  onCambiarLider,
  onCambiarEstilo,
  onIniciar,
  onAbrirReglas,
}) => {
  const [mazoAbierto, setMazoAbierto] = useState(false);
  const [receta, setReceta] = useState<Record<IdCarta, number>>(() =>
    recetaMazoPorDefecto(NATURALEZA_LIDER[lider])
  );

  useEffect(() => {
    setReceta(recetaMazoPorDefecto(NATURALEZA_LIDER[lider]));
  }, [lider]);

  const mazoExpandido = expandirRecetaMazo(receta);
  const totalCartas = mazoExpandido.length;
  const totalDefensas = (receta.muralla ?? 0) + (receta.torre ?? 0);

  return (
    <div className="relative min-h-screen flex flex-col justify-between overflow-x-hidden bg-[#070b18] text-[#f8f5ec]">
      {/* Arte clave panorámico de Kopos y Neevas sobre el puente astral */}
      <img
        src={HERO_BACKDROP}
        alt=""
        referrerPolicy="no-referrer"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-center scale-[1.02]"
      />
      {/* Scrim equilibrado para que el arte respire arriba y el texto tenga máximo contraste abajo */}
      <div
        className="absolute inset-0 bg-gradient-to-b from-[#060a17]/72 via-[#091024]/38 to-[#060a17]/94"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_50%_42%,rgba(246,201,91,0.1),transparent_70%)] pointer-events-none"
        aria-hidden="true"
      />

      {/* Barra superior discreta */}
      <header className="relative z-10 w-full max-w-[1160px] mx-auto px-5 sm:px-8 pt-5 pb-2 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-[12px] font-semibold tracking-wide text-[#f2dfb0]/90">
          <span>Arena 3D de tres carriles</span>
          <span aria-hidden="true" className="opacity-45">·</span>
          <span>Día y Noche</span>
        </div>

        <button
          type="button"
          onClick={onAbrirReglas}
          className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl border border-[#e5c16c]/45 bg-[#0b1326]/78 hover:bg-[#162344]/90 text-[13px] font-semibold text-[#f8f5ec] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BookOpen className="w-4 h-4 text-[#e5b34c]" />
          Reglamento
        </button>
      </header>

      {/* Bloque central épico: título hero */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-5 pt-6 pb-4">
        <h1
          className="font-display text-5xl sm:text-7xl md:text-[84px] font-bold tracking-[0.14em] leading-none text-[#fff8e6] drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)]"
          style={{ textWrap: 'balance' }}
        >
          EQUINOX
        </h1>
        <p className="mt-4 text-[15px] sm:text-[17px] text-[#e5ebf8] max-w-[54ch] leading-relaxed drop-shadow-[0_2px_14px_rgba(0,0,0,0.85)]">
          Domina cuatro fases entre el Sol y la Luna, protege tu castillo de{' '}
          <span className="font-bold text-[#ffe396] tabular-nums">{REGLAS.pvPuebloInicial} PV</span>{' '}
          y desata la Batalla Astral en cada Equinoccio.
        </p>
      </div>

      {/* Consola inferior anclada con elección de líder y CTA principal */}
      <main className="relative z-10 w-full max-w-[1040px] mx-auto px-4 sm:px-8 pb-7 sm:pb-10">
        <div className="rounded-2xl border border-[#e2c680]/35 bg-[#0b1224]/88 p-5 sm:p-6 shadow-[0_20px_60px_rgba(0,0,0,0.65)]">
          <div className="flex items-center justify-between gap-3 mb-3.5 flex-wrap">
            <span className="font-display text-[13px] font-bold tracking-[0.12em] uppercase text-[#e8cf91]">
              Elige tu legendario
            </span>
            {estadisticas.partidasJugadas > 0 && (
              <span className="text-[12px] font-semibold text-[#cbd5e1] tabular-nums">
                Historial: {estadisticas.victorias}V · {estadisticas.derrotas}D · {estadisticas.empates}E
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-stretch">
            {OPCIONES_LIDER.map((op) => {
              const seleccionado = lider === op.nombre;
              const esSolar = op.faceta === 'Solar';
              return (
                <button
                  key={op.nombre}
                  type="button"
                  onClick={() => onCambiarLider(op.nombre)}
                  className={`group flex items-center gap-4 text-left rounded-xl border p-3.5 transition-all cursor-pointer ${
                    seleccionado
                      ? esSolar
                        ? 'border-[#f5c451] bg-gradient-to-r from-[#4a2b0c]/75 to-[#1a1520]/80 shadow-[0_0_24px_rgba(245,196,81,0.22)]'
                        : 'border-[#7cc4ff] bg-gradient-to-r from-[#123266]/78 to-[#121629]/82 shadow-[0_0_24px_rgba(124,196,255,0.22)]'
                      : 'border-white/15 bg-white/4 hover:bg-white/9 hover:border-[#e2c680]/45'
                  }`}
                >
                  <div
                    className={`w-[78px] h-[78px] sm:w-[86px] sm:h-[86px] rounded-xl overflow-hidden border shrink-0 transition-transform duration-200 group-hover:scale-[1.03] ${
                      seleccionado
                        ? esSolar
                          ? 'border-[#f5c451]'
                          : 'border-[#7cc4ff]'
                        : 'border-white/25'
                    }`}
                  >
                    <img
                      src={op.imagen}
                      alt={op.nombre}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-xl font-bold text-[#fff8e6] leading-tight">
                        {op.nombre}
                      </span>
                      {esSolar ? (
                        <Sun className="w-4 h-4 text-[#f5c451] shrink-0" />
                      ) : (
                        <Moon className="w-4 h-4 text-[#7cc4ff] shrink-0" />
                      )}
                    </div>
                    <div
                      className={`text-[11.5px] font-semibold mt-0.5 ${
                        esSolar ? 'text-[#ffd97d]' : 'text-[#9bd4ff]'
                      }`}
                    >
                      {op.subtitulo}
                    </div>
                    <p className="text-[12px] text-[#dce3f2] mt-1">{op.detalle}</p>
                    <p className="text-[11px] text-[#d9c18a] mt-0.5">{op.premio}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-5 pt-4 border-t border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-[12.5px] text-[#cbd5e1]">
              <span className="whitespace-nowrap">Estilo visual</span>
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-black/40 border border-white/12">
                <button
                  type="button"
                  onClick={() => onCambiarEstilo('astrologico')}
                  className={`px-3 py-1.5 min-h-[34px] rounded-lg text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    estilo === 'astrologico'
                      ? 'bg-[#e5b34c] text-[#171209]'
                      : 'text-[#e2e8f0] hover:bg-white/10'
                  }`}
                >
                  Astrológico
                </button>
                <button
                  type="button"
                  onClick={() => onCambiarEstilo('clasico')}
                  className={`px-3 py-1.5 min-h-[34px] rounded-lg text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    estilo === 'clasico'
                      ? 'bg-[#e5b34c] text-[#171209]'
                      : 'text-[#e2e8f0] hover:bg-white/10'
                  }`}
                >
                  Clásico
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setMazoAbierto(true)}
                className="inline-flex items-center gap-2 px-4 py-3 min-h-[46px] rounded-xl border border-[#e2c680]/45 bg-white/6 hover:bg-white/14 text-[#f8f5ec] text-[13.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer tabular-nums"
              >
                <Layers className="w-4 h-4 text-[#e5b34c]" />
                Armar mazo · {totalCartas}/{REGLAS.tamanoMazo} · {totalDefensas} Def
              </button>
              <button
                type="button"
                onClick={() =>
                  onIniciar(totalCartas === REGLAS.tamanoMazo ? mazoExpandido : undefined)
                }
                className="inline-flex items-center justify-center gap-2 px-8 py-3 min-h-[46px] rounded-xl bg-gradient-to-b from-[#f4c961] to-[#d99d2b] hover:from-[#ffd675] hover:to-[#e5aa36] text-[#1a1103] text-[15px] font-extrabold shadow-[0_8px_24px_rgba(229,179,76,0.35)] transition-all whitespace-nowrap cursor-pointer"
              >
                <Swords className="w-4 h-4" />
                Jugar partida
              </button>
            </div>
          </div>
        </div>
      </main>

      <DeckBuilderModal
        abierto={mazoAbierto}
        lider={lider}
        receta={receta}
        onCambiarReceta={setReceta}
        onCerrar={() => setMazoAbierto(false)}
        onConfirmarEJugar={() => {
          setMazoAbierto(false);
          onIniciar(mazoExpandido);
        }}
      />
    </div>
  );
};


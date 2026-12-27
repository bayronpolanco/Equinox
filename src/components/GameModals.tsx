import React from 'react';
import { Sun, Moon, Star } from 'lucide-react';
import {
  CARTAS,
  EstadoPartida,
  IdCarta,
  LISTA_CARTAS_MAZO,
  NATURALEZA_LIDER,
  NombreTalisman,
  REGLAS,
  SIGNOS_EQUINOCCIO,
  SIGNOS_PPT,
  SignoEquinoccio,
  SignoPpt,
  TALISMANES,
  ataqueLiderActual,
  bonoFaseDeLider,
  cartasSobrantes,
  esDia,
  estadisticasLiderActual,
  soldadosEnDescarte,
  talismanesDisponibles,
} from '../game';
import { CardView } from './CardView';
import { TalismanCrest } from './TalismanCrest';
import { GemSvg } from './TalismanJewelsHud';

const RETRATO_LIDER_MODAL: Record<string, string> = {
  Kopos: '/src/assets/images/kopos_solar_leader_1798400815054.jpg',
  Neevas: '/src/assets/images/neevas_lunar_leader_1798400813852.jpg',
};

interface ModalContainerProps {
  children: React.ReactNode;
  titulo: string;
  subtitulo?: string;
  ancho?: 'md' | 'lg';
}

const ModalContainer: React.FC<ModalContainerProps> = ({
  children,
  titulo,
  subtitulo,
  ancho = 'md',
}) => (
  <div
    className="fixed inset-0 z-40 bg-black/68 backdrop-blur-sm flex items-center justify-center p-4 eq-anim-fade"
    role="dialog"
    aria-modal="true"
  >
    <div
      className={`w-full ${
        ancho === 'lg' ? 'max-w-[680px]' : 'max-w-[520px]'
      } max-h-[90vh] overflow-y-auto eq-scroll rounded-2xl border border-[var(--eq-border-strong)] bg-[var(--eq-surface-elevated)] text-[var(--eq-text)] p-6 text-center`}
    >
      <h2 className="font-display text-2xl font-bold">{titulo}</h2>
      {subtitulo && (
        <p className="mt-1.5 text-[13px] text-[var(--eq-text-muted)]">{subtitulo}</p>
      )}
      <div className="mt-5">{children}</div>
    </div>
  </div>
);

interface GameModalsProps {
  estado: EstadoPartida;
  resucitarModal: { uid: string; elegidos: IdCarta[] } | null;
  onElegirInicial: (id: IdCarta) => void;
  onDescartar: (indice: number) => void;
  onElegirTalisman: (nombre: NombreTalisman) => void;
  onResolverEquinoccio: (signo: SignoEquinoccio) => void;
  onResolverPptCielo: (signo: SignoPpt) => void;
  onCartaCielo: (id: IdCarta) => void;
  onGolpeCielo: (objetivo: 'lider' | string) => void;
  onToggleResucitar: (id: IdCarta) => void;
  onConfirmarResucitar: () => void;
  onCancelarResucitar: () => void;
  onReiniciar: () => void;
  onVolverInicio: () => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  estado,
  resucitarModal,
  onElegirInicial,
  onDescartar,
  onElegirTalisman,
  onResolverEquinoccio,
  onResolverPptCielo,
  onCartaCielo,
  onGolpeCielo,
  onToggleResucitar,
  onConfirmarResucitar,
  onCancelarResucitar,
  onReiniciar,
  onVolverInicio,
}) => {
  const humano = estado.jugadores[0];
  const rival = estado.jugadores[1];

  if (estado.subfase === 'ELECCION_INICIAL') {
    const opciones = LISTA_CARTAS_MAZO.filter((id) => humano.mazo.includes(id));
    const nat = NATURALEZA_LIDER[humano.lider];
    return (
      <ModalContainer
        titulo="Elige tu tercera carta inicial"
        subtitulo={`Ya recibiste al azar: ${humano.mano.map((id) => CARTAS[id].nombre).join(' y ')}.`}
        ancho="lg"
      >
        <div className="flex flex-wrap justify-center gap-2.5">
          {opciones.map((id) => (
            <CardView
              key={id}
              id={id}
              naturalezaLider={nat}
              variante="modal"
              onClick={() => onElegirInicial(id)}
            />
          ))}
        </div>
      </ModalContainer>
    );
  }

  if (estado.subfase === 'ELEGIR_TALISMAN') {
    const disponibles = talismanesDisponibles(humano);
    const dia = esDia(estado);
    return (
      <div
        className="fixed inset-0 z-40 bg-black/76 backdrop-blur-md flex items-center justify-center p-4 eq-anim-fade"
        role="dialog"
        aria-modal="true"
        aria-label="Altar de talismanes"
      >
        <div
          className={`w-full max-w-[780px] max-h-[92vh] overflow-y-auto eq-scroll rounded-3xl border-2 p-6 sm:p-7 text-center shadow-2xl ${
            dia
              ? 'border-[#f5c763]/75 bg-gradient-to-b from-[#2c1a0a]/96 via-[#1a1007]/96 to-[#120b05]/98 text-[#fff5df] shadow-[0_0_50px_rgba(255,168,48,0.28)]'
              : 'border-[#8ec2ff]/75 bg-gradient-to-b from-[#0d1c3d]/96 via-[#091229]/96 to-[#060b19]/98 text-[#eef5ff] shadow-[0_0_50px_rgba(104,174,255,0.28)]'
          }`}
        >
          <p className="text-[11px] font-semibold tracking-widest uppercase opacity-75">
            Altar de las Constelaciones · Fase {dia ? 'Solar (Día)' : 'Lunar (Noche)'}
          </p>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-wide">
            Elige tu talismán
          </h2>
          <p className="mt-1.5 text-[13px] opacity-80 max-w-[56ch] mx-auto">
            Cada talismán se usa una vez por partida. Su medallón otorga un efecto pasivo, un
            tributo por ronda y despierta la joya {dia ? 'Solar' : 'Lunar'} en esta fase.
          </p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
            {disponibles.map((nombre) => {
              const def = TALISMANES[nombre];
              return (
                <button
                  key={nombre}
                  type="button"
                  onClick={() => onElegirTalisman(nombre)}
                  className={`group relative rounded-2xl border-2 p-4 transition-all duration-200 hover:-translate-y-1 text-left flex flex-col gap-3 cursor-pointer ${
                    dia
                      ? 'border-[#e5b34c]/55 bg-gradient-to-b from-[#3b2310]/85 to-[#1f1207]/90 hover:border-[#ffe599] hover:shadow-[0_12px_28px_rgba(255,168,48,0.3)]'
                      : 'border-[#7db2f5]/55 bg-gradient-to-b from-[#13264f]/85 to-[#091229]/90 hover:border-[#cce4ff] hover:shadow-[0_12px_28px_rgba(110,178,255,0.3)]'
                  }`}
                >
                  {/* Encabezado: medallón + nombre + tributo */}
                  <div className="flex items-center gap-3.5">
                    <TalismanCrest nombre={nombre} esSolar={dia} tamano="lg" />
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-xl font-bold tracking-wide leading-tight">
                        {def.nombre}
                      </div>
                      <div className="mt-1 text-[11px] font-semibold opacity-80">
                        Tributo por ronda:{' '}
                        <span className={dia ? 'text-[#ffd87a]' : 'text-[#9ee0ff]'}>
                          {def.tributoPorTurno === 'aumento' ? 'Carta de Ataque' : 'Carta de Protección'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Pasivo */}
                  <div className="rounded-xl bg-black/28 border border-white/10 px-3 py-2 text-[12px] leading-snug">
                    <span className="font-semibold opacity-90">Pasivo:</span>{' '}
                    <span className="opacity-85">{def.pasivoDescripcion}</span>
                  </div>

                  {/* Joyas gemelas Solar / Lunar (destaca la que despierta ahora) */}
                  <div className="grid grid-cols-2 gap-2 text-[11px] leading-snug">
                    <div
                      className={`rounded-xl p-2 border flex flex-col gap-1 ${
                        dia
                          ? 'border-[#ffcf6e]/75 bg-[#54310c]/55'
                          : 'border-white/10 bg-black/20 opacity-65'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-bold text-[#ffe29a]">
                        <span className="w-5 h-5 shrink-0 inline-block">
                          <GemSvg variante="solar" rota={false} activa={dia} />
                        </span>
                        <span>Solar {dia ? '(Activa)' : ''}</span>
                      </div>
                      <span className="opacity-90">{def.solarDescripcion}</span>
                    </div>

                    <div
                      className={`rounded-xl p-2 border flex flex-col gap-1 ${
                        !dia
                          ? 'border-[#9ecbff]/75 bg-[#112c63]/55'
                          : 'border-white/10 bg-black/20 opacity-65'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-bold text-[#c7e2ff]">
                        <span className="w-5 h-5 shrink-0 inline-block">
                          <GemSvg variante="lunar" rota={false} activa={!dia} />
                        </span>
                        <span>Lunar {!dia ? '(Activa)' : ''}</span>
                      </div>
                      <span className="opacity-90">{def.lunarDescripcion}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (estado.subfase === 'DESCARTE') {
    const n = cartasSobrantes(humano);
    const nat = NATURALEZA_LIDER[humano.lider];
    return (
      <ModalContainer
        titulo={`Descarta ${n} ${n === 1 ? 'carta' : 'cartas'}`}
        subtitulo={`El límite de mano es ${REGLAS.manoMaxima}. Elige qué descartar.`}
        ancho="lg"
      >
        <div className="flex flex-wrap justify-center gap-2.5">
          {humano.mano.map((id, idx) => (
            <CardView
              key={`${id}-${idx}`}
              id={id}
              naturalezaLider={nat}
              variante="modal"
              onClick={() => onDescartar(idx)}
            />
          ))}
        </div>
      </ModalContainer>
    );
  }

  if (estado.subfase === 'EQUINOCCIO') {
    const iconoSigno = (signo: SignoEquinoccio) => {
      if (signo === 'Sol') return <Sun className="w-6 h-6" />;
      if (signo === 'Luna') return <Moon className="w-6 h-6" />;
      return <Star className="w-6 h-6" />;
    };
    return (
      <ModalContainer
        titulo="Equinoccio"
        subtitulo={
          estado.ultimoEquinoccio ??
          'Sol vence a Estrella, Estrella a Luna y Luna a Sol. Quien gana recibe sus cartas y golpea primero.'
        }
      >
        <div className="grid grid-cols-3 gap-3">
          {SIGNOS_EQUINOCCIO.map((signo) => (
            <button
              key={signo}
              type="button"
              onClick={() => onResolverEquinoccio(signo)}
              className="flex flex-col items-center justify-center gap-2 rounded-xl border border-[var(--eq-border-strong)] bg-[var(--eq-card-bg)] text-[var(--eq-card-text)] py-5 hover:border-[var(--eq-accent)] hover:-translate-y-0.5 transition-all"
            >
              {iconoSigno(signo)}
              <span className="font-display text-base font-semibold">{signo}</span>
            </button>
          ))}
        </div>
      </ModalContainer>
    );
  }

  if (estado.subfase === 'BATALLA_CIELO' && estado.batalla) {
    const b = estado.batalla;
    const miTurno = b.turno === 0;
    const { pv: pvMaxLider } = estadisticasLiderActual(estado);
    const atqHumano = ataqueLiderActual(estado, humano);
    const atqRival = ataqueLiderActual(estado, rival);
    const cantAumento = humano.mano.filter((id) => id === 'aumento').length;
    const cantProteccion = humano.mano.filter((id) => id === 'proteccion').length;
    const puedeCarta = miTurno && humano.bonosUsadosRonda < REGLAS.maxBonosCieloPorTurno;

    const renderCombatienteAstral = (
      jugador: typeof humano,
      pvActual: number,
      ataque: number,
      esIzquierda: boolean,
      tieneTurno: boolean
    ) => {
      const esSolarLider = jugador.lider === 'Kopos';
      const pct = Math.max(0, Math.min(100, (pvActual / pvMaxLider) * 100));
      const segmentos = Math.min(pvMaxLider, 15);
      const llenos = Math.round((pvActual / pvMaxLider) * segmentos);

      return (
        <div
          className={`relative flex flex-col items-center gap-3 p-4 sm:p-5 rounded-3xl border-2 backdrop-blur-md transition-all duration-300 ${
            esSolarLider
              ? 'border-[#ffd978]/85 bg-gradient-to-b from-[#6b3610]/78 via-[#3d1c2e]/84 to-[#1e1233]/90'
              : 'border-[#9ee0ff]/85 bg-gradient-to-b from-[#1a3c85]/78 via-[#261f5e]/84 to-[#111538]/90'
          } ${
            tieneTurno
              ? esSolarLider
                ? 'shadow-[0_0_46px_rgba(255,190,68,0.62)] scale-[1.03] ring-2 ring-[#fff1ba]'
                : 'shadow-[0_0_46px_rgba(122,202,255,0.65)] scale-[1.03] ring-2 ring-[#d9f3ff]'
              : 'opacity-82'
          }`}
        >
          {/* Etiqueta de bando y foco de turno */}
          <div className="flex items-center gap-2">
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-widest uppercase ${
                esSolarLider
                  ? 'bg-[#ffbe47]/25 text-[#fff2c2] border border-[#ffda78]/60'
                  : 'bg-[#6dc6ff]/25 text-[#e6f7ff] border border-[#9ee0ff]/60'
              }`}
            >
              {esIzquierda ? 'Tu Legendario' : 'Rival Legendario'}
            </span>
            {tieneTurno && (
              <span className="px-2 py-0.5 rounded-full bg-white/90 text-[#1c1330] text-[10px] font-extrabold tracking-wide animate-pulse">
                EN TURNO
              </span>
            )}
          </div>

          {/* Retrato teatral grande con halo estelar */}
          <div className="relative">
            <div
              className={`absolute -inset-3 rounded-full blur-xl opacity-75 ${
                esSolarLider
                  ? 'bg-[radial-gradient(circle,#ffe48a_0%,#ff8c29_55%,transparent_75%)]'
                  : 'bg-[radial-gradient(circle,#b8f0ff_0%,#5c9aff_55%,transparent_75%)]'
              }`}
              aria-hidden="true"
            />
            <div
              className={`relative w-28 h-28 sm:w-36 sm:h-36 rounded-full p-1 border-4 shadow-2xl ${
                esSolarLider
                  ? 'border-[#ffe599] bg-gradient-to-tr from-[#ff8a24] to-[#fff1b5]'
                  : 'border-[#c4ebff] bg-gradient-to-tr from-[#4b92ff] to-[#e6f8ff]'
              }`}
            >
              <img
                src={RETRATO_LIDER_MODAL[jugador.lider]}
                alt={jugador.lider}
                referrerPolicy="no-referrer"
                className={`w-full h-full object-cover rounded-full ${
                  esIzquierda ? '' : '-scale-x-100'
                }`}
              />
            </div>
            <div className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-gradient-to-b from-[#ff596c] to-[#9e142c] border-2 border-[#ffe59e] text-white font-display text-sm sm:text-base font-extrabold tabular-nums shadow-xl whitespace-nowrap">
              {pvActual} / {pvMaxLider} PV
            </div>
          </div>

          {/* Nombre legendario */}
          <div className="mt-2 text-center">
            <div className="font-display text-2xl sm:text-3xl font-bold tracking-wider text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]">
              {jugador.lider}
            </div>
            <div className="text-[11px] font-medium text-white/75">
              {esSolarLider ? 'Señor del Fuego Solar' : 'Señor de la Luz Lunar'}
            </div>
          </div>

          {/* Barra de vida segmentada */}
          <div className="w-full space-y-1">
            <div className="w-full h-3 rounded-full bg-black/55 p-0.5 border border-white/20 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  esSolarLider
                    ? 'bg-gradient-to-r from-[#ff5e2b] via-[#ffaa33] to-[#fff099]'
                    : 'bg-gradient-to-r from-[#3a7bff] via-[#66c2ff] to-[#e0f7ff]'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="flex justify-center gap-0.5" aria-hidden="true">
              {Array.from({ length: segmentos }).map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 flex-1 rounded-sm ${
                    i < llenos
                      ? esSolarLider
                        ? 'bg-[#ffd873]'
                        : 'bg-[#8fd9ff]'
                      : 'bg-white/15'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Estadísticas astrales */}
          <div className="flex flex-wrap items-center justify-center gap-2 text-[12px] font-bold tabular-nums">
            <span className="px-3 py-1 rounded-xl bg-black/42 border border-[#ffbe55]/60 text-[#ffe08a]">
              ATQ {ataque}
            </span>
            {jugador.escudoLider > 0 && (
              <span className="px-3 py-1 rounded-xl bg-[#0e325c]/75 border border-[#8ce0ff]/70 text-[#cff2ff]">
                Escudo {jugador.escudoLider}
              </span>
            )}
            {bonoFaseDeLider(estado, jugador) > 0 && (
              <span className="px-2.5 py-1 rounded-xl bg-white/15 border border-white/40 text-white">
                ★ Fase a favor
              </span>
            )}
          </div>
        </div>
      );
    };

    return (
      <div
        className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 eq-anim-fade overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-label="Batalla Astral entre Legendarios"
      >
        {/* Escenario cósmico dividido Solar / Lunar */}
        <div
          className="fixed inset-0 bg-[linear-gradient(120deg,rgba(92,42,14,0.92)_0%,rgba(44,24,68,0.94)_50%,rgba(16,42,102,0.92)_100%)] backdrop-blur-md"
          aria-hidden="true"
        />
        <div className="fixed inset-0 eq-starfield pointer-events-none" aria-hidden="true" />
        {/* Astrolabio monumental detrás del duelo */}
        <svg
          viewBox="0 0 400 400"
          className="fixed w-[520px] h-[520px] sm:w-[680px] sm:h-[680px] opacity-28 eq-astrolabe-spin pointer-events-none"
          aria-hidden="true"
        >
          <circle cx="200" cy="200" r="188" fill="none" stroke="#ffe7a3" strokeWidth="1.5" strokeDasharray="8 6" />
          <circle cx="200" cy="200" r="154" fill="none" stroke="#a6ddff" strokeWidth="1.2" strokeDasharray="3 5" />
          <circle cx="200" cy="200" r="118" fill="none" stroke="#ffffff" strokeWidth="0.9" />
          <line x1="200" y1="8" x2="200" y2="392" stroke="#ffe7a3" strokeWidth="0.8" />
          <line x1="8" y1="200" x2="392" y2="200" stroke="#a6ddff" strokeWidth="0.8" />
        </svg>

        {/* Marco teatral */}
        <div className="relative z-10 w-full max-w-[920px] my-auto rounded-3xl border-2 border-[#ffe29e]/75 bg-gradient-to-b from-[#2b1f4f]/72 via-[#1c1a42]/82 to-[#141738]/90 shadow-[0_0_80px_rgba(148,118,255,0.42)] p-4 sm:p-7 text-center text-white">
          <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full border border-[#ffe29e]/50 bg-black/35 text-[10.5px] font-bold tracking-[0.28em] uppercase text-[#ffe8a6]">
            ✦ Duelo de Legendarios · Fase {estado.fase + 1} ✦
          </div>
          <h2 className="mt-2 font-display text-3xl sm:text-5xl font-bold tracking-wider bg-gradient-to-r from-[#ffe28a] via-[#ffffff] to-[#a8e2ff] bg-clip-text text-transparent drop-shadow-[0_0_24px_rgba(255,244,200,0.45)]">
            BATALLA ASTRAL
          </h2>
          <p className="mt-1 text-[12.5px] text-white/80">
            Máx. 1 carta por turno · Cada 2 turnos: Piedra, Papel o Tijera (+{REGLAS.curaPptBatallaCielo} PV al ganador).
          </p>

          {/* Escenario frente a frente */}
          <div className="mt-5 grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-4">
            {renderCombatienteAstral(humano, b.pvLideres[0], atqHumano, true, miTurno)}

            <div className="flex flex-col items-center justify-center py-1 md:px-2">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 border-[#ffe599] bg-[radial-gradient(circle,#fff6cc_0%,#d4882a_48%,#3b2069_100%)] shadow-[0_0_32px_rgba(255,214,110,0.75)] flex items-center justify-center">
                <span className="font-display text-2xl sm:text-3xl font-extrabold text-[#1f1203] tracking-tighter">
                  VS
                </span>
              </div>
              <div className="mt-2 text-[10px] font-bold tracking-widest uppercase text-[#ffe8a6]/90">
                {miTurno ? 'Tu golpe' : 'Rival'}
              </div>
            </div>

            {renderCombatienteAstral(rival, b.pvLideres[1], atqRival, false, !miTurno)}
          </div>

          {/* Narrador dramático del último golpe */}
          <div className="mt-5 mx-auto max-w-xl rounded-2xl border border-[#ffe29e]/45 bg-black/42 px-4 py-2.5 text-[13.5px] font-semibold text-[#ffe8a6] shadow-inner">
            {b.ultimoGolpe}
          </div>

          {/* Controles teatrales de batalla */}
          {b.esperandoPpt ? (
            <div className="mt-5 mx-auto max-w-lg rounded-2xl border-2 border-[#ffe29e]/85 bg-gradient-to-b from-[#3b215c]/92 to-[#191538]/95 p-4 shadow-[0_0_32px_rgba(255,214,110,0.38)]">
              <div className="font-display text-lg font-bold text-[#ffe8a6] tracking-wide">
                ¡Duelo Astral! Piedra, Papel o Tijera
              </div>
              <p className="mt-1 text-[12px] text-white/80">
                El ganador recupera +{REGLAS.curaPptBatallaCielo} PV en combate.
                {b.ultimoPpt ? ` ${b.ultimoPpt}` : ''}
              </p>
              <div className="mt-3.5 grid grid-cols-3 gap-2.5">
                {SIGNOS_PPT.map((signo) => (
                  <button
                    key={signo}
                    type="button"
                    onClick={() => onResolverPptCielo(signo)}
                    className="py-3 px-2 rounded-xl border-2 border-[#ffd878]/75 bg-gradient-to-b from-[#543280] to-[#261a45] hover:border-[#fff3c4] hover:-translate-y-0.5 text-white font-display text-[14px] font-bold transition-all cursor-pointer shadow-lg"
                  >
                    {signo === 'Piedra' ? '✊' : signo === 'Papel' ? '✋' : '✌'}{' '}
                    <span className="block text-[12.5px] mt-0.5">{signo}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : miTurno ? (
            <div className="mt-5 flex flex-col gap-3">
              <div className="flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  disabled={!puedeCarta || cantAumento === 0}
                  onClick={() => onCartaCielo('aumento')}
                  className="px-4 py-2 rounded-xl border-2 border-[#ffbe55]/75 bg-gradient-to-b from-[#7d3610] to-[#471c05] hover:brightness-110 text-[#fff2cc] text-[13px] font-bold disabled:opacity-40 cursor-pointer"
                >
                  +1 Ataque ({cantAumento})
                </button>
                <button
                  type="button"
                  disabled={!puedeCarta || cantProteccion === 0}
                  onClick={() => onCartaCielo('proteccion')}
                  className="px-4 py-2 rounded-xl border-2 border-[#7ed8ff]/75 bg-gradient-to-b from-[#175587] to-[#0b2a4a] hover:brightness-110 text-[#e0f6ff] text-[13px] font-bold disabled:opacity-40 cursor-pointer"
                >
                  +1 Protección ({cantProteccion})
                </button>
              </div>

              <div className="flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onGolpeCielo('lider')}
                  className="px-7 py-3 rounded-2xl bg-gradient-to-b from-[#ffe699] via-[#f0a82e] to-[#c4720d] border-2 border-[#fff7d6] text-[#211203] text-[15px] font-extrabold shadow-[0_0_28px_rgba(255,196,72,0.65)] hover:scale-[1.03] active:scale-[0.98] transition-transform cursor-pointer"
                >
                  ⚔ Golpear a {rival.lider} ({atqHumano})
                </button>
                {rival.defensas
                  .filter((d) => d.pv > 0)
                  .map((d) => (
                    <button
                      key={d.uid}
                      type="button"
                      onClick={() => onGolpeCielo(d.uid)}
                      className="px-4 py-3 rounded-2xl border-2 border-[#a8d4ff]/75 bg-[#1b3266]/90 hover:bg-[#25458c] text-[#ebf6ff] text-[13.5px] font-bold cursor-pointer"
                    >
                      Atacar {CARTAS[d.id].nombre} ({d.pv} PV)
                    </button>
                  ))}
              </div>
            </div>
          ) : (
            <p className="mt-5 text-[15px] font-display font-semibold tracking-wider text-[#b8dcff] animate-pulse">
              {rival.lider} prepara su golpe astral...
            </p>
          )}
        </div>
      </div>
    );
  }

  if (estado.subfase === 'FIN') {
    const titulo =
      estado.ganador === 'empate'
        ? 'Empate en el Equinoccio'
        : estado.ganador === 0
          ? '¡Victoria!'
          : 'Derrota';
    return (
      <ModalContainer
        titulo={titulo}
        subtitulo={`Resultado final — Tu pueblo: ${humano.pv} PV · Pueblo rival: ${rival.pv} PV`}
      >
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onReiniciar}
            className="px-6 py-2.5 rounded-xl bg-[var(--eq-accent)] hover:bg-[var(--eq-accent-hover)] text-[var(--eq-accent-ink)] font-bold text-[14px]"
          >
            Jugar de nuevo
          </button>
          <button
            type="button"
            onClick={onVolverInicio}
            className="px-5 py-2.5 rounded-xl border border-[var(--eq-border-strong)] bg-[var(--eq-card-bg)] text-[var(--eq-card-text)] font-semibold text-[14px]"
          >
            Cambiar líder
          </button>
        </div>
      </ModalContainer>
    );
  }

  if (resucitarModal) {
    const espacio = REGLAS.maxSoldados - humano.soldados.length;
    const maximo = Math.min(2, espacio);
    const unicos = soldadosEnDescarte(humano);
    return (
      <ModalContainer
        titulo="Resucitadora: elige soldados"
        subtitulo={`Elige 1 para revivir con PV completos, o 2 para revivir con media vida. (Espacio libre: ${espacio}).`}
        ancho="lg"
      >
        <div className="flex flex-wrap justify-center gap-2.5">
          {unicos.map((id) => {
            const seleccionado = resucitarModal.elegidos.includes(id);
            const deshabilitada =
              !seleccionado && resucitarModal.elegidos.length >= maximo;
            return (
              <CardView
                key={id}
                id={id}
                naturalezaLider={NATURALEZA_LIDER[humano.lider]}
                variante="modal"
                seleccionada={seleccionado}
                deshabilitada={deshabilitada}
                onClick={() => onToggleResucitar(id)}
              />
            );
          })}
        </div>
        <div className="mt-5 flex justify-center gap-3">
          <button
            type="button"
            onClick={onCancelarResucitar}
            className="px-4 py-2 rounded-xl border border-[var(--eq-border-strong)] text-[13px] font-medium"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={resucitarModal.elegidos.length === 0}
            onClick={onConfirmarResucitar}
            className="px-5 py-2 rounded-xl bg-[var(--eq-accent)] text-[var(--eq-accent-ink)] text-[13px] font-bold disabled:opacity-45"
          >
            Revivir ({resucitarModal.elegidos.length === 2 ? 'media vida' : 'PV completos'})
          </button>
        </div>
      </ModalContainer>
    );
  }

  return null;
};

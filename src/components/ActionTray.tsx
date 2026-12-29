import React from 'react';
import {
  Flame,
  Layers,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CARTAS,
  Carril,
  EstadoJugador,
  EstadoPartida,
  IdCarta,
  ModoInteraccion,
  NATURALEZA_LIDER,
  REGLAS,
  claveJoyaDe,
  nombreCarta,
  objetivosDeHabilidadJoya,
  puedeInvocar,
  puedeUsarEspecial,
  puedeUsarHada,
} from '../game';
import { CardView } from './CardView';

export type PestanaBandeja = 'mano' | 'registro';

interface ActionTrayProps {
  estado: EstadoPartida;
  humano: EstadoJugador;
  abierta: boolean;
  pestana: PestanaBandeja;
  onToggleAbierta: () => void;
  onCerrar: () => void;
  onCambiarPestana: (p: PestanaBandeja) => void;
  modo: ModoInteraccion;
  onIniciarDespliegue: (indiceMano: number, id: IdCarta) => void;
  onUsarEspecial: (indiceMano: number, id: IdCarta) => void;
  onAjustarBonoPreDespliegue?: (tipo: 'aumento' | 'proteccion', delta: number) => void;
  onAplicarJoyaEnDescarte: (id: IdCarta, prestada: boolean) => void;
  onLongPressCarta: (id: IdCarta) => void;
  onIniciarArrastreMano?: (indiceMano: number, id: IdCarta) => void;
  onTerminarArrastreMano?: () => void;
  carrilDespliegue: Carril;
  onCambiarCarrilDespliegue: (carril: Carril) => void;
  cubrirAlDesplegar: boolean;
  onToggleCubrirAlDesplegar: () => void;
}

/**
 * Botón directo flotante de baraja anclado al pulgar derecho (acompaña el scroll)
 * y cajón desplegable desplazable que no bloquea el scroll de la página.
 */
export const ActionTray: React.FC<ActionTrayProps> = ({
  estado,
  humano,
  abierta,
  pestana,
  onToggleAbierta,
  onCerrar,
  onCambiarPestana,
  modo,
  onIniciarDespliegue,
  onUsarEspecial,
  onAjustarBonoPreDespliegue,
  onAplicarJoyaEnDescarte,
  onLongPressCarta,
  onIniciarArrastreMano,
  onTerminarArrastreMano,
  cubrirAlDesplegar,
  onToggleCubrirAlDesplegar,
}) => {
  const hayGuardianDisponible = humano.soldados.some(
    (s) => s.id === 'guardian' && s.turnosDormido === 0
  );
  const esMiTurno = estado.subfase === 'JUGANDO' && estado.activo === 0;
  const naturaleza = NATURALEZA_LIDER[humano.lider];
  const cartasJuego = humano.mano
    .map((id, indice) => ({ id, indice }))
    .filter((item) => CARTAS[item.id].tipo !== 'tributo');

  const esCartaJugable = (id: IdCarta): boolean => {
    if (!esMiTurno) return false;
    const def = CARTAS[id];
    if (def.tipo === 'hada') return puedeUsarHada(estado, humano, id);
    if (def.tipo === 'especial') return puedeUsarEspecial(estado, humano, id);
    return puedeInvocar(estado, humano, id);
  };

  const hayJugable = cartasJuego.some(({ id }) => esCartaJugable(id));

  const cantAtq = humano.mano.filter((id) => id === 'aumento').length;
  const cantDef = humano.mano.filter((id) => id === 'proteccion').length;
  const bonosRestantes = Math.max(0, REGLAS.maxBonosTierraPorRonda - humano.bonosUsadosRonda);
  const bonosAtqEnModo = modo.tipo === 'DESPLEGAR' ? modo.bonosAtq : 0;
  const bonosDefEnModo = modo.tipo === 'DESPLEGAR' ? modo.bonosDef : 0;
  const quedanSlotsBono = Math.max(0, bonosRestantes - bonosAtqEnModo - bonosDefEnModo);

  const claveActiva = humano.talismanActivo
    ? claveJoyaDe(estado, humano.talismanActivo)
    : null;
  const objetivosActiva =
    modo.tipo === 'JOYA' && claveActiva
      ? objetivosDeHabilidadJoya(estado, humano, claveActiva)
      : null;
  const objetivosPrestada =
    modo.tipo === 'PRESTADA' && humano.habilidadPrestada
      ? objetivosDeHabilidadJoya(estado, humano, humano.habilidadPrestada)
      : null;

  const requiereRevivirEnDescarte = Boolean(
    (objetivosActiva && objetivosActiva.descarte.length > 0) ||
      (objetivosPrestada && objetivosPrestada.descarte.length > 0)
  );

  const toggleBarajaDirecto = () => {
    if (!abierta) {
      onCambiarPestana('mano');
      onToggleAbierta();
    } else {
      onCerrar();
    }
  };

  return (
    <>
      {/* Selector flotante fijo si una joya necesita revivir del descarte */}
      {requiereRevivirEnDescarte && (
        <div className="fixed left-2 right-12 sm:left-auto sm:right-14 sm:max-w-[520px] bottom-[max(12px,env(safe-area-inset-bottom,12px))] z-40 eq-info-bar rounded-xl px-2.5 py-1.5 flex flex-wrap items-center gap-1.5 eq-anim-enter shadow-2xl">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--eq-accent)]">
            <Sparkles className="w-3.5 h-3.5" />
            Revivir{objetivosPrestada?.descarte.length ? ' (Reliquia)' : ''}:
          </span>
          {(objetivosActiva?.descarte ?? []).map((id) => (
            <button
              key={`act-${id}`}
              type="button"
              onClick={() => onAplicarJoyaEnDescarte(id, false)}
              className="px-2 py-0.5 rounded-md bg-[#e86d35] hover:bg-[#ff7d47] text-white text-[10.5px] font-semibold cursor-pointer"
            >
              {nombreCarta(id, naturaleza)}
            </button>
          ))}
          {(objetivosPrestada?.descarte ?? []).map((id) => (
            <button
              key={`pre-${id}`}
              type="button"
              onClick={() => onAplicarJoyaEnDescarte(id, true)}
              className="px-2 py-0.5 rounded-md bg-[#1d7a5e] hover:bg-[#249473] text-white text-[10.5px] font-semibold cursor-pointer"
            >
              {nombreCarta(id, naturaleza)}
            </button>
          ))}
        </div>
      )}

      {/* Dock unificado flotante anclado al borde inferior derecho (acompaña el scroll sin partir el marco) */}
      <div
        className={`fixed right-0 bottom-[max(8px,env(safe-area-inset-bottom,8px))] z-40 flex items-stretch ${
          abierta ? 'left-2 sm:left-auto sm:max-w-[min(92vw,780px)] eq-drawer-up' : ''
        }`}
      >
        {abierta && (
          <section
            aria-label={pestana === 'mano' ? 'Cartas en mano' : 'Registro de batalla'}
            className="flex-1 min-w-0 sm:w-[min(86vw,740px)] eq-board-panel eq-ornate-frame after:hidden rounded-l-2xl rounded-r-none border-2 border-r-0 border-[var(--eq-accent)] bg-[var(--eq-surface-elevated)]/96 backdrop-blur-md p-1.5 flex flex-col gap-1 shadow-[-6px_6px_22px_rgba(0,0,0,0.5)]"
          >
            <div className="flex items-center justify-between gap-2 shrink-0 px-0.5">
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[var(--eq-surface-soft)]">
                <button
                  type="button"
                  onClick={() => onCambiarPestana('mano')}
                  className={`px-2 py-0.5 text-[11px] font-semibold rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                    pestana === 'mano'
                      ? 'bg-[var(--eq-accent)] text-[var(--eq-accent-ink)]'
                      : 'text-[var(--eq-text)] hover:bg-white/10'
                  }`}
                >
                  Baraja ({cartasJuego.length})
                </button>
                <button
                  type="button"
                  onClick={() => onCambiarPestana('registro')}
                  className={`px-2 py-0.5 text-[11px] font-semibold rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                    pestana === 'registro'
                      ? 'bg-[var(--eq-accent)] text-[var(--eq-accent-ink)]'
                      : 'text-[var(--eq-text)] hover:bg-white/10'
                  }`}
                >
                  Registro
                </button>
              </div>

              <div className="flex items-center gap-2 text-[10px] text-[var(--eq-text-muted)] tabular-nums">
                <span className="hidden sm:inline">
                  Desliza lateralmente · Mantén para leer
                </span>
                <span className="hidden sm:inline opacity-40">·</span>
                <span>
                  {humano.mano.length}/{REGLAS.manoMaxima}
                </span>
              </div>
            </div>

            {pestana === 'mano' && (hayGuardianDisponible || modo.tipo === 'DESPLEGAR') && (
              <div className="flex flex-wrap items-center justify-between gap-1.5 px-1 py-0.5 border-b border-[var(--eq-border)]/45 shrink-0">
                {modo.tipo === 'DESPLEGAR' && onAjustarBonoPreDespliegue ? (
                  <div className="flex items-center gap-1.5 text-[10px]">
                    <span className="text-[var(--eq-text-muted)]">Pre-bono ({bonosRestantes}):</span>
                    <button
                      type="button"
                      disabled={bonosAtqEnModo === 0 && (cantAtq <= bonosAtqEnModo || quedanSlotsBono <= 0)}
                      onClick={() => onAjustarBonoPreDespliegue('aumento', bonosAtqEnModo > 0 && quedanSlotsBono === 0 ? -1 : 1)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border font-extrabold cursor-pointer disabled:opacity-40 transition-all shadow ${
                        bonosAtqEnModo > 0
                          ? 'border-[#ffe394] bg-gradient-to-b from-[#b83714] to-[#5c1608] text-[#fff4d6] shadow-[0_0_12px_rgba(249,115,22,0.45)]'
                          : 'border-[#e59b47]/65 bg-gradient-to-b from-[#54200c] to-[#2b0f05] text-[#ffd48c] hover:brightness-115'
                      }`}
                    >
                      <Flame className="w-3 h-3" />
                      +ATQ {bonosAtqEnModo > 0 ? `×${bonosAtqEnModo}` : `(${cantAtq})`}
                    </button>
                    <button
                      type="button"
                      disabled={bonosDefEnModo === 0 && (cantDef <= bonosDefEnModo || quedanSlotsBono <= 0)}
                      onClick={() => onAjustarBonoPreDespliegue('proteccion', bonosDefEnModo > 0 && quedanSlotsBono === 0 ? -1 : 1)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border font-extrabold cursor-pointer disabled:opacity-40 transition-all shadow ${
                        bonosDefEnModo > 0
                          ? 'border-[#b0e8ff] bg-gradient-to-b from-[#1a679c] to-[#0a2d4f] text-[#e6f7ff] shadow-[0_0_12px_rgba(56,189,248,0.42)]'
                          : 'border-[#63bdf0]/65 bg-gradient-to-b from-[#143d63] to-[#0a2038] text-[#a3e0ff] hover:brightness-115'
                      }`}
                    >
                      <Shield className="w-3 h-3" />
                      +ESC {bonosDefEnModo > 0 ? `×${bonosDefEnModo}` : `(${cantDef})`}
                    </button>
                  </div>
                ) : (
                  <span className="text-[10px] text-[var(--eq-text-muted)]">
                    Bonos ({cantAtq + cantDef}/{REGLAS.maxBonosEnMano}): <strong className="text-[#ffd27a]">+{cantAtq} ATQ</strong> · <strong className="text-[#7dd3fc]">+{cantDef} DEF</strong>
                  </span>
                )}

                {hayGuardianDisponible && (
                  <button
                    type="button"
                    onClick={onToggleCubrirAlDesplegar}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold cursor-pointer transition-colors ${
                      cubrirAlDesplegar
                        ? 'bg-[#2563eb] text-white shadow-[0_0_10px_rgba(37,99,235,0.55)]'
                        : 'bg-[var(--eq-surface-soft)] text-[var(--eq-text-muted)] hover:text-[var(--eq-text)]'
                    }`}
                  >
                    <Shield className="w-3 h-3" />
                    {cubrirAlDesplegar ? 'Cubierto ✓' : 'Cubrir'}
                  </button>
                )}
              </div>
            )}

            {/* Área de cartas compactas con scroll lateral y holgura superior/izquierda para no recortar la gema de coste */}
            <div className="overflow-x-auto overflow-y-hidden touch-pan-x overscroll-x-contain eq-scroll pt-2 pb-1 pl-2 pr-1.5">
              {pestana === 'mano' && (
                <div className="flex flex-nowrap items-stretch gap-2 w-max min-w-full">
                  {cartasJuego.length === 0 ? (
                    <p className="text-[12px] text-[var(--eq-text-muted)] py-6 px-3">
                      No tienes cartas jugables en la mano.
                    </p>
                  ) : (
                    cartasJuego.map(({ id, indice }) => {
                      const def = CARTAS[id];
                      const esEspecial = def.tipo === 'especial';
                      const jugable = esCartaJugable(id);
                      const seleccionada =
                        (modo.tipo === 'DESPLEGAR' && modo.indiceMano === indice) ||
                        (modo.tipo === 'HADA' && modo.indiceMano === indice) ||
                        (modo.tipo === 'ARIETE' && modo.indiceMano === indice) ||
                        (modo.tipo === 'SOPOR' && modo.indiceMano === indice) ||
                        (modo.tipo === 'TRASCENDER_CARTA' && modo.indiceMano === indice);

                      return (
                        <div key={`${id}-${indice}`} className="shrink-0">
                          <CardView
                            id={id}
                            naturalezaLider={naturaleza}
                            variante="mano"
                            compacta={true}
                            seleccionada={seleccionada}
                            deshabilitada={!jugable}
                            draggable={jugable}
                            onDragStart={(e) => {
                              if (!jugable) {
                                e.preventDefault();
                                return;
                              }
                              e.dataTransfer.setData(
                                'application/x-equinox-card',
                                JSON.stringify({ indiceMano: indice, id })
                              );
                              e.dataTransfer.effectAllowed = 'move';
                              onIniciarArrastreMano?.(indice, id);
                            }}
                            onDragEnd={() => onTerminarArrastreMano?.()}
                            onClick={() => {
                              if (!jugable) return;
                              if (esEspecial) {
                                onUsarEspecial(indice, id);
                              } else {
                                onIniciarDespliegue(indice, id);
                              }
                            }}
                            onLongPress={() => onLongPressCarta(id)}
                          />
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {pestana === 'registro' && (
                <ol className="max-h-[126px] overflow-y-auto overscroll-contain eq-scroll space-y-1 text-[11px] text-[var(--eq-text-muted)] px-1">
                  {estado.registro.map((linea, idx) => (
                    <li
                      key={`${idx}-${linea}`}
                      className="border-b border-[var(--eq-border)]/40 pb-1 last:border-b-0"
                    >
                      {linea}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </section>
        )}

        {/* Botón/pestaña derecha fusionada al marco de la baraja cuando está abierta */}
        <button
          type="button"
          onClick={toggleBarajaDirecto}
          aria-expanded={abierta}
          aria-label={abierta ? 'Cerrar baraja' : `Abrir baraja (${cartasJuego.length} cartas)`}
          title={abierta ? 'Cerrar baraja' : `Baraja (${cartasJuego.length})`}
          className={`flex flex-col items-center justify-center gap-1 backdrop-blur-md select-none touch-manipulation transition-all cursor-pointer shrink-0 ${
            abierta
              ? 'w-9 rounded-none border-2 border-l-0 border-r-0 border-[var(--eq-accent)] bg-[var(--eq-accent)] text-[var(--eq-accent-ink)] hover:brightness-105 shadow-[0_6px_22px_rgba(0,0,0,0.48)]'
              : hayJugable
                ? 'w-10 py-2.5 rounded-l-2xl border-2 border-r-0 border-[var(--eq-accent)] bg-[var(--eq-surface-elevated)]/94 text-[var(--eq-text)] hover:w-11 shadow-[-4px_6px_20px_rgba(0,0,0,0.48)]'
                : 'w-10 py-2.5 rounded-l-2xl border-2 border-r-0 border-[var(--eq-border-strong)]/75 bg-[var(--eq-surface)]/86 text-[var(--eq-text)] hover:bg-[var(--eq-surface-elevated)]/94 hover:w-11 shadow-[-4px_6px_20px_rgba(0,0,0,0.48)]'
          }`}
        >
          <span className="relative flex items-center justify-center">
            {abierta ? <X className="w-4 h-4" /> : <Layers className="w-4 h-4" />}
            {!abierta && hayJugable && (
              <span
                className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[var(--eq-accent)] shadow-[0_0_8px_rgba(240,190,86,0.9)]"
                aria-hidden="true"
              />
            )}
          </span>
          <span
            className={`text-[10.5px] font-extrabold leading-none tabular-nums ${
              abierta ? 'text-[var(--eq-accent-ink)]' : 'text-[var(--eq-accent)]'
            }`}
          >
            {cartasJuego.length}
          </span>
        </button>
      </div>
    </>
  );
};


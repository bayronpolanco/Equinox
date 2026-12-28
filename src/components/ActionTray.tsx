import React from 'react';
import { ChevronUp, ChevronDown, Flame, ScrollText, Shield, Sparkles, X } from 'lucide-react';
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
 * Disparador flotante anclado siempre al pulgar derecho (no se mueve al hacer scroll)
 * con cajón desplegable encima para la Mano y el Registro.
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

  const abrirPestana = (p: PestanaBandeja) => {
    if (abierta && pestana === p) {
      onCerrar();
    } else {
      onCambiarPestana(p);
      if (!abierta) onToggleAbierta();
    }
  };

  return (
    <>
      {/* Selector flotante fijo encima del botón si una joya necesita revivir del descarte */}
      {requiereRevivirEnDescarte && (
        <div className="fixed right-3 left-3 sm:left-auto sm:max-w-[520px] bottom-[62px] z-40 eq-info-bar rounded-xl px-2.5 py-1.5 flex flex-wrap items-center gap-1.5 eq-anim-enter shadow-2xl">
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

      {/* Cajón flotante desplegable anclado encima del pulgar derecho */}
      {abierta && (
        <>
          <div
            className="fixed inset-0 z-30 bg-black/28"
            aria-hidden="true"
            onClick={onCerrar}
          />
          <section
            aria-label={pestana === 'mano' ? 'Cartas en mano' : 'Registro de batalla'}
            className="fixed right-3 left-3 sm:left-auto sm:w-[min(94vw,760px)] bottom-[60px] z-40 eq-board-panel eq-ornate-frame rounded-2xl bg-[var(--eq-surface-elevated)]/97 p-2.5 flex flex-col gap-1.5 eq-drawer-up shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[var(--eq-surface-soft)]">
                <button
                  type="button"
                  onClick={() => onCambiarPestana('mano')}
                  className={`px-2.5 py-0.5 text-[11.5px] font-semibold rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                    pestana === 'mano'
                      ? 'bg-[var(--eq-accent)] text-[var(--eq-accent-ink)]'
                      : 'text-[var(--eq-text)] hover:bg-white/10'
                  }`}
                >
                  Mano ({cartasJuego.length})
                </button>
                <button
                  type="button"
                  onClick={() => onCambiarPestana('registro')}
                  className={`px-2.5 py-0.5 text-[11.5px] font-semibold rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                    pestana === 'registro'
                      ? 'bg-[var(--eq-accent)] text-[var(--eq-accent-ink)]'
                      : 'text-[var(--eq-text)] hover:bg-white/10'
                  }`}
                >
                  Registro
                </button>
              </div>

              <div className="flex items-center gap-2 text-[10.5px] text-[var(--eq-text-muted)] tabular-nums">
                <span className="hidden sm:inline">
                  Toca una carta y luego elige el carril · Mantén para leer
                </span>
                <span className="hidden sm:inline opacity-40">·</span>
                <span>
                  {humano.mano.length}/{REGLAS.manoMaxima}
                </span>
                <button
                  type="button"
                  onClick={onCerrar}
                  aria-label="Contraer menú"
                  className="p-0.5 rounded-md hover:bg-white/10 text-[var(--eq-text)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {pestana === 'mano' && (hayGuardianDisponible || modo.tipo === 'DESPLEGAR') && (
              <div className="flex flex-wrap items-center justify-between gap-1.5 px-1 py-0.5 border-b border-[var(--eq-border)]/45">
                {modo.tipo === 'DESPLEGAR' && onAjustarBonoPreDespliegue ? (
                  <div className="flex items-center gap-1.5 text-[10.5px]">
                    <span className="text-[var(--eq-text-muted)]">Pre-bono ({bonosRestantes} rest.):</span>
                    <button
                      type="button"
                      disabled={bonosAtqEnModo === 0 && (cantAtq <= bonosAtqEnModo || quedanSlotsBono <= 0)}
                      onClick={() => onAjustarBonoPreDespliegue('aumento', bonosAtqEnModo > 0 && quedanSlotsBono === 0 ? -1 : 1)}
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg border font-extrabold cursor-pointer disabled:opacity-40 transition-all shadow ${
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
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg border font-extrabold cursor-pointer disabled:opacity-40 transition-all shadow ${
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
                  <span className="text-[10.5px] text-[var(--eq-text-muted)]">
                    Bonos ({cantAtq + cantDef}/{REGLAS.maxBonosEnMano}): <strong className="text-[#ffd27a]">+{cantAtq} ATQ</strong> · <strong className="text-[#7dd3fc]">+{cantDef} DEF</strong>
                  </span>
                )}

                {hayGuardianDisponible && (
                  <button
                    type="button"
                    onClick={onToggleCubrirAlDesplegar}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-semibold cursor-pointer transition-colors ${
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

            <div className="min-h-[148px] max-h-[200px] overflow-x-auto overflow-y-hidden eq-scroll pt-1 pb-1.5">
              {pestana === 'mano' && (
                <div className="flex flex-nowrap items-stretch gap-2.5 px-1 w-max min-w-full">
                  {cartasJuego.length === 0 ? (
                    <p className="text-[12.5px] text-[var(--eq-text-muted)] py-10 px-3">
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
                              window.setTimeout(() => onCerrar(), 10);
                            }}
                            onDragEnd={() => onTerminarArrastreMano?.()}
                            onClick={() => {
                              if (!jugable) return;
                              if (esEspecial) {
                                onUsarEspecial(indice, id);
                                onCerrar();
                              } else {
                                onIniciarDespliegue(indice, id);
                                onCerrar();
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
                <ol className="max-h-[180px] overflow-y-auto eq-scroll space-y-1 text-[11.5px] text-[var(--eq-text-muted)] px-1">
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
        </>
      )}

      {/* Dock compacto siempre fijo al pulgar derecho */}
      <div className="fixed right-2.5 bottom-2.5 sm:right-4 sm:bottom-3 z-50 flex items-center gap-1 eq-info-bar eq-ornate-frame rounded-xl p-1 shadow-[0_10px_28px_rgba(0,0,0,0.65)]">
        <button
          type="button"
          onClick={() => abrirPestana('registro')}
          aria-expanded={abierta && pestana === 'registro'}
          aria-label="Registro de batalla"
          title="Registro de batalla"
          className={`inline-flex items-center justify-center w-8 h-8 rounded-lg transition-colors cursor-pointer ${
            abierta && pestana === 'registro'
              ? 'bg-[var(--eq-accent)] text-[var(--eq-accent-ink)]'
              : 'bg-[var(--eq-surface-soft)] text-[var(--eq-text)] hover:bg-white/15'
          }`}
        >
          <ScrollText className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => abrirPestana('mano')}
          aria-expanded={abierta && pestana === 'mano'}
          className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-[11.5px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
            abierta && pestana === 'mano'
              ? 'bg-[var(--eq-accent)] text-[var(--eq-accent-ink)]'
              : hayJugable
                ? 'bg-[var(--eq-accent)]/95 text-[var(--eq-accent-ink)] hover:bg-[var(--eq-accent-hover)] shadow-[0_0_14px_rgba(217,155,38,0.55)]'
                : 'bg-[var(--eq-surface-soft)] text-[var(--eq-text)] hover:bg-white/15'
          }`}
        >
          <span>Mano ({cartasJuego.length})</span>
          {abierta && pestana === 'mano' ? (
            <ChevronDown className="w-3.5 h-3.5" />
          ) : (
            <ChevronUp className="w-3.5 h-3.5" />
          )}
        </button>
      </div>
    </>
  );
};


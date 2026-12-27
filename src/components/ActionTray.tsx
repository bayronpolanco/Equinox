import React from 'react';
import { ChevronUp, ChevronDown, ScrollText, Sparkles, X } from 'lucide-react';
import {
  CARTAS,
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
  puedeUsarAriete,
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
  onInvocar: (indiceMano: number) => void;
  onUsarAriete: (indiceMano: number) => void;
  onSeleccionarHada: (indiceMano: number) => void;
  onAplicarJoyaEnDescarte: (id: IdCarta, prestada: boolean) => void;
  onLongPressCarta: (id: IdCarta) => void;
  onIniciarArrastreMano?: (indiceMano: number, id: IdCarta) => void;
  onTerminarArrastreMano?: () => void;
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
  onInvocar,
  onUsarAriete,
  onSeleccionarHada,
  onAplicarJoyaEnDescarte,
  onLongPressCarta,
  onIniciarArrastreMano,
  onTerminarArrastreMano,
}) => {
  const esMiTurno = estado.subfase === 'JUGANDO' && estado.activo === 0;
  const naturaleza = NATURALEZA_LIDER[humano.lider];
  const cartasJuego = humano.mano
    .map((id, indice) => ({ id, indice }))
    .filter((item) => CARTAS[item.id].tipo !== 'tributo');

  const hayJugable =
    esMiTurno &&
    cartasJuego.some(({ id }) =>
      CARTAS[id].tipo === 'hada'
        ? puedeUsarHada(estado, humano, id)
        : id === 'ariete'
          ? puedeUsarAriete(estado, humano)
          : puedeInvocar(estado, humano, id)
    );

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
        <div className="fixed right-3 left-3 sm:left-auto sm:max-w-[520px] bottom-[68px] z-40 eq-info-bar rounded-xl px-3 py-2 flex flex-wrap items-center gap-1.5 eq-anim-enter shadow-2xl">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--eq-accent)]">
            <Sparkles className="w-3.5 h-3.5" />
            Elige a quién revivir{objetivosPrestada?.descarte.length ? ' (Reliquia)' : ''}:
          </span>
          {(objetivosActiva?.descarte ?? []).map((id) => (
            <button
              key={`act-${id}`}
              type="button"
              onClick={() => onAplicarJoyaEnDescarte(id, false)}
              className="px-2.5 py-1 rounded-md bg-[#e86d35] hover:bg-[#ff7d47] text-white text-[11px] font-semibold cursor-pointer"
            >
              {nombreCarta(id, naturaleza)}
            </button>
          ))}
          {(objetivosPrestada?.descarte ?? []).map((id) => (
            <button
              key={`pre-${id}`}
              type="button"
              onClick={() => onAplicarJoyaEnDescarte(id, true)}
              className="px-2.5 py-1 rounded-md bg-[#1d7a5e] hover:bg-[#249473] text-white text-[11px] font-semibold cursor-pointer"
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
            className="fixed right-3 left-3 sm:left-auto sm:w-[min(92vw,720px)] bottom-[68px] z-40 eq-board-panel rounded-2xl bg-[var(--eq-surface-elevated)]/96 backdrop-blur-md p-3 flex flex-col gap-2 eq-drawer-up shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[var(--eq-surface-soft)]">
                <button
                  type="button"
                  onClick={() => onCambiarPestana('mano')}
                  className={`px-3 py-1 text-[12px] font-semibold rounded-md whitespace-nowrap cursor-pointer transition-colors ${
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
                  className={`px-3 py-1 text-[12px] font-semibold rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                    pestana === 'registro'
                      ? 'bg-[var(--eq-accent)] text-[var(--eq-accent-ink)]'
                      : 'text-[var(--eq-text)] hover:bg-white/10'
                  }`}
                >
                  Registro
                </button>
              </div>

              <div className="flex items-center gap-3 text-[11px] text-[var(--eq-text-muted)] tabular-nums">
                <span className="hidden sm:inline">
                  Arrastra al tablero o pulsa · Mantén para leer
                </span>
                <span className="hidden sm:inline opacity-40">·</span>
                <span>
                  Total: {humano.mano.length}/{REGLAS.manoMaxima}
                </span>
                <button
                  type="button"
                  onClick={onCerrar}
                  aria-label="Contraer menú"
                  className="p-1 rounded-md hover:bg-white/10 text-[var(--eq-text)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="min-h-[146px] max-h-[190px] overflow-auto eq-scroll pt-1.5 pb-1">
              {pestana === 'mano' && (
                <div className="flex items-stretch gap-3 px-1">
                  {cartasJuego.length === 0 ? (
                    <p className="text-[13px] text-[var(--eq-text-muted)] py-10 px-3">
                      No tienes cartas jugables en la mano.
                    </p>
                  ) : (
                    cartasJuego.map(({ id, indice }) => {
                      const def = CARTAS[id];
                      const esHada = def.tipo === 'hada';
                      const esAriete = id === 'ariete';
                      const jugable =
                        esMiTurno &&
                        (esHada
                          ? puedeUsarHada(estado, humano, id)
                          : esAriete
                            ? puedeUsarAriete(estado, humano)
                            : puedeInvocar(estado, humano, id));
                      const seleccionada = modo.tipo === 'HADA' && modo.indiceMano === indice;

                      return (
                        <CardView
                          key={`${id}-${indice}`}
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
                            // Cierra el cajón al arrastrar para despejar la arena
                            window.setTimeout(() => onCerrar(), 10);
                          }}
                          onDragEnd={() => onTerminarArrastreMano?.()}
                          onClick={() => {
                            if (!jugable) return;
                            if (esHada) {
                              onSeleccionarHada(indice);
                              onCerrar();
                            } else if (esAriete) {
                              onUsarAriete(indice);
                              onCerrar();
                            } else {
                              onInvocar(indice);
                              onCerrar();
                            }
                          }}
                          onLongPress={() => onLongPressCarta(id)}
                        />
                      );
                    })
                  )}
                </div>
              )}

              {pestana === 'registro' && (
                <ol className="space-y-1 text-[12px] text-[var(--eq-text-muted)] px-1">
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

      {/* Dock compacto fijo al pulgar derecho: nunca se mueve durante el scroll */}
      <div className="fixed right-3 bottom-3 sm:right-5 sm:bottom-5 z-40 flex items-center gap-1.5 eq-info-bar rounded-2xl p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.52)]">
        <button
          type="button"
          onClick={() => abrirPestana('registro')}
          aria-expanded={abierta && pestana === 'registro'}
          aria-label="Registro de batalla"
          title="Registro de batalla"
          className={`inline-flex items-center justify-center w-10 h-10 rounded-xl transition-colors cursor-pointer ${
            abierta && pestana === 'registro'
              ? 'bg-[var(--eq-accent)] text-[var(--eq-accent-ink)]'
              : 'bg-[var(--eq-surface-soft)] text-[var(--eq-text)] hover:bg-white/15'
          }`}
        >
          <ScrollText className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => abrirPestana('mano')}
          aria-expanded={abierta && pestana === 'mano'}
          className={`inline-flex items-center gap-1.5 h-10 px-4 rounded-xl text-[12.5px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
            abierta && pestana === 'mano'
              ? 'bg-[var(--eq-accent)] text-[var(--eq-accent-ink)]'
              : hayJugable
                ? 'bg-[var(--eq-accent)]/95 text-[var(--eq-accent-ink)] hover:bg-[var(--eq-accent-hover)] shadow-[0_0_14px_rgba(217,155,38,0.52)]'
                : 'bg-[var(--eq-surface-soft)] text-[var(--eq-text)] hover:bg-white/15'
          }`}
        >
          <span>Mano ({cartasJuego.length})</span>
          {abierta && pestana === 'mano' ? (
            <ChevronDown className="w-4 h-4" />
          ) : (
            <ChevronUp className="w-4 h-4" />
          )}
        </button>
      </div>
    </>
  );
};

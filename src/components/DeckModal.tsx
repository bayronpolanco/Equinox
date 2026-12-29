import React from 'react';
import { X, Layers, Trash2 } from 'lucide-react';
import {
  CARTAS,
  EstadoJugador,
  IdCarta,
  NATURALEZA_LIDER,
  nombreCarta,
} from '../game';
import { CardView } from './CardView';

export type TipoPila = 'mazo' | 'descarte';

interface DeckModalProps {
  abierto: { jugadorIndice: 0 | 1; tipo: TipoPila } | null;
  jugador: EstadoJugador | null;
  onCerrar: () => void;
  onLongPressCarta?: (id: IdCarta) => void;
}

const ORDEN_TIPO: Record<string, number> = {
  soldado: 0,
  defensa: 1,
  hada: 2,
  especial: 3,
  tributo: 4,
};

function agruparCartas(lista: IdCarta[]): { id: IdCarta; cantidad: number }[] {
  const mapa = new Map<IdCarta, number>();
  for (const id of lista) {
    mapa.set(id, (mapa.get(id) ?? 0) + 1);
  }
  return [...mapa.entries()]
    .map(([id, cantidad]) => ({ id, cantidad }))
    .sort((a, b) => {
      const da = CARTAS[a.id];
      const db = CARTAS[b.id];
      const ta = ORDEN_TIPO[da.tipo] ?? 9;
      const tb = ORDEN_TIPO[db.tipo] ?? 9;
      if (ta !== tb) return ta - tb;
      if (da.coste !== db.coste) return da.coste - db.coste;
      return da.nombre.localeCompare(db.nombre);
    });
}

export const DeckModal: React.FC<DeckModalProps> = ({
  abierto,
  jugador,
  onCerrar,
  onLongPressCarta,
}) => {
  if (!abierto || !jugador) return null;

  const esMazo = abierto.tipo === 'mazo';
  const esHumano = abierto.jugadorIndice === 0;
  const lista = esMazo ? jugador.mazo : jugador.descarte;
  const grupos = esMazo && !esHumano ? [] : agruparCartas(lista);
  const naturaleza = NATURALEZA_LIDER[jugador.lider];

  const titulo = esMazo
    ? esHumano
      ? `Tu mazo restante (${lista.length})`
      : `Mazo del rival (${lista.length})`
    : esHumano
      ? `Tu descarte (${lista.length})`
      : `Descarte del rival (${lista.length})`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/68 backdrop-blur-sm eq-anim-fade"
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
      onClick={onCerrar}
    >
      <div
        className="eq-board-panel w-full max-w-[660px] max-h-[84dvh] rounded-2xl bg-[var(--eq-surface-elevated)] text-[var(--eq-text)] flex flex-col overflow-hidden eq-anim-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[var(--eq-border)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[var(--eq-surface-soft)] text-[var(--eq-accent)] shrink-0">
              {esMazo ? <Layers className="w-4 h-4" /> : <Trash2 className="w-4 h-4" />}
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold leading-tight truncate">{titulo}</h2>
              <p className="text-[11px] text-[var(--eq-text-muted)] leading-snug">
                {esMazo
                  ? esHumano
                    ? 'Orden oculto · Agrupado por tipo y coste'
                    : 'Solo el rival conoce el contenido de su mazo'
                  : 'Cartas caídas o usadas en esta partida'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar menú"
            className="p-2 rounded-lg hover:bg-white/10 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Contenido */}
        <div className="p-4 overflow-y-auto eq-scroll flex-1">
          {esMazo && !esHumano ? (
            <div className="py-10 text-center space-y-2">
              <Layers className="w-8 h-8 mx-auto opacity-45 text-[var(--eq-accent)]" />
              <p className="text-sm font-medium">
                Al rival le quedan <span className="font-bold tabular-nums">{lista.length}</span>{' '}
                cartas en el mazo.
              </p>
              <p className="text-[12px] text-[var(--eq-text-muted)]">
                Su contenido se mantiene oculto hasta que las juegue o descarte.
              </p>
            </div>
          ) : grupos.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--eq-text-muted)]">
              {esMazo ? 'No quedan cartas en el mazo.' : 'El descarte está vacío por ahora.'}
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 justify-items-center">
              {grupos.map(({ id, cantidad }) => (
                <div key={id} className="relative flex flex-col items-center">
                  <CardView
                    id={id}
                    naturalezaLider={naturaleza}
                    variante="modal"
                    subtituloExtra={CARTAS[id].descripcion}
                    onLongPress={() => onLongPressCarta?.(id)}
                  />
                  {cantidad > 1 && (
                    <span
                      className="absolute -top-2 -right-2 z-20 min-w-[24px] h-[24px] px-1.5 rounded-full bg-[var(--eq-accent)] text-[var(--eq-accent-ink)] border-2 border-[#fff7dc] text-[12px] font-extrabold inline-flex items-center justify-center tabular-nums shadow-md"
                      aria-label={`${cantidad} copias de ${nombreCarta(id, naturaleza)}`}
                    >
                      ×{cantidad}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

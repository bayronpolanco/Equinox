import React from 'react';
import { Layers, Trash2 } from 'lucide-react';
import {
  EstadoJugador,
  EstadoPartida,
  NombreLider,
  NombreTalisman,
  REGLAS,
  bonoFaseDeLider,
  estadisticasLiderActual,
} from '../game';
import { TalismanJewelsHud } from './TalismanJewelsHud';
import { TipoPila } from './DeckModal';

const RETRATO_LIDER: Record<NombreLider, string> = {
  Kopos: '/src/assets/images/kopos_solar_leader_1798400815054.jpg',
  Neevas: '/src/assets/images/neevas_lunar_leader_1798400813852.jpg',
};

interface PlayerInfoBarProps {
  estado: EstadoPartida;
  jugador: EstadoJugador;
  esHumano: boolean;
  modoJoyaActivo?: boolean;
  modoPrestadaActivo?: boolean;
  onClickJoyaActiva?: () => void;
  onClickHabilidadPrestada?: () => void;
  onLongPressTalisman?: (nombre: NombreTalisman) => void;
  onAbrirPila?: (tipo: TipoPila) => void;
}

export const PlayerInfoBar: React.FC<PlayerInfoBarProps> = ({
  estado,
  jugador,
  esHumano,
  modoJoyaActivo = false,
  modoPrestadaActivo = false,
  onClickJoyaActiva,
  onClickHabilidadPrestada,
  onLongPressTalisman,
  onAbrirPila,
}) => {
  const { pv: pvLider, ataque: atqLider } = estadisticasLiderActual(estado);
  const bonoFase = bonoFaseDeLider(estado, jugador);

  return (
    <section
      aria-label={`Barra de ${esHumano ? 'tu información' : 'información rival'}`}
      className="eq-info-bar w-full rounded-xl px-3 py-1.5 flex items-center justify-between gap-2.5 flex-wrap"
    >
      {/* Izquierda: Medallón de héroe + stats + accesos compactos a Mazo/Descarte */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="eq-hero-medallion w-11 h-11 sm:w-[50px] sm:h-[50px] shrink-0">
          <div className="w-full h-full overflow-hidden rounded-[inherit]">
            <img
              src={RETRATO_LIDER[jugador.lider]}
              alt={jugador.lider}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <span
            className="eq-hero-hp tabular-nums"
            title={`PV del pueblo: ${jugador.pv}/${REGLAS.pvPuebloInicial}`}
          >
            {jugador.pv}
          </span>
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[13px] font-semibold truncate">
            <span>{esHumano ? 'Tú' : 'Rival'}</span>
            <span aria-hidden="true" className="opacity-40">·</span>
            <span className="font-display text-[13px] sm:text-[14px] truncate">
              {jugador.lider}
            </span>
            {bonoFase > 0 && (
              <span className="text-[11px] font-bold text-[var(--eq-accent)]">
                (+{bonoFase})
              </span>
            )}
          </div>
          <div className="text-[11px] text-[var(--eq-text-muted)] tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
            <span>Líder {pvLider}/{atqLider}</span>
            <span aria-hidden="true" className="opacity-35">·</span>
            <button
              type="button"
              onClick={() => onAbrirPila?.('mazo')}
              className="inline-flex items-center gap-1 font-semibold text-[var(--eq-text)] hover:text-[var(--eq-accent)] underline decoration-dotted underline-offset-2 whitespace-nowrap cursor-pointer"
              title={esHumano ? 'Ver cartas restantes en tu mazo' : 'Ver contador del mazo rival'}
            >
              <Layers className="w-3 h-3" />
              Mazo {jugador.mazo.length}
            </button>
            <span aria-hidden="true" className="opacity-35">·</span>
            <button
              type="button"
              onClick={() => onAbrirPila?.('descarte')}
              className="inline-flex items-center gap-1 font-semibold text-[var(--eq-text)] hover:text-[var(--eq-accent)] underline decoration-dotted underline-offset-2 whitespace-nowrap cursor-pointer"
              title={esHumano ? 'Ver cartas en tu descarte' : 'Ver cartas en el descarte rival'}
            >
              <Trash2 className="w-3 h-3" />
              Descarte {jugador.descarte.length}
            </button>
            {!esHumano && (
              <>
                <span aria-hidden="true" className="opacity-35">·</span>
                <span>Mano {jugador.mano.length}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Centro/Derecha: Joyas Ascendentes Solar y Lunar siempre presentes */}
      <TalismanJewelsHud
        estado={estado}
        jugador={jugador}
        esHumano={esHumano}
        modoJoyaActivo={modoJoyaActivo}
        modoPrestadaActivo={modoPrestadaActivo}
        onClickJoyaActiva={onClickJoyaActiva}
        onClickHabilidadPrestada={onClickHabilidadPrestada}
        onLongPressTalisman={onLongPressTalisman}
      />
    </section>
  );
};

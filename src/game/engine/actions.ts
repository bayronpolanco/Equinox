import { REGLAS } from '../config';
import { CARTAS, NATURALEZA_LIDER, nombreCarta } from '../data/cards';
import { TALISMANES } from '../data/talismans';
import {
  AccionPueblo,
  ClaveJoya,
  EstadoJugador,
  EstadoPartida,
  IdCarta,
  NombreEdificio,
  NombreTalisman,
  UnidadEnMesa,
} from '../types';
import { herirUnidad, limpiarCoberturasHacia } from './combat';
import {
  cartasSobrantes,
  claveJoyaDe,
  crearUnidad,
  emitirCambio,
  emitirVisual,
  pvMaxEfectivos,
  registrar,
  rivalDe,
  talismanesDisponibles,
  tipoJoyaActual,
} from './state';

/** Descarta una carta de la mano (usado al superar el límite de 8). */
export function descartarCarta(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  indiceMano: number
): boolean {
  if (cartasSobrantes(jugador) <= 0) return false;
  const [id] = jugador.mano.splice(indiceMano, 1);
  if (!id) return false;

  if (CARTAS[id].tipo !== 'tributo') {
    jugador.descarte.push(id);
  }
  registrar(estado, `${jugador.nombre} descarta ${CARTAS[id].nombre}.`);
  return true;
}

/** Selecciona el talismán para toda la fase y aplica sus pasivos inmediatos (Tauro/Leo) + tributo. */
export function elegirTalisman(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  nombre: NombreTalisman
): boolean {
  if (!talismanesDisponibles(jugador).includes(nombre)) return false;

  jugador.talismanesGastados.push(nombre);
  jugador.talismanActivo = nombre;

  // Pasivos inmediatos de PV al activar Tauro o Leo
  if (nombre === 'Tauro') {
    for (const def of jugador.defensas) {
      if (def.pv > 0) def.pv += REGLAS.bonoTauroPvDefensa;
    }
  } else if (nombre === 'Leo') {
    for (const sol of jugador.soldados) {
      sol.pv += REGLAS.bonoLeoPvSoldado;
    }
  }

  // Entrega tributo de la joya (si no está rota) y del talismán
  const clave = claveJoyaDe(estado, nombre);
  if (!jugador.joyasRotas[clave]) {
    jugador.mano.push(tipoJoyaActual(estado) === 'solar' ? 'aumento' : 'proteccion');
  }
  jugador.mano.push(TALISMANES[nombre].tributoPorTurno);

  registrar(estado, `${jugador.nombre} activa el talismán ${nombre}.`);
  return true;
}

/** Indica si un jugador puede invocar una carta de soldado o defensa. */
export function puedeInvocar(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  id: IdCarta
): boolean {
  const def = CARTAS[id];
  if (estado.subfase !== 'JUGANDO' || def.coste > jugador.horas) return false;
  if (def.tipo === 'soldado') return jugador.soldados.length < REGLAS.maxSoldados;
  if (def.tipo === 'defensa') return jugador.defensas.length < REGLAS.maxDefensas;
  return false;
}

/** Invoca un soldado o defensa desde la mano. */
export function invocarCarta(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  indiceMano: number
): boolean {
  const id = jugador.mano[indiceMano];
  if (!id || !puedeInvocar(estado, jugador, id)) return false;

  const def = CARTAS[id];
  jugador.mano.splice(indiceMano, 1);
  jugador.horas -= def.coste;

  const unidad = crearUnidad(estado, jugador, id);
  if (def.tipo === 'soldado') {
    jugador.soldados.push(unidad);
  } else {
    jugador.defensas.push(unidad);
  }

  registrar(
    estado,
    `${jugador.nombre} invoca ${nombreCarta(id, NATURALEZA_LIDER[jugador.lider])}.`
  );
  return true;
}

/**
 * Sacrifica una unidad aliada (soldado o defensa operativa) para obtener
 * 1 hora extra de emergencia en el turno actual. No cede el turno.
 */
export function sacrificarUnidad(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  uid: string
): boolean {
  if (estado.subfase !== 'JUGANDO' || jugador.horas >= REGLAS.horasMaximas) return false;

  const idxSol = jugador.soldados.findIndex((s) => s.uid === uid);
  if (idxSol >= 0) {
    const [sacrificada] = jugador.soldados.splice(idxSol, 1);
    limpiarCoberturasHacia(jugador, sacrificada.uid);
    jugador.descarte.push(sacrificada.id);
    jugador.horas = Math.min(REGLAS.horasMaximas, jugador.horas + REGLAS.horasPorSacrificio);
    registrar(
      estado,
      `${jugador.nombre} sacrifica ${nombreCarta(sacrificada.id, NATURALEZA_LIDER[jugador.lider])} para obtener +${REGLAS.horasPorSacrificio}h.`
    );
    return true;
  }

  const idxDef = jugador.defensas.findIndex((d) => d.uid === uid && d.pv > 0);
  if (idxDef >= 0) {
    const [sacrificada] = jugador.defensas.splice(idxDef, 1);
    jugador.descarte.push(sacrificada.id);
    jugador.horas = Math.min(REGLAS.horasMaximas, jugador.horas + REGLAS.horasPorSacrificio);
    registrar(
      estado,
      `${jugador.nombre} sacrifica ${nombreCarta(sacrificada.id, NATURALEZA_LIDER[jugador.lider])} para obtener +${REGLAS.horasPorSacrificio}h.`
    );
    return true;
  }

  return false;
}

/** Juega una carta gratuita de ataque o protección sobre una unidad aliada. */
export function usarTributoEnUnidad(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  indiceMano: number,
  uidObjetivo: string
): boolean {
  const id = jugador.mano[indiceMano];
  if (
    estado.subfase !== 'JUGANDO' ||
    jugador.bonosUsadosRonda >= REGLAS.maxBonosTierraPorRonda
  ) {
    return false;
  }

  const soldado = jugador.soldados.find((s) => s.uid === uidObjetivo);
  const defensa = jugador.defensas.find((d) => d.uid === uidObjetivo && d.pv > 0);

  if (id === 'aumento') {
    if (!soldado || soldado.atacoEstaRonda) return false;
    soldado.bonusAtaque += REGLAS.valorAumento;
    soldado.animacion = 'buff';
    emitirCambio(estado, soldado, `+${REGLAS.valorAumento} ATQ`, 'atq');
    jugador.mano.splice(indiceMano, 1);
    jugador.bonosUsadosRonda += 1;
    registrar(
      estado,
      `${jugador.nombre} usa Aumento en ${nombreCarta(soldado.id, NATURALEZA_LIDER[jugador.lider])}.`
    );
    return true;
  }

  if (id === 'proteccion') {
    const objetivo = soldado ?? defensa;
    if (!objetivo) return false;
    objetivo.escudo += REGLAS.valorProteccion;
    objetivo.animacion = 'buff';
    emitirCambio(estado, objetivo, `+${REGLAS.valorProteccion} Esc`, 'escudo');
    jugador.mano.splice(indiceMano, 1);
    jugador.bonosUsadosRonda += 1;
    registrar(
      estado,
      `${jugador.nombre} usa Protección en ${nombreCarta(objetivo.id, NATURALEZA_LIDER[jugador.lider])}.`
    );
    return true;
  }

  return false;
}

/** Devuelve los soldados aliados aptos para recibir una hada. */
export function soldadosAptosParaHada(jugador: EstadoJugador, idHada: IdCarta): UnidadEnMesa[] {
  const hada = CARTAS[idHada];
  return jugador.soldados.filter((s) => hada.raza !== 'Día' || !s.atacoEstaRonda);
}

/** Indica si un jugador puede jugar un hada de su mano. */
export function puedeUsarHada(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  idHada: IdCarta
): boolean {
  const def = CARTAS[idHada];
  return (
    estado.subfase === 'JUGANDO' &&
    def.tipo === 'hada' &&
    jugador.horas >= def.coste &&
    soldadosAptosParaHada(jugador, idHada).length > 0
  );
}

/** Cantidad exacta de objetivos requeridos para un hada. */
export function objetivosRequeridosHada(jugador: EstadoJugador, idHada: IdCarta): number {
  const def = CARTAS[idHada];
  const aptos = soldadosAptosParaHada(jugador, idHada);
  return Math.min(def.objetivosHada ?? 1, aptos.length);
}

/** Juega un hada bendiciendo a 1 o 2 soldados aliados. */
export function usarHada(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  indiceMano: number,
  uidsObjetivos: string[]
): boolean {
  const id = jugador.mano[indiceMano];
  if (!id || !puedeUsarHada(estado, jugador, id)) return false;

  const def = CARTAS[id];
  const aptos = soldadosAptosParaHada(jugador, id);
  const requeridos = objetivosRequeridosHada(jugador, id);
  const unicos = new Set(uidsObjetivos);
  if (uidsObjetivos.length !== requeridos || unicos.size !== requeridos) return false;

  const elegidos = uidsObjetivos.map((uid) => aptos.find((s) => s.uid === uid));
  if (elegidos.some((e) => !e)) return false;

  for (const s of elegidos as UnidadEnMesa[]) {
    const val = def.valorBendicion ?? 1;
    s.animacion = 'buff';
    if (def.raza === 'Día') {
      s.bonusAtaque += val;
      emitirCambio(estado, s, `+${val} ATQ`, 'atq');
    } else {
      s.escudo += val;
      emitirCambio(estado, s, `+${val} Esc`, 'escudo');
    }
  }

  jugador.horas -= def.coste;
  jugador.descarte.push(jugador.mano.splice(indiceMano, 1)[0]);
  registrar(
    estado,
    `${jugador.nombre} usa ${def.nombre} sobre ${(elegidos as UnidadEnMesa[])
      .map((s) => nombreCarta(s.id, NATURALEZA_LIDER[jugador.lider]))
      .join(' y ')}.`
  );
  return true;
}

/** Usa el Ariete: 3 daño a defensa operativa (sin destruirla) o destruye una inutilizada (0 PV). */
export function puedeUsarAriete(estado: EstadoPartida, jugador: EstadoJugador): boolean {
  const rival = rivalDe(estado, jugador);
  return (
    estado.subfase === 'JUGANDO' &&
    jugador.horas >= CARTAS.ariete.coste &&
    rival.defensas.length > 0
  );
}

export function usarAriete(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  indiceMano: number,
  uidDefensa?: string
): boolean {
  const rival = rivalDe(estado, jugador);
  if (jugador.mano[indiceMano] !== 'ariete' || !puedeUsarAriete(estado, jugador)) return false;

  const idxDefensa = uidDefensa
    ? rival.defensas.findIndex((d) => d.uid === uidDefensa)
    : (() => {
        const idxInutil = rival.defensas.findIndex((d) => d.pv <= 0);
        return idxInutil >= 0 ? idxInutil : rival.defensas.findIndex((d) => d.pv > 0);
      })();
  if (idxDefensa < 0) return false;

  const objetivo = rival.defensas[idxDefensa];
  jugador.horas -= CARTAS.ariete.coste;
  jugador.descarte.push(jugador.mano.splice(indiceMano, 1)[0]);

  if (objetivo.pv <= 0) {
    const [destruida] = rival.defensas.splice(idxDefensa, 1);
    rival.descarte.push(destruida.id);
    registrar(estado, `${jugador.nombre}: el Ariete destruye ${CARTAS[destruida.id].nombre}.`);
    emitirVisual(estado, {
      tipo: 'interaccion',
      titulo: 'Defensa destruida',
      etiquetaValor: 'KO',
      cartaOrigen: 'ariete',
      cartaDestino: destruida.id,
      esPositivo: false,
      esRival: jugador.indice === 1,
    });
  } else {
    const antes = objetivo.pv;
    objetivo.pv = Math.max(0, objetivo.pv - REGLAS.danioArieteOperativa);
    const danioReal = antes - objetivo.pv;
    objetivo.animacion = 'golpe';
    emitirCambio(
      estado,
      objetivo,
      objetivo.pv <= 0 ? `-${danioReal} Inútil` : `-${danioReal} PV`,
      'danio'
    );
    registrar(
      estado,
      `${jugador.nombre}: el Ariete inflige ${danioReal} de daño a ${CARTAS[objetivo.id].nombre}${
        objetivo.pv <= 0 ? ' (queda inutilizada).' : '.'
      }`
    );
    emitirVisual(estado, {
      tipo: 'interaccion',
      titulo: objetivo.pv <= 0 ? 'Inutilizada' : 'Impacto de Ariete',
      etiquetaValor: `-${danioReal} PV`,
      cartaOrigen: 'ariete',
      cartaDestino: objetivo.id,
      esPositivo: false,
      esRival: jugador.indice === 1,
    });
  }
  return true;
}

/** Lista los IDs únicos de soldados que están en el descarte. */
export function soldadosEnDescarte(jugador: EstadoJugador): IdCarta[] {
  return [...new Set(jugador.descarte.filter((id) => CARTAS[id].tipo === 'soldado'))];
}

/** Revive una carta específica del descarte con PV completos o la mitad. */
function revivirSoldado(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  id: IdCarta,
  mitadVida: boolean
): boolean {
  if (jugador.soldados.length >= REGLAS.maxSoldados) return false;
  const idx = jugador.descarte.indexOf(id);
  if (idx < 0 || CARTAS[id].tipo !== 'soldado') return false;

  jugador.descarte.splice(idx, 1);
  const basePv = CARTAS[id].pv ?? 1;
  const bonoLeo = jugador.talismanActivo === 'Leo' ? REGLAS.bonoLeoPvSoldado : 0;
  const pvFinal = mitadVida ? Math.ceil(basePv / 2) : basePv + bonoLeo;

  jugador.soldados.push(crearUnidad(estado, jugador, id, { pv: pvFinal }));
  return true;
}

/** Lista las joyas cuya habilidad puede recuperarse una vez por partida. */
export function joyasRecuperables(estado: EstadoPartida, jugador: EstadoJugador): ClaveJoya[] {
  const sufijo = `-${tipoJoyaActual(estado)}` as const;
  return jugador.talismanesGastados
    .filter((t) => t !== jugador.talismanActivo || Boolean(jugador.joyasRotas[`${t}${sufijo}`]))
    .map((t) => `${t}${sufijo}` as ClaveJoya)
    .filter((clave) => !jugador.joyasRecuperadas[clave] && !jugador.habilidadPrestada);
}

/** Repara una joya activa rota o presta una habilidad gastada de otro talismán. */
function recuperarJoya(estado: EstadoPartida, jugador: EstadoJugador, clave: ClaveJoya): void {
  jugador.joyasRecuperadas[clave] = true;
  if (jugador.talismanActivo && clave === claveJoyaDe(estado, jugador.talismanActivo)) {
    delete jugador.joyasRotas[clave];
    registrar(estado, `${jugador.nombre} repara la joya de ${clave.replace('-', ' ')}.`);
  } else {
    jugador.habilidadPrestada = clave;
    registrar(
      estado,
      `${jugador.nombre} recupera la habilidad de ${clave.replace('-', ' ')} para un uso.`
    );
  }
}

/** Calcula los objetivos válidos de una habilidad de joya concreta. */
export function objetivosDeHabilidadJoya(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  clave: ClaveJoya
): { unidadesAliadas: UnidadEnMesa[]; unidadesRivales: UnidadEnMesa[]; descarte: IdCarta[]; instantaneo: boolean } {
  const rival = rivalDe(estado, jugador);
  const vacio = { unidadesAliadas: [], unidadesRivales: [], descarte: [], instantaneo: false };

  switch (clave) {
    case 'Aries-solar':
      return {
        ...vacio,
        unidadesAliadas: jugador.soldados.filter((s) => s.atacoEstaRonda && s.turnosDormido === 0),
      };
    case 'Aries-lunar':
      return { ...vacio, unidadesRivales: [...rival.soldados] };
    case 'Tauro-solar':
      return {
        ...vacio,
        unidadesAliadas: jugador.defensas.filter((d) => d.pv < pvMaxEfectivos(jugador, d)),
      };
    case 'Tauro-lunar':
      return {
        ...vacio,
        unidadesAliadas: jugador.defensas.filter((d) => d.pv > 0 && !d.inmune),
      };
    case 'Cáncer-solar':
      return {
        ...vacio,
        unidadesAliadas: jugador.soldados.filter((s) => s.pv < pvMaxEfectivos(jugador, s)),
      };
    case 'Cáncer-lunar':
      return {
        ...vacio,
        descarte: jugador.soldados.length < REGLAS.maxSoldados ? soldadosEnDescarte(jugador) : [],
      };
    case 'Leo-solar':
      return {
        ...vacio,
        instantaneo: jugador.soldados.some((s) => !s.atacoEstaRonda && s.turnosDormido === 0),
      };
    case 'Leo-lunar':
      return {
        ...vacio,
        unidadesRivales: rival.soldados.filter((s) => s.turnosDormido === 0),
      };
  }
}

/** Ejecuta el efecto de una habilidad de joya sobre su objetivo. */
function ejecutarEfectoJoya(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  clave: ClaveJoya,
  objetivo: { uid?: string; idCarta?: IdCarta }
): boolean {
  const rival = rivalDe(estado, jugador);

  switch (clave) {
    case 'Aries-solar': {
      const s = jugador.soldados.find((u) => u.uid === objetivo.uid && u.atacoEstaRonda);
      if (!s) return false;
      s.atacoEstaRonda = false;
      registrar(estado, `${jugador.nombre}: Aries solar permite atacar otra vez a ${CARTAS[s.id].nombre}.`);
      return true;
    }
    case 'Aries-lunar': {
      const r = rival.soldados.find((u) => u.uid === objetivo.uid);
      if (!r) return false;
      registrar(estado, `${jugador.nombre}: Aries lunar golpea a ${CARTAS[r.id].nombre} (${REGLAS.danioAriesLunar}).`);
      herirUnidad(estado, rival, r, REGLAS.danioAriesLunar);
      return true;
    }
    case 'Tauro-solar': {
      const d = jugador.defensas.find((u) => u.uid === objetivo.uid);
      if (!d) return false;
      const antes = d.pv;
      d.pv = pvMaxEfectivos(jugador, d);
      d.animacion = 'buff';
      emitirCambio(estado, d, `+${Math.max(1, d.pv - antes)} PV`, 'cura');
      registrar(estado, `${jugador.nombre}: Tauro solar repara ${CARTAS[d.id].nombre}.`);
      return true;
    }
    case 'Tauro-lunar': {
      const d = jugador.defensas.find((u) => u.uid === objetivo.uid && u.pv > 0);
      if (!d) return false;
      d.inmune = true;
      d.animacion = 'buff';
      emitirCambio(estado, d, 'Inmune', 'escudo');
      registrar(estado, `${jugador.nombre}: Tauro lunar protege ${CARTAS[d.id].nombre}.`);
      return true;
    }
    case 'Cáncer-solar': {
      const s = jugador.soldados.find((u) => u.uid === objetivo.uid);
      if (!s) return false;
      const antes = s.pv;
      s.pv = Math.min(pvMaxEfectivos(jugador, s), s.pv + REGLAS.curaCancerSolar);
      s.animacion = 'buff';
      emitirCambio(estado, s, `+${Math.max(1, s.pv - antes)} PV`, 'cura');
      registrar(estado, `${jugador.nombre}: Cáncer solar cura ${REGLAS.curaCancerSolar} PV a ${CARTAS[s.id].nombre}.`);
      return true;
    }
    case 'Cáncer-lunar': {
      if (!objetivo.idCarta) return false;
      const ok = revivirSoldado(estado, jugador, objetivo.idCarta, true);
      if (ok) registrar(estado, `${jugador.nombre}: Cáncer lunar revive a ${CARTAS[objetivo.idCarta].nombre}.`);
      return ok;
    }
    case 'Leo-solar': {
      for (const s of jugador.soldados) {
        s.bonusAtaque += 1;
        s.animacion = 'buff';
        emitirCambio(estado, s, '+1 ATQ', 'atq');
      }
      registrar(estado, `${jugador.nombre}: Leo solar otorga +1 de ataque a todos sus soldados.`);
      return true;
    }
    case 'Leo-lunar': {
      const r = rival.soldados.find((u) => u.uid === objetivo.uid && u.turnosDormido === 0);
      if (!r) return false;
      r.turnosDormido = REGLAS.turnosDormidoLeoLunar;
      registrar(estado, `${jugador.nombre}: Leo lunar duerme a ${CARTAS[r.id].nombre}.`);
      return true;
    }
  }
}

/** Usa la joya activa del talismán (cuesta 1 hora y la rompe). */
export function usarJoyaActiva(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  objetivo: { uid?: string; idCarta?: IdCarta }
): boolean {
  if (
    estado.subfase !== 'JUGANDO' ||
    !jugador.talismanActivo ||
    jugador.horas < REGLAS.costeHabilidad
  ) {
    return false;
  }
  const clave = claveJoyaDe(estado, jugador.talismanActivo);
  if (jugador.joyasRotas[clave]) return false;

  if (!ejecutarEfectoJoya(estado, jugador, clave, objetivo)) return false;
  jugador.horas -= REGLAS.costeHabilidad;
  jugador.joyasRotas[clave] = true;
  return true;
}

/** Usa una habilidad de joya recuperada previamente por el Enano o Taller. */
export function usarHabilidadPrestada(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  objetivo: { uid?: string; idCarta?: IdCarta }
): boolean {
  if (
    estado.subfase !== 'JUGANDO' ||
    !jugador.habilidadPrestada ||
    jugador.horas < REGLAS.costeHabilidad
  ) {
    return false;
  }
  const clave = jugador.habilidadPrestada;
  if (!ejecutarEfectoJoya(estado, jugador, clave, objetivo)) return false;
  jugador.horas -= REGLAS.costeHabilidad;
  jugador.habilidadPrestada = null;
  return true;
}

/** Encuentra a Orin despierto en la mesa del jugador. */
export function obtenerOrinDisponible(
  jugador: EstadoJugador,
  uidPreferido?: string
): UnidadEnMesa | null {
  if (uidPreferido) {
    const u = jugador.soldados.find(
      (s) => s.uid === uidPreferido && s.id === 'orin' && s.turnosDormido === 0
    );
    if (u) return u;
  }
  return jugador.soldados.find((s) => s.id === 'orin' && s.turnosDormido === 0) ?? null;
}

/** Usa el Martillo de Orin (1 hora): repara defensa o recupera joya; Orin duerme. */
export function usarMartilloOrin(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  uidOrin: string,
  objetivo: { uidDefensa?: string; claveJoya?: ClaveJoya }
): boolean {
  if (estado.subfase !== 'JUGANDO' || jugador.horas < REGLAS.costeHabilidad) return false;
  const orin = obtenerOrinDisponible(jugador, uidOrin);
  if (!orin) return false;

  if (objetivo.claveJoya) {
    if (!joyasRecuperables(estado, jugador).includes(objetivo.claveJoya)) return false;
    jugador.horas -= REGLAS.costeHabilidad;
    orin.turnosDormido = REGLAS.turnosDormidoMartillo;
    recuperarJoya(estado, jugador, objetivo.claveJoya);
    return true;
  }

  if (objetivo.uidDefensa) {
    const def = jugador.defensas.find((d) => d.uid === objetivo.uidDefensa && d.pv <= 0);
    if (!def) return false;
    jugador.horas -= REGLAS.costeHabilidad;
    orin.turnosDormido = REGLAS.turnosDormidoMartillo;
    def.pv = Math.ceil(pvMaxEfectivos(jugador, def) / 2);
    def.animacion = 'buff';
    emitirCambio(estado, def, `+${def.pv} PV`, 'cura');
    registrar(
      estado,
      `${jugador.nombre}: el Martillo de ${nombreCarta('orin', NATURALEZA_LIDER[jugador.lider])} repara ${CARTAS[def.id].nombre}.`
    );
    return true;
  }

  return false;
}

/** Encuentra a la Resucitadora despierta en la mesa. */
export function obtenerResucitadoraDisponible(
  jugador: EstadoJugador,
  uidPreferido?: string
): UnidadEnMesa | null {
  if (uidPreferido) {
    const u = jugador.soldados.find(
      (s) => s.uid === uidPreferido && s.id === 'resucitadora' && s.turnosDormido === 0
    );
    if (u) return u;
  }
  return jugador.soldados.find((s) => s.id === 'resucitadora' && s.turnosDormido === 0) ?? null;
}

/**
 * Usa la habilidad de la Resucitadora (1 hora):
 * - 1 soldado con PV completos, OR
 * - 2 soldados con la mitad de PV.
 * Después queda dormida.
 */
export function usarHabilidadResucitadora(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  uidResucitadora: string,
  idsElegidos: IdCarta[]
): boolean {
  if (estado.subfase !== 'JUGANDO' || jugador.horas < REGLAS.costeHabilidad) return false;
  const resucitadora = obtenerResucitadoraDisponible(jugador, uidResucitadora);
  if (!resucitadora) return false;

  const espacio = REGLAS.maxSoldados - jugador.soldados.length;
  if (idsElegidos.length === 0 || idsElegidos.length > 2 || idsElegidos.length > espacio) {
    return false;
  }

  // Valida que existan todas las copias pedidas en el descarte.
  const descarteCopia = [...jugador.descarte];
  for (const id of idsElegidos) {
    const idx = descarteCopia.indexOf(id);
    if (idx < 0 || CARTAS[id].tipo !== 'soldado') return false;
    descarteCopia.splice(idx, 1);
  }

  const mitadVida = idsElegidos.length === 2;
  for (const id of idsElegidos) {
    revivirSoldado(estado, jugador, id, mitadVida);
  }

  jugador.horas -= REGLAS.costeHabilidad;
  resucitadora.turnosDormido = REGLAS.turnosDormidoResucitadora;
  registrar(
    estado,
    `${jugador.nombre}: Resucitadora revive a ${idsElegidos
      .map((id) => CARTAS[id].nombre)
      .join(' y ')} (${mitadVida ? 'media vida' : 'PV completos'}).`
  );
  return true;
}

/** Edificio asociado a cada acción del pueblo. */
export function edificioDeAccion(accion: AccionPueblo): NombreEdificio {
  switch (accion) {
    case 'reparar':
      return 'Taller del Enano';
    case 'reclutar':
    case 'entregar_torre':
      return 'Campo de entrenamiento';
    default:
      return 'Catedral';
  }
}

/** Indica si un edificio puede ejecutar una acción concreta ahora mismo. */
export function puedeUsarEdificio(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  accion: AccionPueblo
): boolean {
  const ed = edificioDeAccion(accion);
  if (
    estado.subfase !== 'JUGANDO' ||
    !jugador.residentesActivos.includes(ed) ||
    jugador.edificiosUsados[ed] ||
    jugador.horas < REGLAS.costePueblo
  ) {
    return false;
  }

  switch (accion) {
    case 'curar':
      return jugador.soldados.some((s) => s.pv < pvMaxEfectivos(jugador, s));
    case 'revivir':
      return jugador.soldados.length < REGLAS.maxSoldados && soldadosEnDescarte(jugador).length > 0;
    case 'trascender':
      return jugador.soldados.some((s) => !s.trasciende);
    case 'reparar':
      return (
        jugador.defensas.some((d) => d.pv <= 0) || joyasRecuperables(estado, jugador).length > 0
      );
    case 'reclutar':
      return jugador.mazo.some((id) => CARTAS[id].tipo === 'soldado');
    case 'entregar_torre':
      return true;
  }
}

/** Ejecuta una acción de edificio del pueblo (cuesta 2 horas, 1 vez por fase). */
export function usarEdificioPueblo(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  accion: AccionPueblo,
  objetivo: { uidUnidad?: string; idCarta?: IdCarta; claveJoya?: ClaveJoya }
): boolean {
  if (!puedeUsarEdificio(estado, jugador, accion)) return false;
  const ed = edificioDeAccion(accion);

  switch (accion) {
    case 'curar': {
      const s = jugador.soldados.find((u) => u.uid === objetivo.uidUnidad);
      if (!s || s.pv >= pvMaxEfectivos(jugador, s)) return false;
      const antes = s.pv;
      s.pv = pvMaxEfectivos(jugador, s);
      s.animacion = 'buff';
      emitirCambio(estado, s, `+${s.pv - antes} PV`, 'cura');
      registrar(estado, `${jugador.nombre}: Catedral cura por completo a ${CARTAS[s.id].nombre}.`);
      break;
    }
    case 'revivir': {
      if (!objetivo.idCarta || !revivirSoldado(estado, jugador, objetivo.idCarta, true)) return false;
      registrar(
        estado,
        `${jugador.nombre}: Catedral revive a ${CARTAS[objetivo.idCarta].nombre} con media vida.`
      );
      break;
    }
    case 'trascender': {
      const s = jugador.soldados.find((u) => u.uid === objetivo.uidUnidad && !u.trasciende);
      if (!s) return false;
      s.trasciende = true;
      s.animacion = 'buff';
      emitirCambio(estado, s, 'Trasciende', 'escudo');
      registrar(
        estado,
        `${jugador.nombre}: Catedral prepara a ${CARTAS[s.id].nombre} para Trascender.`
      );
      break;
    }
    case 'reparar': {
      if (objetivo.claveJoya) {
        if (!joyasRecuperables(estado, jugador).includes(objetivo.claveJoya)) return false;
        recuperarJoya(estado, jugador, objetivo.claveJoya);
      } else if (objetivo.uidUnidad) {
        const d = jugador.defensas.find((u) => u.uid === objetivo.uidUnidad && u.pv <= 0);
        if (!d) return false;
        d.pv = Math.ceil(pvMaxEfectivos(jugador, d) / 2);
        d.animacion = 'buff';
        emitirCambio(estado, d, `+${d.pv} PV`, 'cura');
        registrar(estado, `${jugador.nombre}: Taller repara ${CARTAS[d.id].nombre}.`);
      } else {
        return false;
      }
      break;
    }
    case 'reclutar': {
      const idx = jugador.mazo.map((id) => CARTAS[id].tipo).lastIndexOf('soldado');
      if (idx < 0) return false;
      const [idReclutado] = jugador.mazo.splice(idx, 1);
      jugador.mano.push(idReclutado);
      registrar(
        estado,
        `${jugador.nombre}: Campo de entrenamiento recluta ${CARTAS[idReclutado].nombre}.`
      );
      break;
    }
    case 'entregar_torre': {
      jugador.mano.push('torre');
      registrar(
        estado,
        `${jugador.nombre}: Campo de entrenamiento entrega una Torre (defensa menor).`
      );
      break;
    }
  }

  jugador.horas -= REGLAS.costePueblo;
  jugador.edificiosUsados[ed] = true;
  return true;
}

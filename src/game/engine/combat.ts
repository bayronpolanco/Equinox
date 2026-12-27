import { REGLAS } from '../config';
import { CARTAS, NATURALEZA_LIDER, nombreCarta } from '../data/cards';
import { EstadoJugador, EstadoPartida, UnidadEnMesa } from '../types';
import {
  bonoFaseDeLider,
  emitirCambio,
  emitirVisual,
  registrar,
  rivalDe,
  sinDefensasOperativas,
} from './state';

/** Encuentra el soldado aliado que actualmente está cubriendo a otra unidad. */
export function obtenerProtectorDe(
  jugador: EstadoJugador,
  uidCubierta: string
): UnidadEnMesa | null {
  return jugador.soldados.find((s) => s.cubriendoUid === uidCubierta) ?? null;
}

/** Quita el bono de +2 PV del Guardián cuando deja de cubrir a un aliado. */
export function quitarBonoCoberturaGuardian(protector: UnidadEnMesa): void {
  if (!protector.cubriendoUid) return;
  protector.cubriendoUid = undefined;
  if (protector.id === 'guardian') {
    protector.pv = Math.max(1, protector.pv - REGLAS.bonoGuardianCubriendo);
  }
}

/** Indica si solo los Guardianes pueden colocarse delante de otro soldado aliado para cubrirlo. */
export function puedeCubrir(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  uidProtector: string,
  uidCubierta: string
): boolean {
  if (estado.subfase !== 'JUGANDO' || uidProtector === uidCubierta) return false;
  const protector = jugador.soldados.find((s) => s.uid === uidProtector);
  const cubierta = jugador.soldados.find((s) => s.uid === uidCubierta);
  if (!protector || !cubierta || protector.id !== 'guardian' || protector.turnosDormido > 0) {
    return false;
  }
  // Evita ciclos mutuos A->B y B->A.
  if (cubierta.cubriendoUid === protector.uid) return false;
  // Si la unidad objetivo ya tiene otro protector distinto, no se apilan dos.
  const otroProtector = obtenerProtectorDe(jugador, uidCubierta);
  if (otroProtector && otroProtector.uid !== protector.uid) return false;
  return true;
}

/** Coloca un Guardián delante de un aliado para absorber todo su daño (pasa de 4 a 6 PV). */
export function cubrirUnidadAliada(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  uidProtector: string,
  uidCubierta: string
): boolean {
  if (!puedeCubrir(estado, jugador, uidProtector, uidCubierta)) return false;
  const protector = jugador.soldados.find((s) => s.uid === uidProtector)!;
  const cubierta = jugador.soldados.find((s) => s.uid === uidCubierta)!;

  const yaEstabaCubriendo = Boolean(protector.cubriendoUid);
  protector.cubriendoUid = cubierta.uid;
  if (!yaEstabaCubriendo) {
    protector.pv += REGLAS.bonoGuardianCubriendo;
  }
  protector.animacion = 'cubre';
  emitirCambio(
    estado,
    protector,
    yaEstabaCubriendo ? 'Cubre' : `+${REGLAS.bonoGuardianCubriendo} PV · Cubre`,
    'cubre'
  );
  const nat = NATURALEZA_LIDER[jugador.lider];
  registrar(
    estado,
    `${jugador.nombre}: Guardián cubre a ${nombreCarta(cubierta.id, nat)} (${protector.pv} PV).`
  );
  return true;
}

/** Retira la posición de cobertura del Guardián (pierde los +2 PV de guardia). */
export function dejarDeCubrir(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  uidProtector: string
): boolean {
  const protector = jugador.soldados.find((s) => s.uid === uidProtector);
  if (!protector || !protector.cubriendoUid) return false;
  quitarBonoCoberturaGuardian(protector);
  protector.animacion = 'entra';
  emitirCambio(estado, protector, `-${REGLAS.bonoGuardianCubriendo} PV`, 'danio');
  registrar(
    estado,
    `${jugador.nombre}: Guardián deja de cubrir (${protector.pv} PV).`
  );
  return true;
}

/** Limpia referencias de cobertura apuntando a una unidad que salió del campo. */
export function limpiarCoberturasHacia(jugador: EstadoJugador, uid: string): void {
  for (const s of jugador.soldados) {
    if (s.cubriendoUid === uid) {
      quitarBonoCoberturaGuardian(s);
    }
  }
}

/** Indica si dos Arqueros aliados pueden superponerse para formar Arqueros gemelos (6 daño). */
export function puedeUnirArqueros(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  uidOrigen: string,
  uidDestino: string
): boolean {
  if (estado.subfase !== 'JUGANDO' || uidOrigen === uidDestino) return false;
  const a = jugador.soldados.find((s) => s.uid === uidOrigen);
  const b = jugador.soldados.find((s) => s.uid === uidDestino);
  if (!a || !b) return false;
  if (a.id !== 'lancero' || b.id !== 'lancero') return false;
  if (a.arquerosGemelos || b.arquerosGemelos) return false;
  if (a.turnosDormido > 0 || b.turnosDormido > 0) return false;
  return true;
}

/** Superpone dos Arqueros aliados en Arqueros gemelos (6 de daño, o 3 y 3 entre 2 rivales). */
export function unirArquerosGemelos(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  uidOrigen: string,
  uidDestino: string
): boolean {
  if (!puedeUnirArqueros(estado, jugador, uidOrigen, uidDestino)) return false;
  const idxOrigen = jugador.soldados.findIndex((s) => s.uid === uidOrigen);
  const destino = jugador.soldados.find((s) => s.uid === uidDestino);
  if (idxOrigen < 0 || !destino) return false;

  const [origen] = jugador.soldados.splice(idxOrigen, 1);
  limpiarCoberturasHacia(jugador, origen.uid);

  const pvCombinado = Math.min(6, origen.pv + destino.pv);
  destino.arquerosGemelos = true;
  destino.pvMaxBase = 6;
  destino.pv = pvCombinado;
  destino.bonusAtaque += origen.bonusAtaque;
  destino.escudo += origen.escudo;
  destino.mantoTrascender = Math.max(destino.mantoTrascender, origen.mantoTrascender);
  destino.atacoEstaRonda = origen.atacoEstaRonda || destino.atacoEstaRonda;
  destino.trasciende = origen.trasciende || destino.trasciende;
  destino.animacion = 'buff';

  emitirCambio(estado, destino, '¡Gemelos 6 ATQ!', 'atq');
  registrar(
    estado,
    `${jugador.nombre}: ¡dos Arqueros se unen y forman Arqueros gemelos (${pvCombinado} PV, 6 de daño)!`
  );
  return true;
}

/** Calcula el ataque efectivo de un soldado (incluye Arqueros gemelos, bonus, fase y pasivo de Aries). */
export function ataqueEfectivoDe(
  estado: EstadoPartida,
  atacanteJugador: EstadoJugador,
  soldado: UnidadEnMesa,
  incluirAries = true
): number {
  const base = soldado.arquerosGemelos
    ? REGLAS.ataqueArquerosGemelos
    : CARTAS[soldado.id].ataque ?? 0;
  const bonoAries =
    incluirAries &&
    atacanteJugador.talismanActivo === 'Aries' &&
    !atacanteJugador.primerAtaqueAriesUsado
      ? REGLAS.bonoAriesPrimerAtaque
      : 0;
  return base + soldado.bonusAtaque + bonoFaseDeLider(estado, atacanteJugador) + bonoAries;
}

/** Calcula el daño final que recibiría un objetivo (soldado o defensa rival). */
export function calcularDanioAUnidad(
  estado: EstadoPartida,
  atacanteJugador: EstadoJugador,
  atacante: UnidadEnMesa,
  objetivo: UnidadEnMesa,
  defensorJugador: EstadoJugador
): number {
  if (objetivo.inmune) return 0;

  let danio =
    ataqueEfectivoDe(estado, atacanteJugador, atacante, true) -
    bonoFaseDeLider(estado, defensorJugador);

  const esDefensaObjetivo = defensorJugador.defensas.some((d) => d.uid === objetivo.uid);
  if (esDefensaObjetivo) {
    if (atacante.id === 'orin') {
      danio += REGLAS.bonoOrinVsDefensa;
    } else {
      danio -= REGLAS.penalizacionNoEnanoVsDefensa;
    }
  }

  const esSoldadoObjetivo = defensorJugador.soldados.some((s) => s.uid === objetivo.uid);
  if (esSoldadoObjetivo && !sinDefensasOperativas(defensorJugador)) {
    danio -= REGLAS.reduccionConDefensa;
  }

  return Math.max(0, danio);
}

/** Aplica daño a una unidad respetando inmunidad, escudo de Trascender y protección. */
export function herirUnidad(
  estado: EstadoPartida,
  dueno: EstadoJugador,
  objetivo: UnidadEnMesa,
  danioInicial: number
): void {
  if (objetivo.inmune) {
    registrar(estado, `${nombreCarta(objetivo.id, NATURALEZA_LIDER[dueno.lider])} bloquea todo el daño.`);
    return;
  }

  let restante = danioInicial;

  if (objetivo.mantoTrascender > 0 && restante > 0) {
    const absorbido = Math.min(restante, objetivo.mantoTrascender);
    objetivo.mantoTrascender -= absorbido;
    restante -= absorbido;
    registrar(estado, `El escudo de Trascender absorbe ${absorbido}.`);
  }

  if (objetivo.escudo > 0 && restante > 0) {
    const absorbido = Math.min(restante, objetivo.escudo);
    objetivo.escudo -= absorbido;
    restante -= absorbido;
    registrar(estado, `La protección absorbe ${absorbido}.`);
  }

  objetivo.pv = Math.max(0, objetivo.pv - restante);
  objetivo.animacion = 'golpe';
  if (danioInicial > 0) {
    objetivo.ultimoDanio = restante;
    emitirCambio(
      estado,
      objetivo,
      restante > 0 ? `-${restante} PV` : 'Bloq.',
      'danio'
    );
  }

  if (objetivo.pv <= 0) {
    const idxSoldado = dueno.soldados.findIndex((s) => s.uid === objetivo.uid);
    if (idxSoldado >= 0) {
      dueno.soldados.splice(idxSoldado, 1);
      limpiarCoberturasHacia(dueno, objetivo.uid);
      dueno.descarte.push(objetivo.id);
      registrar(
        estado,
        `${nombreCarta(objetivo.id, NATURALEZA_LIDER[dueno.lider])} de ${dueno.nombre} cae al descarte.`
      );
    } else {
      registrar(
        estado,
        `${nombreCarta(objetivo.id, NATURALEZA_LIDER[dueno.lider])} de ${dueno.nombre} queda inutilizada.`
      );
    }
  }
}

/** Indica si un soldado puede declarar un ataque ahora mismo. */
export function puedeAtacar(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  soldado: UnidadEnMesa
): boolean {
  return (
    estado.subfase === 'JUGANDO' &&
    !soldado.atacoEstaRonda &&
    soldado.turnosDormido === 0 &&
    jugador.horas >= REGLAS.costeAtacar
  );
}

/** Ejecuta un ataque contra un soldado, defensa operativa o el pueblo enemigo (uidObjetivo === null). */
export function ejecutarAtaque(
  estado: EstadoPartida,
  atacanteJugador: EstadoJugador,
  uidAtacante: string,
  uidObjetivo: string | null
): boolean {
  const soldado = atacanteJugador.soldados.find((s) => s.uid === uidAtacante);
  if (!soldado || !puedeAtacar(estado, atacanteJugador, soldado)) return false;

  const defensorJugador = rivalDe(estado, atacanteJugador);
  const usoAries =
    atacanteJugador.talismanActivo === 'Aries' && !atacanteJugador.primerAtaqueAriesUsado;

  if (uidObjetivo === null) {
    if (!sinDefensasOperativas(defensorJugador)) return false;

    const danio = ataqueEfectivoDe(estado, atacanteJugador, soldado, true);
    atacanteJugador.horas -= REGLAS.costeAtacar;
    soldado.atacoEstaRonda = true;
    soldado.bonusAtaque = 0;
    quitarBonoCoberturaGuardian(soldado);
    soldado.animacion = 'ataca';
    if (usoAries) atacanteJugador.primerAtaqueAriesUsado = true;

    defensorJugador.pv = Math.max(0, defensorJugador.pv - danio);
    estado.contadorUid += 1;
    estado.ataqueDirecto = {
      uid: estado.contadorUid,
      atacanteId: soldado.id,
      atacanteUid: soldado.uid,
      defensorIndice: defensorJugador.indice,
      objetivoUid: null,
      esRival: atacanteJugador.indice === 1,
      danio,
      esMuerte: defensorJugador.pv <= 0,
    };
    emitirVisual(estado, {
      tipo: 'interaccion',
      titulo: 'Ataque al castillo',
      etiquetaValor: `-${danio} PV`,
      cartaOrigen: soldado.id,
      esPositivo: false,
      esRival: atacanteJugador.indice === 1,
    });
    registrar(
      estado,
      `${atacanteJugador.nombre}: ${nombreCarta(soldado.id, NATURALEZA_LIDER[atacanteJugador.lider])} ataca el castillo (${danio} de daño).`
    );

    if (defensorJugador.pv <= 0) {
      estado.subfase = 'FIN';
      estado.ganador = atacanteJugador.indice;
      registrar(
        estado,
        atacanteJugador.indice === 0 ? '¡Has ganado la partida!' : 'El rival ha ganado la partida.'
      );
    }
    return true;
  }

  const objetivoOriginal =
    defensorJugador.soldados.find((s) => s.uid === uidObjetivo) ??
    defensorJugador.defensas.find((d) => d.uid === uidObjetivo && d.pv > 0);
  if (!objetivoOriginal) return false;

  // Si el objetivo está siendo cubierto por un aliado, todo el daño se redirige al protector (sin sobrante).
  const protector = defensorJugador.soldados.some((s) => s.uid === objetivoOriginal.uid)
    ? obtenerProtectorDe(defensorJugador, objetivoOriginal.uid)
    : null;
  const objetivo = protector ?? objetivoOriginal;

  const danio = calcularDanioAUnidad(estado, atacanteJugador, soldado, objetivo, defensorJugador);
  atacanteJugador.horas -= REGLAS.costeAtacar;
  soldado.atacoEstaRonda = true;
  soldado.bonusAtaque = 0;
  quitarBonoCoberturaGuardian(soldado);
  soldado.animacion = 'ataca';
  if (usoAries) atacanteJugador.primerAtaqueAriesUsado = true;

  const natAtq = NATURALEZA_LIDER[atacanteJugador.lider];
  const natDef = NATURALEZA_LIDER[defensorJugador.lider];
  if (protector) {
    registrar(
      estado,
      `¡Guardián cubre a ${nombreCarta(objetivoOriginal.id, natDef)} y absorbe ${danio} de daño!`
    );
  } else {
    registrar(
      estado,
      `${atacanteJugador.nombre}: ${soldado.arquerosGemelos ? 'Arqueros gemelos' : nombreCarta(soldado.id, natAtq)} hace ${danio} de daño a ${nombreCarta(objetivo.id, natDef)}.`
    );
  }

  herirUnidad(estado, defensorJugador, objetivo, danio);
  estado.contadorUid += 1;
  estado.ataqueDirecto = {
    uid: estado.contadorUid,
    atacanteId: soldado.id,
    atacanteUid: soldado.uid,
    defensorIndice: defensorJugador.indice,
    objetivoUid: objetivo.uid,
    esRival: atacanteJugador.indice === 1,
    danio,
    esMuerte: objetivo.pv <= 0,
  };
  emitirVisual(estado, {
    tipo: 'interaccion',
    titulo: protector
      ? objetivo.pv <= 0
        ? 'Cubre · KO'
        : '¡Cubierta!'
      : objetivo.pv <= 0
        ? 'Eliminada'
        : 'Choque',
    etiquetaValor: objetivo.pv <= 0 ? `-${danio} KO` : `-${danio}`,
    cartaOrigen: soldado.id,
    cartaDestino: objetivo.id,
    esPositivo: false,
    esRival: atacanteJugador.indice === 1,
  });
  return true;
}

/** Calcula el daño de una flecha dividida (3 base) de Arqueros gemelos sobre un objetivo. */
function calcularDanioFlechaDividida(
  estado: EstadoPartida,
  atacanteJugador: EstadoJugador,
  defensorJugador: EstadoJugador,
  objetivo: UnidadEnMesa
): number {
  if (objetivo.inmune) return 0;
  let danio = REGLAS.danioArquerosGemelosDividido - bonoFaseDeLider(estado, defensorJugador);
  const esDefensa = defensorJugador.defensas.some((d) => d.uid === objetivo.uid);
  if (esDefensa) {
    danio -= REGLAS.penalizacionNoEnanoVsDefensa;
  }
  const esSoldado = defensorJugador.soldados.some((s) => s.uid === objetivo.uid);
  if (esSoldado && !sinDefensasOperativas(defensorJugador)) {
    danio -= REGLAS.reduccionConDefensa;
  }
  return Math.max(0, danio);
}

/**
 * Ejecuta un ataque dividido de Arqueros gemelos: 3 de daño a un objetivo rival
 * y 3 de daño a un segundo objetivo rival (o al castillo si no hay defensas).
 */
export function ejecutarAtaqueDivididoGemelos(
  estado: EstadoPartida,
  atacanteJugador: EstadoJugador,
  uidAtacante: string,
  uidObjetivo1: string | null,
  uidObjetivo2: string | null
): boolean {
  const soldado = atacanteJugador.soldados.find((s) => s.uid === uidAtacante);
  if (!soldado || !soldado.arquerosGemelos || !puedeAtacar(estado, atacanteJugador, soldado)) {
    return false;
  }
  const defensorJugador = rivalDe(estado, atacanteJugador);
  if (uidObjetivo1 === uidObjetivo2) return false;

  const resolverObj = (uid: string | null): UnidadEnMesa | 'castillo' | null => {
    if (uid === null) {
      return sinDefensasOperativas(defensorJugador) ? 'castillo' : null;
    }
    const orig =
      defensorJugador.soldados.find((s) => s.uid === uid) ??
      defensorJugador.defensas.find((d) => d.uid === uid && d.pv > 0);
    if (!orig) return null;
    const prot = defensorJugador.soldados.some((s) => s.uid === orig.uid)
      ? obtenerProtectorDe(defensorJugador, orig.uid)
      : null;
    return prot ?? orig;
  };

  const o1 = resolverObj(uidObjetivo1);
  const o2 = resolverObj(uidObjetivo2);
  if (!o1 || !o2) return false;

  atacanteJugador.horas -= REGLAS.costeAtacar;
  soldado.atacoEstaRonda = true;
  soldado.bonusAtaque = 0;
  soldado.animacion = 'ataca';

  const aplicar = (obj: UnidadEnMesa | 'castillo') => {
    if (obj === 'castillo') {
      defensorJugador.pv = Math.max(0, defensorJugador.pv - REGLAS.danioArquerosGemelosDividido);
      return { danio: REGLAS.danioArquerosGemelosDividido, uid: null as string | null, esMuerte: defensorJugador.pv <= 0 };
    }
    const danio = calcularDanioFlechaDividida(estado, atacanteJugador, defensorJugador, obj);
    herirUnidad(estado, defensorJugador, obj, danio);
    return { danio, uid: obj.uid, esMuerte: obj.pv <= 0 };
  };

  const r1 = aplicar(o1);
  const r2 = aplicar(o2);

  estado.contadorUid += 1;
  estado.ataqueDirecto = {
    uid: estado.contadorUid,
    atacanteId: soldado.id,
    atacanteUid: soldado.uid,
    defensorIndice: defensorJugador.indice,
    objetivoUid: r2.uid,
    esRival: atacanteJugador.indice === 1,
    danio: r2.danio,
    esMuerte: r2.esMuerte,
  };
  registrar(
    estado,
    `${atacanteJugador.nombre}: Arqueros gemelos dividen su salva (${r1.danio} y ${r2.danio} de daño).`
  );

  if (defensorJugador.pv <= 0) {
    estado.subfase = 'FIN';
    estado.ganador = atacanteJugador.indice;
    registrar(
      estado,
      atacanteJugador.indice === 0 ? '¡Has ganado la partida!' : 'El rival ha ganado la partida.'
    );
  }
  return true;
}

/** Aplica el pasivo de Cáncer (cura 1 PV al soldado más herido al comenzar la ronda). */
export function aplicarPasivoCancer(estado: EstadoPartida, jugador: EstadoJugador): void {
  if (jugador.talismanActivo !== 'Cáncer') return;
  const heridos = jugador.soldados
    .map((s) => ({ s, faltante: s.pvMaxBase - s.pv }))
    .filter((item) => item.faltante > 0)
    .sort((a, b) => b.faltante - a.faltante);

  if (heridos.length === 0) return;
  const target = heridos[0].s;
  target.pv += REGLAS.curaCancerPasivo;
  target.animacion = 'buff';
  emitirCambio(estado, target, `+${REGLAS.curaCancerPasivo} PV`, 'cura');
  registrar(
    estado,
    `${jugador.nombre}: pasivo de Cáncer cura ${REGLAS.curaCancerPasivo} PV a ${nombreCarta(target.id, NATURALEZA_LIDER[jugador.lider])}.`
  );
}

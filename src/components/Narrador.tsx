import React, { useEffect, useRef, useState } from 'react';

/** Convierte cada línea del registro de la partida en un pasaje de la crónica. */
const RELATOS: [number, RegExp, string[]][] = [
  [9, /Ganaste|Has ganado/, ['Los astros se inclinan ante ti. Tu pueblo cantará esta victoria por mil lunas.']],
  [9, /Ganó el rival|El rival ha ganado/, ['El castillo calla. La noche recordará este día, héroe caído.']],
  [9, /Empate/, ['Sol y Luna quedan en tablas. Ninguna corona se alza esta vez.']],
  [8, /Comienza (.+?)\. Primer turno: (.+)\./, ['Se abre la crónica: $1. El primer paso es de $2.']],
  [8, /Llega el Equinoccio/, ['¡El cielo se parte en dos! Ha llegado el Equinoccio y los legendarios despiertan.']],
  [7, /Cae el líder de (.+?):/, ['¡Un legendario se desploma del firmamento! El castillo de $1 tiembla.']],
  [7, /^(.+) de (.+) cae al descarte/, ['$1 exhala su último aliento. $2 pierde a uno de los suyos.', 'Cae $1, y su nombre queda escrito en las estrellas.']],
  [7, /^(.+) de (.+) queda inutilizada/, ['Las piedras ceden: $1 de $2 se derrumba entre polvo y gritos.']],
  [6, /^(.+?): (.+?) ataca el castillo \((\d+)/, ['¡$2 irrumpe hasta las murallas! El castillo sufre $3 de daño.']],
  [6, /Guardián cubre a (.+?) y absorbe (\d+)/, ['¡El Guardián se interpone! Recibe $2 de daño para salvar a $1.']],
  [6, /^(.+?): (.+?) hace (\d+) de daño a (.+)\./, ['$2 se lanza sobre $4 y le arranca $3 puntos de vida.', '¡Acero contra carne! $2 hiere a $4 con furia: $3 de daño.', 'Bajo los astros, $2 descarga su golpe sobre $4.']],
  [6, /Arqueros gemelos dividen/, ['Dos flechas gemelas silban en la penumbra y buscan dos corazones.']],
  [6, /Ariete/, ['El ariete embiste y la piedra cruje como un trueno.']],
  [5, /Cambio de fase: (.+)\./, ['El cielo gira. Comienza $1.']],
  [5, /^(.+) activa el talismán (.+)\./, ['$1 alza el talismán de $2, y las constelaciones responden.']],
  [5, /revive/, ['Desde las sombras, un caído vuelve a respirar.']],
  [4, /^(.+) invoca (.+)\./, ['$1 llama a las armas: $2 pisa el campo de batalla.', 'Un cuerno resuena. $2 acude al llamado de $1.']],
  [4, /^(.+) sacrifica (.+?) para/, ['$1 entrega a $2 a cambio de tiempo. Un precio amargo.']],
  [4, /trasciende/, ['Una luz antigua envuelve a un guerrero: ha trascendido.']],
  [3, /forman Arqueros gemelos/, ['Dos arqueros tensan como uno solo. Nacen los gemelos.']],
  [3, /cubre a (.+?) \(/, ['El Guardián planta su escudo delante de $1.']],
  [3, /repara|Protección|protege|absorbe|bloquea/, ['Los escudos resisten. La esperanza aún no se quiebra.']],
  [3, /cura/, ['Una brisa sanadora cierra las heridas.']],
  [2, /pasa en esta ronda/, ['Cae un silencio tenso sobre el campo. Alguien aguarda su momento.']],
];

function narrar(lineas: string[]): string | null {
  let mejor: { peso: number; texto: string } | null = null;
  for (const linea of lineas) {
    for (const [peso, patron, frases] of RELATOS) {
      const m = linea.match(patron);
      if (!m) continue;
      if (!mejor || peso > mejor.peso) {
        const frase = frases[Math.floor(Math.random() * frases.length)];
        mejor = { peso, texto: frase.replace(/\$(\d)/g, (_, n) => m[Number(n)] ?? '') };
      }
      break;
    }
  }
  return mejor?.texto ?? null;
}

interface NarradorProps {
  registro: string[];
  voz: boolean;
}

export const Narrador: React.FC<NarradorProps> = ({ registro, voz }) => {
  const [relato, setRelato] = useState<string | null>(null);
  const previas = useRef<string[]>([]);

  useEffect(() => {
    // Las líneas nuevas entran al principio del registro.
    const antes = previas.current.slice(0, 3).join('|');
    let nuevas = registro;
    if (antes) {
      const corte = registro.findIndex(
        (_, i) => registro.slice(i, i + Math.min(3, previas.current.length)).join('|') === antes
      );
      if (corte >= 0) nuevas = registro.slice(0, corte);
    }
    previas.current = registro;
    const texto = narrar([...nuevas].reverse());
    if (texto) setRelato(texto);
  }, [registro.join('|')]);

  useEffect(() => {
    if (!relato) return;
    if (voz && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const locucion = new SpeechSynthesisUtterance(relato);
      locucion.lang = 'es-ES';
      locucion.pitch = 0.7;
      locucion.rate = 0.95;
      window.speechSynthesis.speak(locucion);
    }
    const id = window.setTimeout(() => setRelato(null), 6500);
    return () => window.clearTimeout(id);
  }, [relato, voz]);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  if (!relato) return null;
  return (
    <div className="eq-narrador eq-anim-fade" aria-live="polite">
      {relato}
    </div>
  );
};

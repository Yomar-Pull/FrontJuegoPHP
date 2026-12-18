import { esRayada, tonoBola } from '../api/juegos.js'

// Las bolas de un equipo en billar. "modo" es cómo se juega:
// - "todos" (todos contra todos): cada equipo protege sus bolas. Tocar una la marca perdida y queda con una cruz.
// - "bola8": la mesa empieza abierta: cada equipo ve las 15 bolas. La primera que mete un equipo decide su grupo
//   (lisas o rayadas) y el otro equipo se queda con el otro. Tocar una la marca metida y queda con un ✓.
//   La 8 es de los dos: sale al final de cada lista, bloqueada hasta que ese equipo mete todas las suyas.
// Marcar puede quien anota. Devolver una bola a la mesa, solo quien organiza.
export default function Bolas({ bolas, modo = 'todos', equipoId, puedeMarcar, puedeCorregir, ocupado, marcar }) {
    const bola8 = modo === 'bola8'
    const ocho = bola8 ? bolas.find((b) => b.numero === 8) : null
    const propias = bolas.filter((b) => b !== ocho)
    // La 8 siempre al final, también después de las rayadas
    const enOrden = ocho ? [...propias, ocho] : bolas
    const fuera = propias.filter((b) => b.perdida).length
    const quedan = propias.length - fuera
    const conLaOcho = ocho?.perdida && ocho.equipo_id === equipoId
    const abierta = bola8 && propias.every((b) => b.equipo_id == null)

    let cuenta = quedan ? `QUEDAN ${quedan} DE ${propias.length}` : 'ELIMINADO'
    if (bola8) {
        const tipo = propias.some((b) => esRayada(b.numero)) ? 'RAYADAS' : 'LISAS'
        cuenta = conLaOcho ? '¡LA 8 ES SUYA!' : abierta ? 'MESA ABIERTA' : !quedan && !ocho?.perdida ? '¡A LA 8!' : `${tipo} ${fuera} DE ${propias.length}`
    }

    return (
        <div className={abierta ? 'bolas-equipo abierta' : 'bolas-equipo'}>
            <p className={`bolas-cuenta${!bola8 && !quedan ? ' eliminado' : ''}${conLaOcho || (bola8 && !quedan && !ocho?.perdida) ? ' a-la-ocho' : ''}`}>{cuenta}</p>
            <ul className="bolas">
                {enOrden.map((bola) => {
                    const esOcho = bola === ocho
                    // La 8 de bola 8: este equipo la puede meter cuando ya no le quedan bolas, y solo la devuelve quien la metió
                    const mia = !esOcho || bola.equipo_id === equipoId
                    const bloqueada = esOcho && !bola.perdida && quedan > 0
                    const puede = bola.perdida ? puedeCorregir && mia : puedeMarcar && !bloqueada
                    const palabra = bola8 ? 'metida' : 'perdida'
                    const clase = `bola${esRayada(bola.numero) ? ' rayada' : ''}${bola.perdida ? ` ${palabra}` : ''}${bloqueada ? ' bloqueada' : ''}`
                    let estado = `Bola ${bola.numero}, ${bola.perdida ? palabra : 'en la mesa'}`
                    if (bloqueada) estado += '. Va al final, cuando el equipo meta todas las suyas'
                    else if (abierta) estado += `. Si este equipo la mete, se queda con las ${bola.numero < 8 ? 'lisas' : 'rayadas'}`
                    else if (esOcho && bola.perdida && !mia) estado += ' por el otro equipo'
                    const accion = bola.perdida ? 'Devolver a la mesa' : `Marcar como ${palabra}`
                    return (
                        <li key={bola.id}>
                            {puede ? (
                                <button
                                    type="button"
                                    className={clase}
                                    style={{ '--bola': tonoBola(bola.numero) }}
                                    disabled={ocupado}
                                    onClick={() => marcar(bola, !bola.perdida, bola8 ? equipoId : undefined)}
                                    aria-label={`${estado}. ${accion}`}
                                >
                                    <span>{bola.numero}</span>
                                </button>
                            ) : (
                                <span className={clase} style={{ '--bola': tonoBola(bola.numero) }} role="img" aria-label={estado} title={bloqueada ? 'La 8 va al final' : undefined}>
                                    <span>{bola.numero}</span>
                                </span>
                            )}
                        </li>
                    )
                })}
            </ul>
        </div>
    )
}

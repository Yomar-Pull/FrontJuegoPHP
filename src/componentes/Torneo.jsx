import { useEffect, useRef, useState } from 'react'
import { puntosDe } from './Equipo.jsx'

// La tabla del torneo de todos contra todos: las posiciones (partidos ganados), los cruces (quién juega contra quién)
// y cada partido con su resultado.
// Se actualiza sola, porque la partida consulta la API cada 2 segundos.
// "corregir" solo lo recibe quien organiza: sale el botón CORREGIR en los partidos que ya terminaron.
// "meta" son los puntos para ganar un partido, si los hay.
export default function Torneo({ equipos, partidos, meta, corregir, cerrar }) {
    const ventana = useRef(null)
    const [corrigiendo, setCorrigiendo] = useState(null)
    // Con un desempate armado, los partidos de antes ya no se corrigen: se armó con esos resultados
    const ultimaSerie = Math.max(...partidos.map((p) => p.serie))
    const seCorrige = (partido) => corregir && partido.estado === 'finalizado' && partido.serie === ultimaSerie
    const nombre = (id) => equipos.find((e) => e.id === id)?.nombre ?? 'Un equipo'
    const posiciones = [...equipos].sort((a, b) => puntosDe(b) - puntosDe(a))

    useEffect(() => {
        const abierta = ventana.current
        abierta.showModal()
        return () => abierta.close()
    }, [])

    function estado(partido) {
        if (partido.estado === 'en_juego') return 'Jugando ahora'
        if (partido.estado === 'pendiente') return 'Por jugar'
        return partido.ganador_id ? `Ganó ${nombre(partido.ganador_id)}` : 'Empate'
    }

    return (
        <dialog ref={ventana} className="terminar cambios torneo" aria-labelledby="torneo-titulo" onCancel={(e) => { e.preventDefault(); cerrar() }}>
            <p id="torneo-titulo" className="terminar-titulo">Torneo</p>
            <p className="torneo-parte">Partidos ganados</p>
            <ol className="torneo-posiciones">
                {posiciones.map((equipo) => (
                    <li key={equipo.id} className={puntosDe(equipo) === puntosDe(posiciones[0]) ? 'primero' : ''}>
                        <span>{equipo.nombre}</span>
                        <b>{puntosDe(equipo)}</b>
                    </li>
                ))}
            </ol>
            <p className="torneo-parte">Cruces</p>
            <Cruces equipos={equipos} partidos={partidos} />
            <p className="torneo-parte">Partidos</p>
            <ul>
                {partidos.map((partido) => (
                    <li key={partido.id} className={partido.estado === 'en_juego' ? 'jugando' : ''}>
                        <span>
                            {nombre(partido.equipo_a_id)} <em>vs</em> {nombre(partido.equipo_b_id)}
                            <small>{partido.desempate && 'Desempate · '}{estado(partido)}</small>
                        </span>
                        {partido.estado !== 'pendiente' && <b>{partido.puntos_a} - {partido.puntos_b}</b>}
                        {seCorrige(partido) && corrigiendo !== partido.id && (
                            <button type="button" className="torneo-corregir" onClick={() => setCorrigiendo(partido.id)} aria-label={`Corregir ${nombre(partido.equipo_a_id)} contra ${nombre(partido.equipo_b_id)}`}>CORREGIR</button>
                        )}
                        {seCorrige(partido) && corrigiendo === partido.id && (
                            <Correccion partido={partido} nombre={nombre} meta={meta} guardar={corregir} cerrar={() => setCorrigiendo(null)} />
                        )}
                    </li>
                ))}
            </ul>
            {corregir && ultimaSerie > 0 && <p className="torneo-nota">Los partidos de antes del desempate ya no se corrigen.</p>}
            <div className="terminar-botones uno">
                <button type="button" onClick={cerrar} autoFocus>LISTO</button>
            </div>
        </dialog>
    )
}

// Los puntos de un partido terminado, con -1 y +1 para cada equipo. Nada cambia hasta tocar GUARDAR.
function Correccion({ partido, nombre, meta, guardar, cerrar }) {
    const caja = useRef(null)
    const [puntos, setPuntos] = useState([partido.puntos_a, partido.puntos_b])
    const [enviando, setEnviando] = useState(false)
    const [error, setError] = useState('')
    const lados = [partido.equipo_a_id, partido.equipo_b_id]
    const [a, b] = puntos
    const iguales = a === partido.puntos_a && b === partido.puntos_b
    const losDosLlegan = Boolean(meta) && a === meta && b === meta
    const sumar = (lado, cantidad) => setPuntos(puntos.map((p, i) => (i === lado ? p + cantidad : p)))

    // Al abrirse baja hasta que se vea entera, con GUARDAR incluido
    useEffect(() => {
        caja.current.focus({ preventScroll: true })
        caja.current.scrollIntoView({ block: 'nearest' })
    }, [])

    async function aceptar() {
        setEnviando(true)
        setError('')
        try {
            await guardar(partido, a, b)
            cerrar()
        } catch (e) {
            setError(e.message)
            setEnviando(false)
        }
    }

    return (
        <div ref={caja} tabIndex={-1} className="torneo-correccion">
            {lados.map((id, lado) => (
                <div key={id} role="group" aria-label={nombre(id)}>
                    <span>{nombre(id)}</span>
                    <button type="button" disabled={enviando || puntos[lado] < 1} onClick={() => sumar(lado, -1)} aria-label={`Quitar un punto a ${nombre(id)}`}>-1</button>
                    <b>{puntos[lado]}</b>
                    <button type="button" disabled={enviando || (Boolean(meta) && puntos[lado] >= meta)} onClick={() => sumar(lado, 1)} aria-label={`Sumar un punto a ${nombre(id)}`}>+1</button>
                </div>
            ))}
            <small role="status">{losDosLlegan ? `Los dos no pueden llegar a ${meta}.` : a === b ? 'Queda en empate.' : `Gana ${nombre(lados[a > b ? 0 : 1])}.`}</small>
            {error && <small className="error" role="alert">{error}</small>}
            <div className="torneo-guardar">
                <button type="button" className="suave" disabled={enviando} onClick={cerrar}>CANCELAR</button>
                <button type="button" disabled={enviando || iguales || losDosLlegan} onClick={aceptar}>{enviando ? 'ESPERA...' : 'GUARDAR'}</button>
            </div>
        </div>
    )
}

// Los cruces, como la tabla del documento: cada equipo juega una sola vez contra cada uno de los otros.
// Arriba de la diagonal va el partido de esa pareja (por jugar, jugando o su resultado, visto desde el equipo de la fila).
// La diagonal (un equipo contra sí mismo) y lo de abajo (la misma pareja otra vez) no se juegan.
// Los desempates no van aquí: están en la lista de partidos.
function Cruces({ equipos, partidos }) {
    const primeraVuelta = partidos.filter((p) => p.serie === 0)
    const partidoDe = (a, b) => primeraVuelta.find((p) => (p.equipo_a_id === a && p.equipo_b_id === b) || (p.equipo_a_id === b && p.equipo_b_id === a))

    function casilla(fila, columna) {
        const partido = partidoDe(fila.id, columna.id)
        const contra = `${fila.nombre} contra ${columna.nombre}`
        if (!partido) return <td key={columna.id} className="no-se-juega" aria-label={`${contra}: no se juega`} />
        const suyos = partido.equipo_a_id === fila.id ? partido.puntos_a : partido.puntos_b
        const otros = partido.equipo_a_id === fila.id ? partido.puntos_b : partido.puntos_a
        if (partido.estado === 'pendiente') return <td key={columna.id} className="por-jugar" aria-label={`${contra}: por jugar`} />
        const marcador = `${suyos}-${otros}`
        const jugando = partido.estado === 'en_juego'
        let clase = jugando ? 'jugando' : 'empate'
        if (!jugando && partido.ganador_id) clase = partido.ganador_id === fila.id ? 'gana' : 'pierde'
        return <td key={columna.id} className={clase} aria-label={`${contra}: ${jugando ? 'jugando ahora, ' : ''}${marcador}`}>{marcador}</td>
    }

    return (
        <>
            <div className="cruces-caja">
                <table className="cruces">
                    <thead>
                        <tr>
                            <td />
                            {equipos.map((equipo, i) => <th key={equipo.id} scope="col" title={equipo.nombre} aria-label={equipo.nombre}>{i + 1}</th>)}
                        </tr>
                    </thead>
                    <tbody>
                        {equipos.map((fila, i) => (
                            <tr key={fila.id}>
                                <th scope="row" title={fila.nombre}><span>{i + 1}</span> {fila.nombre}</th>
                                {equipos.map((columna, j) => (j <= i
                                    ? <td key={columna.id} className="no-se-juega" aria-hidden="true" />
                                    : casilla(fila, columna)))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="cruces-leyenda">
                <span><i className="por-jugar" /> Partido que debe jugarse</span>
                <span><i className="no-se-juega" /> No se juega</span>
                <span><i className="jugando" /> Jugando ahora</span>
                <span><i className="gana" /> Ganó el de la fila</span>
                <span><i className="pierde" /> Perdió el de la fila</span>
            </div>
        </>
    )
}

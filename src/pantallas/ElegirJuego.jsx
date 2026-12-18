import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import Cartel from '../componentes/Cartel.jsx'
import { abrirVotacion, buscarJornada, cambiarMetodo, cerrarVotacion, miParticipante, puedeOrganizar, sortear, traerVotacion, votar } from '../api/api.js'
import { escenaDe, estiloDe } from '../api/juegos.js'
import { leerUnido } from '../api/sesion.js'
import { unirme, verPartida, verSala } from '../rutas/direcciones.js'

const traerLienzo = () => import('../juego/Lienzo.jsx')
const Lienzo = lazy(traerLienzo)

// Para que Enter siga de largo cuando aparece el resultado
const enfocar = (enlace) => enlace?.focus()

// Los juegos entre los que gira la ruleta: si salió por votos, solo los más votados (los empatados)
function candidatos(juegos, votos, elegido) {
    const mayor = Math.max(0, ...Object.values(votos ?? {}))
    const empatados = juegos.filter((j) => mayor > 0 && votos[j.id] === mayor)
    return empatados.some((j) => j.id === elegido) ? empatados : juegos
}

export default function ElegirJuego() {
    const { id } = useParams()
    return <Votacion key={id} id={id} />
}

function Votacion({ id }) {
    const [datos, setDatos] = useState(null)
    const [error, setError] = useState('')
    const [marcado, setMarcado] = useState(null)
    const [sorteo, setSorteo] = useState(null)
    const [resultado, setResultado] = useState(false)
    const [ocupado, setOcupado] = useState(false)
    const [voto, setVoto] = useState(null)
    // Si viene de la sala después de sortear o de cerrar la votación, la ruleta gira apenas carga
    const lugar = useLocation()
    const desdeSala = Boolean(lugar.state?.ruleta)
    const navegar = useNavigate()
    const conocido = useRef(desdeSala ? -1 : undefined)
    const turno = useRef(0)
    const ocupadoRef = useRef(false)
    const jornadaId = useRef(null)
    const alTeclear = useRef(null)

    // Muestra la ruleta con esos juegos. Termina cuando la ruleta para en el elegido
    const girar = useCallback((juegos, elegido, personas) => new Promise((listo) => {
        const juego = juegos.find((j) => j.id === elegido)
        if (!juego) return listo()
        setResultado(false)
        setSorteo({
            listo,
            juego,
            datos: { juegos: juegos.map((j) => ({ id: j.id, nombre: j.nombre, estilo: estiloDe(j) })), elegido, escena: escenaDe(juego), personas },
        })
    }), [])

    const cargar = useCallback(async () => {
        if (ocupadoRef.current) return
        const mio = turno.current
        try {
            jornadaId.current ??= id ?? await buscarJornada(leerUnido()?.jornada.id)
            const nuevos = await traerVotacion(jornadaId.current)
            if (mio !== turno.current) return
            setDatos(nuevos)
            setError((antes) => (antes.startsWith('La API') ? '' : antes))
            // Otra persona eligió el juego: aquí también se ve la ruleta
            const elegido = nuevos.jornada.juego_id
            if (conocido.current === undefined) {
                conocido.current = elegido
            } else if (elegido && elegido !== conocido.current) {
                conocido.current = elegido
                ocupadoRef.current = true
                setOcupado(true)
                await girar(candidatos(nuevos.juegos, nuevos.votos, elegido), elegido, nuevos.personas)
                ocupadoRef.current = false
                setOcupado(false)
            }
        } catch (e) {
            if (mio === turno.current) setError(e.message)
        }
    }, [girar, id])

    // Consulta la API cada 2 segundos
    useEffect(() => {
        cargar()
        const reloj = setInterval(cargar, 2000)
        return () => clearInterval(reloj)
    }, [cargar])

    // Si el juego salió al azar o por votos, al terminar la ruleta todos vuelven a la sala:
    // ahí quien organiza elige las opciones de ese juego y toca EMPEZAR
    const vuelveALaSala = Boolean(datos?.jornada.metodo_seleccion) && datos?.jornada.estado === 'creada'
    useEffect(() => {
        if (!resultado || !vuelveALaSala) return
        const reloj = setTimeout(() => navegar(verSala(id ?? jornadaId.current), { replace: true }), 2500)
        return () => clearTimeout(reloj)
    }, [resultado, vuelveALaSala, navegar, id])

    // Se borra el aviso de la sala, para que al recargar la página no gire otra vez
    useEffect(() => {
        if (desdeSala) navegar({ pathname: lugar.pathname, search: lugar.search }, { replace: true, state: null })
    }, [desdeSala, navegar, lugar.pathname, lugar.search])

    // La ruleta se descarga antes de que haga falta
    useEffect(() => {
        traerLienzo()
    }, [])

    useEffect(() => {
        const escuchar = (e) => alTeclear.current?.(e)
        window.addEventListener('keydown', escuchar)
        return () => window.removeEventListener('keydown', escuchar)
    }, [])

    // Hace una acción sin que la consulta de cada 2 segundos se cruce
    async function hacer(accion) {
        if (ocupadoRef.current) return
        turno.current++
        ocupadoRef.current = true
        setOcupado(true)
        setError('')
        try {
            await accion()
        } catch (e) {
            setError(e.message)
        }
        ocupadoRef.current = false
        setOcupado(false)
        cargar()
    }

    if (!datos) return <main className="modos"><p className="error">{error || 'CARGANDO...'}</p></main>

    const { jornada, juegos, votos, personas } = datos
    const organiza = puedeOrganizar(personas)
    const guardado = leerUnido()
    const persona = guardado?.jornada.id === jornada.id ? guardado.participante : miParticipante(personas)
    const abierta = jornada.estado === 'creada'
    // Cómo se elige el juego. Mientras quien organiza no lo diga (null), se puede votar y también sortear.
    const metodo = jornada.metodo_seleccion ?? null
    const porVotos = metodo !== 'sorteo'
    const votando = abierta && porVotos && jornada.votacion_abierta !== false
    const total = juegos.reduce((suma, j) => suma + (votos[j.id] ?? 0), 0)
    const maximo = Math.max(0, ...juegos.map((j) => votos[j.id] ?? 0))
    const juegoDe = (id) => juegos.find((j) => j.id === id)
    const actual = juegoDe(jornada.juego_id)
    const partida = verPartida(jornada.id)
    const sala = verSala(jornada.id)

    const enviarVoto = () => hacer(async () => {
        await votar(jornada.id, persona.id, elegido.id)
        setVoto(elegido.id)
        setDatos({ ...datos, votos: { ...votos, [elegido.id]: (votos[elegido.id] ?? 0) + 1 } })
    })

    const alAzar = () => hacer(async () => {
        const juego = await sortear(jornada.id)
        conocido.current = juego.id
        await girar(juegos, juego.id, personas)
    })

    const contar = () => hacer(async () => {
        const nueva = await cerrarVotacion(jornada.id)
        conocido.current = nueva.juego_id
        // Solo gira entre los empatados
        const { votos: ultimos } = await traerVotacion(jornada.id)
        await girar(candidatos(juegos, ultimos, nueva.juego_id), nueva.juego_id, personas)
    })

    const elegirMetodo = (nuevo) => hacer(() => cambiarMetodo(jornada.id, nuevo))
    const abrir = () => hacer(() => abrirVotacion(jornada.id, true))

    const elegido = juegoDe(marcado) ?? juegos[0]
    const puedeVotar = votando && persona && !voto && !ocupado && Boolean(elegido)

    // Las flechas cambian de cartel y Enter vota
    alTeclear.current = (e) => {
        if (sorteo || ocupado || !juegos.length || e.target.closest('a, button')) return
        const paso = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
        if (paso) {
            e.preventDefault()
            const n = juegos.indexOf(elegido) + paso
            setMarcado(juegos[(n + juegos.length) % juegos.length].id)
        }
        if (e.key === 'Enter' && puedeVotar) enviarVoto()
    }

    let ayuda = ''
    if (!abierta) ayuda = 'Esta jornada ya empezó o terminó. El juego no se puede cambiar.'
    else if (!porVotos) ayuda = !organiza ? 'El juego sale por sorteo. Lo sortea quien organiza.' : metodo ? 'Toca SORTEAR JUEGO en la sala.' : 'Toca SORTEAR y sale un juego al azar.'
    else if (!votando) ayuda = organiza && !metodo ? 'La votación está cerrada. Puedes abrirla otra vez.' : 'La votación está cerrada.'
    else if (organiza) ayuda = `${!persona ? '' : voto ? `¡Votaste por ${juegoDe(voto)?.nombre}! ` : 'Vota tú también. '}Cuando todos voten, toca FINALIZAR VOTACION${metodo ? ' en la sala' : ''}.`
    else if (voto) ayuda = `¡Votaste por ${juegoDe(voto)?.nombre}!`
    else if (!persona) ayuda = 'Para votar, primero únete a la jornada.'
    else ayuda = 'Solo puedes votar una vez.'

    return (
        <main className="modos">
            <header>
                <h1>ELIGE EL JUEGO</h1>
                <div className="raya" />
                {/* Cómo sale el juego se elige al crear la partida. Las partidas de antes no lo dicen:
                    ahí quien organiza lo elige al lado del nombre; así la pantalla no crece */}
                <div className="jornada-linea">
                    <p>{jornada.nombre}{actual && !ocupado && ` · Juego actual: ${actual.nombre}`}</p>
                    {abierta && organiza && !metodo && (
                        <div className="metodo" role="group" aria-label="Cómo se elige el juego">
                            <button aria-pressed={metodo === 'votacion'} disabled={ocupado} onClick={() => elegirMetodo('votacion')}>POR VOTOS</button>
                            <button aria-pressed={metodo === 'sorteo'} disabled={ocupado} onClick={() => elegirMetodo('sorteo')}>POR SORTEO</button>
                        </div>
                    )}
                </div>
            </header>
            <fieldset className={juegos.length > 6 ? 'carteles muchos' : 'carteles'}>
                <legend>Juegos</legend>
                {juegos.map((juego) => {
                    const cantidad = votos[juego.id] ?? 0
                    const activo = elegido === juego
                    return (
                        <CartelJuego key={juego.id} activo={activo}>
                            <input type="radio" name="juego" checked={elegido === juego} disabled={ocupado} onChange={() => setMarcado(juego.id)} />
                            <Cartel estilo={estiloDe(juego)} variante={juego.id} activo={activo} />
                            {porVotos && voto === juego.id && <em>TU VOTO</em>}
                            <b>{juego.nombre}</b>
                            {porVotos && <span className={cantidad > 0 && cantidad === maximo ? 'lider' : ''}>{cantidad} {cantidad === 1 ? 'voto' : 'votos'}</span>}
                        </CartelJuego>
                    )
                })}
            </fieldset>
            <p className="error" role="alert">{error}</p>
            <footer>
                <div className="pistas">
                    <span className="solo-teclado"><kbd>←</kbd><kbd>→</kbd> Mover</span>
                    {puedeVotar && <span className="solo-teclado"><kbd>Enter</kbd> Votar</span>}
                    <span role="status">{ayuda}</span>
                </div>
                <div className="datos">
                    {abierta ? (
                        <>
                            <Link className="boton suave" to={sala}>SALA</Link>
                            {/* Finalizar cuenta los votos, elige el juego y cierra la votación. Se puede abrir otra vez */}
                            {/* Con método elegido al crear, sortear y finalizar están en la sala, junto a EMPEZAR */}
                            {organiza && !metodo && votando && <button className={puedeVotar ? 'suave' : ''} disabled={ocupado || total === 0} onClick={contar}>FINALIZAR VOTACION</button>}
                            {organiza && !metodo && !votando && <button className="suave" disabled={ocupado} onClick={abrir}>ABRIR VOTOS</button>}
                            {organiza && !metodo && <button className="suave" disabled={ocupado || juegos.length === 0} onClick={alAzar}>SORTEAR</button>}
                            {persona && !voto && votando && <button disabled={!puedeVotar} onClick={enviarVoto}>VOTAR</button>}
                            {!persona && <Link className="boton" to={unirme(jornada.codigo_acceso)}>UNIRME</Link>}
                        </>
                    ) : (
                        <Link className="boton" to={partida}>VER PARTIDA</Link>
                    )}
                </div>
            </footer>
            {sorteo && (
                <div className="resultado" role="dialog" aria-modal="true" aria-label={resultado ? `Juego elegido: ${sorteo.juego.nombre}` : 'Sorteando el juego'}>
                    <Suspense fallback={null}><Lienzo escena="Ruleta" datos={sorteo.datos} alTerminar={() => { sorteo.listo(); setResultado(true) }} /></Suspense>
                    {resultado && (
                        <>
                            <div className={sorteo.juego.nombre.length > 24 ? 'elegido largo' : 'elegido'}>
                                <p>JUEGO ELEGIDO</p>
                                <h1>{sorteo.juego.nombre}</h1>
                            </div>
                            <div className="datos">
                                <Link className="boton" to={abierta ? sala : partida} ref={enfocar}>{abierta ? 'IR A LA SALA' : 'VER PARTIDA'}</Link>
                                {abierta && !metodo && <button className="suave" onClick={() => setSorteo(null)}>{organiza ? 'CAMBIAR JUEGO' : 'VER JUEGOS'}</button>}
                            </div>
                        </>
                    )}
                </div>
            )}
        </main>
    )
}

function CartelJuego({ activo, children }) {
    const cartel = useRef(null)

    // En pantallas chicas, la fila se mueve sola hasta el cartel elegido
    useEffect(() => {
        if (activo) cartel.current.scrollIntoView({ block: 'nearest', inline: 'center' })
    }, [activo])

    return <label ref={cartel} className={activo ? 'cartel-juego activo' : 'cartel-juego'}>{children}</label>
}

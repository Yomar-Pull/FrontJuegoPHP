import { useCallback, useEffect, useRef, useState } from 'react'
import Equipo, { puntosDe } from './Equipo.jsx'
import { esDemo, finalizarJornada, guardarPuntos, traerTodo } from './api.js'
import Terminar from './Terminar.jsx'
import Victoria from './Victoria.jsx'
import Fondo from './Fondo.jsx'
import { escenaDe } from './juegos.js'
import { colorDeEquipo } from './personajes.js'
import { nuevaPartida, verHistorial } from './rutas.js'

const chispas = [0, 1, 2, 3, 4, 5, 6, 7]

export default function App() {
    const [datos, setDatos] = useState(null)
    const [error, setError] = useState('')
    const [ocupado, setOcupado] = useState(false)
    const [entrada, setEntrada] = useState(0)
    const [preguntando, setPreguntando] = useState(false)
    const [fin, setFin] = useState(false)
    const guardando = useRef(false)
    const turno = useRef(0)
    const estadoAntes = useRef(null)

    const cargar = useCallback(async () => {
        const mio = ++turno.current
        try {
            const nuevos = await traerTodo()
            // Si ya se pidió algo más nuevo, esta respuesta no sirve
            if (mio !== turno.current) return
            // Si alguien termina la partida, se ve el ¡FIN! en todas las pantallas
            if (estadoAntes.current === 'en_juego' && nuevos.jornada.estado === 'finalizada') setFin(true)
            estadoAntes.current = nuevos.jornada.estado
            setDatos(nuevos)
            setError('')
        } catch (e) {
            if (mio === turno.current) setError(e.message)
        }
    }, [])

    // Consulta la API cada 2 segundos
    useEffect(() => {
        cargar()
        const reloj = setInterval(() => {
            if (!guardando.current) cargar()
        }, 2000)
        return () => clearInterval(reloj)
    }, [cargar])

    // El ¡FIN! se quita cuando la celebración ya tapó la pantalla
    useEffect(() => {
        if (!fin) return
        const reloj = setTimeout(() => setFin(false), 2800)
        return () => clearTimeout(reloj)
    }, [fin])

    async function cambiar(equipo, cantidad) {
        guardando.current = true
        turno.current++
        setOcupado(true)
        try {
            await guardarPuntos(equipo.id, puntosDe(equipo) + cantidad)
            await cargar()
        } catch (e) {
            setError(e.message)
        }
        guardando.current = false
        setOcupado(false)
    }

    async function terminar() {
        guardando.current = true
        turno.current++
        try {
            await finalizarJornada(datos.jornada.id)
        } finally {
            // Aunque falle, mira cómo quedó: quizás otra persona ya la terminó
            await cargar()
            guardando.current = false
        }
    }

    if (!datos) return <main className="espera">{error || 'CARGANDO...'}</main>

    const { jornada, juego, equipos } = datos
    const terminada = jornada.estado === 'finalizada'
    const maximo = Math.max(...equipos.map(puntosDe))
    const empate = equipos.filter((e) => puntosDe(e) === maximo).length > 1
    const primero = equipos.length > 0 && !empate ? equipos.find((e) => puntosDe(e) === maximo) : null
    const ganador = terminada ? primero : null
    const jugando = jornada.estado === 'en_juego'
    const escena = escenaDe(juego)
    const dos = equipos.length === 2

    return (
        <main key={entrada} className="pantalla">
            <div className={dos ? 'arena dos' : 'arena'}>
                {dos && equipos.map((equipo, i) => (
                    <Fondo key={equipo.id} color={colorDeEquipo(equipo.nombre, i)} escena={escena} turno={i} />
                ))}
                {dos && <div className="rayo" />}
                {equipos.map((equipo, i) => (
                    <Equipo
                        key={equipo.id}
                        equipo={equipo}
                        turno={i}
                        gana={puntosDe(equipo) === maximo && !empate}
                        terminada={terminada}
                        empate={empate}
                        perdio={Boolean(ganador) && ganador !== equipo}
                        puntosRival={equipos.filter((e) => e !== equipo).reduce((suma, e) => suma + puntosDe(e), 0)}
                        ocupado={ocupado}
                        cambiar={cambiar}
                    />
                ))}
                {dos && (
                    <div className="vs" aria-label="contra">
                        <span className="onda" />
                        {chispas.map((n) => <i key={n} style={{ '--giro': `${n * 45 + 20}deg` }} />)}
                        <span className="v">V</span>
                        <span className="s">S</span>
                    </div>
                )}
                {equipos.length === 0 && <p className="vacio">Esta jornada no tiene equipos</p>}
            </div>
            <h1>
                {jornada.nombre}
                <small>{juego ? juego.nombre : 'Juego por elegir'}{esDemo && ' (DEMO)'}</small>
            </h1>
            <p className="aviso" role="status">{error}</p>
            <button className="repetir" onClick={() => { setFin(false); setEntrada(entrada + 1) }} aria-label="Repetir entrada" title="Repetir entrada">↻</button>
            <div className="destello" />
            {jugando && <button className="acabar" disabled={ocupado || !(maximo > 0)} title={maximo > 0 ? undefined : 'Todavía no hay puntos'} onClick={() => setPreguntando(true)}>TERMINAR</button>}
            {terminada && (
                <nav className="salidas">
                    <a className="boton" href={nuevaPartida}>OTRA PARTIDA</a>
                    <a className="boton" href={verHistorial}>HISTORIAL</a>
                </nav>
            )}
            {jugando && preguntando && <Terminar equipos={equipos} ganador={primero} terminar={terminar} cerrar={() => setPreguntando(false)} />}
            {fin && <p className="fin" role="status">¡FIN!</p>}
            {terminada && equipos.length > 0 && <Victoria equipos={equipos} ganador={ganador} />}
        </main>
    )
}

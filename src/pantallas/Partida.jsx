import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import Equipo, { puntosDe } from '../componentes/Equipo.jsx'
import { esDemo, finalizarJornada, guardarPuntos, puedeAnotar, traerTodo, usuarioActual } from '../api/api.js'
import { miRol } from '../api/sesion.js'
import Terminar from '../componentes/Terminar.jsx'
import Cambios from '../componentes/Cambios.jsx'
import Permisos from '../componentes/Permisos.jsx'
import Victoria from '../componentes/Victoria.jsx'
import { escenaDe } from '../api/juegos.js'
import { colorDeEquipo } from '../juego/dibujos/personajes.js'
import { inicio, nuevaPartida, verPartidas } from '../rutas/direcciones.js'

// Phaser pesa bastante, por eso solo se descarga al abrir una partida
const Lienzo = lazy(() => import('../juego/Lienzo.jsx'))

export default function Partida() {
    const { id } = useParams()
    return <Pelea key={id} id={id} />
}

function Pelea({ id }) {
    const [datos, setDatos] = useState(null)
    const [error, setError] = useState('')
    const [ocupado, setOcupado] = useState(false)
    const [entrada, setEntrada] = useState(0)
    const [preguntando, setPreguntando] = useState(false)
    const [viendoCambios, setViendoCambios] = useState(false)
    const [viendoPermisos, setViendoPermisos] = useState(false)
    const [fin, setFin] = useState(false)
    // Si el back dice que no puedes anotar (403), se quitan los botones
    const [sinPermiso, setSinPermiso] = useState(false)
    const guardando = useRef(false)
    const turno = useRef(0)
    const estadoAntes = useRef(null)

    const cargar = useCallback(async () => {
        const mio = ++turno.current
        try {
            const nuevos = await traerTodo(id)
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
    }, [id])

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
            if (e.status === 403) setSinPermiso(true)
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
    // La demo no trae inscritos: sus personas ya vienen con el rol
    const inscritos = datos.inscritos ?? equipos.flatMap((e) => e.participantes)
    const rol = miRol(jornada.id, inscritos)
    const organiza = rol === 'organiza'
    // Anotan quien organiza y quien juega con su cuenta y permiso. Quien se unió sin cuenta y los espectadores, miran.
    const anota = !sinPermiso && puedeAnotar(inscritos)
    const mira = rol === 'mira'
    const porQue = mira
        ? 'No eres parte de esta partida. Ves los puntos en vivo, pero no puedes cambiarlos.'
        : !usuarioActual()
            ? 'Te uniste sin cuenta, así que los puntos los anota quien organiza. La próxima vez entra con tu cuenta antes de unirte.'
            : 'En esta partida los puntos los anota quien organiza. Tú los ves en vivo.'
    // Lo que necesita la escena de Phaser. Ella compara y solo anima lo que cambió
    const partida = {
        entrada,
        escena: escenaDe(juego),
        equipos: equipos.map((equipo, i) => ({
            id: equipo.id,
            nombre: equipo.nombre,
            color: colorDeEquipo(equipo.nombre, i),
            puntos: puntosDe(equipo),
            final: !terminada ? null : puntosDe(equipo) === maximo ? 'celebra' : 'mareo',
            participantes: equipo.participantes,
        })),
    }

    return (
        <main className="pantalla">
            <Suspense fallback={null}><Lienzo escena="Pelea" datos={partida} /></Suspense>
            <div className={equipos.length === 2 ? 'mandos dos' : 'mandos'}>
                {equipos.map((equipo) => (
                    <Equipo key={equipo.id} equipo={equipo} gana={puntosDe(equipo) === maximo && !empate} terminada={terminada} empate={empate} ocupado={ocupado} anota={anota} cambiar={cambiar} />
                ))}
                {equipos.length === 0 && <p className="vacio">Esta jornada no tiene equipos</p>}
            </div>
            <h1>
                {jornada.nombre}
                <small>{juego ? juego.nombre : 'Juego por elegir'}{esDemo && ' (DEMO)'}</small>
            </h1>
            <p className="aviso" role="status">{error}</p>
            <button className="repetir" onClick={() => { setFin(false); setEntrada(entrada + 1) }} aria-label="Repetir entrada" title="Repetir entrada">↻</button>
            {jugando && <button className="ver-cambios" onClick={() => setViendoCambios(true)}>CAMBIOS</button>}
            {jugando && organiza && <button className="ver-permisos" onClick={() => setViendoPermisos(true)}>PERMISOS</button>}
            {jugando && organiza && <button className="acabar" disabled={ocupado || !(maximo > 0)} title={maximo > 0 ? undefined : 'Todavía no hay puntos'} onClick={() => setPreguntando(true)}>TERMINAR</button>}
            {jugando && !anota && (
                <nav className="salidas">
                    <Link className="boton" to={verPartidas}>OTRAS PARTIDAS</Link>
                    <b className="mirando">{mira ? 'ESPECTADOR' : 'JUGADOR'}</b>
                </nav>
            )}
            {jugando && !anota && (
                <p className="aviso-espectador" role="status">
                    <b>{mira ? 'ENTRASTE COMO ESPECTADOR' : 'JUEGAS, PERO NO ANOTAS'}</b>
                    {porQue}
                </p>
            )}
            {terminada && (
                <nav className="salidas">
                    <Link className="boton" to={nuevaPartida}>OTRA PARTIDA</Link>
                    <Link className="boton" to={inicio}>INICIO</Link>
                </nav>
            )}
            {jugando && preguntando && <Terminar equipos={equipos} ganador={primero} terminar={terminar} cerrar={() => setPreguntando(false)} />}
            {jugando && viendoCambios && <Cambios jornadaId={jornada.id} cerrar={() => setViendoCambios(false)} />}
            {jugando && organiza && viendoPermisos && <Permisos jornadaId={jornada.id} inscritos={inscritos} actualizar={cargar} cerrar={() => setViendoPermisos(false)} />}
            {fin && <p className="fin" role="status">¡FIN!</p>}
            {terminada && equipos.length > 0 && <Victoria equipos={equipos} ganador={ganador} juego={juego} numero={jornada.id} />}
        </main>
    )
}

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import Equipo, { puntosDe } from '../componentes/Equipo.jsx'
import { esDemo, finalizarJornada, guardarPuntos, marcarBola, puedeAnotar, traerTodo, usuarioActual } from '../api/api.js'
import { miRol } from '../api/sesion.js'
import Terminar from '../componentes/Terminar.jsx'
import Cambios from '../componentes/Cambios.jsx'
import Permisos from '../componentes/Permisos.jsx'
import Tronera from '../componentes/Tronera.jsx'
import Victoria from '../componentes/Victoria.jsx'
import { esBillar, escenaDe, esRayada, tonoBola } from '../api/juegos.js'
import { colorDeEquipo } from '../juego/dibujos/personajes.js'
import { inicio, nuevaPartida, verPartidas } from '../rutas/direcciones.js'

// Phaser pesa bastante, por eso solo se descarga al abrir una partida
const Lienzo = lazy(() => import('../juego/Lienzo.jsx'))

// Billar: la bola que entró desde la última consulta, con lo que necesita la repetición 3D.
// En todos contra todos el equipo la pierde; en bola 8 la mete y festeja (y si es la 8, gana).
function bolaQueEntro(antes, { bolas, equipos, jornada }) {
    if (!antes || !bolas) return null
    const nueva = bolas.filter((b) => b.perdida && antes.get(b.id) === false).at(-1)
    if (!nueva) return null
    const bola8 = jornada.modo_billar === 'bola8'
    const turno = equipos.findIndex((e) => e.id === nueva.equipo_id)
    const equipo = equipos[turno]
    const nombre = equipo?.nombre ?? ''
    const quedan = bolas.filter((b) => b.equipo_id === nueva.equipo_id && !b.perdida).length
    let texto = quedan ? `${nombre} pierde una bola` : `¡${nombre} ELIMINADO!`
    if (bola8) texto = nueva.numero === 8 ? `¡GANA ${nombre}!` : quedan ? `${nombre} mete una` : `${nombre} va por la 8`
    const datosBola = (b) => ({ numero: b.numero, tono: tonoBola(b.numero), rayada: esRayada(b.numero) })
    return {
        ...datosBola(nueva),
        titulo: bola8 && nueva.numero === 8 ? '¡LA 8!' : `¡BOLA ${nueva.numero}!`,
        texto,
        festejan: bola8,
        nombre,
        equipo: colorDeEquipo(nombre, Math.max(0, turno)),
        osos: (equipo?.participantes ?? []).map((p) => p.personaje),
        mesa: bolas.filter((b) => !b.perdida).map(datosBola),
    }
}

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
    // En el celular, los botones van juntos en un menú (☰)
    const [menu, setMenu] = useState(false)
    const [fin, setFin] = useState(false)
    // Si el back dice que no puedes anotar (403), se quitan los botones
    const [sinPermiso, setSinPermiso] = useState(false)
    // Billar: la bola que acaba de entrar, mientras dura su repetición
    const [tiro, setTiro] = useState(null)
    const guardando = useRef(false)
    const turno = useRef(0)
    const estadoAntes = useRef(null)
    const bolasAntes = useRef(null)
    const ultimos = useRef(null)
    const terminarTiro = useCallback(() => setTiro(null), [])

    const cargar = useCallback(async () => {
        const mio = ++turno.current
        try {
            const nuevos = await traerTodo(id)
            // Si ya se pidió algo más nuevo, esta respuesta no sirve
            if (mio !== turno.current) return
            // Si alguien termina la partida, se ve el ¡FIN! en todas las pantallas
            if (estadoAntes.current === 'en_juego' && nuevos.jornada.estado === 'finalizada') setFin(true)
            estadoAntes.current = nuevos.jornada.estado
            // Todos ven la repetición, no solo quien marcó la bola. Sin animaciones, solo baja el marcador.
            // Mientras dura, la pelea de atrás sigue con los puntos de antes: el golpe y el festejo se ven al cerrarla
            const entro = bolaQueEntro(bolasAntes.current, nuevos)
            const previos = ultimos.current
            ultimos.current = nuevos
            if (entro && previos && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
                setTiro({ ...entro, puntos: new Map(previos.equipos.map((e) => [e.id, puntosDe(e)])), estado: previos.jornada.estado })
            }
            if (nuevos.bolas) bolasAntes.current = new Map(nuevos.bolas.map((b) => [b.id, b.perdida]))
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

    // Billar: el 3D de la repetición se descarga antes, para que no tarde la primera vez
    const conBolas = Boolean(datos?.bolas)
    useEffect(() => {
        if (conBolas) import('../tres/Lienzo3D.jsx')
    }, [conBolas])

    // El ¡FIN! se quita cuando la celebración ya tapó la pantalla. Si la 8 cerró la partida, espera a su repetición.
    useEffect(() => {
        if (!fin || tiro) return
        const reloj = setTimeout(() => setFin(false), 2800)
        return () => clearTimeout(reloj)
    }, [fin, tiro])

    // Guarda algo en la API y vuelve a cargar. Mientras tanto no se consulta sola.
    async function guardar(accion) {
        guardando.current = true
        turno.current++
        setOcupado(true)
        try {
            await accion()
            await cargar()
        } catch (e) {
            if (e.status === 403) setSinPermiso(true)
            setError(e.message)
        }
        guardando.current = false
        setOcupado(false)
    }
    const cambiar = (equipo, cantidad) => guardar(() => guardarPuntos(equipo.id, puntosDe(equipo) + cantidad))
    const marcar = (bola, perdida, equipoId) => guardar(() => marcarBola(bola, perdida, equipoId))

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
    // En billar el puntaje son las bolas que le quedan a cada equipo (todos contra todos) o las que metió (bola 8)
    const billar = esBillar(juego) && Boolean(datos.bolas)
    const modoBillar = jornada.modo_billar ?? 'todos'
    // En bola 8 la 8 es de los dos equipos: cada uno la ve al final de sus bolas
    const bolasDe = (equipo) => datos.bolas.filter((b) => b.equipo_id === equipo.id || (modoBillar === 'bola8' && b.numero === 8))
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
        // Billar, todos contra todos: cuando un equipo pierde una bola, los demás festejan
        rivalesFestejan: billar && modoBillar === 'todos',
        equipos: equipos.map((equipo, i) => ({
            id: equipo.id,
            nombre: equipo.nombre,
            color: colorDeEquipo(equipo.nombre, i),
            puntos: tiro?.puntos.get(equipo.id) ?? puntosDe(equipo),
            final: !terminada || tiro?.estado === 'en_juego' ? null : puntosDe(equipo) === maximo ? 'celebra' : 'mareo',
            participantes: equipo.participantes,
        })),
    }

    return (
        <main className={equipos.length === 2 ? 'pantalla' : 'pantalla muchos'}>
            <Suspense fallback={null}><Lienzo escena="Pelea" datos={partida} /></Suspense>
            <div className={equipos.length === 2 ? 'mandos dos' : 'mandos'}>
                {equipos.map((equipo) => (
                    <Equipo
                        key={equipo.id}
                        equipo={equipo}
                        gana={puntosDe(equipo) === maximo && !empate}
                        terminada={terminada}
                        empate={empate}
                        ocupado={ocupado}
                        anota={anota}
                        cambiar={cambiar}
                        bolas={billar ? bolasDe(equipo) : null}
                        modo={modoBillar}
                        corrige={organiza}
                        marcar={marcar}
                    />
                ))}
                {equipos.length === 0 && <p className="vacio">Esta jornada no tiene equipos</p>}
            </div>
            <h1>
                {jornada.nombre}
                <small>{juego ? juego.nombre : 'Juego por elegir'}{esDemo && ' (DEMO)'}</small>
            </h1>
            <p className="aviso" role="status">{error}</p>
            <button className="repetir" onClick={() => { setFin(false); setEntrada(entrada + 1) }} aria-label="Repetir entrada" title="Repetir entrada">↻</button>
            <button className="menu-acciones" aria-label="Menú" aria-expanded={menu} aria-controls="acciones" onClick={() => setMenu(!menu)}>☰</button>
            {/* Al tocar cualquier botón de adentro, el menú se cierra */}
            <div id="acciones" className={menu ? 'acciones abierto' : 'acciones'} onClick={() => setMenu(false)}>
                {jugando && <button className="ver-cambios" onClick={() => setViendoCambios(true)}>CAMBIOS</button>}
                {jugando && organiza && <button className="ver-permisos" onClick={() => setViendoPermisos(true)}>PERMISOS</button>}
                {jugando && organiza && <button className="acabar" disabled={ocupado || !(maximo > 0)} title={maximo > 0 ? undefined : 'Todavía no hay puntos'} onClick={() => setPreguntando(true)}>TERMINAR</button>}
                {jugando && !anota && (
                    <nav className="salidas">
                        <Link className="boton" to={verPartidas}>OTRAS PARTIDAS</Link>
                        <b className="mirando">{mira ? 'ESPECTADOR' : 'JUGADOR'}</b>
                    </nav>
                )}
                {terminada && (
                    <nav className="salidas">
                        <Link className="boton" to={nuevaPartida}>OTRA PARTIDA</Link>
                        <Link className="boton" to={inicio}>INICIO</Link>
                    </nav>
                )}
            </div>
            {jugando && !anota && (
                <p className="aviso-espectador" role="status">
                    <b>{mira ? 'ENTRASTE COMO ESPECTADOR' : 'JUEGAS, PERO NO ANOTAS'}</b>
                    {porQue}
                </p>
            )}
            {jugando && preguntando && <Terminar equipos={equipos} ganador={primero} terminar={terminar} cerrar={() => setPreguntando(false)} />}
            {jugando && viendoCambios && <Cambios jornadaId={jornada.id} billar={billar ? modoBillar : null} equipos={equipos} cerrar={() => setViendoCambios(false)} />}
            {jugando && organiza && viendoPermisos && <Permisos jornadaId={jornada.id} inscritos={inscritos} actualizar={cargar} cerrar={() => setViendoPermisos(false)} />}
            {tiro && <Tronera key={`${tiro.numero}-${tiro.nombre}`} tiro={tiro} terminar={terminarTiro} />}
            {fin && !tiro && <p className="fin" role="status">¡FIN!</p>}
            {terminada && !tiro && equipos.length > 0 && <Victoria equipos={equipos} ganador={ganador} juego={juego} numero={jornada.id} />}
        </main>
    )
}

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import Equipo, { puntosDe } from '../componentes/Equipo.jsx'
import { corregirPartido, esDemo, finalizarJornada, guardarPuntos, guardarPuntosPartido, marcarBola, pedirDesempate, puedeAnotar, terminarPartido, traerTodo, usuarioActual } from '../api/api.js'
import { miRol } from '../api/sesion.js'
import Terminar from '../componentes/Terminar.jsx'
import Cambios from '../componentes/Cambios.jsx'
import Permisos from '../componentes/Permisos.jsx'
import Torneo from '../componentes/Torneo.jsx'
import Tronera from '../componentes/Tronera.jsx'
import Victoria from '../componentes/Victoria.jsx'
import Sello from '../componentes/Sello.jsx'
import { esBillar, escenaDe, esRayada, estiloDe, tonoBola } from '../api/juegos.js'
import { colorDeEquipo } from '../juego/dibujos/personajes.js'
import { inicio, nuevaPartida, verPartidas } from '../rutas/direcciones.js'

// Phaser pesa bastante, por eso solo se descarga al abrir una partida
const Lienzo = lazy(() => import('../juego/Lienzo.jsx'))

// Torneo: el partido que se estaba jugando y ya terminó desde la última consulta. Su resultado se anuncia un momento.
// "texto" es el anuncio de siempre. Si el partido es del fixture (no un desempate), trae también "sello":
// lo que necesita la transición 3D del sello (ver componentes/Sello.jsx).
function partidoQueTermino(antes, { partidos, equipos }) {
    const jugado = antes?.partidos?.find((p) => p.estado === 'en_juego')
    const ahora = jugado && partidos?.find((p) => p.id === jugado.id)
    if (!ahora || ahora.estado !== 'finalizado') return null
    const lugar = equipos.findIndex((e) => e.id === ahora.ganador_id)
    const ganador = equipos[lugar]
    const texto = ganador ? `¡GANA ${ganador.nombre}!` : '¡EMPATE!'
    if (ahora.serie !== 0) return { texto }
    const nombre = (id) => equipos.find((e) => e.id === id)?.nombre ?? ''
    const colores = equipos.map((e, i) => colorDeEquipo(e.nombre, i))
    const fixture = partidos.filter((p) => p.serie === 0)
    const siguiente = partidos.find((p) => p.estado === 'en_juego')
    return {
        texto,
        sello: {
            numero: ahora.id,
            equipos: equipos.map((e, i) => ({ id: e.id, color: colores[i] })),
            partidos: fixture,
            jugado: ahora.id,
            siguiente: siguiente?.id ?? null,
            ganador: ganador ? lugar : null,
            color: ganador ? colores[lugar].b : '#ecd6ab',
            titulo: texto,
            marcador: `P${fixture.indexOf(ahora) + 1} · ${nombre(ahora.equipo_a_id)} ${ahora.puntos_a} - ${ahora.puntos_b} ${nombre(ahora.equipo_b_id)}`,
            sigue: siguiente ? `${nombre(siguiente.equipo_a_id)} vs ${nombre(siguiente.equipo_b_id)}` : null,
        },
    }
}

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
    // La primera bola metida en bola 8 decide los grupos
    const primera = bola8 && bolas.filter((b) => b.perdida && b.numero !== 8).length === 1
    if (bola8) texto = nueva.numero === 8 ? `¡GANA ${nombre}!` : primera ? `${nombre} se queda con las ${nueva.numero < 8 ? 'lisas' : 'rayadas'}` : quedan ? `${nombre} mete una` : `${nombre} va por la 8`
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

// Futbolín: el gol que entró desde la última consulta, con lo que necesita la repetición 3D.
// En el torneo se miran los puntos del partido en juego; sin torneo, el puntaje de cada equipo.
// Bajar puntos (corregir) no es gol.
function golQueEntro(antes, { juego, equipos, partidos }) {
    if (!antes || estiloDe(juego) !== 'futbolin') return null
    const jugado = antes.partidos?.find((p) => p.estado === 'en_juego')
    if (antes.partidos?.length && !jugado) return null
    const nombreDe = (id) => equipos.find((e) => e.id === id)?.nombre ?? ''
    let anota, contra, texto, puntos
    if (jugado) {
        const ahora = partidos?.find((p) => p.id === jugado.id)
        if (!ahora) return null
        const [a, b] = [Number(ahora.puntos_a), Number(ahora.puntos_b)]
        const deA = a > Number(jugado.puntos_a)
        if (!deA && b <= Number(jugado.puntos_b)) return null
        ;[anota, contra] = deA ? [ahora.equipo_a_id, ahora.equipo_b_id] : [ahora.equipo_b_id, ahora.equipo_a_id]
        texto = ahora.estado === 'finalizado' ? `${nombreDe(anota)} gana el partido` : `${nombreDe(ahora.equipo_a_id)} ${a} - ${b} ${nombreDe(ahora.equipo_b_id)}`
        puntos = new Map([[jugado.equipo_a_id, Number(jugado.puntos_a)], [jugado.equipo_b_id, Number(jugado.puntos_b)]])
    } else {
        const subio = equipos.find((e) => puntosDe(e) > puntosDe(antes.equipos.find((a) => a.id === e.id) ?? e))
        if (!subio) return null
        anota = subio.id
        contra = equipos.find((e) => e.id !== anota)?.id
        texto = `${subio.nombre} suma un gol`
        puntos = new Map(antes.equipos.map((e) => [e.id, puntosDe(e)]))
    }
    const lugar = (id) => Math.max(0, equipos.findIndex((e) => e.id === id))
    const equipo = equipos[lugar(anota)]
    return {
        mundo: 'gol',
        numero: Date.now(),
        titulo: '¡GOL!',
        texto,
        nombre: equipo.nombre,
        equipo: colorDeEquipo(equipo.nombre, lugar(anota)),
        rival: colorDeEquipo(nombreDe(contra), lugar(contra)),
        osos: equipo.participantes.map((p) => p.personaje),
        puntos,
    }
}

export default function Partida() {
    const { id } = useParams()
    return <Pelea key={id} id={id} />
}

// "Rojo, Azul y Verde"
const enLista = (nombres) => (nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}` : nombres.join(''))

function Pelea({ id }) {
    const [datos, setDatos] = useState(null)
    const [error, setError] = useState('')
    const [ocupado, setOcupado] = useState(false)
    const [entrada, setEntrada] = useState(0)
    const [preguntando, setPreguntando] = useState(false)
    const [viendoCambios, setViendoCambios] = useState(false)
    const [viendoPermisos, setViendoPermisos] = useState(false)
    // Guarda cómo iba la jornada al abrir TORNEO: si termina, cambia de ganador o se abre otra vez, la ventana se cierra sola
    const [viendoTorneo, setViendoTorneo] = useState(null)
    // Torneo: el resultado del partido que acaba de terminar, mientras se anuncia
    const [resultado, setResultado] = useState(null)
    // En el celular, los botones van juntos en un menú (☰)
    const [menu, setMenu] = useState(false)
    const [fin, setFin] = useState(false)
    // Si el back dice que no puedes anotar (403), se quitan los botones
    const [sinPermiso, setSinPermiso] = useState(false)
    // Billar: la bola que acaba de entrar, mientras dura su repetición. Futbolín: el gol.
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
            const termino = estadoAntes.current === 'en_juego' && nuevos.jornada.estado === 'finalizada'
            if (termino) setFin(true)
            estadoAntes.current = nuevos.jornada.estado
            // Todos ven la repetición, no solo quien marcó la bola o el gol. Sin animaciones, solo cambia el marcador.
            // Mientras dura, la pelea de atrás sigue con los puntos de antes: el golpe y el festejo se ven al cerrarla
            const previos = ultimos.current
            const entro = bolaQueEntro(bolasAntes.current, nuevos) ?? golQueEntro(previos, nuevos)
            ultimos.current = nuevos
            // Torneo: cuando termina un partido se anuncia quién lo ganó (si terminó la jornada, ya está el ¡FIN!
            // y la celebración del que ganó todo el fixture). Con animaciones es el sello 3D sobre el fixture,
            // después de la repetición del gol si lo cerró un gol. Sin animaciones, solo el texto.
            const anuncio = partidoQueTermino(previos, nuevos)
            const conSello = anuncio?.sello && !matchMedia('(prefers-reduced-motion: reduce)').matches
            if (anuncio && !termino && (conSello || !entro)) setResultado(conSello ? anuncio : { texto: anuncio.texto })
            if (entro && previos && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
                setTiro({ puntos: new Map(previos.equipos.map((e) => [e.id, puntosDe(e)])), ...entro, estado: previos.jornada.estado })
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

    // Billar y futbolín: el 3D de la repetición se descarga antes, para que no tarde la primera vez
    const conRepeticion = Boolean(datos?.bolas) || estiloDe(datos?.juego) === 'futbolin' || Boolean(datos?.partidos?.length)
    useEffect(() => {
        if (conRepeticion) import('../tres/Lienzo3D.jsx')
    }, [conRepeticion])

    // El ¡FIN! se quita cuando la celebración ya tapó la pantalla. Si la 8 cerró la partida, espera a su repetición.
    useEffect(() => {
        if (!fin || tiro) return
        const reloj = setTimeout(() => setFin(false), 2800)
        return () => clearTimeout(reloj)
    }, [fin, tiro])

    // El resultado del partido (solo el texto) se ve un momento y se va. El sello se cierra solo.
    useEffect(() => {
        if (!resultado || resultado.sello) return
        const reloj = setTimeout(() => setResultado(null), 1800)
        return () => clearTimeout(reloj)
    }, [resultado])
    // Al cerrarse el sello empieza la entrada (VS) del partido que sigue
    const terminarSello = useCallback(() => {
        setResultado(null)
        setEntrada((n) => n + 1)
    }, [])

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
    // En el torneo se anotan los puntos del partido en juego; en los demás, el puntaje del equipo
    const cambiar = (equipo, cantidad, partido) => guardar(() => (partido
        ? guardarPuntosPartido(partido, equipo.id, puntosDe(equipo) + cantidad)
        : guardarPuntos(equipo.id, puntosDe(equipo) + cantidad)))
    const desempatar = (jornadaId) => guardar(() => pedirDesempate(jornadaId))
    const marcar = (bola, perdida, equipoId) => guardar(() => marcarBola(bola, perdida, equipoId))

    // Para las ventanas que muestran su propio error: hace la acción y vuelve a cargar.
    // Aunque falle, mira cómo quedó: quizás otra persona ya lo cambió.
    async function hacerYCargar(accion) {
        guardando.current = true
        turno.current++
        try {
            await accion()
        } finally {
            await cargar()
            guardando.current = false
        }
    }
    // Termina el partido en juego del torneo o, si no hay, la jornada
    const terminar = (partido) => hacerYCargar(async () => {
        await (partido ? terminarPartido(partido) : finalizarJornada(datos.jornada.id))
        setPreguntando(false)
    })
    const corregir = (partido, a, b) => hacerYCargar(() => corregirPartido(partido, a, b))

    if (!datos) return <main className="espera">{error || 'CARGANDO...'}</main>

    const { jornada, juego, equipos } = datos
    const terminada = jornada.estado === 'finalizada'
    const maximo = Math.max(...equipos.map(puntosDe))
    const empate = equipos.filter((e) => puntosDe(e) === maximo).length > 1
    const primero = equipos.length > 0 && !empate ? equipos.find((e) => puntosDe(e) === maximo) : null
    const ganador = terminada ? primero : null
    const jugando = jornada.estado === 'en_juego'
    const desenlace = `${jornada.estado}-${ganador?.id ?? ''}`
    // En billar el puntaje son las bolas que le quedan a cada equipo (todos contra todos) o las que metió (bola 8)
    const billar = esBillar(juego) && Boolean(datos.bolas)
    const modoBillar = jornada.modo_billar ?? 'todos'
    // En bola 8 la 8 es de los dos equipos: cada uno la ve al final de sus bolas.
    // Con la mesa abierta (nadie metió todavía) las bolas no tienen dueño, así que cada equipo las ve todas.
    const bolasDe = (equipo) => datos.bolas.filter((b) => b.equipo_id === equipo.id || (modoBillar === 'bola8' && (b.numero === 8 || b.equipo_id == null)))
    // La partida de billar termina sola: al meter la 8 (bola 8) o cuando solo un equipo conserva bolas (todos contra todos).
    // Si fue un error, quien organiza devuelve esa bola (la 8, o la última que se marcó) y se sigue jugando.
    const ultimaMarcada = (bolas) => bolas.filter((b) => b.perdida).sort((a, b) => (b.historial[0]?.id ?? 0) - (a.historial[0]?.id ?? 0))[0] ?? null
    let paraDevolver = null
    if (billar) paraDevolver = modoBillar === 'bola8' ? datos.bolas.find((b) => b.numero === 8 && b.perdida) ?? null : ultimaMarcada(datos.bolas)
    // Torneo de todos contra todos (los juegos que no son billar). El puntaje de cada equipo son los partidos que ganó.
    // En pantalla van los dos equipos del partido en juego, con los puntos de ese partido.
    const partidos = billar ? [] : datos.partidos ?? []
    const torneo = partidos.length > 0
    const enJuego = (jugando && partidos.find((p) => p.estado === 'en_juego')) || null
    const conPuntos = (equipoId, valor) => ({ ...equipos.find((e) => e.id === equipoId), puntaje: { valor } })
    // Ya no quedan partidos y hay empate arriba: espera el desempate (o que quien organiza termine igual)
    const esperaDesempate = torneo && jugando && !enJuego && empate
    let enPantalla = equipos
    if (enJuego) enPantalla = [conPuntos(enJuego.equipo_a_id, enJuego.puntos_a), conPuntos(enJuego.equipo_b_id, enJuego.puntos_b)]
    else if (esperaDesempate) enPantalla = equipos.filter((e) => puntosDe(e) === maximo)
    // El partido: "Partido 2 de 6" o "Desempate 1 de 3", y a cuántos puntos se gana
    const serie = enJuego ? partidos.filter((p) => p.serie === enJuego.serie) : []
    const cualPartido = enJuego ? ` · ${enJuego.desempate ? 'Desempate' : 'Partido'} ${serie.indexOf(enJuego) + 1} de ${serie.length}${jornada.puntos_para_ganar ? ` · gana el que llega a ${jornada.puntos_para_ganar}` : ''}` : ''
    const [lidera] = enPantalla.filter((e) => puntosDe(e) === Math.max(...enPantalla.map(puntosDe)))
    const ganaPartido = enJuego && puntosDe(enPantalla[0]) !== puntosDe(enPantalla[1]) ? lidera : null
    // El color sale del lugar del equipo en la jornada, para que no cambie de un partido a otro
    const colorDe = (equipo) => colorDeEquipo(equipo.nombre, equipos.findIndex((e) => e.id === equipo.id))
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
        // Cada partido nuevo del torneo repite la entrada (VS)
        entrada: `${entrada}-${enJuego?.id ?? ''}`,
        escena: escenaDe(juego),
        // Billar, todos contra todos: cuando un equipo pierde una bola, los demás festejan
        rivalesFestejan: billar && modoBillar === 'todos',
        equipos: enPantalla.map((equipo) => ({
            id: equipo.id,
            nombre: equipo.nombre,
            color: colorDe(equipo),
            puntos: tiro?.puntos.get(equipo.id) ?? puntosDe(equipo),
            final: !terminada || tiro?.estado === 'en_juego' ? null : puntosDe(equipo) === maximo ? 'celebra' : 'mareo',
            participantes: equipo.participantes,
        })),
    }

    return (
        <main className={enPantalla.length === 2 ? 'pantalla' : 'pantalla muchos'}>
            <Suspense fallback={null}><Lienzo escena="Pelea" datos={partida} /></Suspense>
            <div className={enPantalla.length === 2 ? 'mandos dos' : 'mandos'}>
                {enPantalla.map((equipo) => (
                    <Equipo
                        key={equipo.id}
                        equipo={equipo}
                        gana={puntosDe(equipo) === maximo && !empate}
                        terminada={terminada}
                        empate={empate}
                        ocupado={ocupado}
                        anota={anota && (!torneo || Boolean(enJuego))}
                        cambiar={(equipo, cantidad) => cambiar(equipo, cantidad, enJuego)}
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
                <small>{juego ? juego.nombre : 'Juego por elegir'}{cualPartido}{esDemo && ' (DEMO)'}</small>
            </h1>
            <p className="aviso" role="status">{error}</p>
            <button className="repetir" onClick={() => { setFin(false); setEntrada(entrada + 1) }} aria-label="Repetir entrada" title="Repetir entrada">↻</button>
            <button className="menu-acciones" aria-label="Menú" aria-expanded={menu} aria-controls="acciones" onClick={() => setMenu(!menu)}>☰</button>
            {/* Al tocar cualquier botón de adentro, el menú se cierra */}
            <div id="acciones" className={menu ? 'acciones abierto' : 'acciones'} onClick={() => setMenu(false)}>
                {jugando && <button className="ver-cambios" onClick={() => setViendoCambios(true)}>CAMBIOS</button>}
                {torneo && <button className="ver-torneo" onClick={() => setViendoTorneo(desenlace)}>TORNEO</button>}
                {jugando && organiza && <button className="ver-permisos" onClick={() => setViendoPermisos(true)}>PERMISOS</button>}
                {jugando && organiza && <button className="acabar" disabled={ocupado || (!torneo && !(maximo > 0))} title={torneo || maximo > 0 ? undefined : 'Todavía no hay puntos'} onClick={() => setPreguntando(enJuego ?? 'jornada')}>TERMINAR</button>}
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
                        {paraDevolver && organiza && <button className="boton" disabled={ocupado} onClick={() => marcar(paraDevolver, false)}>{paraDevolver.numero === 8 && modoBillar === 'bola8' ? 'DEVOLVER LA 8' : `DEVOLVER BOLA ${paraDevolver.numero}`}</button>}
                    </nav>
                )}
            </div>
            {jugando && !anota && (
                <p className="aviso-espectador" role="status">
                    <b>{mira ? 'ENTRASTE COMO ESPECTADOR' : 'JUEGAS, PERO NO ANOTAS'}</b>
                    {porQue}
                </p>
            )}
            {/* TERMINAR pregunta por el partido que estaba en juego al tocarlo: si ese termina solo, la pregunta se cierra */}
            {jugando && preguntando === 'jornada' && !enJuego && <Terminar equipos={equipos} ganador={primero} terminar={() => terminar(null)} cerrar={() => setPreguntando(false)} />}
            {jugando && preguntando && preguntando.id === enJuego?.id && (
                <Terminar titulo="¿Terminar el partido?" equipos={enPantalla} ganador={ganaPartido} terminar={() => terminar(preguntando)} cerrar={() => setPreguntando(false)} />
            )}
            {esperaDesempate && (
                <div className="desempate" role="status">
                    <p><b>¡EMPATE!</b> {enLista(enPantalla.map((e) => e.nombre))} {maximo ? `ganaron ${maximo} ${maximo === 1 ? 'partido' : 'partidos'} cada uno` : 'no ganaron ningún partido'}.</p>
                    {organiza ? (
                        <button disabled={ocupado} onClick={() => desempatar(jornada.id)}>DESEMPATE</button>
                    ) : <p>Quien organiza arma el desempate.</p>}
                    <small>{enPantalla.length === 2 ? 'Al mejor de 3: gana quien gane 2.' : 'Juegan todos contra todos entre ellos.'}</small>
                </div>
            )}
            {torneo && viendoTorneo === desenlace && <Torneo equipos={equipos} partidos={partidos} meta={jornada.puntos_para_ganar} corregir={organiza ? corregir : null} cerrar={() => setViendoTorneo(null)} />}
            {resultado?.sello && !fin && !tiro && <Sello key={resultado.sello.numero} sello={resultado.sello} terminar={terminarSello} />}
            {resultado && !resultado.sello && !fin && <p className="fin resultado-partido" role="status">{resultado.texto}</p>}
            {jugando && viendoCambios && <Cambios jornadaId={jornada.id} billar={billar ? modoBillar : null} equipos={equipos} cerrar={() => setViendoCambios(false)} />}
            {jugando && organiza && viendoPermisos && <Permisos jornadaId={jornada.id} inscritos={inscritos} actualizar={cargar} cerrar={() => setViendoPermisos(false)} />}
            {tiro && <Tronera key={`${tiro.numero}-${tiro.nombre}`} mundo={tiro.mundo} tiro={tiro} terminar={terminarTiro} />}
            {fin && !tiro && <p className="fin" role="status">¡FIN!</p>}
            {terminada && !tiro && equipos.length > 0 && <Victoria key={desenlace} equipos={equipos} ganador={ganador} juego={juego} numero={jornada.id} />}
        </main>
    )
}

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import Oficina from '../componentes/Oficina.jsx'
import ArmarEquipos from '../componentes/ArmarEquipos.jsx'
import CodigoQr from '../componentes/CodigoQr.jsx'
import Personaje from '../componentes/Personaje.jsx'
import { osos } from '../juego/dibujos/osos.js'
import { cambiarModoBillar, cambiarPuntosParaGanar, cambiarSobrantes, cerrarVotacion, crearJornada, iniciarJornada, jornadasAbiertas, miParticipante, puedeOrganizar, repartirEquipos, sortear, traerSala, usuarioActual } from '../api/api.js'
import { BOLAS, esBillar, repartoBolas } from '../api/juegos.js'
import { leerUnido } from '../api/sesion.js'
import { colorDeEquipo, colores } from '../juego/dibujos/personajes.js'
import { elegirJuego, entrar, inicio, nuevaPartida, unirme, verPartida, verSala } from '../rutas/direcciones.js'

const Lienzo = lazy(() => import('../juego/Lienzo.jsx'))

export default function Sala() {
    const { id } = useParams()
    return (
        <main className="sala">
            {id === undefined ? <div className="escena"><Oficina /><Crear /></div> : <Espera key={id} id={id} />}
        </main>
    )
}

const claves = Object.keys(osos)
// Cómo sale el juego. Lo elige quien crea la partida
const metodos = [
    ['sorteo', 'AL AZAR', 'Tú lo sorteas'],
    ['votacion', 'POR VOTOS', 'Votan todos'],
]

// Crear una jornada o volver a una que no empezó. Quien la crea elige con qué nombre y qué oso entra.
function Crear() {
    const navegar = useNavigate()
    const [nombre, setNombre] = useState('')
    const [apodo, setApodo] = useState(() => usuarioActual()?.username?.slice(0, 20) ?? '')
    const [oso, setOso] = useState('normal')
    const [metodo, setMetodo] = useState(null)
    const [abiertas, setAbiertas] = useState([])
    const [error, setError] = useState('')
    const [enviando, setEnviando] = useState(false)

    useEffect(() => {
        jornadasAbiertas().then(setAbiertas).catch((e) => setError(e.message))
    }, [])

    async function enviar(e) {
        e.preventDefault()
        if (enviando) return
        if (!nombre.trim()) return setError('Escribe el nombre de la jornada')
        if (!metodo) return setError('Elige cómo sale el juego: al azar o por votos')
        setEnviando(true)
        setError('')
        try {
            const jornada = await crearJornada(nombre.trim(), apodo.trim() || null, oso, metodo)
            navegar(verSala(jornada.id))
        } catch (problema) {
            setError(problema.message)
            setEnviando(false)
        }
    }

    return (
        <form className="pizarra crear" onSubmit={enviar} noValidate>
            <h1>NUEVA JORNADA</h1>
            {usuarioActual() ? (
                <>
                    {/* En la compu los datos van a la izquierda y los osos a la derecha */}
                    <div className="crear-cuerpo">
                        <div className="crear-datos">
                            <label>
                                Nombre
                                <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={40} placeholder="Viernes de juegos" autoComplete="off" autoFocus />
                            </label>
                            <fieldset className="casillas metodo-crear">
                                <legend>¿Cómo sale el juego?</legend>
                                {metodos.map(([clave, titulo, texto]) => (
                                    <label key={clave} className="casilla">
                                        <input type="radio" name="metodo" checked={clave === metodo} onChange={() => { setMetodo(clave); setError('') }} />
                                        <b>{titulo}</b>
                                        <span>{texto}</span>
                                    </label>
                                ))}
                            </fieldset>
                            <label>
                                Tu nombre
                                <input value={apodo} onChange={(e) => setApodo(e.target.value)} maxLength={20} placeholder={usuarioActual().username} autoComplete="off" />
                            </label>
                        </div>
                        <fieldset className="casillas osos-crear">
                            <legend>Tu oso</legend>
                            {claves.map((clave, i) => (
                                <label key={clave} className="casilla">
                                    <input type="radio" name="oso" checked={clave === oso} onChange={() => setOso(clave)} />
                                    <Personaje personaje={clave} color={colores.rojo} pasos="guardia" desfase={i * 130} />
                                    <span>{osos[clave].nombre}</span>
                                </label>
                            ))}
                        </fieldset>
                    </div>
                    <button disabled={enviando}>{enviando ? 'CREANDO...' : 'CREAR'}</button>
                </>
            ) : (
                <>
                    <p>Para organizar una partida necesitas una cuenta.</p>
                    <Link className="boton" to={entrar} state={{ volver: nuevaPartida }}>ENTRAR</Link>
                </>
            )}
            <p className="error" role="alert">{error}</p>
            {abiertas.length > 0 && (
                <div className="abiertas">
                    <p>O vuelve a una que no empezó:</p>
                    {abiertas.map((j) => <Link key={j.id} to={verSala(j.id)}>{j.nombre}</Link>)}
                </div>
            )}
            <Link className="volver" to={inicio}>Volver al inicio</Link>
        </form>
    )
}

function Espera({ id }) {
    const navegar = useNavigate()
    const [datos, setDatos] = useState(null)
    const [error, setError] = useState('')
    const [aviso, setAviso] = useState('')
    const [ocupado, setOcupado] = useState(false)
    const [cuenta, setCuenta] = useState(null)
    const [viendoQr, setViendoQr] = useState(false)
    const [seVe, setSeVe] = useState(false)
    const [armando, setArmando] = useState(false)
    const ocupadoRef = useRef(false)
    const turno = useRef(0)
    const estadoAntes = useRef(null)
    const juegoAntes = useRef(undefined)

    const cargar = useCallback(async () => {
        if (ocupadoRef.current) return
        const mio = turno.current
        try {
            const nuevos = await traerSala(id)
            if (mio !== turno.current) return
            // Si alguien inicia la partida, empieza la cuenta en todas las pantallas
            if (estadoAntes.current === 'creada' && nuevos.jornada.estado === 'en_juego') setCuenta(3)
            estadoAntes.current = nuevos.jornada.estado
            // Si el juego acaba de salir (al azar o por votos), todos van a ver la ruleta y después vuelven aquí
            const { juego_id: juegoId, metodo_seleccion: metodo, estado } = nuevos.jornada
            const salio = juegoAntes.current !== undefined && juegoId && juegoId !== juegoAntes.current
            juegoAntes.current = juegoId
            if (salio && metodo && estado === 'creada') navegar(elegirJuego(id), { replace: true, state: { ruleta: true } })
            setDatos(nuevos)
            setError((antes) => (antes.startsWith('La API') ? '' : antes))
        } catch (e) {
            if (mio === turno.current) setError(e.message)
        }
    }, [id, navegar])

    // Consulta la API cada 2 segundos
    useEffect(() => {
        cargar()
        const reloj = setInterval(cargar, 2000)
        return () => clearInterval(reloj)
    }, [cargar])

    // 3, 2, 1, ¡PELEA!
    useEffect(() => {
        if (cuenta === null) return
        const reloj = setTimeout(() => {
            if (cuenta > 0) setCuenta(cuenta - 1)
            else navegar(verPartida(id), { replace: true })
        }, 800)
        return () => clearTimeout(reloj)
    }, [cuenta, id, navegar])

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

    if (!datos) return <div className="escena"><Oficina /><p className="pizarra">{error || 'CARGANDO...'}</p></div>

    const { jornada, juego, personas, equipos } = datos
    const abierta = jornada.estado === 'creada'
    const organiza = puedeOrganizar(personas)
    // Ya estoy en la sala: con mi cuenta, o porque me uní con el código en esta pestaña
    const unido = leerUnido()
    const yaEstoy = Boolean(miParticipante(personas)) || (unido?.jornada.id === jornada.id && personas.some((p) => p.id === unido.participante.id))
    const conEquipo = new Set(equipos.flatMap((e) => e.participantes.map((p) => p.id)))
    const sinEquipo = personas.filter((p) => !conEquipo.has(p.id))
    const repartidos = conEquipo.size > 0
    const vacios = equipos.filter((e) => e.participantes.length === 0)
    // Billar: "todos" (todos contra todos) o "bola8" (lisas contra rayadas, solo entre 2 equipos)
    const bola8 = esBillar(juego) && jornada.modo_billar === 'bola8'
    const equiposBien = esBillar(juego) ? equipos.length <= (bola8 ? 2 : BOLAS) : true
    const listo = abierta && personas.length > 1 && equipos.length > 1 && sinEquipo.length === 0 && vacios.length === 0 && Boolean(juego) && equiposBien

    // Dónde va cada grupo de osos. Los equipos se sientan a los dos lados de la mesa
    const grupos = equipos.flatMap((equipo, i) => (equipo.participantes.length
        ? [{ clave: equipo.id, nombre: equipo.nombre, color: colorDeEquipo(equipo.nombre, i), lado: i % 2 ? 'derecha' : 'izquierda', personas: equipo.participantes }]
        : []))
    const sueltos = { clave: 'sueltos', nombre: '', color: colores.amarillo }
    if (repartidos) {
        // Quien llega tarde espera en el centro
        if (sinEquipo.length) grupos.push({ ...sueltos, nombre: 'Sin equipo', lado: 'centro', personas: sinEquipo })
    } else {
        ['izquierda', 'derecha'].forEach((lado, n) => {
            const gente = sinEquipo.filter((_, i) => i % 2 === n)
            if (gente.length) grupos.push({ ...sueltos, lado, personas: gente })
        })
    }

    // Billar: cuántas bolas recibe cada equipo y qué pasa con las que sobran
    const billar = esBillar(juego)
    const sobrantes = jornada.bolas_sobrantes ?? 'excluir'
    const reparto = repartoBolas(equipos.length, sobrantes)
    const sobran = equipos.length > 1 ? BOLAS % equipos.length : 0
    let bolasTexto = 'En billar cada equipo protege sus bolas.'
    if (equipos.length > BOLAS) bolasTexto = `En billar se juega con 2 a ${BOLAS} equipos.`
    else if (equipos.length > 1 && !sobran) bolasTexto = `Billar: ${reparto[0]} bolas por equipo.`
    else if (sobran && sobrantes === 'repartir') bolasTexto = `Billar: ${reparto.join(', ')} bolas. Las ${sobran} que sobran se reparten.`
    else if (sobran) bolasTexto = `Billar: ${reparto[0]} bolas por equipo. ${sobran === 1 ? 'La bola 15 no se usa' : `Las ${sobran} últimas no se usan`}.`
    if (bola8) {
        const [lisas, rayadas] = equipos.map((e) => e.nombre)
        bolasTexto = equipos.length === 2 ? `Bola 8: ${lisas} lisas (1 a 7), ${rayadas} rayadas (9 a 15). La 8 va al final: quien la mete gana.` : 'Bola 8 se juega entre 2 equipos.'
    }
    const cambiarSobran = () => hacer(() => cambiarSobrantes(jornada.id, sobrantes === 'repartir' ? 'excluir' : 'repartir'))
    const cambiarModo = () => hacer(() => cambiarModoBillar(jornada.id, bola8 ? 'todos' : 'bola8'))

    // El juego sale como dijo quien creó la partida: al azar (lo sortea) o por votos (todos votan y quien organiza cierra).
    // Después de la ruleta todos vuelven aquí: quien organiza elige las opciones de ese juego y toca EMPEZAR.
    // Las partidas de antes no lo dicen (null): ahí el juego se elige en ELEGIR JUEGO.
    const metodo = jornada.metodo_seleccion ?? null
    const puedenVotar = metodo !== 'sorteo' && jornada.votacion_abierta !== false
    let aJuegos = puedenVotar ? 'VOTAR JUEGO' : 'VER JUEGOS'
    if (organiza && !metodo) aJuegos = juego ? 'CAMBIAR JUEGO' : 'ELEGIR JUEGO'
    // Elige el juego (sortear o cerrarVotacion) y lleva a la ruleta
    const elegirYVer = (elegir) => hacer(async () => {
        await elegir(jornada.id)
        navegar(elegirJuego(jornada.id), { replace: true, state: { ruleta: true } })
    })

    // Los juegos que no son billar se juegan en torneo: todos contra todos, un partido a la vez.
    // Quien organiza elige a cuántos puntos se gana cada partido; sin número, el partido termina con TERMINAR.
    const torneo = juego && !billar
    const meta = jornada.puntos_para_ganar ?? null
    const METAS = [null, 3, 5, 7, 10]
    const siguienteMeta = METAS[(METAS.indexOf(meta) + 1) % METAS.length] ?? null
    const cambiarMeta = () => hacer(() => cambiarPuntosParaGanar(jornada.id, siguienteMeta))
    const partidos = equipos.length * (equipos.length - 1) / 2
    let torneoTexto = 'Torneo: todos contra todos, un partido a la vez. Gana quien gane más partidos.'
    if (equipos.length > 1) torneoTexto = `Torneo: ${partidos} ${partidos === 1 ? 'partido' : 'partidos'}, todos contra todos. Gana quien gane más.`
    torneoTexto += meta ? ` Cada partido lo gana el que llega a ${meta} puntos.` : ' Sin límite de puntos: cada partido termina con TERMINAR.'

    let paso = '¡Todo listo! Toca EMPEZAR.'
    if (jornada.estado === 'en_juego') paso = 'La partida ya empezó.'
    else if (jornada.estado === 'finalizada') paso = 'Esta jornada ya terminó.'
    else if (personas.length < 2) paso = 'Esperando jugadores. Se necesitan al menos 2.'
    else if (!organiza) paso = 'Quien organiza reparte los equipos y empieza la partida.'
    else if (!repartidos) paso = 'Cuando lleguen todos, arma los equipos a mano o repártelos al azar.'
    else if (sinEquipo.length) paso = `${sinEquipo.map((p) => p.nombre).join(', ')} ${sinEquipo.length > 1 ? 'no tienen' : 'no tiene'} equipo. ${sinEquipo.length > 1 ? 'Dales' : 'Dale'} uno con ARMAR EQUIPOS.`
    else if (vacios.length) paso = `${vacios[0].nombre} no tiene jugadores. Ponle a alguien o reparte al azar.`
    else if (equipos.length < 2) paso = 'Hacen falta al menos 2 equipos. Crea otro con ARMAR EQUIPOS.'
    else if (!juego && metodo === 'sorteo') paso = 'Falta el juego: toca SORTEAR JUEGO.'
    else if (!juego && metodo === 'votacion') paso = 'Falta el juego: cuando todos voten, toca FINALIZAR VOTACION.'
    else if (!juego) paso = 'Falta elegir el juego.'

    // El enlace para unirse: se copia o se muestra como QR
    const enlace = location.origin + unirme(jornada.codigo_acceso)
    async function copiar() {
        try {
            await navigator.clipboard.writeText(enlace)
            setAviso('¡Enlace copiado!')
        } catch {
            setAviso(enlace)
        }
    }

    const repartir = () => hacer(async () => setDatos({ ...datos, equipos: await repartirEquipos(jornada.id, equipos) }))
    const iniciar = () => hacer(async () => {
        await iniciarJornada(jornada.id)
        estadoAntes.current = 'en_juego'
        setCuenta(3)
    })

    return (
        <>
            <div className={personas.length > 8 || grupos.length > 3 ? 'escena viva llena' : 'escena viva'}>
                {!seVe && <Oficina />}
                <Suspense fallback={null}><Lienzo escena="Sala" datos={{ cuenta, grupos }} alListo={() => setSeVe(true)} /></Suspense>
                <header className="pizarra">
                    <p>{jornada.nombre}</p>
                    <small>Código para unirse</small>
                    <h1>{jornada.codigo_acceso}</h1>
                    {abierta && (
                        <div className="compartir">
                            <button type="button" className="copiar" onClick={copiar}>COPIAR ENLACE</button>
                            <button type="button" className="copiar" onClick={() => setViendoQr(true)} aria-label="Ver el QR para unirse">QR</button>
                        </div>
                    )}
                    <small role="status">{aviso}</small>
                </header>
                {/* Los osos los dibuja Phaser. Esto es para los lectores de pantalla */}
                <ul className="solo-lector" aria-label="Personas en la sala">
                    {grupos.flatMap((g) => g.personas.map((p) => <li key={p.id}>{p.nombre}{g.nombre && `, ${g.nombre}`}</li>))}
                </ul>
            </div>
            <footer>
                <p>
                    <b>{personas.length} {personas.length === 1 ? 'jugador' : 'jugadores'} · {juego ? juego.nombre : 'Sin juego'}</b>
                    <span role="status">{paso}</span>
                    {billar && abierta && <span>{bolasTexto}</span>}
                    {torneo && abierta && <span>{torneoTexto}</span>}
                    {error && <span className="error" role="alert">{error}</span>}
                </p>
                <div className="datos">
                    {abierta ? (
                        <>
                            {!usuarioActual() && <Link className="boton suave" to={entrar} state={{ volver: verSala(jornada.id) }}>ENTRAR</Link>}
                            {!yaEstoy && <Link className="boton suave" to={unirme(jornada.codigo_acceso)}>UNIRME</Link>}
                            {organiza && metodo === 'sorteo' && <button className={juego ? 'suave' : ''} disabled={ocupado} onClick={() => elegirYVer(sortear)}>{juego ? 'SORTEAR OTRA VEZ' : 'SORTEAR JUEGO'}</button>}
                            {organiza && metodo === 'votacion' && puedenVotar && <button disabled={ocupado} onClick={() => elegirYVer(cerrarVotacion)}>FINALIZAR VOTACION</button>}
                            <Link className="boton suave" to={elegirJuego(jornada.id)}>{aJuegos}</Link>
                            {organiza && <button className={listo ? 'suave' : ''} disabled={ocupado || personas.length < 2} onClick={repartir}>{repartidos ? 'REPARTIR OTRA VEZ' : 'REPARTIR AL AZAR'}</button>}
                            {organiza && <button className="suave" disabled={ocupado} onClick={() => setArmando(true)}>ARMAR EQUIPOS</button>}
                            {organiza && billar && (
                                <button className="suave" disabled={ocupado} onClick={cambiarModo} aria-label={`Modo: ${bola8 ? 'bola 8' : 'todos contra todos'}. Cambiar`}>
                                    {bola8 ? 'MODO: BOLA 8' : 'MODO: TODOS CONTRA TODOS'}
                                </button>
                            )}
                            {organiza && billar && !bola8 && sobran > 0 && (
                                <button className="suave" disabled={ocupado} onClick={cambiarSobran} aria-label={`Las bolas que sobran ${sobrantes === 'repartir' ? 'se reparten' : 'no se usan'}. Cambiar`}>
                                    {sobrantes === 'repartir' ? 'SOBRAN: REPARTIR' : 'SOBRAN: NO USAR'}
                                </button>
                            )}
                            {organiza && torneo && (
                                <button className="suave" disabled={ocupado} onClick={cambiarMeta} aria-label={`${meta ? `Cada partido lo gana el que llega a ${meta} puntos` : 'Sin límite de puntos: cada partido termina con TERMINAR'}. Cambiar`}>
                                    {meta ? `GANA EL QUE LLEGA A ${meta} PUNTOS` : 'SIN LIMITE DE PUNTOS'}
                                </button>
                            )}
                            {organiza && <button disabled={ocupado || !listo} onClick={iniciar}>EMPEZAR</button>}
                        </>
                    ) : (
                        <Link className="boton" to={verPartida(jornada.id)}>VER PARTIDA</Link>
                    )}
                </div>
            </footer>
            {armando && abierta && organiza && <ArmarEquipos jornadaId={jornada.id} equipos={equipos} personas={personas} actualizar={cargar} cerrar={() => setArmando(false)} />}
            {viendoQr && abierta && <CodigoQr enlace={enlace} codigo={jornada.codigo_acceso} cerrar={() => setViendoQr(false)} />}
            {cuenta !== null && <div className={cuenta ? 'cuenta' : 'cuenta cierra'} role="alert"><b key={cuenta}>{cuenta || '¡PELEA!'}</b></div>}
        </>
    )
}

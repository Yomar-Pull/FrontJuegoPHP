import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import FondoCiudad from '../componentes/FondoCiudad.jsx'
import { partidasEnCurso, usuarioActual } from '../api/api.js'
import { entrar, nuevaPartida, unirme, verHistorial, verJuegos, verPartida } from '../rutas/direcciones.js'

const Lienzo = lazy(() => import('../juego/Lienzo.jsx'))

export default function Inicio() {
    const pantalla = useRef(null)
    const portada = useRef(null)
    const oficina = useRef(null)
    const menu = useRef(null)
    const [enCurso, setEnCurso] = useState([])
    const [error, setError] = useState('')
    const [lugar, setLugar] = useState(null)
    const [opcion, setOpcion] = useState('')
    const [seVe, setSeVe] = useState(false)
    const usuario = usuarioActual()

    // El CSS decide dónde va la oficina y Phaser la dibuja en ese lugar
    useEffect(() => {
        const observador = new ResizeObserver(() => {
            // Al cambiar de pantalla puede llegar un último aviso de tamaño
            if (!oficina.current) return
            const { offsetLeft: x, offsetTop: y, offsetWidth: ancho, offsetHeight: alto } = oficina.current
            setLugar({ x, y, ancho, alto })
        })
        for (const parte of [pantalla, portada, oficina]) observador.observe(parte.current)
        return () => observador.disconnect()
    }, [])

    // Revisa cada 4 segundos si hay partidas en curso
    useEffect(() => {
        let vigente = true
        const cargar = () => partidasEnCurso()
            .then((lista) => { if (vigente) { setEnCurso(lista); setError('') } })
            .catch((e) => { if (vigente) setError(e.message) })
        cargar()
        const reloj = setInterval(cargar, 4000)
        return () => {
            vigente = false
            clearInterval(reloj)
        }
    }, [])

    // Las flechas mueven el menú
    useEffect(() => {
        function mover(e) {
            const salto = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
            if (!salto) return
            e.preventDefault()
            const enlaces = [...menu.current.querySelectorAll('a')]
            const actual = enlaces.indexOf(document.activeElement)
            enlaces[actual < 0 ? 0 : (actual + salto + enlaces.length) % enlaces.length].focus()
        }
        addEventListener('keydown', mover)
        return () => removeEventListener('keydown', mover)
    }, [])

    // Los osos reaccionan a la opción que se está por elegir
    const señalar = (e) => setOpcion(e.target.closest('a')?.getAttribute('href') ?? '')

    return (
        <main ref={pantalla} className="inicio">
            {!seVe && <FondoCiudad />}
            {lugar && <Suspense fallback={null}><Lienzo escena="Inicio" datos={{ lugar, opcion }} alListo={() => setSeVe(true)} /></Suspense>}
            <div ref={portada} className="portada">
                <h1 aria-label="Mundialito de Canchitas">
                    <span>MUNDIALITO</span>
                    <small>DE CANCHITAS</small>
                </h1>
                <nav ref={menu} className="menu" aria-label="Menú" onPointerOver={señalar} onFocus={señalar} onPointerLeave={() => setOpcion('')}>
                    {enCurso.map((j) => (
                        <Link key={j.id} className="en-curso" to={verPartida(j.id)}>
                            <span>VER PARTIDA <small>{j.nombre}</small></span>
                        </Link>
                    ))}
                    <Link to={nuevaPartida}><span>CREAR PARTIDA</span></Link>
                    <Link to={unirme()}><span>UNIRME</span></Link>
                    <Link to={verHistorial}><span>HISTORIAL</span></Link>
                    <Link to={verJuegos}><span>JUEGOS</span></Link>
                    <Link to={entrar}><span>{usuario ? <>MI CUENTA <small>{usuario.username}</small></> : 'ENTRAR'}</span></Link>
                </nav>
                {error && <p className="aviso-inicio" role="status">{error}</p>}
            </div>
            <div ref={oficina} className="oficina-alta" />
        </main>
    )
}

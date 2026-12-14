import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { crearCiudad } from '../juego/dibujos/ciudad.js'
import { crearPortada } from '../juego/dibujos/portada.js'
import { partidasEnCurso, usuarioActual } from '../api/api.js'
import { entrar, nuevaPartida, unirme, verHistorial, verJuegos, verPartida } from '../rutas/direcciones.js'

export default function Inicio() {
    const lienzo = useRef(null)
    const ciudad = useRef(null)
    const menu = useRef(null)
    const [enCurso, setEnCurso] = useState([])
    const [error, setError] = useState('')
    const usuario = usuarioActual()

    useEffect(() => {
        const oficina = lienzo.current
        const fondo = ciudad.current
        let cuadro = 0
        let dibujos = []
        // El tamaño de cada pixel depende del alto de la pantalla
        function medir() {
            // Al cambiar de pantalla puede llegar un último aviso de tamaño
            if (!oficina.isConnected) return
            dibujos = [[fondo, crearCiudad, 260], [oficina, crearPortada, 285]].map(([canvas, crear, alto]) => {
                const { width, height } = canvas.getBoundingClientRect()
                const pixel = Math.max(1.5, Math.round((height / alto) * 2) / 2)
                return crear(canvas, Math.ceil(width / pixel), Math.ceil(height / pixel))
            })
            pintar()
        }
        const pintar = () => dibujos.forEach((dibujar) => dibujar(cuadro))
        const observador = new ResizeObserver(medir)
        observador.observe(oficina)
        observador.observe(fondo)
        medir()
        const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
        const reloj = quieto ? 0 : setInterval(() => {
            cuadro++
            pintar()
        }, 120)
        return () => {
            observador.disconnect()
            clearInterval(reloj)
        }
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

    return (
        <main className="inicio">
            <canvas ref={ciudad} className="ciudad" aria-hidden="true" />
            <div className="portada">
                <h1 aria-label="Mundialito de Canchitas">
                    <span>MUNDIALITO</span>
                    <small>DE CANCHITAS</small>
                </h1>
                <nav ref={menu} className="menu" aria-label="Menú">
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
            <div className="oficina-alta">
                <canvas ref={lienzo} aria-hidden="true" />
            </div>
        </main>
    )
}

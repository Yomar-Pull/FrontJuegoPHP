import { useEffect, useRef, useState } from 'react'
import { crearPortada } from './portada.js'
import { partidasEnCurso } from './api.js'
import { nuevaPartida, unirme, verHistorial, verPartida } from './rutas.js'

export default function Inicio() {
    const lienzo = useRef(null)
    const menu = useRef(null)
    const [enCurso, setEnCurso] = useState([])
    const [error, setError] = useState('')

    useEffect(() => {
        const canvas = lienzo.current
        let cuadro = 0
        let dibujar
        // La oficina se adapta a la pantalla: a lo ancho o a lo alto
        function medir() {
            const { width, height } = canvas.getBoundingClientRect()
            const pixel = Math.max(2, Math.round((Math.min(width, height) / 230) * 2) / 2)
            dibujar = crearPortada(canvas, Math.ceil(width / pixel), Math.ceil(height / pixel))
            dibujar(cuadro)
        }
        const observador = new ResizeObserver(medir)
        observador.observe(canvas)
        medir()
        const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
        const reloj = quieto ? 0 : setInterval(() => dibujar(++cuadro), 120)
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
            <div className="portada">
                <h1 aria-label="Mundialito de Canchitas">
                    <span>MUNDIALITO</span>
                    <small>DE CANCHITAS</small>
                </h1>
                <nav ref={menu} className="menu" aria-label="Menú">
                    {enCurso.map((j) => (
                        <a key={j.id} className="en-curso" href={verPartida(j.id)}>
                            <span>VER PARTIDA <small>{j.nombre}</small></span>
                        </a>
                    ))}
                    <a href={nuevaPartida}><span>CREAR PARTIDA</span></a>
                    <a href={unirme}><span>UNIRME</span></a>
                    <a href={verHistorial}><span>HISTORIAL</span></a>
                </nav>
                {error && <p className="aviso-inicio" role="status">{error}</p>}
            </div>
            <div className="oficina-larga">
                <canvas ref={lienzo} aria-hidden="true" />
            </div>
        </main>
    )
}

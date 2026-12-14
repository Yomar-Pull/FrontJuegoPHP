import { useEffect, useRef, useState } from 'react'
import { Link, useOutletContext } from 'react-router'
import { partidasEnCurso, usuarioActual } from '../api/api.js'
import { entrar, nuevaPartida, unirme, verHistorial, verJuegos, verPartidas } from '../rutas/direcciones.js'

// El menú. La sala 3D que se ve detrás está en Bienvenida.jsx
export default function Inicio() {
    const menu = useRef(null)
    const { enCurso, setEnCurso, setOpcion } = useOutletContext()
    const [error, setError] = useState('')
    const usuario = usuarioActual()

    // Revisa cada 4 segundos si hay partidas en curso
    useEffect(() => {
        let vigente = true
        const cargar = () => partidasEnCurso()
            .then((lista) => { if (vigente) { setEnCurso(lista.length); setError('') } })
            .catch((e) => { if (vigente) setError(e.message) })
        cargar()
        const reloj = setInterval(cargar, 4000)
        return () => {
            vigente = false
            clearInterval(reloj)
        }
    }, [setEnCurso])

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

    // La cámara se acerca al lugar de la opción que se está por elegir
    const señalar = (e) => setOpcion(e.target.closest('a')?.dataset.lugar ?? '')
    const soltar = () => setOpcion('')

    return (
        <>
            <nav ref={menu} className="panel menu" aria-label="Menú" onPointerOver={señalar} onFocus={señalar} onPointerLeave={soltar} onClick={soltar}>
                <Link data-lugar="ver" className={enCurso ? 'en-curso' : ''} to={verPartidas}><span>VER PARTIDAS {enCurso > 0 && <small>{enCurso} en curso</small>}</span></Link>
                <Link data-lugar="crear" to={nuevaPartida}><span>CREAR PARTIDA</span></Link>
                <Link data-lugar="unirme" to={unirme()}><span>UNIRME</span></Link>
                <Link data-lugar="historial" to={verHistorial}><span>HISTORIAL</span></Link>
                <Link data-lugar="juegos" to={verJuegos}><span>JUEGOS</span></Link>
                <Link data-lugar="cuenta" to={entrar}><span>{usuario ? <>MI CUENTA <small>{usuario.username}</small></> : 'ENTRAR'}</span></Link>
            </nav>
            {error && <p className="aviso-inicio" role="status">{error}</p>}
        </>
    )
}

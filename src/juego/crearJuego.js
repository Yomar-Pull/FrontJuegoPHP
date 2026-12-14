import { AUTO, Game, Scale } from 'phaser'
import Inicio from './escenas/Inicio.js'
import Pelea from './escenas/Pelea.js'
import Ruleta from './escenas/Ruleta.js'
import Sala from './escenas/Sala.js'

const escenas = { Inicio, Pelea, Ruleta, Sala }

// Phaser dibuja los textos una sola vez, así que la letra tiene que estar lista antes
await document.fonts.load('16px "Press Start 2P"').catch(() => {})

// Crea el juego con una escena dentro de una caja de la página y lo ajusta al tamaño de esa caja
export function crearJuego(caja, escena) {
    // En pantallas de alta resolución se usan más pixeles para que se vea nítido
    const nitidez = window.devicePixelRatio || 1
    const medir = () => [Math.round(caja.clientWidth * nitidez), Math.round(caja.clientHeight * nitidez)]
    const [width, height] = medir()

    const juego = new Game({
        type: AUTO,
        parent: caja,
        backgroundColor: '#150a24',
        pixelArt: true,
        banner: false,
        scale: { mode: Scale.NONE, width, height, zoom: 1 / nitidez },
        // Los botones son de React y todavía no hay sonidos
        input: { keyboard: false, mouse: false, touch: false, gamepad: false },
        audio: { noAudio: true },
        scene: [escenas[escena]],
    })
    juego.registry.set('nitidez', nitidez)
    juego.registry.set('quieto', matchMedia('(prefers-reduced-motion: reduce)').matches)

    const observador = new ResizeObserver(() => {
        const [ancho, alto] = medir()
        if (ancho && alto && (ancho !== juego.scale.width || alto !== juego.scale.height)) juego.scale.resize(ancho, alto)
    })
    observador.observe(caja)
    juego.events.once('destroy', () => {
        observador.disconnect()
        // El navegador solo permite unos pocos lienzos WebGL a la vez y Phaser no suelta el suyo
        const { gl } = juego.renderer
        setTimeout(() => gl?.getExtension('WEBGL_lose_context')?.loseContext())
    })
    return juego
}

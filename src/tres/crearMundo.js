import { PerspectiveCamera, Vector3, WebGLRenderer } from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPixelatedPass } from 'three/examples/jsm/postprocessing/RenderPixelatedPass.js'
import { crearSalaJuegos } from './salaJuegos.js'
import { crearGol } from './gol.js'
import { crearTronera } from './tronera.js'
import { crearVictoria } from './victoria.js'
import { crearSello } from './sello.js'

const mundos = { sala: crearSalaJuegos, victoria: crearVictoria, tronera: crearTronera, gol: crearGol, sello: crearSello }
const ANGULO = 30
const ABERTURA = 2 * Math.tan((ANGULO * Math.PI) / 360)

// Los carteles de la sala se pintan una sola vez, así que la letra tiene que estar lista antes
await document.fonts.load('16px "Press Start 2P"').catch(() => {})

// Dibuja un mundo 3D dentro de una caja de la página. "hueco" es el elemento que marca la parte libre:
// ahí se centra lo que mira la cámara. alListo avisa después del primer dibujo.
export function crearMundo(caja, nombre, hueco, alListo) {
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
    const pintor = new WebGLRenderer({ powerPreference: 'high-performance' })
    pintor.shadowMap.enabled = true
    caja.append(pintor.domElement)
    const mundo = mundos[nombre]()
    const camara = new PerspectiveCamera(ANGULO, 1, 1, 200)

    // Lo dibuja en pixeles grandes, para que combine con el resto del juego
    const compositor = new EffectComposer(pintor)
    const pixeles = new RenderPixelatedPass(4, mundo.escena, camara, { normalEdgeStrength: 0.25, depthEdgeStrength: 0.35 })
    compositor.addPass(pixeles)
    compositor.addPass(new OutputPass())

    const desde = new Vector3(...(mundo.desde ?? [0, 0, 1])).normalize()
    const centro = new Vector3()
    const punto = new Vector3()
    let conDatos = false
    let libre = null
    let letras = null
    let distancia = 0
    let antes = 0
    let segundos = quieto ? (mundo.quieto ?? 0) : 0

    function medir() {
        const { clientWidth: ancho, clientHeight: alto } = caja
        if (!ancho || !alto) return
        const nitidez = Math.min(devicePixelRatio || 1, 2)
        for (const parte of [pintor, compositor]) parte.setPixelRatio(nitidez)
        pintor.setSize(ancho, alto)
        compositor.setSize(ancho, alto)
        pixeles.setPixelSize(Math.max(1, Math.round((ancho <= 600 ? 2 : 2.5) * nitidez)))
        camara.aspect = ancho / alto
        acomodar()
    }

    // Corre la imagen para que el centro quede en el hueco
    function acomodar() {
        const { width: ancho, height: alto, left, top } = caja.getBoundingClientRect()
        const lugar = hueco.getBoundingClientRect()
        if (!ancho || !alto || !lugar.width || !lugar.height) return
        libre = { ancho: lugar.width, alto: lugar.height }
        camara.setViewOffset(ancho, alto, ancho / 2 - (lugar.left - left) - libre.ancho / 2, alto / 2 - (lugar.top - top) - libre.alto / 2, ancho, alto)
        if (quieto) dibujar(0)
    }

    // Lleva la cámara de a poco hacia donde tiene que mirar. "cuanto" va de 0 a 1.
    function enfocar(cuanto) {
        const { centro: hacia, ancho, alto } = mundo.mirar(libre.ancho < libre.alto * 1.2)
        const ideal = (caja.clientHeight * Math.max(ancho / libre.ancho, alto / libre.alto)) / ABERTURA
        // La primera vez llega desde un poco más lejos
        if (!distancia) {
            distancia = ideal * (quieto ? 1 : 1.4)
            centro.set(...hacia)
        }
        distancia += (ideal - distancia) * cuanto
        centro.lerp(punto.set(...hacia), cuanto)
        camara.position.copy(desde).multiplyScalar(distancia).add(centro)
        camara.position.x += Math.sin(segundos * 0.25) * distancia * 0.03
        camara.lookAt(centro)
    }

    // Qué tan lejos va la cámara para que un pedazo de "ancho" por "alto" quepa en el hueco
    const cabe = (ancho, alto) => (caja.clientHeight * Math.max(ancho / libre.ancho, alto / libre.alto)) / (2 * Math.tan((camara.fov * Math.PI) / 360))

    // Los nombres van en la página, encima del dibujo, para que se lean bien
    function nombrar() {
        if (!mundo.letreros?.length) return
        letras ??= mundo.letreros.map(({ texto }) => {
            const letra = document.createElement('span')
            letra.className = 'nombre-3d'
            letra.textContent = texto
            caja.append(letra)
            return letra
        })
        mundo.letreros.forEach(({ oso, visible }, i) => {
            letras[i].hidden = !visible
            if (!visible) return
            oso.cuerpo.getWorldPosition(punto)
            punto.y += 0.15
            punto.project(camara)
            letras[i].style.transform = `translate(${((punto.x + 1) / 2) * caja.clientWidth}px, ${((1 - punto.y) / 2) * caja.clientHeight}px) translate(-50%, -50%)`
        })
    }

    function dibujar(ms) {
        if (!conDatos || !libre) return
        // Al volver de otra pestaña no salta: cada paso dura, como mucho, una décima
        const paso = antes ? Math.min((ms - antes) / 1000, 0.1) : 0
        antes = ms
        segundos += paso
        mundo.mover(segundos)
        // Un mundo con "filmar" mueve la cámara él mismo, con cortes, mientras devuelva true.
        // Si no, la cámara vuelve a la de siempre y se acerca de a poco.
        if (quieto || !mundo.filmar?.(camara, segundos, cabe)) {
            if (camara.fov !== ANGULO || camara.near !== 1) {
                camara.fov = ANGULO
                camara.near = 1
                camara.updateProjectionMatrix()
            }
            enfocar(quieto ? 1 : 1 - Math.exp(-paso * 4.5))
        }
        compositor.render()
        nombrar()
        alListo?.()
        alListo = null
    }

    const observador = new ResizeObserver(medir)
    observador.observe(caja)
    observador.observe(hueco)
    if (!quieto) pintor.setAnimationLoop(dibujar)

    return {
        poner(datos) {
            conDatos = true
            mundo.cambiar(datos)
            acomodar()
        },
        destruir() {
            observador.disconnect()
            pintor.setAnimationLoop(null)
            mundo.escena.traverse((parte) => {
                parte.geometry?.dispose()
                parte.material?.map?.dispose()
                parte.material?.dispose()
                parte.shadow?.dispose()
            })
            pixeles.dispose()
            compositor.dispose()
            pintor.dispose()
            // El navegador solo permite unos pocos lienzos WebGL a la vez
            pintor.forceContextLoss()
            caja.replaceChildren()
        },
    }
}

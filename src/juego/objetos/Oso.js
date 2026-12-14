import { GameObjects } from 'phaser'
import { ALTO, ANCHO, animaciones, cuadro, ESCALA } from '../dibujos/oso.js'
import { osoDe } from '../dibujos/osos.js'

// El pixel del dibujo donde está parado el oso
const CENTRO = 28

// Junta las poses de un movimiento en una sola imagen y arma la animación. Solo lo hace una vez.
function prepararMovimiento(escena, oso, color, nombre) {
    const clave = `${oso.nombre}-${color.b}-${nombre}`
    if (escena.textures.exists(clave)) return clave

    // Cada oso puede tener su propio golpe y su propia celebración
    const movimiento = oso[nombre] ?? nombre
    const { ms, poses } = animaciones[movimiento]
    const textura = escena.textures.createCanvas(clave, ANCHO * poses.length, ALTO)
    poses.forEach((pose, n) => {
        textura.context.drawImage(cuadro(movimiento, n, color, oso), n * ANCHO, 0)
        const parte = textura.add(n, 0, n * ANCHO, 0, ANCHO, ALTO)
        // El salto y el avance van guardados en el punto de apoyo de cada pose
        parte.customPivot = true
        parte.pivotX = (CENTRO - pose.avanza * ESCALA) / ANCHO
        parte.pivotY = 1 + (pose.alto * ESCALA) / ALTO
    })
    textura.refresh()
    escena.anims.create({ key: clave, frames: ms.map((duration, n) => ({ key: clave, frame: n, duration })) })
    return clave
}

// Un oso con su sombra. "pixel" es el tamaño de cada pixel y "lado" hacia dónde mira: 1 derecha, -1 izquierda
export default class Oso extends GameObjects.Container {
    constructor(escena, x, y, { personaje, color, pixel, lado, quieto }) {
        super(escena, x, y)
        this.quieto = quieto
        this.oso = osoDe(personaje)
        this.color = color
        this.lado = lado
        this.sombra = escena.add.ellipse(0, 0, 27, 4.8, 0x000000, 0.4)
        this.dibujo = escena.add.sprite(0, 0, ...this.primera('guardia'))
        this.add([this.sombra, this.dibujo])
        this.agrandar(pixel)
    }

    primera(nombre) {
        return [prepararMovimiento(this.scene, this.oso, this.color, nombre), 0]
    }

    // Deja dibujados los movimientos que se van a usar
    preparar(...nombres) {
        nombres.forEach((nombre) => this.primera(nombre))
    }

    agrandar(pixel) {
        this.pixel = pixel
        this.dibujo.setScale(pixel * this.lado, pixel)
        this.sombra.setScale(pixel).setY(-2.4 * pixel)
    }

    mirar(lado) {
        this.lado = lado
        this.dibujo.scaleX = this.pixel * lado
    }

    // Hace los movimientos en orden, por ejemplo "golpe salto guardia". El último se repite.
    hacer(pasos, espera = 0) {
        const nombres = pasos.split(' ')
        this.dibujo.chain()
        if (this.quieto) {
            this.dibujo.setTexture(...this.primera(nombres.at(-1)))
            return
        }
        const lista = nombres.map((nombre) => ({ key: this.primera(nombre)[0] }))
        lista.at(-1).repeat = -1
        lista[0].delay = espera
        this.dibujo.play(lista[0])
        if (lista.length > 1) this.dibujo.chain(lista.slice(1))
    }
}

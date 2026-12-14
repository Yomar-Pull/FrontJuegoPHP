import { GameObjects } from 'phaser'
import { ALTO, ANCHO, animaciones, cuadro, ESCALA } from '../dibujos/oso.js'
import { osoDe } from '../dibujos/osos.js'

// El pixel del dibujo donde está parado el oso
const CENTRO = 28
const COLUMNAS = 8

// Junta las poses de un oso en una sola imagen y arma sus animaciones. Solo lo hace una vez.
function prepararHoja(escena, oso, color) {
    const hoja = `${oso.nombre}-${color.b}`
    if (escena.textures.exists(hoja)) return hoja

    // Cada oso puede tener su propio golpe y su propia celebración
    const nombres = ['guardia', 'golpe', 'salto', 'celebra', 'dano', 'mareo']
    const poses = nombres.flatMap((nombre) => {
        const animacion = oso[nombre] ?? nombre
        return animaciones[animacion].poses.map((pose, n) => ({ nombre, animacion, n, pose }))
    })
    const textura = escena.textures.createCanvas(hoja, ANCHO * COLUMNAS, ALTO * Math.ceil(poses.length / COLUMNAS))
    poses.forEach(({ nombre, animacion, n, pose }, i) => {
        const x = (i % COLUMNAS) * ANCHO
        const y = Math.floor(i / COLUMNAS) * ALTO
        textura.context.drawImage(cuadro(animacion, n, color, oso), x, y)
        const parte = textura.add(`${nombre}${n}`, 0, x, y, ANCHO, ALTO)
        // El salto y el avance van guardados en el punto de apoyo de cada pose
        parte.customPivot = true
        parte.pivotX = (CENTRO - pose.avanza * ESCALA) / ANCHO
        parte.pivotY = 1 + (pose.alto * ESCALA) / ALTO
    })
    textura.refresh()

    for (const nombre of nombres) {
        const { ms } = animaciones[oso[nombre] ?? nombre]
        escena.anims.create({
            key: `${hoja}-${nombre}`,
            frames: ms.map((duration, n) => ({ key: hoja, frame: `${nombre}${n}`, duration })),
        })
    }
    return hoja
}

// Un oso con su sombra. "pixel" es el tamaño de cada pixel y "lado" hacia dónde mira: 1 derecha, -1 izquierda
export default class Oso extends GameObjects.Container {
    constructor(escena, x, y, { personaje, color, pixel, lado, quieto }) {
        super(escena, x, y)
        this.quieto = quieto
        this.hoja = prepararHoja(escena, osoDe(personaje), color)
        const sombra = escena.add.ellipse(0, -2.4 * pixel, 27 * pixel, 4.8 * pixel, 0x000000, 0.4)
        this.dibujo = escena.add.sprite(0, 0, this.hoja, 'guardia0').setScale(pixel * lado, pixel)
        this.add([sombra, this.dibujo])
    }

    // Hace las animaciones en orden, por ejemplo "golpe salto guardia". La última se repite.
    hacer(pasos, espera = 0) {
        const lista = pasos.split(' ').map((paso) => ({ key: `${this.hoja}-${paso}` }))
        const ultima = lista.at(-1)
        this.dibujo.chain()
        if (this.quieto) {
            this.dibujo.setFrame(`${pasos.split(' ').at(-1)}0`)
            return
        }
        ultima.repeat = -1
        lista[0].delay = espera
        this.dibujo.play(lista[0])
        if (lista.length > 1) this.dibujo.chain(lista.slice(1))
    }
}

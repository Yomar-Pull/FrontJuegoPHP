import { GameObjects, Math as Mates } from 'phaser'
import { ALTO, mini } from '../dibujos/mini.js'
import { animo } from '../dibujos/portada.js'

// Pixeles de la oficina por segundo
const PASO = 48

// Un oso chiquito visto desde arriba, para la oficina del inicio. "puesto" es su silla (ver crearPortada)
export default class Osito extends GameObjects.Container {
    constructor(escena, puesto, numero) {
        super(escena, puesto.x, puesto.y)
        this.puesto = puesto
        this.numero = numero
        this.dibujo = escena.add.image(0, 0, this.imagen(puesto.mira, '', 0)).setOrigin(0.5, 32 / ALTO)
        this.add(this.dibujo)
        this.sentar()
    }

    imagen(mira, gesto, manos) {
        const { oso, color } = this.puesto
        const clave = ['mini', oso.nombre, color.b, mira, gesto, manos].join('-')
        const { textures } = this.scene
        if (!textures.exists(clave)) textures.addImage(clave, mini(oso, color, mira, gesto, manos))
        return clave
    }

    mirar(mira, espejo = false, gesto = '') {
        this.mira = mira
        this.gesto = gesto
        this.dibujo.setTexture(this.imagen(mira, gesto, 0)).setFlipX(espejo)
    }

    sentar() {
        const { x, y, mira, espejo } = this.puesto
        this.estado = 'sentado'
        this.setPosition(x, y)
        this.mirar(mira, espejo)
    }

    // Un cuadro más: sentado escribe en el teclado y caminando da pasitos
    vivir(cuadro) {
        if (this.estado === 'sentado') {
            const { gesto, manos } = animo(this.numero, cuadro)
            this.dibujo.setTexture(this.imagen(this.mira, gesto, manos % 2))
        } else if (this.estado === 'camina') {
            this.dibujo.setTexture(this.imagen(this.mira, '', cuadro % 2)).setY(-(cuadro % 2))
        }
    }

    // Camina por una lista de puntos [x, y]
    caminar(puntos, alLlegar) {
        this.estado = 'camina'
        let [x, y] = [this.x, this.y]
        const tramos = puntos.map(([hastaX, hastaY]) => {
            const [dx, dy] = [hastaX - x, hastaY - y]
            ;[x, y] = [hastaX, hastaY]
            const mira = Math.abs(dx) > Math.abs(dy) ? 'lado' : dy < 0 ? 'arriba' : 'abajo'
            return { x, y, duration: Math.max(1, (Mates.Distance.Between(0, 0, dx, dy) / PASO) * 1000), onStart: () => this.mirar(mira, mira === 'lado' && dx < 0) }
        })
        this.scene.tweens.chain({
            targets: this,
            tweens: tramos,
            onComplete: () => {
                this.estado = 'quieto'
                this.dibujo.setY(0)
                alLlegar()
            },
        })
    }

    saltar(veces, alTerminar) {
        this.scene.tweens.add({ targets: this.dibujo, y: { from: 0, to: -6 }, duration: 130, ease: 'Quad.out', yoyo: true, repeat: veces - 1, onComplete: alTerminar })
    }

    // Se da vuelta, salta contento y sigue con lo suyo
    festejar() {
        this.estado = 'festeja'
        this.mirar('abajo', false, 'feliz')
        this.saltar(2, () => this.sentar())
    }
}

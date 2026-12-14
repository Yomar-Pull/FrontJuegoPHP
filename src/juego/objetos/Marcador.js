import { GameObjects, Math as Mates } from 'phaser'

const BORDE = '#1a1026'

// Texto con la letra del juego y borde oscuro
export function texto(escena, x, y, contenido, tamaño, opciones = {}) {
    const { color = '#ffffff', ancho, sombra = BORDE, borde = 8, caida = 6 } = opciones
    const t = escena.add.text(x, y, contenido, {
        fontFamily: '"Press Start 2P"',
        fontSize: Math.round(tamaño),
        color,
        align: 'center',
        lineSpacing: 4,
        resolution: escena.registry.get('nitidez'),
        padding: { x: borde / 2, y: borde / 2 },
    })
    if (borde) t.setStroke(BORDE, borde).setShadow(caida, caida, sombra, 0, true, true)
    if (ancho) t.setWordWrapWidth(ancho, true)
    return t
}

// El nombre del equipo y sus puntos
export default class Marcador extends GameObjects.Container {
    constructor(escena, x, y, { nombre, puntos, ancho, ventana, quieto }) {
        super(escena, x, y)
        this.quieto = quieto
        const titulo = texto(escena, 0, 0, nombre, Mates.Clamp(ventana * 0.022, 14, 26), { ancho }).setOrigin(0.5, 0)
        const tamaño = Mates.Clamp(ventana * 0.08, 40, 104)
        this.numero = texto(escena, 0, titulo.height + 6 + tamaño / 2, puntos, tamaño).setOrigin(0.5)
        this.alto = titulo.height + 6 + tamaño
        this.add([titulo, this.numero])
    }

    cambiar(puntos, diferencia) {
        this.numero.setText(puntos)
        if (this.quieto) return
        const sube = diferencia > 0
        const { tweens } = this.scene

        tweens.killTweensOf(this.numero)
        this.numero.setScale(1).setX(0)
        if (sube) {
            this.numero.setColor('#7dff9a')
            tweens.add({ targets: this.numero, scale: 1.45, duration: 200, yoyo: true, ease: 'Stepped', easeParams: [4], onComplete: () => this.numero.setColor('#ffffff') })
        } else {
            this.numero.setColor('#ffffff')
            tweens.add({ targets: this.numero, x: { from: -10, to: 10 }, duration: 70, yoyo: true, repeat: 2, onComplete: () => this.numero.setX(0) })
        }

        const aviso = texto(this.scene, this.numero.width / 2 + 16, this.numero.y, `${sube ? '+' : ''}${diferencia}`, 28, { color: sube ? '#7dff9a' : '#ff9aa8' }).setOrigin(0, 1)
        this.add(aviso)
        tweens.add({ targets: aviso, y: '-=48', alpha: 0, duration: 1100, ease: 'Stepped', easeParams: [11], onComplete: () => aviso.destroy() })
    }
}

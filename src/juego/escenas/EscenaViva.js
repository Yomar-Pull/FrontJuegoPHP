import { Scene } from 'phaser'

// Lo que comparten las escenas que muestran datos de React. Cada una dice cómo se arma y qué hace cuando algo cambia:
//   armar(conEntrada)      dibuja todo con this.datos
//   cambiar(nueva, antes)  anima las diferencias
export default class EscenaViva extends Scene {
    create({ conEntrada = true } = {}) {
        this.quieto = this.registry.get('quieto')
        this.datos = this.registry.get('datos')
        this.medir()
        if (this.datos) {
            this.armar(conEntrada && !this.quieto)
            // Avisa a Lienzo.jsx cuando el primer dibujo ya está en la pantalla
            this.game.events.once('postrender', () => this.game.events.emit('lista'))
        }

        const { events } = this.registry
        events.on('setdata', this.alPoner, this)
        events.on('changedata-datos', this.alCambiar, this)
        this.scale.on('resize', this.alMedir, this)
        this.events.once('shutdown', () => {
            events.off('setdata', this.alPoner, this)
            events.off('changedata-datos', this.alCambiar, this)
            this.scale.off('resize', this.alMedir, this)
        })
    }

    // Con este zoom, las medidas de la escena son las mismas que las de la página
    medir() {
        this.nitidez = this.registry.get('nitidez')
        this.cameras.main.setOrigin(0).setZoom(this.nitidez)
        this.ancho = this.scale.width / this.nitidez
        this.alto = this.scale.height / this.nitidez
        this.movil = this.ancho <= 600
    }

    alPoner(_, clave) {
        if (clave === 'datos') this.scene.restart({ conEntrada: true })
    }

    alCambiar(_, nueva) {
        const antes = this.datos
        this.datos = nueva
        this.cambiar(nueva, antes)
    }

    // Phaser también avisa al arrancar, cuando el tamaño todavía es el mismo
    alMedir() {
        const { ancho, alto } = this
        this.medir()
        if (ancho !== this.ancho || alto !== this.alto) this.redimensionar()
    }

    redimensionar() {
        this.rearmar(false)
    }

    // Al estirar la ventana llegan muchos avisos seguidos: espera al último para dibujar todo otra vez
    rearmar(conEntrada) {
        this.espera?.remove()
        this.espera = this.time.delayedCall(80, () => this.scene.restart({ conEntrada }))
    }

    // Cuadraditos que saltan
    chispas(x, y, cuantas, fuerza = 1) {
        const salida = this.add.particles(x, y, '__WHITE', {
            speed: { min: 120 * fuerza, max: 420 * fuerza },
            scale: { start: 3, end: 0.5 },
            rotate: [0, 45, 90],
            lifespan: { min: 350, max: 750 },
            gravityY: 700,
            tint: [0xffd23f, 0xffffff, 0xff5a5f, 0x3fe0d0],
            emitting: false,
        }).setDepth(9000)
        salida.explode(cuantas)
        this.time.delayedCall(900, () => salida.destroy())
    }
}

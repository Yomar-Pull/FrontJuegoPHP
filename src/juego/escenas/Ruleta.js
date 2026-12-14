import { Math as Mates } from 'phaser'
import { ALTO as ALTO_CARTEL, ANCHO as ANCHO_CARTEL, crearCartel } from '../dibujos/carteles.js'
import { ALTO, ANCHO, crearEscena } from '../dibujos/estadio.js'
import { colores } from '../dibujos/personajes.js'
import Oso from '../objetos/Oso.js'
import { texto } from '../objetos/textos.js'
import EscenaViva from './EscenaViva.js'

const MARRON = 0x3d2014
const AMARILLO = 0xffd23f
const MADERA = 0x7a4a2a
const ROJO = 0xc2452d
// Alto del lugar para el nombre, debajo del dibujo de cada cartel
const PIE = 46
// Espacio entre carteles, contando los marcos
const AIRE = 28

// El sorteo del juego: una luz salta de cartel en cartel, cada vez más lento, hasta que para.
// Los datos que recibe de React:
// { juegos: [{ id, nombre, estilo }], elegido, escena, personas }
// "elegido" es el id que ya salió sorteado en la API y "escena" el estadio de ese juego.
// Al terminar avisa con el evento "termino" y React pone el nombre y los botones.
export default class Ruleta extends EscenaViva {
    constructor() {
        super('Ruleta')
    }

    armar(conEntrada) {
        this.terminado = false
        this.pintores = []
        this.tarjetas = []
        this.cabeza = null
        this.estadio = null
        if (conEntrada && this.datos.juegos.length > 1) this.sortear()
        else this.revelar(conEntrada)
        if (this.quieto) return
        let cuadro = 0
        this.time.addEvent({ delay: 120, loop: true, callback: () => { cuadro++; this.pintores.forEach((pintar) => pintar(cuadro)) } })
    }

    // Otro sorteo
    cambiar(nueva, antes) {
        if (nueva !== antes) this.scene.restart({ conEntrada: true })
    }

    redimensionar() {
        this.rearmar(!this.terminado)
    }

    // Una imagen que se vuelve a dibujar sola. "crear" es crearCartel o crearEscena con sus datos.
    ponerLienzo(clave, ancho, alto, crear) {
        if (this.textures.exists(clave)) this.textures.remove(clave)
        const textura = this.textures.createCanvas(clave, ancho, alto)
        const dibujar = crear(textura.canvas)
        const pintar = (cuadro) => {
            dibujar(cuadro)
            textura.refresh()
        }
        pintar(0)
        return pintar
    }

    // El estadio cubre toda la pantalla, apoyado abajo
    ponerEstadio(clave, escena) {
        this.pintores = [this.ponerLienzo(clave, ANCHO, ALTO, (lienzo) => crearEscena(lienzo, colores.amarillo, escena))]
        return this.add.image(this.ancho / 2, this.alto, clave).setOrigin(0.5, 1).setScale(Math.max(this.ancho / ANCHO, this.alto / ALTO))
    }

    // El cartel de un juego con su marco y su nombre. Con pie 0 va sin nombre.
    crearTarjeta({ id, nombre }, pixel, pie = PIE) {
        const [w, h] = [ANCHO_CARTEL * pixel, ALTO_CARTEL * pixel]
        const marco = this.add.rectangle(0, 0, w + 12, h + pie + 12)
        const dibujo = this.add.image(0, -pie / 2, `cartel-${id}`).setScale(pixel)
        const tarjeta = this.add.container(0, 0, [marco, dibujo])
        if (pie) {
            const letras = texto(this, 0, h / 2, nombre, Mates.Clamp(w * 0.075, 10, 18), { borde: 0, ancho: w - 4, color: '#fff6e0' }).setOrigin(0.5)
            for (let tamaño = 16; letras.height > pie && tamaño > 7; tamaño--) letras.setFontSize(tamaño)
            tarjeta.add(letras)
        }
        return Object.assign(tarjeta, { marco, dibujo })
    }

    encender({ marco, dibujo }, si) {
        marco.setFillStyle(si ? ROJO : MADERA).setStrokeStyle(si ? 6 : 4, si ? AMARILLO : MARRON)
        dibujo.setTint(si ? 0xffffff : 0x8a8a8a)
    }

    prepararCartel({ id, estilo }) {
        return this.ponerLienzo(`cartel-${id}`, ANCHO_CARTEL, ALTO_CARTEL, (lienzo) => crearCartel(lienzo, estilo, id))
    }

    // Cuántas columnas hacen falta para que entren todos lo más grandes posible
    repartir(cuantos, ancho, alto) {
        const opciones = Array.from({ length: cuantos }, (_, n) => {
            const columnas = n + 1
            const [w, h] = [ancho / columnas, alto / Math.ceil(cuantos / columnas)]
            // Si quedan muy chicos, el nombre no se leería: van sin él y se lee arriba
            const conPie = Math.min((w - AIRE) / ANCHO_CARTEL, (h - AIRE - PIE) / ALTO_CARTEL)
            const sinPie = Math.min((w - AIRE) / ANCHO_CARTEL, (h - AIRE) / ALTO_CARTEL)
            return conPie >= 0.9 ? { columnas, pie: PIE, pixel: conPie } : { columnas, pie: 0, pixel: Math.min(sinPie, 0.9) }
        })
        const mejor = opciones.reduce((a, b) => (b.pixel > a.pixel ? b : a))
        return { ...mejor, pixel: Mates.Clamp(Math.floor(mejor.pixel * 8) / 8, 0.25, 3) }
    }

    sortear() {
        const { ancho, alto } = this
        const { juegos, elegido } = this.datos
        this.estadio = this.ponerEstadio('estadio-sorteo', 'arena').setTint(0x6a6a6a)
        this.cabeza = texto(this, ancho / 2, 46, '¡A SORTEAR!', Mates.Clamp(ancho * 0.028, 16, 34), { color: '#ffd23f', ancho: ancho - 30 }).setOrigin(0.5)

        const arriba = 88
        const { columnas, pie, pixel } = this.repartir(juegos.length, ancho - 24, alto - arriba - 16)
        const [w, h] = [ANCHO_CARTEL * pixel + AIRE, ALTO_CARTEL * pixel + pie + AIRE]
        const filas = Math.ceil(juegos.length / columnas)
        const y0 = arriba + (alto - arriba - 16 - filas * h) / 2
        this.pixelTarjeta = pixel
        this.tarjetas = juegos.map((juego, n) => {
            this.prepararCartel(juego)
            const fila = Math.floor(n / columnas)
            const enFila = Math.min(columnas, juegos.length - fila * columnas)
            const tarjeta = this.crearTarjeta(juego, pixel, pie).setPosition(ancho / 2 + ((n % columnas) - (enFila - 1) / 2) * w, y0 + (fila + 0.5) * h)
            this.encender(tarjeta, false)
            this.tweens.add({ targets: tarjeta, scale: { from: 0, to: 1 }, duration: 220, delay: (n / juegos.length) * 300, ease: 'Back.out' })
            return tarjeta
        })

        // Empieza tantos lugares antes como pasos va a dar, así para justo en el elegido
        const pasos = Mates.Between(28, 34)
        const ultimo = juegos.findIndex((j) => j.id === elegido)
        const saltar = (paso) => {
            this.iluminar(Mates.Wrap(ultimo - pasos + paso, 0, juegos.length))
            if (paso === pasos) return this.parar()
            this.time.delayedCall(55 + 440 * (paso / pasos) ** 3, () => saltar(paso + 1))
        }
        this.actual = null
        this.time.delayedCall(650, () => saltar(0))
    }

    // Pasa la luz a otro cartel
    iluminar(cual) {
        const antes = this.tarjetas[this.actual]
        if (antes) {
            this.encender(antes, false)
            antes.setDepth(0)
            this.tweens.add({ targets: antes, scale: 1, duration: 90 })
        }
        this.actual = cual
        const tarjeta = this.tarjetas[cual].setDepth(5)
        this.encender(tarjeta, true)
        this.tweens.add({ targets: tarjeta, scale: 1.1, duration: 50 })
        this.cabeza.setText(this.datos.juegos[cual].nombre)
    }

    // El elegido late tres veces antes de pasar al frente
    parar() {
        const tarjeta = this.tarjetas[this.actual]
        this.tweens.killTweensOf(tarjeta)
        this.tweens.add({ targets: tarjeta, scale: { from: 1.1, to: 1.22 }, duration: 130, yoyo: true, repeat: 2, delay: 150, onComplete: () => this.revelar(true) })
    }

    // El cartel elegido pasa al frente. El lugar es el que dejan libre los textos de .resultado en estilos.css
    revelar(conEntrada) {
        const { ancho, alto, movil } = this
        const { juegos, elegido, escena } = this.datos
        const juego = juegos.find((j) => j.id === elegido)
        const [y0, y1] = [alto * 0.28, alto - (movil ? 190 : 120)]
        const pixel = Math.max(1, Math.floor(Math.min((y1 - y0 - PIE - 24) / ALTO_CARTEL, (ancho * (movil ? 0.6 : 0.3)) / ANCHO_CARTEL) * 2) / 2)

        // Se van los demás carteles, pero se guarda de dónde sale el elegido
        const sorteada = this.tarjetas[this.actual]
        for (const viejo of [...this.tarjetas, this.cabeza, this.estadio]) viejo?.destroy()
        this.tarjetas = []
        this.ponerEstadio('estadio-final', escena).setDepth(-1)
        this.pintores.push(this.prepararCartel(juego))
        const tarjeta = this.crearTarjeta(juego, pixel).setPosition(ancho / 2, (y0 + y1) / 2).setDepth(10)
        this.encender(tarjeta, true)
        this.entrarOsos(y1, (ANCHO_CARTEL * pixel) / 2, conEntrada)

        if (conEntrada) {
            const desde = sorteada ? { x: sorteada.x, y: sorteada.y, scale: (this.pixelTarjeta / pixel) * 1.1 } : { x: tarjeta.x, y: tarjeta.y, scale: 0.2 }
            this.tweens.add({ targets: tarjeta, x: { from: desde.x, to: tarjeta.x }, y: { from: desde.y, to: tarjeta.y }, scale: { from: desde.scale, to: 1 }, duration: 520, ease: 'Back.out' })
            this.cameras.main.flash(220, 255, 246, 224)
            for (const lado of [-1, 1]) this.chispas(ancho / 2 + lado * ANCHO_CARTEL * pixel * 0.5, (y0 + y1) / 2, 26)
        }
        this.terminado = true
        this.game.events.once('postrender', () => this.game.events.emit('termino'))
    }

    // Quienes están en la jornada vienen a festejar, la mitad de cada lado
    entrarOsos(piso, medio, conEntrada) {
        if (this.movil) return
        const pixel = Mates.Clamp(Math.round(this.alto * 0.005), 2, 6)
        const separados = 46 * pixel
        const entran = Math.max(0, Math.floor((this.ancho / 2 - medio - 30) / separados))
        this.datos.personas.slice(0, entran * 2).forEach((persona, n) => {
            const lado = n % 2 ? 1 : -1
            const x = this.ancho / 2 + lado * (medio + 20 + (Math.floor(n / 2) + 0.5) * separados)
            const oso = new Oso(this, x, piso, { personaje: persona.personaje, color: colores.amarillo, pixel, lado: -lado, quieto: this.quieto })
            this.add.existing(oso)
            if (!conEntrada) return oso.hacer('celebra')
            const desde = lado < 0 ? -80 : this.ancho + 80
            oso.preparar('celebra')
            oso.hacer('camina')
            this.tweens.add({ targets: oso, x: { from: desde, to: x }, duration: (Math.abs(x - desde) / (130 * pixel)) * 1000, onComplete: () => oso.hacer('celebra') })
        })
    }
}

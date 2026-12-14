import { Math as Mates } from 'phaser'
import { auto, crearCapas, SOMBRA } from '../dibujos/ciudad.js'
import { crearPortada, crearSilla, crearTecho } from '../dibujos/portada.js'
import Osito from '../objetos/Osito.js'
import EscenaViva from './EscenaViva.js'

// El tamaño de cada pixel depende del alto, en pasos de medio pixel
const pixelDe = (alto, ideal) => Math.max(1.5, Math.round((alto / ideal) * 2) / 2)

// Quien está más abajo tapa al de atrás. En el mismo lugar, el oso va encima de su silla.
const quienTapa = (a, b) => a.y - b.y || (a instanceof Osito) - (b instanceof Osito)

// El fondo del inicio: la ciudad vista desde arriba y la oficina con los osos. Los datos que recibe de React:
// { lugar: { x, y, ancho, alto }, opcion }
// "lugar" es dónde va la oficina y "opcion" es el enlace del menú que se está señalando.
export default class Inicio extends EscenaViva {
    constructor() {
        super('Inicio')
        this.abierta = false
    }

    armar(conEntrada) {
        this.cameras.main.setBackgroundColor('#a98b78')
        this.cuadro = 0
        this.jugando = false
        this.ponerCiudad()
        this.ponerOficina()
        if (conEntrada) this.abrirTecho()
        else this.abierta = true
        if (this.quieto) return
        this.time.addEvent({ delay: 120, loop: true, callback: () => this.pintar(this.cuadro + 1) })
        this.time.addEvent({ delay: 2500, loop: true, callback: () => this.jugar() })
    }

    cambiar({ lugar, opcion }, antes) {
        if (lugar.ancho !== antes.lugar.ancho || lugar.alto !== antes.lugar.alto) this.redimensionar()
        else this.oficina.setPosition(lugar.x, lugar.y)
        if (opcion && opcion !== antes.opcion && this.abierta && !this.quieto) this.alegrar()
    }

    // Al estirar la ventana llegan muchos avisos seguidos: espera al último para dibujar todo otra vez
    redimensionar() {
        this.espera?.remove()
        this.espera = this.time.delayedCall(80, () => this.scene.restart({ conEntrada: !this.abierta }))
    }

    // Guarda un dibujo con un nombre, en lugar del que había
    guardar(clave, lienzo) {
        if (this.textures.exists(clave)) this.textures.remove(clave)
        return this.textures.addCanvas(clave, lienzo)
    }

    ponerCiudad() {
        const pixel = this.movil ? 2 : pixelDe(this.alto, 260)
        const capas = crearCapas(Math.ceil(this.ancho / pixel), Math.ceil(this.alto / pixel))
        for (const capa of ['suelo', 'sombras', 'techos']) this.guardar(capa, capas[capa])
        const ciudad = this.add.container(0, 0, [this.add.image(0, 0, 'suelo').setOrigin(0)]).setScale(pixel)
        this.autos = capas.autos.map((datos) => {
            const clave = `auto-${datos.color}-${datos.vertical}`
            if (!this.textures.exists(clave)) {
                const textura = this.textures.createCanvas(clave, datos.vertical ? 6 : 11, datos.vertical ? 11 : 6)
                auto(textura.context, 0, 0, datos.color, datos.vertical)
                textura.refresh()
            }
            const dibujo = this.add.image(0, 0, clave).setOrigin(0).setFlip(!datos.vertical && datos.regresa, datos.vertical && datos.regresa)
            ciudad.add(dibujo)
            return { ...datos, dibujo, d: datos.desde }
        })
        this.mover(0)
        ciudad.add([this.add.image(0, 0, 'sombras').setOrigin(0).setAlpha(SOMBRA), this.add.image(0, 0, 'techos').setOrigin(0)])
    }

    mover(segundos) {
        for (const a of this.autos) {
            a.d = (a.d + a.rapidez * 14 * segundos) % a.largo
            const avance = (a.regresa ? a.largo - a.d : a.d) - 20
            if (a.vertical) a.dibujo.setPosition(a.carril, avance)
            else a.dibujo.setPosition(avance, a.carril)
        }
    }

    update(_, pasaron) {
        if (this.autos && !this.quieto) this.mover(Math.min(pasaron, 100) / 1000)
    }

    ponerOficina() {
        const { x, y, ancho, alto } = this.datos.lugar
        const pixel = pixelDe(alto, 285)
        this.W = Math.ceil(ancho / pixel)
        this.H = Math.ceil(alto / pixel)
        const lienzo = document.createElement('canvas')
        this.plano = crearPortada(lienzo, this.W, this.H)
        this.plano.dibujar(0)
        this.muebles = this.guardar('muebles', lienzo)

        this.oficina = this.add.container(x, y).setScale(ancho / this.W, alto / this.H)
        if (!this.movil) this.oficina.add(this.add.rectangle(6, 6, this.W, this.H, 0x2b2440, SOMBRA).setOrigin(0).setName('sombra'))
        this.piso = this.add.container(0, 0, [this.add.image(0, 0, 'muebles').setOrigin(0)])
        this.oficina.add(this.piso)
        for (const { x: sx, y: sy, mira, espejo, color } of this.plano.puestos) {
            const deLado = mira === 'lado'
            const clave = `silla-${color.b}-${deLado}`
            if (!this.textures.exists(clave)) this.textures.addImage(clave, crearSilla(color, deLado))
            this.piso.add(this.add.image(sx, sy + (deLado ? 0 : 2), clave).setOrigin(15 / 30, 24 / 28).setFlipX(espejo))
        }
        this.ositos = this.plano.puestos.map((puesto, n) => new Osito(this, puesto, n))
        this.piso.add(this.ositos)
        this.piso.sort('y', quienTapa)
    }

    pintar(cuadro) {
        this.cuadro = cuadro
        this.plano.dibujar(cuadro)
        this.muebles.refresh()
        for (const osito of this.ositos) osito.vivir(cuadro)
        this.piso.sort('y', quienTapa)
    }

    // El techo del edificio se levanta y se ve la oficina
    abrirTecho() {
        this.guardar('techo', crearTecho(this.W, this.H))
        const techo = this.add.image(this.W / 2, this.H / 2, 'techo')
        this.oficina.add(techo)
        this.tweens.add({
            targets: techo, scale: 1.3, y: this.H / 2 - 30, alpha: { from: 1, to: 0 },
            delay: 1000, duration: 750, ease: 'Stepped', easeParams: [12],
            onComplete: () => {
                techo.destroy()
                this.abierta = true
                this.alegrar()
            },
        })
    }

    sentados() {
        return this.ositos.filter((o) => o.estado === 'sentado')
    }

    // Tres osos se dan vuelta y saltan
    alegrar() {
        Mates.RND.shuffle(this.sentados()).slice(0, 3).forEach((osito) => osito.festejar())
    }

    // Uno de cada lado va a una mesa, juegan y vuelven a su silla
    jugar() {
        if (this.jugando || !this.abierta) return
        const centro = this.W / 2
        const listos = this.sentados()
        const izquierda = Mates.RND.pick(listos.filter((o) => o.x < centro))
        const derecha = Mates.RND.pick(listos.filter((o) => o.x > centro))
        if (!izquierda || !derecha) return
        this.jugando = true
        const mesa = Mates.RND.pick(this.plano.mesas)
        const jugadores = [izquierda, derecha]
        let faltan = 2
        jugadores.forEach((osito, i) => {
            const pasillo = mesa.x + (i ? 1 : -1) * (mesa.rx + 10)
            osito.vuelta = [[pasillo, osito.puesto.y], [osito.puesto.x, osito.puesto.y]]
            osito.caminar([[pasillo, osito.y], [pasillo, mesa.y + 9]], () => {
                osito.mirar('lado', i === 1)
                faltan--
                if (!faltan) this.partido(jugadores)
            })
        })
    }

    partido(jugadores) {
        // Se turnan para jugar
        for (let turno = 0; turno < 5; turno++) this.time.delayedCall(300 + turno * 420, () => jugadores[turno % 2].saltar(1))
        this.time.delayedCall(2700, () => {
            const gana = Mates.RND.pick(jugadores)
            gana.mirar('abajo', false, 'feliz')
            const { x, y, scaleX, scaleY } = this.oficina
            this.chispas(x + gana.x * scaleX, y + (gana.y - 24) * scaleY, 14, 0.6)
            gana.saltar(4, () => {
                let faltan = 2
                for (const osito of jugadores) osito.caminar(osito.vuelta, () => {
                    osito.sentar()
                    faltan--
                    if (!faltan) this.jugando = false
                })
            })
        })
    }
}

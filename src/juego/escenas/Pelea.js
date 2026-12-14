import { Math as Mates, Scene } from 'phaser'
import { ALTO, ANCHO, crearEscena } from '../dibujos/estadio.js'
import Marcador, { texto } from '../objetos/Marcador.js'
import Oso from '../objetos/Oso.js'

const AMARILLO = 0xffd23f
const numero = (hex) => parseInt(hex.slice(1), 16)

// Si esto cambia hay que armar la escena otra vez. Los puntos no cuentan.
const firma = ({ escena, equipos }) => JSON.stringify([escena, equipos.map((e) => [e.id, e.nombre, e.participantes.map((p) => [p.id, p.nombre, p.personaje])])])

// La pantalla VS. Recibe la partida por el registry:
// { entrada, escena, equipos: [{ id, nombre, color, puntos, final, participantes }] }
// "final" es la animación del equipo cuando la partida terminó: 'celebra' o 'mareo'
export default class Pelea extends Scene {
    constructor() {
        super('Pelea')
    }

    create({ conEntrada = true } = {}) {
        const nitidez = this.registry.get('nitidez')
        this.quieto = this.registry.get('quieto')
        this.partida = this.registry.get('partida')
        // Con este zoom, las medidas de la escena son las mismas que las de la página
        this.cameras.main.setOrigin(0).setZoom(nitidez)
        this.ancho = this.scale.width / nitidez
        this.alto = this.scale.height / nitidez
        this.movil = this.ancho <= 600

        this.estadios = []
        this.lados = []
        if (this.partida) this.armar(conEntrada && !this.quieto)

        this.registry.events.on('setdata', this.alPoner, this)
        this.registry.events.on('changedata-partida', this.alCambiar, this)
        this.scale.on('resize', this.alMedir, this)
        this.events.once('shutdown', () => {
            this.registry.events.off('setdata', this.alPoner, this)
            this.registry.events.off('changedata-partida', this.alCambiar, this)
            this.scale.off('resize', this.alMedir, this)
        })
    }

    alPoner(_, clave) {
        if (clave === 'partida') this.scene.restart({ conEntrada: true })
    }

    // Phaser también avisa al arrancar, cuando el tamaño todavía es el mismo
    alMedir() {
        const nitidez = this.registry.get('nitidez')
        if (this.ancho === this.scale.width / nitidez && this.alto === this.scale.height / nitidez) return
        this.scene.restart({ conEntrada: false })
    }

    // Compara la partida nueva con la anterior y anima lo que cambió
    alCambiar(_, nueva) {
        const antes = this.partida
        this.partida = nueva
        if (nueva.entrada !== antes.entrada) return this.scene.restart({ conEntrada: true })
        if (firma(nueva) !== firma(antes)) return this.scene.restart({ conEntrada: false })

        nueva.equipos.forEach((equipo, i) => {
            const diferencia = equipo.puntos - antes.equipos[i].puntos
            if (diferencia) this.anotar(i, equipo.puntos, diferencia)
        })
        nueva.equipos.forEach((equipo, i) => {
            if (equipo.final !== antes.equipos[i].final) this.bailar(i, equipo.final ?? 'guardia')
        })
    }

    armar(conEntrada) {
        const { equipos, escena } = this.partida
        this.dos = equipos.length === 2
        equipos.forEach((equipo, i) => this.ponerFondo(equipo, escena, i))
        if (this.dos) this.ponerRayo()
        equipos.forEach((equipo, i) => this.ponerMarcador(equipo, i))
        // Todos los osos del mismo tamaño: el que le entra al equipo con menos lugar
        const pixel = Math.min(...this.lados.map((lado) => this.medirOsos(lado)))
        equipos.forEach((equipo, i) => this.ponerOsos(equipo, i, pixel))
        if (this.dos) this.ponerVS(conEntrada)
        if (conEntrada) this.entrar()

        // El público y los objetos del estadio se mueven
        if (this.dos && !this.quieto) {
            let cuadro = 0
            this.time.addEvent({ delay: 120, loop: true, callback: () => { cuadro++; this.estadios.forEach((pintar) => pintar(cuadro)) } })
        }
    }

    // Con dos equipos la pantalla se corta en diagonal. Con más, cada uno tiene su franja.
    ponerFondo(equipo, escena, i) {
        const { ancho, alto, movil } = this
        if (!this.dos) {
            const total = this.partida.equipos.length
            const [w, h] = movil ? [ancho, alto / total] : [ancho / total, alto]
            const fondo = this.add.graphics()
            fondo.fillGradientStyle(numero(equipo.color.fondo), numero(equipo.color.fondo), numero(equipo.color.b), numero(equipo.color.b), 1)
            fondo.fillRect(movil ? 0 : w * i, movil ? h * i : 0, w, h)
            this.lados.push({ fondo })
            return
        }

        const clave = `estadio${i}`
        if (this.textures.exists(clave)) this.textures.remove(clave)
        const textura = this.textures.createCanvas(clave, ANCHO, ALTO)
        // El estadio cubre toda la pantalla, apoyado abajo
        const tamaño = Math.max(ancho / ANCHO, alto / ALTO)
        const corte = movil
            ? [[[0, 0], [1, 0], [1, 0.45], [0, 0.55]], [[0, 0.55], [1, 0.45], [1, 1], [0, 1]]]
            : [[[0, 0], [0.6, 0], [0.4, 1], [0, 1]], [[0.6, 0], [1, 0], [1, 1], [0.4, 1]]]
        const c = textura.context
        c.beginPath()
        for (const [x, y] of corte[i]) c.lineTo(ANCHO / 2 + ((x - 0.5) * ancho) / tamaño, ALTO - ((1 - y) * alto) / tamaño)
        c.clip()
        const dibujar = crearEscena(textura.canvas, equipo.color, escena)
        const pintar = (cuadro) => {
            dibujar(cuadro)
            textura.refresh()
        }
        pintar(0)
        this.estadios.push(pintar)
        this.lados.push({ fondo: this.add.image(ancho / 2, alto, clave).setOrigin(0.5, 1).setScale(tamaño) })
    }

    ponerRayo() {
        const { ancho, alto } = this
        const puntos = this.movil
            ? [[0, 0.544], [1, 0.444], [1, 0.456], [0, 0.556]]
            : [[0.594, 0], [0.606, 0], [0.406, 1], [0.394, 1]]
        this.rayo = this.add.graphics().fillStyle(AMARILLO)
        this.rayo.fillPoints(puntos.map(([x, y]) => ({ x: x * ancho, y: y * alto })), true)
    }

    // Dónde va cada equipo. Los botones de React usan las mismas medidas (.mando en estilos.css)
    zona(i) {
        const { ancho, alto, movil, dos } = this
        const total = this.partida.equipos.length
        if (movil) {
            const h = alto / total
            return {
                x0: 12, x1: ancho - 12,
                y0: h * i + (i === 0 ? 74 : dos ? 62 : 18),
                y1: h * (i + 1) - (dos && i === 0 ? 62 : 18),
            }
        }
        const w = ancho / total
        return {
            x0: w * i + (dos && i === 1 ? ancho * 0.07 : 16),
            x1: w * (i + 1) - (dos && i === 0 ? ancho * 0.07 : 16),
            y0: Mates.Clamp(alto * 0.13, 84, 120),
            y1: alto - 28,
        }
    }

    ponerMarcador(equipo, i) {
        const { movil, quieto } = this
        const { x0, x1, y0, y1 } = this.zona(i)
        const centro = (x0 + x1) / 2
        const ancho = x1 - x0
        const marcador = new Marcador(this, centro, y0, { nombre: equipo.nombre, puntos: equipo.puntos, ancho, ventana: this.ancho, quieto })
        const letreros = equipo.participantes.map((p) => texto(this, 0, 0, p.nombre, 13, { borde: 0, ancho: Math.min(ancho, 220) })
            .setBackgroundColor('#1a1026').setPadding(8, 6).setOrigin(0.5, 0))
        Object.assign(this.lados[i], {
            cuerpo: this.add.container(0, 0, [marcador, ...letreros]),
            marcador, letreros, centro, ancho, osos: [],
            // Los osos se paran justo encima de los botones
            techo: y0 + marcador.alto + (movil ? 6 : 14),
            piso: y1 - 54 - (movil ? 8 : 14),
        })
    }

    // Cómo se reparten los osos de un equipo en filas con cierto tamaño de pixel
    filas({ letreros, ancho, apretado }, pixel) {
        const cuantos = letreros.length
        const altoLetrero = Math.max(...letreros.map((l) => l.height))
        if (apretado) return { w: ancho / apretado, h: 48 * pixel + altoLetrero + 6, porFila: apretado, total: Math.ceil(cuantos / apretado), altoLetrero }
        const w = Math.max(42 * pixel, ...letreros.map((l) => l.width)) + (this.movil ? 10 : 20)
        const h = 60 * pixel + altoLetrero + 14
        const porFila = Mates.Clamp(Math.floor((ancho + 20) / w), 1, cuantos)
        return { w, h, porFila, total: Math.ceil(cuantos / porFila), altoLetrero }
    }

    // Empieza por el tamaño ideal y lo achica hasta que entren todos
    medirOsos(lado) {
        const nitidez = this.registry.get('nitidez')
        const { letreros, ancho, piso, techo } = lado
        const ideal = this.movil ? 3 : Mates.Clamp(Math.round(Math.min(this.ancho * 0.004, this.alto * 0.007)), 2, 9)
        if (!letreros.length) return ideal
        let pixel = ideal
        const entran = () => {
            const { h, total } = this.filas(lado, pixel)
            return h * total <= piso - techo
        }
        while (pixel > 1 && !entran()) pixel = Math.max(1, pixel - 1 / nitidez)
        if (pixel >= 2 && entran()) return pixel

        // Quedarían muy chicos o no entran: letra más chica, nombres cortados y filas más juntas.
        // De las formas de repartirlos, elige la que deja los osos más grandes sin cortar demasiado los nombres.
        const opciones = [1, 2, 3].map((filas) => {
            const porFila = Math.ceil(letreros.length / filas)
            const celda = ancho / porFila
            return { porFila, celda, pixel: Math.min(celda / 42, ((piso - techo) / filas - 28) / 48) }
        })
        const legibles = opciones.filter((o) => o.celda >= 70 && o.pixel >= 1)
        const mejor = (legibles.length ? legibles : opciones).reduce((a, b) => (b.pixel > a.pixel ? b : a))
        const letras = Math.floor((mejor.celda - 16) / 10)
        letreros.forEach((letrero) => {
            const nombre = letrero.text.replace(/\n/g, ' ')
            letrero.setWordWrapWidth(null).setFontSize(10).setPadding(6, 6).setText(nombre.length > letras ? `${nombre.slice(0, Math.max(1, letras - 1)).trim()}…` : nombre)
        })
        lado.apretado = mejor.porFila
        return Math.max(1, Math.floor(Math.min(ideal, mejor.pixel) * nitidez) / nitidez)
    }

    ponerOsos(equipo, i, pixel) {
        const lado = this.lados[i]
        const { cuerpo, centro, techo, piso, letreros } = lado
        if (!letreros.length) {
            cuerpo.add(texto(this, centro, (techo + piso) / 2, 'Sin jugadores', 14, { borde: 0 }).setBackgroundColor('#1a1026').setPadding(14).setOrigin(0.5))
            return
        }
        const { w, h, porFila, total, altoLetrero } = this.filas(lado, pixel)
        lado.osos = equipo.participantes.map((persona, n) => {
            const fila = Math.floor(n / porFila)
            const enFila = Math.min(porFila, letreros.length - fila * porFila)
            const x = centro + ((n % porFila) - (enFila - 1) / 2) * w
            const y = piso - (total - 1 - fila) * h - altoLetrero - 6
            letreros[n].setPosition(x, y + 6)
            return new Oso(this, x, y, { personaje: persona.personaje, color: equipo.color, pixel, lado: i % 2 ? -1 : 1, quieto: this.quieto })
        })
        cuerpo.add(lado.osos)
        lado.pecho = piso - altoLetrero - 30 * pixel
        this.bailar(i, equipo.final ?? 'guardia')
    }

    bailar(i, pasos) {
        this.lados[i].osos.forEach((oso, n) => oso.hacer(pasos, n * 110))
    }

    ponerVS(conEntrada) {
        const { ancho, alto } = this
        const tamaño = Mates.Clamp(ancho * 0.08, 44, 120)
        const [v, s] = ['V', 'S'].map((letra, i) => texto(this, (i - 0.5) * tamaño, 0, letra, tamaño, { color: '#ffd23f', sombra: '#b81f4c', caida: 8 }).setOrigin(0.5))
        this.vs = this.add.container(ancho / 2, alto / 2, [v, s])
        if (this.quieto) return
        this.tweens.add({ targets: this.vs, scale: 1.16, delay: conEntrada ? 2000 : 0, duration: 700, yoyo: true, repeat: -1, ease: 'Stepped', easeParams: [4] })
    }

    // Los equipos entran por los costados, la V y la S chocan y empieza la pelea
    entrar() {
        const { ancho, alto } = this
        this.lados.forEach(({ fondo, cuerpo }, i) => {
            const x = (i % 2 ? 1.1 : -1.1) * ancho
            for (const pieza of [fondo, cuerpo]) {
                this.tweens.add({ targets: pieza, x: { from: pieza.x + x, to: pieza.x }, delay: 150, duration: 600, ease: 'Stepped', easeParams: [10] })
            }
            if (!this.partida.equipos[i].final) this.bailar(i, 'guardia golpe guardia')
        })
        if (!this.dos) return

        this.rayo.setVisible(false)
        this.vs.list.forEach((letra, i) => {
            const desde = i ? 1 : -1
            letra.setAlpha(0)
            this.tweens.add({
                targets: letra, delay: 800, duration: 500, ease: 'Stepped', easeParams: [8],
                x: { from: letra.x + desde * ancho * 0.45, to: letra.x }, y: { from: desde * alto * 0.45, to: 0 },
                scale: { from: 4, to: 1 }, alpha: { from: 0.3, to: 1 },
                onComplete: i ? () => this.chocar() : undefined,
            })
        })
    }

    chocar() {
        const { ancho, alto } = this
        this.rayo.setVisible(true)
        this.cameras.main.flash(250, 255, 255, 255)
        this.cameras.main.shake(400, 0.008)
        this.chispas(ancho / 2, alto / 2, 40, 1.6)
        const onda = this.add.rectangle(ancho / 2, alto / 2, 80, 80).setStrokeStyle(8, 0xffffff).setAngle(45).setScale(0.4)
        this.tweens.add({ targets: onda, scale: 5, alpha: 0, duration: 600, ease: 'Stepped', easeParams: [8], onComplete: () => onda.destroy() })
    }

    anotar(i, puntos, diferencia) {
        const lado = this.lados[i]
        lado.marcador.cambiar(puntos, diferencia)
        if (diferencia < 0) return this.bailar(i, 'dano guardia')

        this.bailar(i, 'golpe salto celebra guardia')
        if (this.quieto) return
        if (lado.osos.length) this.estallido(lado)
        // El golpe les llega a los rivales un momento después
        this.time.delayedCall(300, () => {
            this.cameras.main.shake(160, 0.004)
            this.lados.forEach((rival, n) => {
                if (rival === lado || !rival.osos.length) return
                this.bailar(n, 'dano guardia')
                this.chispas(rival.centro, rival.pecho, 14)
            })
        })
    }

    // Rayos blancos detrás del equipo que anota
    estallido({ cuerpo, centro, pecho }) {
        const radio = Math.min(this.ancho, this.alto) * 0.3
        const rayos = this.add.graphics({ x: centro, y: pecho }).fillStyle(0xffffff)
        for (let a = 0; a < 360; a += 20) rayos.slice(0, 0, radio, Mates.DegToRad(a), Mates.DegToRad(a + 10)).fillPath()
        cuerpo.addAt(rayos, 0)
        this.tweens.add({ targets: rayos, scale: { from: 0.2, to: 1.5 }, alpha: { from: 0.9, to: 0 }, angle: 40, duration: 800, ease: 'Stepped', easeParams: [8], onComplete: () => rayos.destroy() })
    }

    // Cuadraditos que saltan con cada golpe
    chispas(x, y, cuantas, fuerza = 1) {
        const salida = this.add.particles(x, y, '__WHITE', {
            speed: { min: 120 * fuerza, max: 420 * fuerza },
            scale: { start: 3, end: 0.5 },
            rotate: [0, 45, 90],
            lifespan: { min: 350, max: 750 },
            gravityY: 700,
            tint: [AMARILLO, 0xffffff, 0xff5a5f, 0x3fe0d0],
            emitting: false,
        })
        salida.explode(cuantas)
        this.time.delayedCall(900, () => salida.destroy())
    }
}

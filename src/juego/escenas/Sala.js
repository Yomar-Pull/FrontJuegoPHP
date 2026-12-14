import { Math as Mates } from 'phaser'
import { medirGrupo, puestosDe } from '../acomodo.js'
import { ALTO, ANCHO, crearOficina, SUELO } from '../dibujos/oficina.js'
import Oso from '../objetos/Oso.js'
import { letrero, texto } from '../objetos/textos.js'
import EscenaViva from './EscenaViva.js'

const MARRON = 0x3d2014
// Hasta dónde llega la pizarra con el código, que es de React
const PIZARRA = 250
// Lugares de la oficina donde alguien se para a tomar algo: la expendedora, la cafetera y el agua
const PASEOS = [24, 62, 100]

const firma = ({ grupos }) => JSON.stringify(grupos.map((g) => [g.lado, g.clave, g.nombre, g.personas.map((p) => [p.id, p.nombre, p.personaje])]))

// Cada quien pasa el descanso a su manera. El polar siempre toma café
const gestoDe = (p) => (p.personaje === 'audifonos' ? 'cafe' : ['cafe', 'celular', 'siesta'][p.id % 3])

// La sala de espera. Los datos que recibe de React:
// { cuenta, grupos: [{ clave, nombre, color, lado, personas }] }
// "lado" es 'izquierda', 'centro' o 'derecha'. "cuenta" es 3, 2, 1, 0 al empezar y null mientras esperan.
export default class Sala extends EscenaViva {
    constructor() {
        super('Sala')
    }

    armar(conEntrada) {
        // Por cada persona: { persona, oso, silla, letrero, puesto, estado }
        this.gente = new Map()
        this.carteles = new Map()
        if (this.textures.exists('oficina')) this.textures.remove('oficina')
        this.oficina = this.textures.createCanvas('oficina', ANCHO, ALTO)
        this.fondo = this.add.image(0, 0, 'oficina').setOrigin(0.5, 1).setDepth(-1)
        this.cuadro = 0
        this.ponerFondo()
        this.acomodar(conEntrada)
        if (this.datos.cuenta !== null) this.contar(this.datos.cuenta)
        if (this.quieto) return
        this.time.addEvent({ delay: 150, loop: true, callback: () => this.pintar(this.cuadro + 1) })
        this.time.addEvent({ delay: 6000, loop: true, callback: () => this.pasear() })
    }

    cambiar(nueva, antes) {
        if (firma(nueva) !== firma(antes)) {
            this.ponerFondo()
            this.acomodar(true)
        }
        if (nueva.cuenta !== antes.cuenta && nueva.cuenta !== null) this.contar(nueva.cuenta)
    }

    redimensionar() {
        if (!this.datos) return
        this.ponerFondo()
        this.acomodar(false)
    }

    pintar(cuadro) {
        this.cuadro = cuadro
        this.dibujar(cuadro)
        this.oficina.refresh()
    }

    // La oficina cubre toda la escena, apoyada abajo. Sin mesa queda el piso libre para más osos.
    ponerFondo() {
        const conMesa = this.ancho > this.alto && !this.datos.grupos.some((g) => g.lado === 'centro')
        this.dibujar = crearOficina(this.oficina.canvas, conMesa)
        this.pintar(this.cuadro)
        this.tamaño = Math.max(this.ancho / ANCHO, this.alto / ALTO)
        this.fondo.setPosition(this.ancho / 2, this.alto).setScale(this.tamaño)
        this.piso = this.alto - Math.max(20, this.alto * 0.04)
        // Lo que se ve del suelo, desde la pared hasta "piso"
        this.suelo = this.piso - (this.alto - (ALTO - SUELO) * this.tamaño)
    }

    // El lugar de cada lado: de x0 a x1, con el piso en "piso" y "alto" para arriba
    zona(lado) {
        const { ancho, movil, piso, suelo } = this
        const hayCentro = this.datos.grupos.some((g) => g.lado === 'centro')
        const libre = piso - PIZARRA
        if (movil) {
            // En el celular, quien llegó tarde espera arriba de los equipos
            const abajo = Math.min(libre * 0.6, suelo)
            if (lado === 'centro') return { x0: 10, x1: ancho - 10, piso: piso - abajo, alto: libre - abajo }
            const [x0, x1] = lado === 'izquierda' ? [8, ancho / 2 - 6] : [ancho / 2 + 6, ancho - 8]
            return { x0, x1, piso, alto: hayCentro ? abajo : libre }
        }
        if (lado === 'centro') return { x0: ancho * 0.36, x1: ancho * 0.64, piso, alto: libre }
        const orilla = hayCentro ? 0.34 : 0.43
        const [x0, x1] = lado === 'izquierda' ? [0.02, orilla] : [1 - orilla, 0.98]
        return { x0: ancho * x0, x1: ancho * x1, piso, alto: piso - 20 }
    }

    // Le da una silla a cada persona. Quien es nuevo o cambió de grupo va caminando.
    acomodar(animado) {
        const { grupos } = this.datos
        const presentes = new Set(grupos.flatMap((g) => g.personas.map((p) => p.id)))
        for (const [id, quien] of this.gente) if (!presentes.has(id)) this.despedir(id, quien)

        const opciones = {
            ideal: this.movil ? 2 : Mates.Clamp(Math.round(Math.min(this.ancho * 0.0032, this.alto * 0.0065)), 2, 6),
            nitidez: this.nitidez,
            movil: this.movil,
        }
        const armados = grupos.map((grupo) => {
            const zona = this.zona(grupo.lado)
            const vecinos = grupos.filter((g) => g.lado === grupo.lado)
            const letreros = grupo.personas.map((p) => (this.gente.get(p.id) ?? this.recibir(p, grupo, zona)).letrero)
            const cartel = grupo.nombre ? 52 : 0
            const armado = { grupo, zona, cartel, letreros, ancho: zona.x1 - zona.x0, alto: zona.alto / vecinos.length - cartel }
            if (zona.piso === this.piso) armado.suelo = { alto: this.suelo, vecinos: vecinos.length, cartel }
            armado.pixel = medirGrupo(armado, opciones)
            return armado
        })
        // Todos del mismo tamaño
        const pixel = Math.min(opciones.ideal, ...armados.map((a) => a.pixel))

        const pisos = {}
        const vistos = new Set()
        for (const armado of armados.toReversed()) {
            const { grupo, zona, cartel } = armado
            const centro = (zona.x0 + zona.x1) / 2
            const piso = pisos[grupo.lado] ?? zona.piso
            const { puestos, alto } = puestosDe(armado, pixel, this.movil)
            pisos[grupo.lado] = piso - alto - cartel
            const clave = `${grupo.lado}-${grupo.clave}`
            if (grupo.nombre) {
                vistos.add(clave)
                this.ponerCartel(clave, grupo, centro, piso - alto - 6, armado.ancho, animado)
            }
            grupo.personas.forEach((persona, n) => {
                const puesto = { x: centro + puestos[n].x, y: piso + puestos[n].y, lado: grupo.lado === 'derecha' ? -1 : 1, clave, conEquipo: Boolean(grupo.nombre) && grupo.clave !== 'sueltos' }
                this.ubicar(this.gente.get(persona.id), puesto, grupo.color, pixel, animado)
            })
        }
        for (const [clave, cartel] of this.carteles) {
            if (vistos.has(clave)) continue
            cartel.destroy()
            this.carteles.delete(clave)
        }
    }

    // Llega alguien: aparece fuera de la pantalla, en el lado que le toca
    recibir(persona, grupo, zona) {
        const x = grupo.lado === 'derecha' ? this.ancho + 120 : -120
        const oso = new Oso(this, x, zona.piso - 30, { personaje: persona.personaje, color: grupo.color, pixel: 2, lado: 1, quieto: this.quieto })
        const nombre = letrero(this, persona.nombre, { fondo: '#3d2014', color: '#fff6e0' }).setY(6)
        oso.add(nombre)
        this.add.existing(oso)
        const quien = { persona, oso, letrero: nombre, silla: this.add.sprite(0, 0, ...oso.primera('silla')).setVisible(false), puesto: null, estado: '' }
        this.gente.set(persona.id, quien)
        return quien
    }

    despedir(id, quien) {
        this.gente.delete(id)
        this.soltar(quien)
        this.tweens.killTweensOf(quien.silla)
        quien.silla.destroy()
        quien.oso.destroy()
    }

    ubicar(quien, puesto, color, pixel, animado) {
        const { oso, silla } = quien
        const antes = quien.puesto
        const cambia = antes?.clave !== puesto.clave || oso.color !== color
        const esNuevo = !antes
        quien.puesto = puesto
        if (oso.color !== color) {
            oso.color = color
            if (animado && !this.quieto) this.chispas(oso.x, oso.y - 25 * pixel, 10, 0.6)
        }
        oso.agrandar(pixel)
        silla.setTexture(...oso.primera('silla')).setScale(pixel * puesto.lado, pixel).setDepth(puesto.y - 1).setVisible(true)
        this.tweens.killTweensOf(silla)
        const [deX, deY] = [silla.x, silla.y]
        silla.setPosition(puesto.x, puesto.y)

        // Durante la cuenta regresiva nadie se vuelve a sentar
        if (quien.estado === 'pelea') {
            this.soltar(quien)
            oso.setPosition(puesto.x, puesto.y).setDepth(puesto.y)
            return
        }
        if (!animado || this.quieto) {
            this.soltar(quien)
            oso.setPosition(puesto.x, puesto.y).setDepth(puesto.y)
            return this.sentar(quien)
        }
        if (cambia) {
            const festeja = puesto.conEquipo && !esNuevo
            return this.caminar(quien, puesto.x, puesto.y, () => this.sentar(quien, festeja))
        }
        if (antes.x === puesto.x && antes.y === puesto.y) return
        // Solo le corrieron el lugar: la silla tiene ruedas
        this.tweens.add({ targets: silla, x: { from: deX, to: puesto.x }, y: { from: deY, to: puesto.y }, duration: 450, ease: 'Sine.inOut' })
        if (quien.estado === 'sentado') {
            this.soltar(quien)
            this.tweens.add({ targets: oso, x: puesto.x, y: puesto.y, duration: 450, ease: 'Sine.inOut', onComplete: () => oso.setDepth(puesto.y) })
        } else {
            this.caminar(quien, puesto.x, puesto.y, () => this.sentar(quien))
        }
    }

    // Deja lo que estaba haciendo
    soltar(quien) {
        this.tweens.killTweensOf(quien.oso)
        quien.reloj?.remove()
    }

    caminar(quien, x, y, alLlegar, estado = 'camina') {
        const { oso } = quien
        this.soltar(quien)
        quien.estado = estado
        oso.mirar(x < oso.x ? -1 : 1)
        oso.hacer('camina')
        const lejos = Mates.Distance.Between(oso.x, oso.y, x, y)
        this.tweens.add({
            targets: oso, x, y,
            duration: (lejos / (70 * oso.pixel)) * 1000,
            onUpdate: () => oso.setDepth(oso.y),
            onComplete: alLlegar,
        })
    }

    sentar(quien, festeja = false) {
        const { oso, persona, puesto } = quien
        quien.estado = 'sentado'
        oso.setDepth(puesto.y)
        oso.mirar(puesto.lado)
        oso.hacer(`${festeja ? 'celebra ' : ''}${gestoDe(persona)}`, festeja ? 0 : (persona.id % 5) * 130)
    }

    // De vez en cuando alguien se levanta, toma algo y vuelve a su silla
    pasear() {
        const todos = [...this.gente.values()]
        const sentados = todos.filter((q) => q.estado === 'sentado')
        if (this.datos.cuenta !== null || !sentados.length || todos.some((q) => q.estado !== 'sentado')) return
        const lugares = PASEOS.map((x) => this.ancho / 2 + (x - ANCHO / 2) * this.tamaño).filter((x) => x > 30 && x < this.ancho - 30)
        if (!lugares.length) return
        const quien = Mates.RND.pick(sentados)
        const volver = () => this.caminar(quien, quien.puesto.x, quien.puesto.y, () => this.sentar(quien), 'paseo')
        this.caminar(quien, Mates.RND.pick(lugares), this.alto - (ALTO - 124) * this.tamaño, () => {
            quien.oso.hacer('toma')
            quien.reloj = this.time.delayedCall(2600, volver)
        }, 'paseo')
    }

    // "abajo" es hasta dónde baja el cartel
    ponerCartel(clave, grupo, x, abajo, ancho, animado) {
        this.carteles.get(clave)?.destroy()
        const nombre = texto(this, 0, 0, grupo.nombre, this.movil ? 12 : Mates.Clamp(this.ancho * 0.014, 12, 18), { borde: 0, ancho: ancho - 40 }).setOrigin(0.5)
        nombre.setShadow(2, 2, '#3d2014', 0, false, true)
        const tabla = this.add.rectangle(0, 0, nombre.width + 32, nombre.height + 20, parseInt(grupo.color.b.slice(1), 16)).setStrokeStyle(4, MARRON)
        const esNuevo = !this.carteles.has(clave)
        const y = abajo - tabla.height / 2
        const cartel = this.add.container(x, y, [tabla, nombre])
        this.carteles.set(clave, cartel)
        if (animado && esNuevo && !this.quieto) this.tweens.add({ targets: cartel, y: { from: y - 60, to: y }, alpha: { from: 0, to: 1 }, duration: 400, ease: 'Stepped', easeParams: [5] })
    }

    // 3, 2, 1: todos se ponen los guantes. Con el 0 corren al centro y empieza la pelea.
    contar(cuenta) {
        for (const quien of this.gente.values()) {
            const { oso, puesto } = quien
            if (quien.estado !== 'pelea') {
                this.soltar(quien)
                quien.estado = 'pelea'
                if (!this.quieto) this.tweens.add({ targets: oso, x: puesto.x, y: puesto.y, duration: 350 })
                oso.setDepth(puesto.y).mirar(puesto.lado)
            }
            if (cuenta > 0) oso.hacer('golpe guardia')
            else if (!this.quieto) {
                oso.hacer('camina')
                this.tweens.add({ targets: oso, x: this.ancho / 2 - puesto.lado * Mates.RND.between(20, 90), duration: 600, ease: 'Quad.in' })
            }
        }
        if (!this.quieto) this.cameras.main.shake(140, 0.004)
    }
}

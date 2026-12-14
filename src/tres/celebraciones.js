import { crearChispas, PISO } from './ring.js'
import { gestos } from './oso.js'
import { caja, color, copa, grupo } from './piezas.js'

const DORADO = '#ffd23f'
const ida = (avance) => Math.sin(Math.min(1, Math.max(0, avance)) * Math.PI)
const entre = (a, b, cuanto) => a + (b - a) * cuanto

// Los que no entran al lado se ponen un paso atrás, de por medio
const enFila = (n, z = 0.6) => Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * (n > 4 ? 1.25 : 1.75), PISO, n > 4 && i % 2 ? z - 1.4 : z, 0])

// Cuántos van en cada piso de la pirámide, de abajo hacia arriba
const pisos = { 3: [2, 1], 4: [3, 1], 5: [3, 2], 6: [3, 2, 1] }
const ALTO_OSO = 2.5

// Las celebraciones. Cada una dice:
//   nombre   para la página de prueba
//   sirve    con cuántos osos se puede hacer. Las de empate tienen "empate"
//   vista    qué tan alto llega con esa cantidad, para alejar la cámara
//   puestos  dónde se para cada oso: [x, y, z, giro]
//   crear    pone lo que haga falta y devuelve cómo se mueve todo. Empieza en el segundo 0
export const celebraciones = {
    cinturon: {
        nombre: 'Cinturón',
        sirve: (n) => n === 1,
        vista: () => 5.2,
        puestos: () => [[0, PISO, 0.6, 0]],
        crear(ring, [oso]) {
            const cinturon = grupo(ring, [0, 0, 0])
            caja(cinturon, [2.6, 0.42, 0.18], '#c2222e', [0, 0, 0], 0.06)
            caja(cinturon, [1, 0.86, 0.3], color(DORADO, 0.25), [0, 0, 0.06], 0.1)
            caja(cinturon, [0.4, 0.4, 0.3], '#3b82f6', [0, 0, 0.14], 0.08)
            for (const x of [-0.86, 0.86]) caja(cinturon, [0.42, 0.56, 0.26], color(DORADO, 0.25), [x, 0, 0.04], 0.06)
            return (t) => {
                gestos.levanta(oso, t)
                oso.rotation.y = Math.sin(t * 1.4) * 0.5
                oso.position.y += Math.abs(Math.sin(t * 2.8)) * 0.35
                // Baja del techo hasta sus manos
                cinturon.position.set(0, oso.position.y + 3.15 + 7 * Math.max(0, 1 - t / 0.45), 0.6)
                cinturon.rotation.y = oso.rotation.y
            }
        },
    },
    esquina: {
        nombre: 'Esquina',
        sirve: (n) => n === 1,
        vista: () => 6.6,
        puestos: (_, borde) => [[borde, PISO + 2.15, borde, -0.2]],
        crear: (_, [oso]) => (t) => {
            const saluda = t % 4 > 2
            gestos[saluda ? 'saluda' : 'festeja'](oso, t)
            oso.rotation.y = -0.2 + Math.sin(t * 1.1) * 0.6
        },
    },
    guantes: {
        nombre: 'Choque',
        sirve: (n) => n === 2,
        vista: () => 5.6,
        puestos: () => [[-1.9, PISO, 0.6, 0.8], [1.9, PISO, 0.6, -0.5]],
        crear(ring, osos) {
            const chispas = crearChispas(ring, 1.6)
            return (t) => {
                const avance = (t % 1.8) / 1.8
                osos.forEach((oso, i) => {
                    const lado = i ? 1 : -1
                    gestos.levanta(oso, t)
                    oso.position.x = lado * entre(1.9, 0.95, ida(avance))
                    oso.position.y += ida((avance - 0.2) / 0.6) * 1.3
                    // El brazo de adentro va al choque
                    oso.brazos[i ? 0 : 1].rotation.set(0, 0, (i ? -1 : 1) * 2)
                })
                chispas((avance - 0.46) / 0.3, [0, PISO + 3, 0.9])
            }
        },
    },
    hombros: {
        nombre: 'En hombros',
        sirve: (n) => n === 2,
        vista: () => 6.4,
        puestos: () => [[0, PISO + ALTO_OSO - 0.35, 0.4, 0], [0, PISO, 0.4, 0]],
        crear: (_, [arriba, abajo]) => (t) => {
            gestos.camina(abajo, t)
            gestos.festeja(arriba, t)
            abajo.position.x = Math.sin(t * 0.9) * 2
            abajo.rotation.y = Math.cos(t * 0.9) * 0.7
            for (const pierna of arriba.piernas) pierna.rotation.x = -1.3
            arriba.position.set(abajo.position.x, arriba.piso + abajo.cuerpo.position.y, 0.4)
            arriba.rotation.y = abajo.rotation.y
        },
    },
    manteo: {
        nombre: 'Al aire',
        sirve: (n) => n >= 3,
        vista: () => 8,
        puestos: (n) => Array.from({ length: n }, (_, i) => {
            if (!i) return [0, PISO, 0, 0]
            const giro = n === 3 ? (i - 1) * Math.PI : ((i - 1) / (n - 1)) * Math.PI * 2 + 0.5
            // Miran hacia adelante y un poco al centro
            return [Math.cos(giro) * 1.75, PISO, Math.sin(giro) * 1.6, -Math.cos(giro) * 0.6]
        }),
        crear(_, [vuela, ...demas]) {
            // Así primero se acuesta y después gira
            vuela.rotation.order = 'YXZ'
            return (t) => {
                const avance = (t % 1.6) / 1.6
                for (const oso of demas) {
                    gestos.levanta(oso, t)
                    oso.cuerpo.position.y = avance < 0.12 || avance > 0.9 ? -0.12 : 0.05
                }
                const acostado = Math.min(1, t / 0.4)
                gestos.festeja(vuela, t)
                vuela.rotation.set((-Math.PI / 2) * acostado, (Math.PI / 2) * acostado, 0)
                vuela.position.set(1.3 * acostado, PISO + (ALTO_OSO + 0.7) * acostado + ida(avance) * 3, 0)
            }
        },
    },
    piramide: {
        nombre: 'Pirámide',
        sirve: (n) => n >= 3,
        vista: (n) => pisos[n].length * ALTO_OSO + 1.4,
        puestos(n) {
            const lugares = pisos[n].flatMap((cuantos, piso) => enFila(cuantos, 0.4).map(([x, y, z]) => [x, y + piso * ALTO_OSO, z, 0]))
            // El primero del equipo va arriba de todo
            return lugares.reverse()
        },
        crear: (_, osos) => (t) => osos.forEach((oso) => {
            const piso = Math.round((oso.piso - PISO) / ALTO_OSO)
            gestos.levanta(oso, t)
            if (oso === osos[0]) oso.brazos.forEach((brazo, i) => { brazo.rotation.z = (i ? 1 : -1) * (2.2 + Math.sin(t * 8) * 0.4) })
            oso.cuerpo.position.y = 0
            // Cuanto más arriba, más se mueve
            oso.position.x = oso.puesto[0] + Math.sin(t * 2.2) * 0.1 * piso * piso
            oso.rotation.z = -Math.sin(t * 2.2) * 0.04 * piso
        }),
    },
    copa: {
        nombre: 'La copa',
        sirve: (n) => n >= 3,
        vista: () => 5.8,
        puestos: (n) => enFila(n),
        crear(ring, osos) {
            const trofeo = copa(ring, color(DORADO, 0.25), [0, 0, 0], 2)
            const PASE = 0.75
            const ultimo = osos.length - 1
            return (t) => {
                // Va de un extremo al otro, festejan todos y vuelve
                const vuelta = t % (2 * (ultimo * PASE + 1.2))
                const tramo = ultimo * PASE + 1.2
                const regresa = vuelta > tramo
                const paso = Math.min(ultimo, (vuelta % tramo) / PASE)
                const fiesta = vuelta % tramo > ultimo * PASE
                const lugar = regresa ? ultimo - paso : paso
                const [a, b] = [osos[Math.floor(lugar)], osos[Math.ceil(lugar)]]
                osos.forEach((oso) => gestos[fiesta ? 'festeja' : oso === a || oso === b ? 'levanta' : 'aplaude'](oso, t))
                const cuanto = lugar % 1
                const alto = Math.max(a.position.y, b.position.y)
                trofeo.position.set(entre(a.position.x, b.position.x, cuanto), alto + 2.75 + ida(cuanto) * 0.8, entre(a.position.z, b.position.z, cuanto))
                trofeo.rotation.y = t * 2
            }
        },
    },
    abrazo: {
        nombre: 'Abrazo (empate)',
        empate: true,
        sirve: () => true,
        vista: () => 5.8,
        puestos: (n) => enFila(n),
        crear(ring, osos) {
            const trofeo = copa(ring, color(DORADO, 0.25), [0, 0, 0], 2)
            return (t) => {
                const salta = t % 5 > 3.6
                osos.forEach((oso) => gestos[salta ? 'festeja' : 'abraza'](oso, t))
                trofeo.position.set(0, PISO + 3 + Math.abs(Math.sin(t * 3)) * 0.3 + 6 * Math.max(0, 1 - t / 0.45), 0.5)
                trofeo.rotation.y = t * 1.5
            }
        },
    },
}

// Entre las que sirven elige por el número de la partida: cambia de una a otra, pero todos ven la misma
export function elegirCelebracion(cuantos, empate, numero) {
    const sirven = Object.values(celebraciones).filter((c) => Boolean(c.empate) === empate && c.sirve(cuantos))
    return sirven[numero % sirven.length]
}

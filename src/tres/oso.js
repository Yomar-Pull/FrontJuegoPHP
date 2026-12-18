import { Group } from 'three'
import { caja, grupo } from './piezas.js'

// Los mismos osos de la pelea. La clave es el valor de "personaje" que guarda la API.
const pelajes = {
    normal: { pelo: '#a5683b', claro: '#f8e3c0' },
    bandana: { pelo: '#f7f4fb', claro: '#ffffff', patas: '#3a3244', orejas: '#3a3244', adentro: '#6b6077' },
    audifonos: { pelo: '#f4f1ec', claro: '#ffffff' },
    lentes: { pelo: '#6a4938', claro: '#f0d3aa' },
    gorra: { pelo: '#54464d', claro: '#f2c17c' },
    corona: { pelo: '#dfad72', claro: '#fff3dd' },
    koala: { pelo: '#9a98a4', claro: '#eceaf2', adentro: '#f4f3f8' },
    pandarojo: { pelo: '#d9622a', claro: '#fbf3ec', patas: '#3a2024', adentro: '#fbf3ec' },
    peluche: { pelo: '#c7836b', claro: '#fae8e0' },
    negro: { pelo: '#2c2733', claro: '#c99c6e' },
}
const NEGRO = '#1a1026'
const BLANCO = '#fff6e0'

// Lo que lleva puesto cada uno
const ropas = {
    normal({ cabeza }) {
        caja(cabeza, [1.54, 0.2, 1.19], '#ef3e4a', [0, 0.9, 0], 0.08)
        caja(cabeza, [0.14, 0.42, 0.12], '#ef3e4a', [0.8, 0.74, -0.3], 0.04)
    },
    bandana({ cabeza }) {
        for (const x of [-0.32, 0.32]) caja(cabeza, [0.4, 0.42, 0.1], '#3a3244', [x, 0.62, 0.55], 0.05)
    },
    audifonos({ cuerpo }) {
        caja(cuerpo, [1.02, 0.26, 0.9], '#d5303c', [0, 1.42, 0], 0.1)
        caja(cuerpo, [0.24, 0.5, 0.12], '#d5303c', [0.28, 1.2, 0.44], 0.05)
    },
    lentes({ cabeza }) {
        for (const x of [-0.32, 0.32]) {
            for (const y of [0.44, 0.8]) caja(cabeza, [0.5, 0.08, 0.06], '#6fe3ff', [x, y, 0.6])
            for (const lado of [-0.22, 0.22]) caja(cabeza, [0.08, 0.4, 0.06], '#6fe3ff', [x + lado, 0.62, 0.6])
        }
    },
    gorra({ cabeza }) {
        caja(cabeza, [1.56, 0.42, 1.22], '#3b82f6', [0, 1.04, 0], 0.18)
        caja(cabeza, [1, 0.1, 0.6], '#2463c9', [0, 0.88, 0.78], 0.04)
    },
    corona({ cabeza }) {
        caja(cabeza, [0.8, 0.2, 0.7], '#ffd23f', [0, 1.22, 0], 0.03)
        for (const [x, z] of [[-0.32, 0.28], [0, 0.28], [0.32, 0.28], [-0.32, -0.28], [0.32, -0.28]]) caja(cabeza, [0.16, 0.28, 0.14], '#ffd23f', [x, 1.4, z])
        caja(cabeza, [0.14, 0.14, 0.06], '#ef3e4a', [0, 1.23, 0.36])
    },
    koala({ cabeza }) {
        // Orejas grandes y peludas, nariz grande y una hoja de eucalipto
        for (const lado of [-1, 1]) {
            caja(cabeza, [0.72, 0.66, 0.32], '#9a98a4', [lado * 0.74, 1.1, -0.08], 0.26)
            caja(cabeza, [0.42, 0.4, 0.1], '#f4f3f8', [lado * 0.74, 1.1, 0.1], 0.12)
        }
        caja(cabeza, [0.36, 0.3, 0.16], NEGRO, [0, 0.42, 0.72], 0.1)
        // La hoja va parada y de lado, para que se vea de frente
        caja(cabeza, [0.26, 0.46, 0.08], '#3f9a38', [-0.2, 1.32, 0.1], 0.04).rotation.z = 0.6
        caja(cabeza, [0.06, 0.16, 0.06], '#1d4a1a', [-0.02, 1.14, 0.1])
    },
    pandarojo({ cabeza }) {
        // Antifaz de ninja con las puntas que cuelgan atrás
        caja(cabeza, [1.54, 0.22, 1.19], '#b0242f', [0, 0.64, 0], 0.06)
        for (const y of [0.6, 0.48]) caja(cabeza, [0.1, 0.36, 0.08], '#b0242f', [y - 0.3, 0.46, -0.6], 0.03)
    },
    peluche({ cabeza, cuerpo }) {
        // Moño en el cuello y parche cosido en la cabeza
        for (const x of [-0.18, 0.18]) caja(cuerpo, [0.28, 0.2, 0.1], '#e24c8a', [x, 1.38, 0.42], 0.06)
        caja(cuerpo, [0.12, 0.12, 0.12], '#b8306a', [0, 1.38, 0.45], 0.03)
        caja(cabeza, [0.3, 0.3, 0.06], '#7ab4e2', [-0.42, 0.92, 0.58], 0.03)
    },
    negro({ cabeza }) {
        // Gorro de lana con pompón
        caja(cabeza, [1.58, 0.5, 1.23], '#2fa36b', [0, 1.06, 0], 0.22)
        caja(cabeza, [1.62, 0.14, 1.27], '#238052', [0, 0.84, 0], 0.06)
        caja(cabeza, [0.3, 0.3, 0.3], '#ffffff', [0, 1.38, 0], 0.14)
    },
}

// Arma un oso parado en el piso, mirando hacia adelante. "color" trae el del pantalón (b) y el de los guantes.
export function crearOso(padre, personaje, color) {
    const { pelo, claro, patas = pelo, orejas = pelo, adentro = claro } = pelajes[personaje] ?? pelajes.normal
    const oso = new Group()
    padre.add(oso)
    const cuerpo = grupo(oso, [0, 0, 0])

    const piernas = [-0.27, 0.27].map((x) => {
        const pierna = grupo(oso, [x, 0.55, 0])
        caja(pierna, [0.4, 0.55, 0.42], patas, [0, -0.25, 0], 0.12)
        caja(pierna, [0.42, 0.2, 0.56], patas, [0, -0.45, 0.07], 0.08)
        return pierna
    })
    caja(cuerpo, [1.06, 0.95, 0.78], pelo, [0, 0.98, 0], 0.28)
    caja(cuerpo, [0.66, 0.55, 0.1], claro, [0, 1.08, 0.37], 0.05)
    caja(cuerpo, [1.1, 0.4, 0.82], color.b, [0, 0.7, 0], 0.14)
    caja(cuerpo, [1.12, 0.12, 0.84], BLANCO, [0, 0.9, 0], 0.05)
    const brazos = [-0.66, 0.66].map((x) => {
        const brazo = grupo(cuerpo, [x, 1.28, 0])
        caja(brazo, [0.3, 0.62, 0.34], patas, [0, -0.24, 0], 0.13)
        caja(brazo, [0.5, 0.5, 0.52], color.guante, [0, -0.62, 0.04], 0.2)
        caja(brazo, [0.34, 0.12, 0.38], BLANCO, [0, -0.38, 0], 0.05)
        return brazo
    })

    const cabeza = grupo(cuerpo, [0, 1.42, 0])
    caja(cabeza, [1.5, 1.2, 1.15], pelo, [0, 0.56, 0], 0.36)
    for (const lado of [-1, 1]) {
        caja(cabeza, [0.46, 0.46, 0.3], orejas, [lado * 0.58, 1.16, -0.05], 0.15)
        caja(cabeza, [0.24, 0.24, 0.1], adentro, [lado * 0.58, 1.16, 0.09], 0.05)
        caja(cabeza, [0.15, 0.22, 0.1], NEGRO, [lado * 0.32, 0.62, 0.58], 0.05)
        caja(cabeza, [0.06, 0.07, 0.04], '#ffffff', [lado * 0.32 + 0.03, 0.67, 0.63])
        caja(cabeza, [0.2, 0.1, 0.05], '#ff8a94', [lado * 0.55, 0.38, 0.55], 0.03)
    }
    caja(cabeza, [0.62, 0.42, 0.26], claro, [0, 0.32, 0.6], 0.12)
    caja(cabeza, [0.24, 0.16, 0.12], NEGRO, [0, 0.44, 0.72], 0.05)
    ropas[personaje]?.({ cabeza, cuerpo })

    // El desfase evita que todos se muevan a la vez
    return Object.assign(oso, { cuerpo, cabeza, brazos, piernas, piso: 0, desfase: padre.children.length * 1.7 })
}

// Vuelve a la postura de pie, para que un gesto no deje restos del anterior
function derecho(oso) {
    oso.position.y = oso.piso
    oso.cuerpo.position.set(0, 0, 0)
    for (const parte of [oso.cuerpo, oso.cabeza, ...oso.brazos, ...oso.piernas]) parte.rotation.set(0, 0, 0)
    oso.brazos[1].position.z = 0
}

// De 0 a 1 y de vuelta a 0 mientras "avance" va de 0 a 1
const ida = (avance) => Math.sin(Math.min(1, Math.max(0, avance)) * Math.PI)

// Cada gesto pone al oso como va en el segundo "t". "avance" va de 0 a 1 en los que pasan una sola vez.
export const gestos = {
    parado(oso, t) {
        derecho(oso)
        const vaiven = Math.sin(t * 2 + oso.desfase)
        oso.brazos.forEach((brazo, i) => brazo.rotation.set(vaiven * 0.06, 0, (i ? 1 : -1) * 0.16))
        oso.cabeza.rotation.y = Math.sin(t * 0.6 + oso.desfase) * 0.35
    },
    sentado(oso, t) {
        gestos.parado(oso, t)
        for (const pierna of oso.piernas) pierna.rotation.x = -1.4
    },
    saluda(oso, t) {
        gestos.parado(oso, t)
        oso.brazos[1].rotation.set(0, 0, 2.6 + Math.sin(t * 9) * 0.3)
    },
    juega(oso, t) {
        derecho(oso)
        const vaiven = Math.sin(t * 8 + oso.desfase)
        oso.cuerpo.rotation.x = 0.12
        oso.brazos[0].rotation.x = -1.15 + vaiven * 0.25
        oso.brazos[1].rotation.x = -1.15 - vaiven * 0.25
        oso.cabeza.rotation.set(0.2, vaiven * 0.1, 0)
    },
    // Con los brazos arriba, como si sostuviera algo
    levanta(oso, t) {
        derecho(oso)
        const vaiven = Math.sin(t * 5 + oso.desfase)
        oso.cuerpo.position.y = Math.abs(vaiven) * 0.08
        oso.brazos.forEach((brazo, i) => { brazo.rotation.z = (i ? 1 : -1) * (2.5 + vaiven * 0.08) })
    },
    aplaude(oso, t) {
        derecho(oso)
        const vaiven = Math.abs(Math.sin(t * 7 + oso.desfase))
        oso.brazos.forEach((brazo, i) => brazo.rotation.set(-1.5, (i ? -1 : 1) * vaiven * 0.7, 0))
        oso.cuerpo.position.y = vaiven * 0.05
    },
    abraza(oso, t) {
        derecho(oso)
        oso.brazos.forEach((brazo, i) => { brazo.rotation.z = (i ? 1 : -1) * 1.5 })
        oso.cuerpo.rotation.z = Math.sin(t * 3) * 0.12
    },
    camina(oso, t) {
        gestos.levanta(oso, t)
        oso.piernas.forEach((pierna, i) => { pierna.rotation.x = Math.sin(t * 9 + i * Math.PI) * 0.7 })
    },
    festeja(oso, t) {
        derecho(oso)
        const salto = Math.abs(Math.sin(t * 5 + oso.desfase))
        oso.position.y += salto * 0.55
        // Hacia arriba y afuera, para que la cabeza no los tape
        oso.brazos.forEach((brazo, i) => { brazo.rotation.z = (i ? 1 : -1) * (2.1 + salto * 0.4) })
        oso.cabeza.rotation.z = Math.sin(t * 5 + oso.desfase) * 0.1
    },
    guardia(oso, t) {
        derecho(oso)
        const vaiven = Math.sin(t * 6 + oso.desfase)
        oso.cuerpo.position.y = Math.abs(vaiven) * 0.09
        oso.brazos[0].rotation.set(-1.75 + vaiven * 0.12, 0.4, 0)
        oso.brazos[1].rotation.set(-1.55 - vaiven * 0.12, -0.4, 0)
        oso.cabeza.rotation.z = vaiven * 0.05
    },
    golpe(oso, t, avance) {
        gestos.guardia(oso, t)
        const fuerza = ida(avance)
        oso.brazos[1].rotation.x = -1.6
        oso.brazos[1].position.z = fuerza * 0.75
        oso.cuerpo.rotation.y = -fuerza * 0.5
        oso.cuerpo.position.z = fuerza * 0.3
    },
    dano(oso, t, avance) {
        gestos.guardia(oso, t)
        oso.cuerpo.rotation.x = -ida(avance) * 0.4
        oso.cabeza.rotation.x = -ida(avance) * 0.3
    },
}

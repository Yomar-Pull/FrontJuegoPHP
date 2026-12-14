import * as T from 'three'
import { colores } from '../juego/dibujos/personajes.js'
import { crearOso, gestos } from './oso.js'
import { caja, color, copa, grupo, pintado, tubo } from './piezas.js'
import { crearPelea, ponerRing } from './ring.js'

const MADERA = '#7a4a2a'
const MADERA_OSCURA = '#5a3320'
const BLANCO = '#fff6e0'
const DORADO = '#ffd23f'
const FESTEJO = 1.6 // segundos
const LARGO = 60 // de las paredes y el piso

// Dónde mira la cámara en cada opción del menú
const lugares = {
    ver: [1, 1.5, 1.6],
    crear: [-6.6, 1.6, 0.4],
    unirme: [-7.2, 1.5, 5.2],
    historial: [-1.4, 2.2, -6],
    juegos: [5.1, 1.6, -5.4],
    cuenta: [6.8, 1.3, 3.4],
}

// La sala de los osos. Cada opción del menú es un lugar. Los datos que recibe de React:
// { opcion, enCurso, dentro }
// "opcion" es la del menú que se señala, "enCurso" dice si se está jugando alguna partida y "dentro" si hay cuenta.
export function crearSalaJuegos() {
    const escena = new T.Scene()
    escena.background = new T.Color('#2a1712')
    iluminar(escena)
    ponerCuarto(escena)
    const ring = crearPelea(ponerRing(escena, [1, 0, 1.6]))
    const cartel = ponerCartel(escena)
    const futbolin = ponerFutbolin(escena)
    const maquinas = ponerMaquinas(escena)
    const copaGrande = ponerTrofeos(escena)
    ponerPuerta(escena)
    ponerMesa(escena)
    ponerSillon(escena)
    ponerAdornos(escena)

    const osos = [
        ['lentes', 'verde', 'juega', [-7.4, 0, -4.9], Math.PI / 2],
        ['audifonos', 'amarillo', 'juega', [-3.9, 0, -4.9], -Math.PI / 2],
        ['normal', 'morado', 'juega', [5.1, 0, -4.2], Math.PI],
        ['corona', 'amarillo', 'festeja', [-1.2, 0, -4.7], 0.3],
        ['audifonos', 'azul', 'saluda', [-6.6, 0, 5.2], 0.9],
        ['gorra', 'morado', 'sentado', [6.9, 0.42, 3.55], 0.25],
    ].map(([personaje, tono, gesto, [x, y, z], giro]) => {
        const oso = crearOso(escena, personaje, colores[tono])
        oso.piso = y
        oso.position.set(x, y, z)
        oso.rotation.y = giro
        return Object.assign(oso, { gesto })
    })

    let datos = {}
    let ahora = 0
    let festejan = 0

    return {
        escena,
        // Desde dónde mira la cámara
        desde: [13, 11.5, 15],
        cambiar(nuevos) {
            // Al entrar con la cuenta, todos festejan
            if (nuevos.dentro && datos.dentro === false) festejan = ahora + FESTEJO
            cartel.material = color(nuevos.enCurso ? '#ef3e4a' : '#5c4a38', nuevos.enCurso ? 0.7 : 0)
            datos = nuevos
        },
        // Qué mirar y cuánto tiene que entrar en la pantalla: ancho y alto, en las medidas de la sala
        mirar() {
            const lugar = lugares[datos.opcion]
            return lugar ? { centro: lugar, ancho: 11.5, alto: 9.5 } : { centro: [0.6, 1.5, 0.2], ancho: 15, alto: 11 }
        },
        mover(t) {
            ahora = t
            const fiesta = t < festejan
            ring.mover(t, fiesta)
            futbolin.mover(t)
            maquinas.mover(t)
            copaGrande.rotation.y = t
            for (const oso of osos) gestos[fiesta && oso.gesto !== 'sentado' ? 'festeja' : oso.gesto](oso, t)
        },
    }
}

function iluminar(escena) {
    const sol = new T.DirectionalLight('#fff0cf', 2.6)
    sol.position.set(9, 17, 12)
    sol.castShadow = true
    sol.shadow.mapSize.set(2048, 2048)
    sol.shadow.normalBias = 0.04
    Object.assign(sol.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, far: 45 })
    escena.add(new T.HemisphereLight('#fff4dc', '#8a5f52', 2.1), sol)
}

function ponerCuarto(escena) {
    const tablas = pintado(64, 64, (c) => {
        for (let fila = 0; fila < 8; fila++) {
            for (let n = -1; n < 3; n++) {
                const x = n * 32 + (fila % 2) * 16
                c.fillStyle = ['#d9a066', '#d2975c', '#dfa970'][(n + fila * 2 + 5) % 3]
                c.fillRect(x, fila * 8, 32, 8)
                c.fillStyle = '#b97f49'
                c.fillRect(x, fila * 8, 1, 8)
            }
            c.fillRect(0, fila * 8, 64, 1)
        }
    })
    tablas.map.wrapS = tablas.map.wrapT = T.RepeatWrapping
    tablas.map.repeat.set(LARGO / 6, LARGO / 4.7)
    // El piso y las dos paredes siguen más allá de lo que se ve, para que la sala llene la pantalla
    const x = LARGO / 2 - 9
    const z = LARGO / 2 - 7
    caja(escena, [LARGO, 0.5, LARGO], tablas, [x, -0.25, z])
    // Cada pared con su zócalo y su marco
    caja(escena, [LARGO, 5.6, 0.4], '#f2dfb8', [x, 2.8, -7.2])
    caja(escena, [0.4, 5.6, LARGO], '#e8cf9f', [-9.2, 2.8, z])
    caja(escena, [LARGO, 1.1, 0.5], '#b5573c', [x, 0.55, -7.15])
    caja(escena, [0.5, 1.1, LARGO], '#a34d35', [-9.15, 0.55, z])
    caja(escena, [LARGO, 0.3, 0.7], MADERA, [x, 5.7, -7.2])
    caja(escena, [0.7, 0.3, LARGO], MADERA, [-9.2, 5.7, z])

    const ciudad = pintado(40, 24, (c) => {
        c.fillStyle = '#9edcf0'
        c.fillRect(0, 0, 40, 24)
        c.fillStyle = '#ffffff'
        c.fillRect(5, 5, 10, 3)
        c.fillRect(24, 8, 12, 3)
        c.fillStyle = '#5f86a8'
        for (const [x, y, ancho] of [[0, 14, 7], [7, 10, 6], [13, 16, 8], [21, 12, 6], [27, 15, 5], [32, 9, 8]]) c.fillRect(x, y, ancho, 24)
        c.fillStyle = '#ffe28a'
        for (let i = 0; i < 14; i++) c.fillRect((i * 11) % 39, 17 + (i * 3) % 6, 1, 2)
    })
    for (const z of [-4.6, 0.6]) {
        const ventana = grupo(escena, [-8.95, 3.3, z], Math.PI / 2)
        caja(ventana, [3.8, 2.4, 0.12], MADERA)
        caja(ventana, [3.4, 2, 0.16], ciudad)
        caja(ventana, [0.14, 2, 0.24], MADERA)
        caja(ventana, [4, 0.2, 0.5], MADERA, [0, -1.2, 0.1])
    }
}

// El letrero EN VIVO cuelga sobre el ring. Se enciende cuando hay partidas en curso.
function ponerCartel(escena) {
    const cartel = grupo(escena, [1, 4.6, -6.9])
    const luz = caja(cartel, [3.5, 0.95, 0.2], '#5c4a38', [0, 0, 0], 0.05)
    const letras = pintado(64, 16, (c) => {
        c.font = '8px "Press Start 2P"'
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.fillStyle = BLANCO
        c.fillText('EN VIVO', 33, 9)
    })
    letras.transparent = true
    caja(cartel, [3.4, 0.85, 0.02], letras, [0, 0, 0.12]).castShadow = false
    return luz
}

function ponerFutbolin(escena) {
    const mesa = grupo(escena, [-5.65, 0, -4.9], Math.PI / 2)
    for (const x of [-1.5, 1.5]) for (const z of [-0.7, 0.7]) caja(mesa, [0.28, 1, 0.28], MADERA_OSCURA, [x, 0.5, z])
    caja(mesa, [3.7, 0.62, 2], MADERA, [0, 1.1, 0], 0.06)
    const cancha = pintado(56, 28, (c) => {
        for (let i = 0; i < 7; i++) {
            c.fillStyle = i % 2 ? '#2d9a4b' : '#37ae58'
            c.fillRect(i * 8, 0, 8, 28)
        }
        c.strokeStyle = '#ffffff'
        c.strokeRect(1.5, 1.5, 53, 25)
        c.strokeRect(23.5, 9.5, 9, 9)
        c.fillStyle = '#ffffff'
        c.fillRect(28, 1, 1, 26)
    })
    caja(mesa, [3.4, 0.1, 1.7], cancha, [0, 1.39, 0])
    for (const lado of [-1, 1]) {
        caja(mesa, [3.7, 0.3, 0.12], '#8f5a34', [0, 1.5, lado * 0.94])
        caja(mesa, [0.12, 0.3, 2], '#8f5a34', [lado * 1.8, 1.5, 0])
    }
    const barras = [-1.2, -0.4, 0.4, 1.2].map((x, i) => {
        const barra = grupo(mesa, [x, 1.68, 0])
        tubo(barra, 0.045, 0.045, 3, '#dfe6ee', [0, 0, 0]).rotation.x = Math.PI / 2
        for (const z of [-0.5, 0, 0.5]) caja(barra, [0.16, 0.42, 0.2], i % 2 ? '#3b82f6' : '#ef3e4a', [0, -0.08, z], 0.04)
        return barra
    })
    const pelota = caja(mesa, [0.18, 0.18, 0.18], '#ffffff', [0, 1.53, 0], 0.08)
    return {
        mover(t) {
            barras.forEach((barra, i) => {
                barra.rotation.z = Math.sin(t * 5 + i * 2) * 0.8
                barra.position.z = Math.sin(t * 2.2 + i) * 0.13
            })
            pelota.position.set(Math.sin(t * 2.7) * 1.4, 1.53, Math.sin(t * 4.1) * 0.6)
        },
    }
}

function ponerMaquinas(escena) {
    const pantallas = [['#7b3fe4', '#3fe0d0'], ['#ef3e4a', DORADO], ['#1d8fe0', '#ff7a8a']].map(([tono, luz], i) => {
        const maquina = grupo(escena, [3.1 + i * 2, 0, -6])
        caja(maquina, [1.6, 1.5, 1.5], tono, [0, 0.75, 0], 0.06)
        caja(maquina, [1.6, 2.1, 1], tono, [0, 2.5, -0.25], 0.06)
        caja(maquina, [1.62, 0.5, 1.3], color(luz, 0.5), [0, 3.55, -0.1], 0.05)
        caja(maquina, [1.5, 0.16, 0.8], '#241a38', [0, 1.55, 0.45]).rotation.x = 0.2
        caja(maquina, [0.1, 0.34, 0.1], '#dddddd', [-0.4, 1.75, 0.5])
        caja(maquina, [0.22, 0.22, 0.22], '#ef3e4a', [-0.4, 1.95, 0.5], 0.1)
        caja(maquina, [0.2, 0.1, 0.2], DORADO, [0.2, 1.68, 0.55])
        caja(maquina, [0.2, 0.1, 0.2], '#3fe0d0', [0.5, 1.68, 0.55])
        const pantalla = pintado(20, 18, () => {}, 0.9)
        caja(maquina, [1.3, 1.15, 0.08], pantalla, [0, 2.5, 0.26])
        return { textura: pantalla.map, luz, i }
    })
    let antes = -1
    return {
        // El jueguito de la pantalla cambia cinco veces por segundo
        mover(t) {
            const cuadro = Math.floor(t * 5)
            if (cuadro === antes) return
            antes = cuadro
            for (const { textura, luz, i } of pantallas) {
                const c = textura.image.getContext('2d')
                const corre = cuadro % 4 > 1 ? 1 : 0
                c.fillStyle = '#0d0a1c'
                c.fillRect(0, 0, 20, 18)
                c.fillStyle = luz
                for (let n = 0; n < 4; n++) for (const y of [3, 7]) c.fillRect(2 + n * 4 + corre, y, 3, 2)
                c.fillStyle = '#ffffff'
                c.fillRect(8 + Math.round(Math.sin(cuadro / 3 + i) * 6), 15, 4, 2)
                c.fillRect(10, 14 - (cuadro % 6) * 2, 1, 2)
                textura.needsUpdate = true
            }
        },
    }
}

function ponerTrofeos(escena) {
    const mueble = grupo(escena, [-1.4, 0, -6.6])
    caja(mueble, [4.2, 3.9, 0.7], MADERA, [0, 1.95, 0])
    for (let n = 0; n < 3; n++) caja(mueble, [3.8, 1, 0.5], '#4d2c19', [0, 0.75 + n * 1.2, 0.14])
    for (const [tono, x, y] of [[DORADO, -1.3, 2.68], ['#d7dee8', 0, 2.68], ['#d08a4e', 1.3, 2.68], ['#d7dee8', -0.8, 1.48], [DORADO, 0.7, 1.48]]) copa(mueble, tono, [x, y, 0.28])
    for (let i = 0; i < 7; i++) caja(mueble, [0.3, 0.7, 0.36], ['#ef3e4a', '#3b82f6', '#2fbf5b', DORADO][i % 4], [-1.5 + i * 0.42, 0.62, 0.22])
    return copa(mueble, DORADO, [0, 3.92, 0.28], 1.7)
}

function ponerPuerta(escena) {
    const puerta = grupo(escena, [-8.95, 0, 5.4], Math.PI / 2)
    caja(puerta, [2.1, 3.9, 0.2], MADERA_OSCURA, [0, 1.95, 0])
    caja(puerta, [1.7, 3.6, 0.24], '#1a1026', [0, 1.8, 0])
    const hoja = grupo(puerta, [-0.85, 0, 0.1], -1.1)
    caja(hoja, [1.7, 3.6, 0.14], '#2fa36b', [0.85, 1.8, 0])
    caja(hoja, [0.14, 0.14, 0.3], DORADO, [1.5, 1.7, 0])
    caja(puerta, [1.6, 0.5, 0.12], color('#2fbf5b', 0.5), [0, 4.35, 0.05])
}

function ponerMesa(escena) {
    const mesa = grupo(escena, [-6.6, 0, 0.4], Math.PI / 2)
    caja(mesa, [3, 0.18, 1.5], BLANCO, [0, 1.25, 0], 0.05)
    for (const x of [-1.3, 1.3]) caja(mesa, [0.16, 1.2, 1.2], MADERA_OSCURA, [x, 0.6, 0])
    const lista = pintado(28, 18, (c) => {
        c.fillStyle = '#173a5e'
        c.fillRect(0, 0, 28, 18)
        ;['#3fe0d0', DORADO, '#ff7a8a', '#8fe08a'].forEach((tono, i) => {
            c.fillStyle = tono
            c.fillRect(3, 2 + i * 4, 3, 2)
            c.fillStyle = '#dbeaff'
            c.fillRect(8, 2 + i * 4, 15 - i * 2, 2)
        })
    }, 0.7)
    caja(mesa, [0.2, 0.3, 0.1], '#241a38', [0, 1.45, -0.42])
    caja(mesa, [1.5, 1, 0.12], '#241a38', [0, 2, -0.4])
    caja(mesa, [1.36, 0.86, 0.06], lista, [0, 2, -0.32])
    caja(mesa, [0.9, 0.06, 0.34], '#cfd6e0', [0, 1.37, 0.25])
    tubo(mesa, 0.13, 0.13, 0.26, '#ef3e4a', [1.1, 1.47, 0.2])
}

function ponerSillon(escena) {
    const sillon = grupo(escena, [6.8, 0, 3.4], 0.25)
    caja(sillon, [3.8, 0.7, 1.6], '#2c7f86', [0, 0.5, 0], 0.16)
    caja(sillon, [3.8, 1.5, 0.5], '#35959d', [0, 1.1, -0.75], 0.18)
    for (const x of [-1.85, 1.85]) caja(sillon, [0.5, 1.15, 1.7], '#35959d', [x, 0.7, 0], 0.18)
    caja(sillon, [0.8, 0.7, 0.3], DORADO, [-1.1, 1.15, -0.35], 0.12)
}

function ponerAdornos(escena) {
    for (const [x, z] of [[8.1, -3.4], [8.2, 6.2], [-8.1, 2.9]]) {
        const planta = grupo(escena, [x, 0, z])
        tubo(planta, 0.42, 0.3, 0.7, '#c96a3f', [0, 0.35, 0])
        for (let i = 0; i < 6; i++) caja(planta, [0.22, 1.3, 0.1], i % 2 ? '#3f9b55' : '#57b96a', [Math.cos(i) * 0.24, 1.2, Math.sin(i) * 0.24], 0.05).rotation.set(Math.sin(i) * 0.4, -i, -Math.cos(i) * 0.4)
    }
    const banderin = new T.ConeGeometry(0.24, 0.5, 3)
    for (let i = 0; i < 15; i++) {
        const bandera = new T.Mesh(banderin, color(['#ef3e4a', DORADO, '#3b82f6', '#2fbf5b'][i % 4]))
        bandera.position.set(-8.2 + i * 1.18, 5.35 - Math.sin(((i % 5) / 4) * Math.PI) * 0.3, -6.9)
        bandera.rotation.x = Math.PI
        escena.add(bandera)
    }
}

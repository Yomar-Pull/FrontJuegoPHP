import { borrarCuenta, guardarCuenta, leerCuenta } from './cuenta.js'
import { BOLAS, esBillar, ordenar, repartoBolas } from './juegos.js'

async function pedir(ruta, opciones) {
    const token = leerCuenta()?.token
    const res = await fetch('/api' + ruta, {
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            ...(token && { Authorization: `Bearer ${token}` }),
        },
        ...opciones,
    })
    const datos = await res.json().catch(() => ({}))
    // Sanctum responde "Unauthenticated." si falta el token o ya no sirve
    if (res.status === 401 && datos.message === 'Unauthenticated.') {
        if (token) borrarCuenta()
        throw new Error(token ? 'Tu sesión terminó. Vuelve a entrar.' : 'Para hacer esto tienes que entrar con tu cuenta.')
    }
    // El número sirve para saber, por ejemplo, si el back dijo que no tienes permiso (403)
    if (!res.ok) throw Object.assign(new Error(datos.message || 'La API no responde. Revisa que Laravel esté encendido.'), { status: res.status })
    // Algunas rutas mandan el dato suelto y otras dentro de { success, message, data }
    return datos.success === true && 'data' in datos ? datos.data : datos
}

// ?demo&otros cambia los osos de la demo
const otros = new URLSearchParams(location.search).has('otros')
const demo = {
    jornada: { id: 0, nombre: 'Jornada demo', estado: new URLSearchParams(location.search).has('final') ? 'finalizada' : 'en_juego', juego_id: 1, modo_billar: new URLSearchParams(location.search).get('modo') === 'bola8' ? 'bola8' : 'todos' },
    juego: { nombre: new URLSearchParams(location.search).get('juego') ?? 'Futbolín', modalidad: new URLSearchParams(location.search).get('juego') === 'Billar' ? 'billar' : 'puntos' },
    equipos: [
        {
            id: 1,
            nombre: 'Equipo Rojo',
            puntaje: { valor: new URLSearchParams(location.search).has('final') ? 5 : 0 },
            participantes: [
                { id: 1, user_id: 0, nombre: 'Ana', personaje: otros ? 'lentes' : 'normal', pivot: { rol: 'organizador', puede_puntuar: 1 } },
                { id: 2, user_id: 1, nombre: 'Luis', personaje: otros ? 'corona' : 'bandana', pivot: { rol: 'participante', puede_puntuar: 1 } },
            ],
        },
        {
            id: 2,
            nombre: 'Equipo Azul',
            puntaje: { valor: 0 },
            participantes: [
                { id: 3, user_id: 2, nombre: 'Marta', personaje: otros ? 'gorra' : 'audifonos', pivot: { rol: 'participante', puede_puntuar: 1 } },
                { id: 4, nombre: 'Pedro', personaje: otros ? 'normal' : 'corona' },
            ],
        },
    ],
}

// ?demo&juego=Billar: las bolas de la demo. Todos contra todos: 8 para el Rojo y 7 para el Azul.
// Con &modo=bola8: la mesa empieza abierta, las 15 bolas sin dueño, como en el back.
const bola8Demo = demo.jornada.modo_billar === 'bola8'
const grupos = repartoBolas(2, 'repartir').map((cuantas, i) => Array.from({ length: cuantas }, (_, n) => i * 8 + n + 1))
const bolasDemo = !esBillar(demo.juego) ? null : bola8Demo
    ? Array.from({ length: BOLAS }, (_, i) => ({ id: 901 + i, equipo_id: null, numero: i + 1, perdida: false, historial: [] }))
    : grupos.flatMap((numeros, i) => numeros.map((numero) => ({ id: 900 + numero, equipo_id: demo.equipos[i].id, numero, perdida: false, historial: [] })))
        .sort((a, b) => a.numero - b.numero)
// Igual que Bola::recontar en el back: bolas que quedan (todos) o metidas (bola 8)
const recontarDemo = () => demo.equipos.forEach((e) => { e.puntaje.valor = bolasDemo.filter((b) => b.equipo_id === e.id && b.perdida === bola8Demo).length })
if (bolasDemo) recontarDemo()

// ?demo&torneo: torneo de todos contra todos con 3 equipos, a 3 puntos. Hace lo mismo que Partido.php en el back.
const torneoDemo = new URLSearchParams(location.search).has('torneo') && !esBillar(demo.juego)
let partidosDemo = null
if (torneoDemo) {
    demo.equipos.push({
        id: 3,
        nombre: 'Equipo Verde',
        puntaje: { valor: 0 },
        participantes: [{ id: 5, nombre: 'Sofía', personaje: 'gorra' }, { id: 6, nombre: 'Diego', personaje: 'lentes' }],
    })
    demo.jornada.puntos_para_ganar = 3
    partidosDemo = []
    agregarDemo(todosContraTodos(demo.equipos.map((e) => e.id)), 0)
}

// Método del círculo: el primero queda fijo y los demás giran. Cada ronda, cada equipo juega una vez.
function todosContraTodos(ids) {
    const lista = ids.length % 2 ? [...ids, null] : [...ids]
    const pares = []
    let anterior = []
    for (let ronda = 0; ronda < lista.length - 1; ronda++) {
        const partidos = []
        for (let i = 0; i < lista.length / 2; i++) {
            const [a, b] = [lista[i], lista[lista.length - 1 - i]]
            if (a && b) partidos.push([a, b])
        }
        // Primero el que no repite equipos con el anterior
        const repite = (par) => par.filter((id) => anterior.includes(id)).length
        partidos.sort((p, q) => repite(p) - repite(q))
        pares.push(...partidos)
        anterior = partidos.at(-1)
        lista.splice(1, 0, lista.pop())
    }
    return pares
}

function agregarDemo(pares, serie) {
    const orden = partidosDemo.length
    const nombre = (id) => ({ id, nombre: demo.equipos.find((e) => e.id === id).nombre })
    pares.forEach(([a, b], i) => partidosDemo.push({
        id: 700 + orden + i, jornada_id: 0, equipo_a_id: a, equipo_b_id: b, puntos_a: 0, puntos_b: 0, ganador_id: null,
        estado: i ? 'pendiente' : 'en_juego', desempate: serie > 0, serie, orden: orden + i + 1, equipo_a: nombre(a), equipo_b: nombre(b),
    }))
}

const primerosDemo = () => {
    const maximo = Math.max(...demo.equipos.map((e) => e.puntaje.valor))
    return demo.equipos.filter((e) => e.puntaje.valor === maximo)
}

// Pone el ganador del partido y vuelve a contar los partidos ganados.
// Al mejor de 3: si alguien ya ganó 2, el que falta no se juega; si al corregir vuelve a hacer falta, se agrega.
function contarDemo(partido) {
    const { puntos_a: a, puntos_b: b } = partido
    Object.assign(partido, { estado: 'finalizado', ganador_id: a > b ? partido.equipo_a_id : b > a ? partido.equipo_b_id : null })
    const serie = partidosDemo.filter((p) => p.serie === partido.serie)
    const ganados = (id) => serie.filter((p) => p.ganador_id === id).length
    if (partido.desempate && new Set(serie.flatMap((p) => [p.equipo_a_id, p.equipo_b_id])).size === 2) {
        const yaGano = Math.max(ganados(partido.equipo_a_id), ganados(partido.equipo_b_id)) >= 2
        if (yaGano) partidosDemo = partidosDemo.filter((p) => p.serie !== partido.serie || p.estado === 'finalizado' || p.puntos_a + p.puntos_b > 0)
        else if (serie.length < 3) agregarDemo([[serie[0].equipo_a_id, serie[0].equipo_b_id]], partido.serie)
    }
    demo.equipos.forEach((e) => { e.puntaje.valor = partidosDemo.filter((p) => p.ganador_id === e.id).length })
}

function cerrarDemo(partido) {
    contarDemo(partido)
    const siguiente = partidosDemo.find((p) => p.estado === 'pendiente')
    if (siguiente) siguiente.estado = 'en_juego'
    else if (primerosDemo().length === 1) demo.jornada.estado = 'finalizada'
}

// Otras partidas de la demo, para mirarlas como espectador
const vivasDemo = [
    ['Torneo del martes', 'Billar', ['Sofía', 'Diego'], ['Carla', 'Bruno']],
    ['Revancha de sistemas', 'Arcade', ['Nico'], ['Vale']],
    ['Clásico de los jueves', 'Jenga gigante', ['Tomás', 'Lucía', 'Iván'], ['Paula', 'Hugo', 'Rita']],
].map(([nombre, juego, ...lados], i) => ({
    jornada: { id: 20 + i, nombre, estado: 'en_juego' },
    juego: { nombre: juego },
    equipos: lados.map((gente, lado) => ({
        id: 200 + i * 10 + lado,
        nombre: lado ? 'Equipo Azul' : 'Equipo Rojo',
        puntaje: { valor: i + lado },
        participantes: gente.map((persona, n) => ({ id: 300 + i * 20 + lado * 10 + n, nombre: persona, personaje: ['gorra', 'lentes', 'corona', 'bandana', 'normal', 'audifonos'][(i + lado * 3 + n) % 6] })),
    })),
}))

// En la demo alguien anota un punto cada tanto
function vivaDemo(id) {
    const viva = vivasDemo.find((p) => p.jornada.id === Number(id))
    if (viva && Math.random() < 0.25) alguno(viva.equipos).puntaje.valor++
    return viva && structuredClone(viva)
}

const parametros = new URLSearchParams(location.search)
export const esDemo = parametros.has('demo')

// Cuenta: entrar, registrarse y salir. En la demo la cuenta es la de Ana, que organiza la jornada.
export const usuarioActual = () => (esDemo ? { id: 0, username: 'Ana' } : leerCuenta()?.user ?? null)

export async function iniciarSesion(username, password) {
    guardarCuenta(await pedir('/user/login', { method: 'POST', body: JSON.stringify({ username, password }) }))
}
// Al crear la cuenta, el back pide la contraseña dos veces (password_confirmation)
export async function registrar(username, password, repetida) {
    guardarCuenta(await pedir('/user/registrar', { method: 'POST', body: JSON.stringify({ username, password, password_confirmation: repetida }) }))
}

export async function cerrarSesion() {
    if (esDemo) return
    // Aunque la API no responda, en este navegador la sesión se cierra
    await pedir('/user/logout', { method: 'POST' }).catch(() => {})
    borrarCuenta()
}

// La persona de la lista que es de esta cuenta. Al crear una jornada, el back anota a quien la crea.
export const miParticipante = (personas) => {
    const usuario = usuarioActual()
    return (usuario && personas.find((p) => p.user_id === usuario.id)) ?? null
}

// Solo organiza quien creó la jornada, o un admin. El back lo vuelve a revisar siempre.
// El rol viene en "pivot" solo en la lista de /jornadas/{id}/participantes, no en la de cada equipo.
export function puedeOrganizar(personas) {
    return Boolean(usuarioActual()?.es_admin) || miParticipante(personas)?.pivot?.rol === 'organizador'
}

// Anota puntos quien organiza, o quien juega con su cuenta y tiene permiso (puede_puntuar). El back lo vuelve a revisar.
export function puedeAnotar(personas) {
    return puedeOrganizar(personas) || Boolean(Number(miParticipante(personas)?.pivot?.puede_puntuar))
}

export async function traerTodo(id) {
    if (esDemo) {
        const viva = vivaDemo(id)
        if (viva) return viva
        // Las partidas del historial ya terminaron. Cualquier otra es la de Ana
        const pasada = historialDemo.find((p) => p.id === Number(id))
        if (!pasada) return structuredClone({ ...demo, ...(bolasDemo && { bolas: bolasDemo }), ...(partidosDemo && { partidos: partidosDemo }) })
        return { jornada: { id: pasada.id, nombre: 'Viernes de juegos', estado: 'finalizada' }, juego: pasada.juego, equipos: await marcadorDe(pasada.id) }
    }

    // inscritos: las mismas personas, pero con su rol y su permiso para anotar
    const [jornada, equipos, inscritos] = await Promise.all([
        pedir(`/jornadas/${id}`),
        pedir(`/jornadas/${id}/marcador`),
        pedir(`/jornadas/${id}/participantes`),
    ])
    const juego = jornada.juego_id ? await pedir(`/juegos/${jornada.juego_id}`) : null
    // En billar, también las bolas de cada equipo. En los demás juegos, los partidos del torneo.
    const bolas = esBillar(juego) ? await pedir(`/jornadas/${id}/bolas`) : null
    const partidos = esBillar(juego) ? null : await pedir(`/jornadas/${id}/partidos`)
    equipos.sort((a, b) => a.id - b.id)
    return { jornada, juego, equipos, inscritos, bolas, partidos }
}

// En la demo, cada cambio de Ana queda anotado aquí
const cambiosDemo = []

export async function guardarPuntos(equipoId, valor) {
    if (esDemo) {
        const equipo = demo.equipos.find((e) => e.id === equipoId)
        cambiosDemo.unshift({ id: cambiosDemo.length + 1, quien: 'Ana', equipo: equipo.nombre, antes: equipo.puntaje.valor, despues: valor, fecha: new Date().toISOString() })
        equipo.puntaje.valor = valor
        return
    }
    await pedir(`/equipos/${equipoId}/puntaje`, {
        method: 'PUT',
        body: JSON.stringify({ valor }),
    })
}

// Torneo: anota los puntos de un equipo en el partido que se está jugando.
// Si llega a los puntos para ganar, el back termina el partido solo y pone en juego el siguiente.
export async function guardarPuntosPartido(partido, equipoId, valor) {
    if (esDemo) {
        const jugado = partidosDemo.find((p) => p.id === partido.id)
        const lado = equipoId === jugado.equipo_a_id ? 'puntos_a' : 'puntos_b'
        const equipo = demo.equipos.find((e) => e.id === equipoId)
        cambiosDemo.unshift({ id: cambiosDemo.length + 1, quien: 'Ana', equipo: equipo.nombre, antes: jugado[lado], despues: valor, fecha: new Date().toISOString() })
        jugado[lado] = valor
        if (demo.jornada.puntos_para_ganar && valor >= demo.jornada.puntos_para_ganar) cerrarDemo(jugado)
        return
    }
    await pedir(`/partidos/${partido.id}/puntos`, { method: 'PUT', body: JSON.stringify({ equipo_id: equipoId, valor }) })
}

// Torneo: quien organiza termina el partido. Si están iguales, queda empatado.
export async function terminarPartido(partido) {
    if (esDemo) return cerrarDemo(partidosDemo.find((p) => p.id === partido.id))
    await pedir(`/partidos/${partido.id}/terminar`, { method: 'POST' })
}

// Torneo: quien organiza corrige los puntos de un partido que ya terminó. El back vuelve a sacar las cuentas:
// puede cambiar el ganador de la jornada, o abrirla otra vez si ahora falta un desempate.
export async function corregirPartido(partido, puntosA, puntosB) {
    if (esDemo) {
        const jugado = partidosDemo.find((p) => p.id === partido.id)
        for (const [lado, equipoId, valor] of [['puntos_a', jugado.equipo_a_id, puntosA], ['puntos_b', jugado.equipo_b_id, puntosB]]) {
            if (jugado[lado] === valor) continue
            const { nombre } = demo.equipos.find((e) => e.id === equipoId)
            cambiosDemo.unshift({ id: cambiosDemo.length + 1, quien: 'Ana', equipo: nombre, antes: jugado[lado], despues: valor, fecha: new Date().toISOString() })
            jugado[lado] = valor
        }
        contarDemo(jugado)
        const quedan = partidosDemo.some((p) => p.estado !== 'finalizado')
        demo.jornada.estado = quedan || primerosDemo().length > 1 ? 'en_juego' : 'finalizada'
        return
    }
    await pedir(`/partidos/${partido.id}/corregir`, { method: 'PUT', body: JSON.stringify({ puntos_a: puntosA, puntos_b: puntosB }) })
}

// Torneo: si al final hay empate arriba, quien organiza pide el desempate.
// Con 2 empatados, al mejor de 3; con 3 o más, todos contra todos entre ellos.
export async function pedirDesempate(jornadaId) {
    if (esDemo) {
        const empatados = primerosDemo().map((e) => e.id)
        const serie = Math.max(...partidosDemo.map((p) => p.serie)) + 1
        const [a, b] = empatados
        agregarDemo(empatados.length === 2 ? [[a, b], [b, a], [a, b]] : todosContraTodos(empatados), serie)
        return
    }
    await pedir(`/jornadas/${jornadaId}/desempate`, { method: 'POST' })
}

// Torneo: a cuántos puntos se gana cada partido. null es sin límite (lo termina quien organiza).
export async function cambiarPuntosParaGanar(jornadaId, puntos) {
    if (esDemo) {
        salaDemo.jornada.puntos_para_ganar = puntos
        return
    }
    await pedir(`/jornadas/${jornadaId}/puntos-para-ganar`, { method: 'PATCH', body: JSON.stringify({ puntos_para_ganar: puntos }) })
}

// Quien organiza da o quita el permiso para anotar puntos
export async function cambiarPermiso(jornadaId, participanteId, puede) {
    if (esDemo) {
        const persona = demo.equipos.flatMap((e) => e.participantes).find((p) => p.id === participanteId)
        persona.pivot = { ...persona.pivot, puede_puntuar: puede ? 1 : 0 }
        return
    }
    await pedir(`/jornadas/${jornadaId}/participantes/${participanteId}/permiso`, {
        method: 'PATCH',
        body: JSON.stringify({ puede_puntuar: puede }),
    })
}

// Billar: marca una bola como perdida o, si organizas, la devuelve a la mesa
// En bola 8, "equipoId" dice qué equipo metió la bola: hace falta para la 8 y, con la mesa abierta, para la primera
// (esa decide quién tiene las lisas y quién las rayadas). El back revisa que la 8 vaya al final.
// Todos contra todos: cuando solo un equipo conserva bolas, la partida termina; devolver una bola la abre otra vez.
export async function marcarBola(bola, perdida, equipoId) {
    if (esDemo) {
        const marcada = bolasDemo.find((b) => b.id === bola.id)
        const otras = bolasDemo.filter((b) => b.numero !== 8)
        if (bola8Demo && perdida && marcada.numero !== 8 && otras.every((b) => b.equipo_id === null)) {
            const otro = demo.equipos.find((e) => e.id !== equipoId).id
            const [lisas, rayadas] = marcada.numero < 8 ? [equipoId, otro] : [otro, equipoId]
            otras.forEach((b) => { b.equipo_id = b.numero < 8 ? lisas : rayadas })
        }
        marcada.perdida = perdida
        if (bola8Demo && marcada.numero === 8) marcada.equipo_id = perdida ? equipoId : null
        if (bola8Demo && !perdida && !otras.some((b) => b.perdida)) otras.forEach((b) => { b.equipo_id = null })
        marcada.historial.unshift({ id: Date.now(), perdida, user: { username: 'Ana' }, created_at: new Date().toISOString() })
        recontarDemo()
        if (bola8Demo && marcada.numero === 8) demo.jornada.estado = perdida ? 'finalizada' : 'en_juego'
        if (!bola8Demo) {
            const conBolas = new Set(bolasDemo.filter((b) => !b.perdida).map((b) => b.equipo_id)).size
            demo.jornada.estado = conBolas <= 1 ? 'finalizada' : 'en_juego'
        }
        return
    }
    await pedir(`/bolas/${bola.id}`, { method: 'PATCH', body: JSON.stringify({ perdida, ...(equipoId && { equipo_id: equipoId }) }) })
}

// Billar: "todos" (cada equipo protege sus bolas) o "bola8" (lisas contra rayadas y la 8 al final)
export async function cambiarModoBillar(jornadaId, modo) {
    if (esDemo) {
        salaDemo.jornada.modo_billar = modo
        return
    }
    await pedir(`/jornadas/${jornadaId}/modo-billar`, { method: 'PATCH', body: JSON.stringify({ modo_billar: modo }) })
}

// Billar: qué pasa con las bolas que no se reparten parejo ('excluir' o 'repartir')
export async function cambiarSobrantes(jornadaId, bolasSobrantes) {
    if (esDemo) {
        salaDemo.jornada.bolas_sobrantes = bolasSobrantes
        return
    }
    await pedir(`/jornadas/${jornadaId}/bolas-sobrantes`, { method: 'PATCH', body: JSON.stringify({ bolas_sobrantes: bolasSobrantes }) })
}

// En billar los cambios son las bolas: "bola 7 perdida" (o "metida", en bola 8) o "bola 7 vuelve a la mesa"
async function cambiosDeBolas(jornadaId, modo) {
    const bola8 = modo === 'bola8'
    const bolas = esDemo ? structuredClone(bolasDemo ?? []) : await pedir(`/jornadas/${jornadaId}/bolas`)
    return bolas
        .flatMap((bola) => bola.historial.map((h) => ({
            id: h.id,
            quien: h.user?.username ?? 'Alguien',
            equipoId: bola.equipo_id,
            texto: `bola ${bola.numero} ${!h.perdida ? 'vuelve a la mesa' : bola8 ? 'metida' : 'perdida'}`,
            diferencia: h.perdida === bola8 ? 1 : -1,
            fecha: h.created_at,
        })))
        .sort((a, b) => b.id - a.id)
}

// Quién cambió cada punto y de cuánto a cuánto, del más nuevo al más antiguo. "billar" es el modo, o nada.
export async function cambiosDePuntos(jornadaId, billar) {
    if (billar) return cambiosDeBolas(jornadaId, billar)
    if (esDemo) return Number(jornadaId) === demo.jornada.id ? structuredClone(cambiosDemo) : []
    const cambios = await pedir(`/jornadas/${jornadaId}/historial-puntajes`)
    return cambios.map((c) => ({
        id: c.id,
        quien: c.user?.username ?? 'Alguien',
        equipo: c.puntaje?.equipo?.nombre ?? 'Un equipo',
        antes: Number(c.valor_anterior),
        despues: Number(c.valor_nuevo),
        fecha: c.created_at,
    }))
}

export async function finalizarJornada(id) {
    if (esDemo) {
        demo.jornada.estado = 'finalizada'
        return
    }
    await pedir(`/jornadas/${id}/finalizar`, { method: 'POST' })
}

const historialDemo = [
    ['Futbolín', 5, 3], ['Billar', 2, 4], ['Arcade', 3, 3], ['Jenga gigante', 1, 0], ['UNO', 6, 7],
].map(([juego, rojo, azul], i) => ({ id: 5 - i, juego: { nombre: juego }, rojo, azul }))

// Las partidas terminadas, de la más nueva a la más antigua
// Las partidas terminadas, la más nueva primero. El back ya manda cada una con su juego
// y sus equipos (puntaje y participantes): una sola llamada para toda la vitrina.
export async function traerHistorial() {
    if (esDemo) {
        return historialDemo.map(({ id, juego, rojo, azul }, i) => ({
            id,
            juego,
            jornada: { id, nombre: 'Viernes de juegos' },
            equipos: demo.equipos.map((e, n) => ({ ...e, puntaje: { valor: n ? azul : rojo } })),
            ganadorId: rojo === azul ? null : rojo > azul ? 1 : 2,
            fecha: Date.now() - i * 7 * 24 * 3600 * 1000,
        }))
    }
    const resultados = await pedir('/historial')
    return resultados.map(({ jornada: { juego, equipos, ...jornada }, ...r }) => ({
        id: r.id,
        juego: juego ?? null,
        jornada,
        equipos,
        ganadorId: r.equipo_ganador_id,
        fecha: r.created_at,
    }))
}

export async function marcadorDe(jornadaId) {
    if (esDemo) {
        const viva = vivaDemo(jornadaId)
        if (viva) return viva.equipos
        if (jornadaId === demo.jornada.id) return structuredClone(demo.equipos)
        const { rojo, azul } = historialDemo.find((p) => p.id === jornadaId)
        return demo.equipos.map((e, i) => ({ ...e, puntaje: { valor: i ? azul : rojo } }))
    }
    const equipos = await pedir(`/jornadas/${jornadaId}/marcador`)
    return equipos.sort((a, b) => a.id - b.id)
}

// Busca la jornada por su código y guarda a la persona con su oso
export async function unirse(codigo, nombre, personaje) {
    if (esDemo) {
        const participante = { id: Date.now(), nombre, personaje }
        unidosDemo.push(participante)
        return { participante, jornada: { id: 0, nombre: demo.jornada.nombre } }
    }

    const jornadas = await pedir('/jornadas')
    const jornada = jornadas.find((j) => j.codigo_acceso.toUpperCase() === codigo)
    if (!jornada) throw new Error('Ese código no existe')
    if (jornada.estado === 'finalizada') throw new Error('Esa jornada ya terminó')
    try {
        const participante = await pedir(`/jornadas/${encodeURIComponent(jornada.codigo_acceso)}/unirse`, {
            method: 'POST',
            body: JSON.stringify({ nombre, personaje }),
        })
        return { participante, jornada: { id: jornada.id, nombre: jornada.nombre } }
    } catch (e) {
        // Si la base de datos no acepta nombres repetidos, lo dice con palabras simples
        if (e.message.includes('UNIQUE')) throw new Error('Ese nombre ya está usado. Prueba con otro.')
        throw e
    }
}

const unidosDemo = []
export async function participantesDe(jornadaId) {
    if (esDemo) return [...demo.equipos.flatMap((e) => e.participantes), ...unidosDemo]
    return pedir(`/jornadas/${jornadaId}/participantes`)
}

const votacionDemo = {
    jornada: { id: 0, nombre: demo.jornada.nombre, estado: 'creada', juego_id: null, codigo_acceso: 'DEMO', metodo_seleccion: null, votacion_abierta: true },
    juegos: [
        ['Billar'], ['Arcade'], ['Futbolín'], ['Jenga gigante'], ['Monopolio'],
        ['UNO', 'cartas'], ['Ping pong', 'pelota'], ['Dardos', 'punteria'], ['FIFA', 'videojuego'],
        ['Ludo', 'mesa'], ['Torre de vasos', 'destreza'], ['Póker', 'cartas'], ['Torneo', 'otro'],
    ].map(([nombre, tipo], i) => ({ id: i + 1, nombre, tipo, disponible: true })),
    votos: { 1: 1, 3: 2, 5: 2 },
}
const alguno = (lista) => lista[Math.floor(Math.random() * lista.length)]

// La jornada a la que te uniste y, si no hay, la última que no empezó
export async function buscarJornada(unida) {
    if (esDemo) return 0
    if (unida) return unida
    const jornadas = await pedir('/jornadas')
    const elegida = jornadas.findLast((j) => j.estado === 'creada') ?? jornadas.at(-1)
    if (!elegida) throw new Error('Todavía no hay jornadas')
    return elegida.id
}

export async function traerVotacion(id) {
    if (esDemo) return structuredClone({ ...votacionDemo, personas: demo.equipos.flatMap((e) => e.participantes) })
    const [jornada, todos, votos, personas] = await Promise.all([
        pedir(`/jornadas/${id}`),
        pedir('/juegos'),
        pedir(`/jornadas/${id}/votacion`),
        pedir(`/jornadas/${id}/participantes`),
    ])
    const juegos = ordenar(todos.filter((j) => Number(j.disponible) || j.id === jornada.juego_id))
    return { jornada, juegos, votos, personas }
}

export async function votar(jornadaId, participanteId, juegoId) {
    if (esDemo) {
        votacionDemo.votos[juegoId] = (votacionDemo.votos[juegoId] ?? 0) + 1
        return
    }
    await pedir(`/jornadas/${jornadaId}/votos`, {
        method: 'POST',
        body: JSON.stringify({ participante_id: participanteId, juego_id: juegoId }),
    })
}

export async function sortear(id) {
    if (esDemo) {
        const juego = alguno(votacionDemo.juegos)
        votacionDemo.jornada.juego_id = juego.id
        return juego
    }
    return pedir(`/jornadas/${id}/sorteo`, { method: 'POST' })
}

// Cuenta los votos: elige el juego más votado y cierra la votación
export async function cerrarVotacion(id) {
    if (esDemo) {
        const { votos, jornada } = votacionDemo
        const mayor = Math.max(...Object.values(votos))
        jornada.juego_id = Number(alguno(Object.keys(votos).filter((k) => votos[k] === mayor)))
        jornada.votacion_abierta = false
        return structuredClone(jornada)
    }
    return pedir(`/jornadas/${id}/votacion`, { method: 'POST' })
}

// Cómo se elige el juego: 'votacion' o 'sorteo'. Mientras quien organiza no lo diga (null), sirven las dos.
export async function cambiarMetodo(id, metodo) {
    if (esDemo) {
        votacionDemo.jornada.metodo_seleccion = metodo
        return
    }
    await pedir(`/jornadas/${id}/metodo-seleccion`, { method: 'PATCH', body: JSON.stringify({ metodo_seleccion: metodo }) })
}

// Abre o cierra la votación. Al abrirla otra vez, los votos que ya había se quedan.
export async function abrirVotacion(id, abierta) {
    if (esDemo) {
        votacionDemo.jornada.votacion_abierta = abierta
        return
    }
    await pedir(`/jornadas/${id}/votacion-abierta`, { method: 'PATCH', body: JSON.stringify({ votacion_abierta: abierta }) })
}

// Catálogo de juegos
const catalogoDemo = votacionDemo.juegos.map((j) => ({ ...j, tipo: j.tipo ?? 'otro' }))

export async function traerJuegos() {
    if (esDemo) return structuredClone(catalogoDemo)
    return pedir('/juegos')
}

// Vuelve a pedir la cuenta al back: si alguien la hizo admin después de entrar, se nota sin salir y entrar
export async function refrescarCuenta() {
    const cuenta = leerCuenta()
    if (esDemo || !cuenta?.token) return usuarioActual()
    const user = await pedir('/user/whoami')
    guardarCuenta({ ...cuenta, user })
    return user
}

export async function crearJuego(datos) {
    if (esDemo) {
        if (catalogoDemo.some((j) => j.nombre.toLowerCase() === datos.nombre.toLowerCase())) throw new Error('Ya hay un juego con ese nombre.')
        catalogoDemo.push({ id: catalogoDemo.length + 1, disponible: true, ...datos })
        return
    }
    // La API ya manda el error en español en "message"
    await pedir('/juegos', { method: 'POST', body: JSON.stringify(datos) })
}

export async function cambiarDisponible(id) {
    if (esDemo) {
        const juego = catalogoDemo.find((j) => j.id === id)
        juego.disponible = !juego.disponible
        return
    }
    await pedir(`/juegos/${id}/disponible`, { method: 'PATCH' })
}

export async function editarJuego(id, datos) {
    if (esDemo) {
        if (catalogoDemo.some((j) => j.id !== id && j.nombre.toLowerCase() === datos.nombre.toLowerCase())) throw new Error('Ya hay un juego con ese nombre.')
        Object.assign(catalogoDemo.find((j) => j.id === id), datos)
        return
    }
    await pedir(`/juegos/${id}`, { method: 'PUT', body: JSON.stringify(datos) })
}

// El back no deja borrar un juego que ya se eligió en una jornada: avisa que se oculte
export async function eliminarJuego(id) {
    if (esDemo) {
        catalogoDemo.splice(catalogoDemo.findIndex((j) => j.id === id), 1)
        return
    }
    await pedir(`/juegos/${id}`, { method: 'DELETE' })
}

// Sala de espera
const salaDemo = {
    jornada: { id: 0, nombre: 'Jornada demo', estado: 'creada', juego_id: 3, codigo_acceso: 'DEMO42', bolas_sobrantes: 'excluir', modo_billar: demo.jornada.modo_billar, puntos_para_ganar: null },
    juego: { id: 3, ...demo.juego },
    personas: [],
    equipos: [],
}

// Todas las partidas que se están jugando, de la más nueva a la más antigua
export async function partidasEnCurso() {
    if (esDemo) return [demo, ...vivasDemo].map((p) => p.jornada).filter((j) => j.estado === 'en_juego')
    const jornadas = await pedir('/jornadas')
    return jornadas.filter((j) => j.estado === 'en_juego').reverse()
}

// Lo mismo, pero con su juego
export async function traerEnCurso() {
    if (esDemo) return [demo, ...vivasDemo].filter((p) => p.jornada.estado === 'en_juego').map(({ jornada, juego }) => ({ id: jornada.id, jornada, juego }))
    const [jornadas, juegos] = await Promise.all([partidasEnCurso(), pedir('/juegos')])
    return jornadas.map((jornada) => ({ id: jornada.id, jornada, juego: juegos.find((j) => j.id === jornada.juego_id) ?? null }))
}

export async function jornadasAbiertas() {
    if (esDemo) return []
    const jornadas = await pedir('/jornadas')
    return jornadas.filter((j) => j.estado === 'creada').reverse().slice(0, 4)
}

// Quien crea la partida entra como organizador con su nombre (apodo) y su oso (personaje)
// "metodo" es cómo sale el juego: 'sorteo' (al azar) o 'votacion' (por votos)
export async function crearJornada(nombre, apodo, personaje, metodo) {
    if (esDemo) {
        // Como la página ya no se recarga, la demo se limpia al crear otra partida
        Object.assign(salaDemo, { personas: [], equipos: [] })
        salaDemo.jornada.estado = 'creada'
        salaDemo.jornada.metodo_seleccion = metodo
        Object.assign(votacionDemo.jornada, { juego_id: null, metodo_seleccion: metodo, votacion_abierta: true })
        return { id: 0 }
    }
    return pedir('/jornadas', { method: 'POST', body: JSON.stringify({ nombre, apodo, personaje, metodo_seleccion: metodo }) })
}

export async function traerSala(id) {
    if (esDemo) {
        // En la demo llega una persona cada 2 segundos
        const [a, b] = demo.equipos.map((e) => e.participantes)
        const todos = [a[0], b[0], a[1], b[1]]
        if (salaDemo.personas.length < todos.length) salaDemo.personas.push(todos[salaDemo.personas.length])
        return structuredClone(salaDemo)
    }
    const [jornada, personas, equipos] = await Promise.all([
        pedir(`/jornadas/${id}`),
        pedir(`/jornadas/${id}/participantes`),
        pedir(`/jornadas/${id}/marcador`),
    ])
    const juego = jornada.juego_id ? await pedir(`/juegos/${jornada.juego_id}`) : null
    equipos.sort((a, b) => a.id - b.id)
    return { jornada, juego, personas, equipos }
}

// Crea los dos equipos si faltan y reparte a todos al azar
export async function repartirEquipos(id, equipos) {
    if (esDemo) {
        const mezcla = [...salaDemo.personas].sort(() => Math.random() - 0.5)
        salaDemo.equipos = ['Equipo Rojo', 'Equipo Azul'].map((nombre, i) => ({ id: i + 1, nombre, participantes: mezcla.filter((_, n) => n % 2 === i) }))
        return structuredClone(salaDemo.equipos)
    }
    let faltan = 2 - equipos.length
    for (const nombre of ['Equipo Rojo', 'Equipo Azul']) {
        if (faltan < 1 || equipos.some((e) => e.nombre === nombre)) continue
        await pedir(`/jornadas/${id}/equipos`, { method: 'POST', body: JSON.stringify({ nombre }) })
        faltan--
    }
    const repartidos = await pedir(`/jornadas/${id}/repartir`, { method: 'POST' })
    return repartidos.sort((a, b) => a.id - b.id)
}

// Armar los equipos a mano (quien organiza). Primero se crea el equipo vacío...
export async function crearEquipo(jornadaId, nombre) {
    if (esDemo) {
        if (salaDemo.equipos.some((e) => e.nombre === nombre)) throw new Error('Ese equipo ya existe en la partida')
        salaDemo.equipos.push({ id: Math.max(0, ...salaDemo.equipos.map((e) => e.id)) + 1, nombre, participantes: [] })
        return
    }
    await pedir(`/jornadas/${jornadaId}/equipos`, { method: 'POST', body: JSON.stringify({ nombre }) })
}

// ...y después se pone a cada persona que no tiene equipo
export async function ponerEnEquipo(equipoId, persona) {
    if (esDemo) {
        salaDemo.equipos.find((e) => e.id === equipoId).participantes.push(persona)
        return
    }
    await pedir(`/equipos/${equipoId}/participantes`, { method: 'POST', body: JSON.stringify({ participante_id: persona.id }) })
}

// Saca a una persona de su equipo: sigue en la jornada, pero sin equipo
export async function quitarDeEquipo(equipoId, persona) {
    if (esDemo) {
        const equipo = salaDemo.equipos.find((e) => e.id === equipoId)
        equipo.participantes = equipo.participantes.filter((p) => p.id !== persona.id)
        return
    }
    await pedir(`/equipos/${equipoId}/participantes/${persona.id}`, { method: 'DELETE' })
}

// Borra un equipo. El back solo deja si está vacío.
export async function borrarEquipo(equipoId) {
    if (esDemo) {
        salaDemo.equipos = salaDemo.equipos.filter((e) => e.id !== equipoId)
        return
    }
    await pedir(`/equipos/${equipoId}`, { method: 'DELETE' })
}

export async function iniciarJornada(id) {
    if (esDemo) {
        salaDemo.jornada.estado = 'en_juego'
        demo.jornada.estado = 'en_juego'
        demo.equipos.forEach((e) => { e.puntaje.valor = 0 })
        return
    }
    await pedir(`/jornadas/${id}/iniciar`, { method: 'POST' })
}

import { esDemo } from '../api/api.js'

// Las direcciones de cada pantalla. La lista de rutas está en rutas.jsx
const demo = esDemo ? '?demo' : ''
export const inicio = `/${demo}`
export const nuevaPartida = `/sala${demo}`
export const verSala = (id) => `/sala/${id}${demo}`
export const elegirJuego = (id) => `/elegir/${id}${demo}`
export const verPartida = (id) => `/partida/${id}${demo}`
export const verPartidas = `/partidas${demo}`
export const unirme = (codigo) => `/unirse${codigo ? `/${encodeURIComponent(codigo)}` : ''}${demo}`
export const verHistorial = `/historial${demo}`
export const verJuegos = `/juegos${demo}`
export const entrar = `/entrar${demo}`

// Los enlaces de antes eran "/?unirse&codigo=ABC123". Los que ya se compartieron siguen sirviendo.
export function direccionNueva(parametros) {
    const id = parametros.get('jornada')
    if (parametros.has('entrar')) return entrar
    if (parametros.has('juegos')) return verJuegos
    if (parametros.has('sala')) return id ? verSala(id) : nuevaPartida
    if (parametros.has('historial')) return verHistorial
    if (parametros.has('elegir')) return id ? elegirJuego(id) : `/elegir${demo}`
    if (parametros.has('unirse')) return unirme(parametros.get('codigo'))
    if (id) return verPartida(id)
    if (esDemo && ['juego', 'final', 'otros'].some((clave) => parametros.has(clave))) return `/partida/0?${parametros}`
    return null
}

import { esDemo } from './api.js'

const demo = esDemo ? '&demo' : ''
export const nuevaPartida = `/?sala${demo}`
export const verHistorial = `/?historial${demo}`

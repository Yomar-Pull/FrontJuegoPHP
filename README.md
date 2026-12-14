# Front de Juegos

Pantalla VS en pixel art, conectada a la API de JuegosPHP.

Usa React con Vite para las pantallas y [Phaser 4](https://phaser.io) para lo que se ve como juego. Por ahora la pelea está en Phaser; las otras pantallas todavía se dibujan con canvas propio.

```bash
npm install
npm run dev
```

La API debe estar encendida en el puerto 8100. En la carpeta de JuegosPHP: `php artisan serve --port=8100`.

- `http://localhost:5180` abre la pantalla de inicio.
- `http://localhost:5180/?jornada=2` abre una jornada específica.
- `http://localhost:5180/?demo` usa datos de mentira, sin API.
- `http://localhost:5180/?sala` crea una jornada y abre la sala de espera. Con `&jornada=2` abre la sala de esa jornada.
- `http://localhost:5180/?unirse` abre la pantalla para elegir oso. Con `&codigo=ABC123` el código ya viene escrito.
- `http://localhost:5180/?historial` muestra las partidas terminadas.
- `http://localhost:5180/?juegos` muestra el catálogo: crear juegos con su tipo y ocultarlos o mostrarlos.
- `http://localhost:5180/?entrar` sirve para entrar, crear una cuenta o cerrar sesión.
- `http://localhost:5180/?elegir` abre la votación y el sorteo del juego. Con `&jornada=2` abre una jornada específica.

## Carpetas

```
src/
  pantallas/     una por cada pantalla (React)
  componentes/   piezas que usan las pantallas (React)
  juego/         todo lo de Phaser
    Lienzo.jsx     el puente: pasa los datos de React a Phaser
    crearJuego.js  la configuración del juego
    escenas/       Pelea.js es la pantalla VS
    objetos/       Oso.js y Marcador.js
    dibujos/       el pixel art de los osos, el estadio, la ciudad...
  api/           llamadas a Laravel, sesión y tipos de juegos
  rutas/         las direcciones de cada pantalla
```

Los osos se dibujan en `src/juego/dibujos/oso.js`. La letra es Press Start 2P (licencia OFL).

Otras pruebas: `?demo&juego=billar` cambia el fondo y `?demo&final` muestra la celebración.

## Carteles de los juegos

Billar, Arcade y Futbolín van siempre primero y tienen su propio dibujo. Jenga y Monopolio también tienen dibujo propio.
Los juegos nuevos usan una escena según su campo `tipo`: `mesa`, `cartas`, `pelota`, `punteria`, `videojuego`, `destreza` u `otro`.

En el catálogo, Billar, Arcade y Futbolín no tienen botón para ocultarse.

## Cuentas

Para crear una jornada hay que entrar con una cuenta. Quien la crea la organiza: reparte equipos, elige el juego, inicia y termina. Para unirse, votar y anotar puntos no hace falta cuenta.
El token de Sanctum se guarda en el navegador (`src/api/cuenta.js`) y `src/api/api.js` lo manda en cada llamada.

## Pendiente en el backend (JuegosPHP)

- Crear el juego Arcade.
- Que solo un admin pueda cambiar el catálogo de juegos.
- Votar, sortear y armar equipos solo antes de empezar; puntos solo mientras se juega.
- Registro de cambios de puntos.

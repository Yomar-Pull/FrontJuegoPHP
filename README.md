# Front de Juegos

Pantalla VS en pixel art, conectada a la API de JuegosPHP.

```bash
npm install
npm run dev
```

La API debe estar encendida en el puerto 8100.

- `http://localhost:5180` abre la jornada que está en juego.
- `http://localhost:5180/?jornada=2` abre una jornada específica.
- `http://localhost:5180/?demo` usa datos de mentira, sin API.
- `http://localhost:5180/?sala` crea una jornada y abre la sala de espera. Con `&jornada=2` abre la sala de esa jornada.
- `http://localhost:5180/?unirse` abre la pantalla para elegir oso. Con `&codigo=ABC123` el código ya viene escrito.
- `http://localhost:5180/?historial` muestra las partidas terminadas.
- `http://localhost:5180/?elegir` abre la votación y el sorteo del juego. Con `&jornada=2` abre una jornada específica.

Los osos se dibujan en `src/oso.js`. La letra es Press Start 2P (licencia OFL).

Otras pruebas: `?demo&juego=billar` cambia el fondo y `?demo&final` muestra la celebración.

## Carteles de los juegos

Billar, Arcade y Futbolín van siempre primero y tienen su propio dibujo. Jenga y Monopolio también tienen dibujo propio.
Los juegos nuevos usan una escena según su campo `tipo`: `mesa`, `cartas`, `pelota`, `punteria`, `videojuego`, `destreza` u `otro`.

## Pendiente en el backend (JuegosPHP)

- Agregar el campo `tipo` a la tabla `juegos` (por defecto `otro`).
- Aceptar `tipo` al crear un juego, solo con los valores de arriba.
- Asegurar que Billar, Arcade y Futbolín siempre existan y no se puedan ocultar.

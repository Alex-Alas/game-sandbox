# La nube de DRAWN APART

Un Worker de Cloudflare con una base D1. Guarda un progreso por cuenta de itch.io que haya comprado el juego. **No está desplegado.** El juego funciona igual sin esto.

- `GET /v1/guardado` → `{ datos, rev, cuando }` (`rev` 0 si no hay nada).
- `PUT /v1/guardado` con `{ datos, rev }` → la revisión nueva. Si otro equipo guardó antes, 409 con lo que hay: se une con `src/union.ts` y se reintenta.
- `DELETE /v1/guardado` borra la copia.

Para ponerla en marcha hacen falta la página del juego en itch.io y su número:

1. `npx wrangler login`
2. `npx wrangler d1 create drawn-apart` y copiar el identificador en `wrangler.jsonc`
3. Completar `JUEGO` (y `DUENOS`, con tu número de usuario de itch.io) en `wrangler.jsonc`
4. `npx wrangler d1 execute drawn-apart --remote --file guardado.sql`
5. `npx wrangler deploy`

# API REST de Truequesweb

Todas las rutas viven bajo `/api` y responden JSON. Los errores tienen la forma `{ "error": "mensaje" }`.

**Autenticación.** Las rutas marcadas con 🔒 piden el header `Authorization: Bearer <token>`.

- El token se obtiene con `POST /api/auth/register` o `POST /api/auth/login`.
- Es un JWT firmado con `JWT_SECRET` y dura 7 días.
- Sin token, o con un token inválido, la respuesta es `401`.

El código de cada ruta está en `backend/src/app/api/<ruta>/route.ts`.

## Cuenta

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/auth/register` | Crea la cuenta. Cuerpo: `{ name, email, password, cityId? }`. La contraseña debe tener 8 caracteres o más. Devuelve `{ token, user }`. |
| POST | `/auth/login` | Cuerpo: `{ email, password }`. Devuelve `{ token, user }`. |
| GET 🔒 | `/auth/me` | Usuario actual con su ciudad y su saldo de puntos. |
| POST | `/auth/forgot-password` | Cuerpo: `{ email }`. Envía un enlace de un solo uso. La respuesta es la misma aunque el correo no exista. |
| POST | `/auth/reset-password` | Cuerpo: `{ token, password }`. Cambia la contraseña con el token del correo. |

## Datos de referencia

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/categories` | Categorías. |
| GET | `/cities` | Ciudades conocidas, con coordenadas para el filtro por distancia. |

## Publicaciones

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/listings` | Publicaciones activas, paginadas: `{ items, total, page, pageSize }`. Parámetros: `page`, `pageSize` (1 a 50, por defecto 12), `q`, `category` (slug), `type` (`item` o `service`), `cityId` + `radiusKm`. |
| GET | `/listings/:id` | Detalle de una publicación. |
| POST 🔒 | `/listings` | Crea una publicación. Ver los campos obligatorios abajo. |
| PUT 🔒 | `/listings/:id` | Edita una publicación propia. Todos los campos son opcionales. `status` acepta `ACTIVE` o `INACTIVE`. |
| DELETE 🔒 | `/listings/:id` | Borra una publicación propia. |
| GET 🔒 | `/me/listings` | Mis publicaciones en cualquier estado: `{ items, counts }`. |
| POST 🔒 | `/uploads` | Sube una foto (`multipart/form-data`, campo `file`). Devuelve `{ url }`. |

**Campos de `POST /listings`**

- Obligatorios:
  - `title`, `wantedExchange` y `categoryId`.
  - `country`: uno de los 21 países de habla hispana.
  - `cityName`: entre 2 y 80 caracteres.
  - `imageUrls`: exactamente una URL devuelta por `/uploads`.
  - `condition`, solo para objetos: `NEW`, `LIKE_NEW`, `GOOD`, `FAIR` o `POOR`.
  - `durationMinutes`, solo para servicios.
- Opcionales:
  - `description`.
  - `listingType`: `ITEM` (por defecto) o `SERVICE`.
  - `allowDirectTrade` y `allowPoints`.
  - `pointsValue`: obligatorio si `allowPoints` es `true`.

## Propuestas y puntos

| Método | Ruta | Descripción |
|---|---|---|
| POST 🔒 | `/listings/:id/offers` | Propone un trueque. Cuerpo: `{ message, kind?, counterListingId? }`. |
| GET 🔒 | `/offers` | Mis propuestas: `{ sent, received }`. En las enviadas viene el dueño de la publicación. |
| POST 🔒 | `/offers/:id/accept` | El dueño acepta la propuesta. Ver el detalle abajo. Devuelve `matchId` y `bonusPoints`. |
| POST 🔒 | `/offers/:id/reject` | El dueño rechaza la propuesta. |
| GET 🔒 | `/points/ledger` | Historial de movimientos de puntos. |
| GET 🔒 | `/impact` | CO₂ estimado que se evitó con los trueques. |

**Tipos de propuesta (`kind`).** Hay dos:

- `DIRECT` (por defecto): un mensaje y, si se quiere, una publicación propia a cambio (`counterListingId`).
- `POINTS`: se paga el `pointsValue` de la publicación. Hace falta tener saldo suficiente.

**Qué pasa al aceptar una propuesta:**

- Las publicaciones involucradas quedan como `TRADED`.
- Si es un canje con puntos, los puntos pasan del comprador al dueño.
- Cada parte recibe +10 puntos.
- Las demás propuestas por esas publicaciones se rechazan.
- Se abre un chat en Matches.

## Descubrir, likes y matches

| Método | Ruta | Descripción |
|---|---|---|
| GET 🔒 | `/discover` | Hasta 20 publicaciones de otros usuarios del país del usuario, sin las que ya tienen like. Filtros opcionales: `category`, `cityId` + `radiusKm`. |
| GET 🔒 | `/likes` | Publicaciones a las que les di «me gusta», con `likedAt`. |
| POST 🔒 | `/likes` | Cuerpo: `{ listingId }`. Si el otro usuario ya le dio like a algo mío, se crea un match. Devuelve `{ liked, matched, newMatch, matchId, match }`. |
| DELETE 🔒 | `/likes/:listingId` | Quita el like. |
| GET 🔒 | `/matches` | Mis matches. |
| GET 🔒 | `/matches/:id` | Detalle de un match: artículos, fecha del trueque y puntos. |
| GET 🔒 | `/matches/:id/messages` | Mensajes del chat. |
| POST 🔒 | `/matches/:id/messages` | Cuerpo: `{ content }`. Avisa a la otra persona. |

## Mis deseos

| Método | Ruta | Descripción |
|---|---|---|
| GET 🔒 | `/wishlist` | Mis deseos. |
| POST 🔒 | `/wishlist` | Cuerpo: `{ title, description?, categoryId?, cityId? }`. Cuando alguien publica algo parecido, se avisa al usuario. |
| DELETE 🔒 | `/wishlist/:id` | Borra un deseo. |
| GET 🔒 | `/wishlist/suggestions?q=&cityId=` | Publicaciones activas del mismo país y ciudad que contienen las palabras de `q`. La ciudad es `cityId` o, si no se envía, la del usuario. |

## Notificaciones

| Método | Ruta | Descripción |
|---|---|---|
| GET 🔒 | `/notifications` | Todas las no leídas (hasta 200) más las últimas 30 leídas, de la más nueva a la más vieja. |
| POST 🔒 | `/notifications/:id/read` | Marca una notificación como leída. |
| POST 🔒 | `/notifications/read-all` | Marca todas como leídas. Con `{ link }`, solo las de ese enlace (por ejemplo, un chat). |

**Tipos:** `MATCH_FOUND`, `CHAT_MESSAGE`, `OFFER_RECEIVED`, `OFFER_ACCEPTED`, `OFFER_REJECTED` y `WISHLIST_MATCH`.

## Archivos

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/uploads/...` | Sirve las fotos subidas desde `UPLOADS_DIR`. Esta ruta no está bajo `/api`. |

Cualquier otra ruta que no sea `/api/*` ni un archivo estático devuelve el `index.html` del frontend, para que React Router la resuelva.

## Campos sin uso

El esquema todavía guarda `allowHybrid`, `moneyAmountCents`, `escrowStatus` y el tipo de propuesta `HYBRID`. Vienen del trueque híbrido (objeto más dinero), que se retiró.

Hoy la API no los acepta ni los usa. Se conservaron para no tocar los datos ya guardados.

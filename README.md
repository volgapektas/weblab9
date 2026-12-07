# Reading List Assignment 11

This is the multi-user version of my Reading List app. Users can register and log in with email and password, the Express backend checks requests using JWTs, each user can only manage their own books, and only an admin can edit or delete authors.

## Setup and Running

### 1. Start MongoDB

From the project root:

```bash
docker compose up -d
```

MongoDB runs on `127.0.0.1:27017` using the `readinglist` database.

### 2. Server Setup

```bash
cd server
npm install
cp .env.example .env
```

Edit `server/.env` and fill in the environment variables:

- `PORT=3000`
- `CLIENT_ORIGIN=http://localhost:5173`
- `MONGODB_URI=mongodb://127.0.0.1:27017/readinglist`
- `JWT_SECRET` (at least 32 characters; I generated a 64-char hex string with Node `crypto`)
- `JWT_EXPIRES_IN=1h`
- `SEED_PASSWORD` (password for seeded demo accounts)
- `ADMIN_EMAIL` and `ADMIN_PASSWORD` (for the admin seed script)

Seed the database with demo users, authors and books:

```bash
npm run seed
```

Create or update the administrator account separately:

```bash
npm run seed-admin
```

Start the API server (runs on `http://localhost:3000`):

```bash
npm run dev
```

### 3. Client Setup

In a new terminal:

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

`client/.env` sets `VITE_API_URL=http://localhost:3000`. Vite runs on `http://localhost:5173`.

---

## Project Organization

- `compose.yaml`: MongoDB 8 container configuration.
- `server/models/`: Mongoose schemas for `User.js`, `Author.js`, `Book.js`, and shared `toJSON.js`.
- `server/middleware/`: Custom middleware in `logger.js`, `validateId.js`, and `auth.js` (`requireAuth`, `requireRole`).
- `server/errors.js`: Database error mapping, 404 fallback, and JSON error handler.
- `server/server.js`: Main Express 5 server, middleware setup, and all routes.
- `server/seed.js` & `server/seed-admin.js`: Database seeding and admin creation scripts.
- `client/src/api/`: Fetch wrapper (`request.js`) and endpoint helpers (`auth.js`, `books.js`, `authors.js`).
- `client/src/AuthContext.jsx` & `ProtectedRoute.jsx`: Session state in `localStorage` and route guard.
- `client/src/pages/`: `LoginPage.jsx` and `BooksPage.jsx`.
- `client/src/components/`: `AuthorPanel.jsx`, `BookForm.jsx`, `BookList.jsx`, `FilterBar.jsx`, `StatsPanel.jsx`.

---

## Middleware Order

1. `requestLogger`: Runs first so every request (including 401, 404, and preflight) gets logged with method, URL, status code, and duration when the response finishes, without logging bodies or `Authorization` headers.
2. `cors(...)`: Registered before `requireAuth` so browser `OPTIONS` preflight requests receive CORS headers and succeed without a token.
3. `express.json()`: Parses JSON request bodies before route handlers read `req.body`.
4. Public auth routes (`POST /api/auth/register`, `POST /api/auth/login`): Registered before `requireAuth` so unauthenticated users can sign up and log in.
5. `app.use("/api/me", requireAuth)`, `/api/authors`, `/api/books`, `/api/stats`: Applied to path prefixes so all existing and future routes under these paths require a valid JWT automatically.
6. `requireRole("admin")`: Registered per route on `PATCH` and `DELETE /api/authors/:id` right after `requireAuth` so `req.user` already exists before checking the role.
7. `validateId`: Runs on routes with `:id` to reject invalid MongoDB ObjectIds with `400` before hitting the database.
8. `app.use("/api", notFoundHandler)`: Catches any unknown `/api/...` path after all valid routes and returns JSON `404`.
9. `app.use(errorHandler)`: Registered last with four parameters to handle malformed JSON bodies (`400`) and unexpected server or DB errors (`500`) as JSON.

---

## Testing Evidence

### 1. Registration — `201` (no passwordHash returned)

```bash
curl --include -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"elif@example.com","password":"ElifPass1234"}'
```

```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 152
ETag: W/"98-sqZckji4yKcQqRUQFSLWKPtbpCM"
Date: Mon, 07 Dec 2026 18:00:17 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"elif@example.com","role":"user","createdAt":"2026-12-07T18:00:17.435Z","updatedAt":"2026-12-07T18:00:17.435Z","id":"6b16f431b337582ba05f3404"}
```

### 2. Registration with extra `"role": "admin"` — `201` (still creates `"user"`)

```bash
curl --include -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"mert@example.com","password":"MertPass1234","role":"admin"}'
```

```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 152
ETag: W/"98-VO5xYKbUvI+7HsTq4dAJR3dSmtc"
Date: Mon, 07 Dec 2026 18:00:17 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"mert@example.com","role":"user","createdAt":"2026-12-07T18:00:17.691Z","updatedAt":"2026-12-07T18:00:17.691Z","id":"6b16f431b337582ba05f3405"}
```

### 3. Duplicate email — `409` (from MongoDB unique index)

```bash
curl --include -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"elif@example.com","password":"ElifPass1234"}'
```

```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 53
ETag: W/"35-NOQPYJ3cv7c3StACFp1g1xDrMhw"
Date: Mon, 07 Dec 2026 18:00:17 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"An account with this email already exists"}
```

### 4. Too-short password — `400`

```bash
curl --include -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"can@example.com","password":"short"}'
```

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 55
ETag: W/"37-me1Tk1DgPZKZy9VVTdOp3OSocwM"
Date: Mon, 07 Dec 2026 18:00:17 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Password must be at least 8 characters long"}
```

### 5. Login success — `200`

```bash
curl --include -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"zeynep@example.com","password":"<SEED_PASSWORD>"}'
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 365
ETag: W/"16d-IwIvlWVWvnJel/eBJEfMiCMNLRo"
Date: Mon, 07 Dec 2026 18:00:18 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YjE2ZjQzMDA2NTRhZjM4MTk3Y2QxMzYiLCJyb2xlIjoidXNlciIsImlhdCI6MTc5NjY2NjQxOCwiZXhwIjoxNzk2NjcwMDE4fQ.DRSsHUmZ-_KlGybkib7GzY1tcoyXQBbt5m3fYLQAGUM","user":{"email":"zeynep@example.com","role":"user","createdAt":"2026-12-07T18:00:16.048Z","updatedAt":"2026-12-07T18:00:16.048Z","id":"6b16f4300654af38197cd136"}}
```

### 6. Login wrong password — `401`

```bash
curl --include -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"zeynep@example.com","password":"WrongPassword99"}'
```

```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 37
ETag: W/"25-3YG4LRpklFolV4uVOnUIRm2hZA0"
Date: Mon, 07 Dec 2026 18:00:18 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid email or password"}
```

### 7. Login unknown email — `401` (same status, message, and header as wrong password)

```bash
curl --include -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"nobody@example.com","password":"WrongPassword99"}'
```

```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 37
ETag: W/"25-3YG4LRpklFolV4uVOnUIRm2hZA0"
Date: Mon, 07 Dec 2026 18:00:18 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid email or password"}
```

### 8. `GET /api/me` with valid token — `200`

```bash
curl --include http://localhost:3000/api/me \
  -H "Authorization: Bearer <ZEYNEP_TOKEN>"
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 154
ETag: W/"9a-il/KlJ2BrSOH2myJfew1mu8NcOs"
Date: Mon, 07 Dec 2026 18:00:18 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"zeynep@example.com","role":"user","createdAt":"2026-12-07T18:00:16.048Z","updatedAt":"2026-12-07T18:00:16.048Z","id":"6b16f4300654af38197cd136"}
```

### 9. `GET /api/me` without token — `401`

```bash
curl --include http://localhost:3000/api/me
```

```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Mon, 07 Dec 2026 18:00:18 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
```

### 10. Tampered token — `401`

I produced this token by taking Zeynep's valid JWT, base64url-decoding the payload (middle part), changing `"role": "user"` to `"role": "admin"`, re-encoding the payload, and keeping the original header and signature.

```bash
curl --include http://localhost:3000/api/me \
  -H "Authorization: Bearer <TAMPERED_TOKEN>"
```

```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Mon, 07 Dec 2026 18:00:18 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
```

### 11. Expired token — `401`

I produced this token by signing a valid JWT for Zeynep with `expiresIn: "1s"`, waiting 1.5 seconds so it expired, and then sending it to `GET /api/me`.

```bash
curl --include http://localhost:3000/api/me \
  -H "Authorization: Bearer <EXPIRED_TOKEN>"
```

```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Mon, 07 Dec 2026 18:00:20 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
```

### 12. Accessing another user's book — `404`

Zeynep requested Kerem's book (`6b16f4300654af38197cd147`). The API returned `404` so a client cannot tell whether the book does not exist or belongs to someone else.

```bash
curl --include http://localhost:3000/api/books/6b16f4300654af38197cd147 \
  -H "Authorization: Bearer <ZEYNEP_TOKEN>"
```

```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Mon, 07 Dec 2026 18:00:20 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

### 13. Creating a book with `owner` in the body — `201` (body `owner` ignored)

Zeynep sent Kerem's user id (`6b16f4300654af38197cd137`) as `owner` in the request body, but the server ignored it and saved Zeynep's own id (`6b16f4300654af38197cd136`).

```bash
curl --include -X POST http://localhost:3000/api/books \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ZEYNEP_TOKEN>" \
  -d '{"title":"Kuyucaklı Yusuf","author":"6b16f4300654af38197cd139","owner":"6b16f4300654af38197cd137","year":1937,"genre":"fiction","read":false,"tags":["classic"]}'
```

```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Location: /api/books/6b16f434b337582ba05f3407
Content-Type: application/json; charset=utf-8
Content-Length: 316
ETag: W/"13c-9EDY/S+s2bnzHkhYdOB63pBmby4"
Date: Mon, 07 Dec 2026 18:00:20 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Kuyucaklı Yusuf","author":{"name":"Sabahattin Ali","id":"6b16f4300654af38197cd139"},"owner":"6b16f4300654af38197cd136","year":1937,"genre":"fiction","read":false,"rating":null,"tags":["classic"],"createdAt":"2026-12-07T18:00:20.600Z","updatedAt":"2026-12-07T18:00:20.600Z","id":"6b16f434b337582ba05f3407"}
```

### 14. Normal user deleting an author — `403`

```bash
curl --include -X DELETE http://localhost:3000/api/authors/6b16f4300654af38197cd13f \
  -H "Authorization: Bearer <ZEYNEP_TOKEN>"
```

```http
HTTP/1.1 403 Forbidden
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 61
ETag: W/"3d-dDbf/B1Eo7LPZXyXNfiJvG4gFOA"
Date: Mon, 07 Dec 2026 18:00:20 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"You do not have permission to perform this action"}
```

### 15. Administrator deleting an author — `204`

Admin deleted Orhan Pamuk (who had no books in the database), so the request succeeded with `204 No Content`.

```bash
curl --include -X DELETE http://localhost:3000/api/authors/6b16f4300654af38197cd13f \
  -H "Authorization: Bearer <ADMIN_TOKEN>"
```

```http
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Date: Mon, 07 Dec 2026 18:00:20 GMT
Connection: keep-alive
Keep-Alive: timeout=5
```

### 16. `GET /api/stats` for User 1 (`zeynep@example.com`) — `200`

```bash
curl --include http://localhost:3000/api/stats \
  -H "Authorization: Bearer <ZEYNEP_TOKEN>"
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 111
ETag: W/"6f-aS90mfv3FVmHz3lBkg37hBk3ghA"
Date: Mon, 07 Dec 2026 18:00:20 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":8,"read":4,"unread":4,"averageRating":4.5,"byGenre":{"fantasy":1,"fiction":5,"history":1,"science":1}}
```

### 17. `GET /api/stats` for User 2 (`kerem@example.com`) — `200`

```bash
curl --include http://localhost:3000/api/stats \
  -H "Authorization: Bearer <KEREM_TOKEN>"
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 113
ETag: W/"71-4g6yaZaP28f53UuJvzpOmgcDVRM"
Date: Mon, 07 Dec 2026 18:00:20 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":5,"read":2,"unread":3,"averageRating":4,"byGenre":{"non-fiction":1,"fiction":2,"fantasy":1,"science":1}}
```

---

### `mongosh` Evidence

#### `db.users.findOne()`

```js
{
  _id: ObjectId('6b16f4300654af38197cd136'),
  email: 'zeynep@example.com',
  passwordHash: '$2b$12$1ZN3DPI2xFwRXbQ/7i9pee5LrSV9LO5c4/BA2GvL4B9X6RmtK0r8.',
  role: 'user',
  __v: 0,
  createdAt: ISODate('2026-12-07T18:00:16.048Z'),
  updatedAt: ISODate('2026-12-07T18:00:16.048Z')
}
```

**Explanation:** The database stores `_id`, normalized lowercase `email`, the bcrypt `passwordHash` (starting with `$2b$12$`), `role`, and timestamps (`createdAt`, `updatedAt`). A plain-text `password` field is never stored anywhere in the database, and `passwordHash` is excluded from API responses.

#### `db.books.findOne()`

```js
{
  _id: ObjectId('6b16f4300654af38197cd140'),
  title: 'Kürk Mantolu Madonna',
  author: ObjectId('6b16f4300654af38197cd139'),
  owner: ObjectId('6b16f4300654af38197cd136'),
  year: 1943,
  genre: 'fiction',
  read: true,
  rating: 5,
  tags: [ 'classic', 'novel', 'turkish' ],
  __v: 0,
  createdAt: ISODate('2026-12-07T18:00:16.056Z'),
  updatedAt: ISODate('2026-12-07T18:00:16.056Z')
}
```

**Explanation:** Both `author` and `owner` are stored as MongoDB `ObjectId` references pointing to documents in the `authors` and `users` collections. When the API returns books, `author` is populated with the author's name, while `owner` stays as the user's id.

---

### Browser Preflight (`OPTIONS`) Evidence

When the React client on `http://localhost:5173` calls `GET http://localhost:3000/api/books` with an `Authorization: Bearer ...` header, the browser first sends a CORS preflight `OPTIONS` request because `Authorization` is not a CORS-safelisted header. In the browser's Network tab, the `OPTIONS /api/books` request sends `Origin: http://localhost:5173`, `Access-Control-Request-Method: GET`, and `Access-Control-Request-Headers: authorization`. Because `cors()` is registered before `requireAuth`, the server replies with `204 No Content` and the allowing headers shown below, and then the browser sends the actual `GET /api/books` request:

```http
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Allow-Methods: GET,HEAD,PUT,PATCH,POST,DELETE
Access-Control-Allow-Headers: Content-Type,Authorization
Access-Control-Expose-Headers: X-Total-Count
Content-Length: 0
Date: Mon, 07 Dec 2026 18:00:20 GMT
Connection: keep-alive
Keep-Alive: timeout=5
```

---

## Reasoning Questions

### 1. Order
When I moved `cors()` after `requireAuth`, the first request that failed was the browser's `OPTIONS` preflight request to `/api/books`, which returned `401` without an `Access-Control-Allow-Origin` header. Because a preflight request does not carry the `Authorization` header, `requireAuth` rejected it before `cors()` could run, so the browser console showed a CORS preflight error and never sent the actual `GET` request. Registering `cors()` before `requireAuth` lets preflight requests succeed with `204` before authentication is checked.

### 2. Hashing
SHA-256 is built to be very fast and has no built-in salt, so an attacker can guess billions of passwords per second, whereas `bcrypt` is intentionally slow and adds a random salt to every hash. On my laptop, hashing took about 67 ms with cost 10 and about 985 ms with cost 14 (roughly 14.7x slower). A higher cost makes offline brute-force attacks much harder for an attacker, but setting it too high also slows down the login route and makes it easier to overload the server under heavy traffic.

### 3. Tampering
I changed `role` from `"user"` to `"admin"` inside Zeynep's JWT payload without changing the signature, and sending it to `GET /api/me` returned `401` (`Authentication required`) because `jwt.verify` recomputed the HS256 signature with `JWT_SECRET` and rejected the mismatch. Passing the exact same tampered token to `jwt.decode` skipped signature verification completely and returned the modified payload with `role: "admin"`. Relying on `jwt.decode` for authorization is unsafe because anyone can edit the base64url payload and pretend to be an admin or another user.

### 4. Status codes
Calling `GET /api/me` without a token returns `401` because the client is not authenticated (`403` would wrongly imply the user is known, and `404` would hide that login is needed). A normal user calling `DELETE /api/authors/:id` gets `403` because they are logged in but their role does not allow that action (`401` would be wrong since their token is valid, and `404` is not needed because authors are shared). Zeynep requesting Kerem's book via `GET /api/books/:id` returns `404` so missing books and other users' books look identical (`401` is wrong because she is authenticated, and `403` would reveal that the book id exists).

### 5. Login messages
Across 5 attempts each, a wrong password for `zeynep@example.com` and an unknown email (`nobody@example.com`) produced the exact same `401` status, `WWW-Authenticate: Bearer` header, and `{"error":"Invalid email or password"}` response body. On my machine, the average response time was 247 ms for a wrong password and 246 ms for an unknown email because the server compares unknown emails against a dummy bcrypt hash to keep the timings close. Without that dummy check, unknown emails would return much faster and leak which accounts exist; even with equal login times, the `POST /api/auth/register` endpoint returning `409` on duplicate emails can still reveal registered addresses.

### 6. Logout
After logging out in the React client (which removes the token from `localStorage`) and sending the old token to `GET /api/me` with `curl`, the API still returned `200 OK` with Zeynep's account info. This happens because JWTs are stateless: the server only verifies the signature, expiry, and user record, so it does not know the browser deleted the token. To make logout really invalidate a token before expiry, the server would need server-side state such as a revoked-token blocklist in the database (or Redis) until expiration, or short-lived access tokens combined with revocable refresh tokens.

### 7. Token storage
My client stores the JWT (and user object) in `localStorage`, which is vulnerable to XSS (Cross-Site Scripting) because any malicious script running on the page can read `localStorage` and steal the token. Putting the token in an `httpOnly` cookie stops JavaScript from accessing it, which protects against token theft through XSS. However, because browsers send cookies automatically with cross-site requests, it introduces CSRF (Cross-Site Request Forgery) risk, which requires extra protections like `SameSite` cookie attributes or CSRF tokens.

---

## Self-Study Notes

- **Password hashing (`bcrypt`):** Learned how bcrypt stores the version, cost factor, and random salt inside the hash string itself, so `bcrypt.compare` does not need a separate salt column. Also checked bcrypt's 72-byte input limit, which is why registration validates `Buffer.byteLength(password, "utf8") <= 72`.
- **JWT structure and verification:** Reviewed the three base64url parts of a JWT (header, payload, signature) and why `jwt.verify` must pin `algorithms: ["HS256"]` instead of trusting the token header or calling `jwt.decode`.
- **Express middleware order:** Tested why registration order matters — request logger first, `cors()` before `requireAuth` so browser `OPTIONS` preflight requests succeed without a token, prefix-based `requireAuth` before protected routes, `requireRole` after `requireAuth`, and the 4-argument error handler last.
- **Per-user data isolation:** Scoped every book query and the `/api/stats` aggregation pipeline by `req.user._id`, and replaced the global `(author, title)` unique index with `(owner, author, title)` so different users can keep the same book in their own lists.
- **React Router and session state:** Managed auth state with `AuthContext` and `localStorage`, used `ProtectedRoute` with `location.state.from` to redirect users back after login, and wired a shared `401` handler in `request.js` for expired tokens.

---

## Challenges Faced

- **Old MongoDB unique index:** After changing the `Book` unique index from `(author, title)` to `(owner, author, title)`, MongoDB kept the previous index until `Book.syncIndexes()` ran at startup and in the seed script. Using `syncIndexes()` prevented false `409` errors when two users added the same book.
- **Page reload race condition:** When refreshing the books page while signed in, child effects started calling `/api/books` and `/api/stats` before a `useEffect` could copy the stored token into `request.js`. Calling `setAuthToken(initialSession.token)` synchronously on module load fixed those initial `401` errors.
- **Login `401` vs expired session `401`:** A failed login attempt also returns `401`, which should show an invalid-credentials error rather than triggering the expired-session banner. Tracking whether a request actually sent a Bearer token (`sentToken`) in `request.js` kept the two cases separate.

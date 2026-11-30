# Reading List

A full-stack reading list application built with **Express.js**, **MongoDB** (via Docker Compose), **Mongoose**, and **React (Vite)**. It replaces the previous in-memory store with persistent MongoDB collections, schema validation, unique indexing, filtering, sorting, pagination (`X-Total-Count`), and MongoDB aggregation statistics.

## Tech Stack

- **Database:** MongoDB 8 (Docker Compose with named volume `mongo_data`)
- **Backend:** Node.js, Express, Mongoose, CORS
- **Frontend:** React, Vite, CSS

## Project Structure

```text
weblab9/
├── docker-compose.yml
├── README.md
├── server/
│   ├── models/
│   │   ├── Author.js
│   │   ├── Book.js
│   │   └── toJSON.js
│   ├── errors.js
│   ├── seed.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
└── client/
    ├── src/
    │   ├── api/
    │   │   ├── request.js
    │   │   ├── authors.js
    │   │   └── books.js
    │   ├── components/
    │   │   ├── AuthorPanel.jsx
    │   │   ├── BookForm.jsx
    │   │   ├── BookList.jsx
    │   │   ├── FilterBar.jsx
    │   │   └── StatsPanel.jsx
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    └── package.json
```

## Setup & Running Locally

### 1. Start MongoDB with Docker Compose

From the repository root:

```bash
docker compose up -d
```

MongoDB is bound to `127.0.0.1:27017` and stores data persistently in the `mongo_data` Docker volume.

### 2. Configure, Seed, and Run the Server

```bash
cd server
cp .env.example .env
npm install
npm run seed
npm run dev
```

Default `.env` configuration:

```env
PORT=3000
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/readinglist
```

`npm run seed` is idempotent and resets the database to 6 authors and 12 books. The Express server connects to MongoDB and waits for `Promise.all([Author.init(), Book.init()])` before listening on `http://localhost:3000`.

### 3. Run the React Client

In a second terminal:

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Testing Evidence

### 1. `GET /api/stats` (Before Change — `200 OK`)

```bash
curl -s --include http://localhost:3000/api/stats
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 128
ETag: W/"80-piSKyqIjMGsNhBZKxxnZlSJZ4bY"
Date: Mon, 30 Nov 2026 16:11:39 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":12,"read":6,"unread":6,"averageRating":4.5,"byGenre":{"non-fiction":1,"fiction":6,"history":1,"science":2,"fantasy":2}}
```

### 2. `GET /api/books` with Multiple Query Parameters & `X-Total-Count` (`200 OK`)

```bash
curl -s --include "http://localhost:3000/api/books?genre=fiction&read=true&limit=2&page=1"
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
X-Total-Count: 5
Content-Type: application/json; charset=utf-8
Content-Length: 592
ETag: W/"250-GzBVnUurIHq0Kjr4wvYNwML2ZMo"
Date: Mon, 30 Nov 2026 16:11:39 GMT
Connection: keep-alive
Keep-Alive: timeout=5

[{"title":"Kürk Mantolu Madonna","author":{"name":"Sabahattin Ali","id":"6b0da03ad1ef65646f44fadf"},"year":1943,"genre":"fiction","read":true,"rating":5,"tags":["classic","novel","turkish"],"createdAt":"2026-11-30T16:11:38.958Z","updatedAt":"2026-11-30T16:11:38.958Z","id":"6b0da03ad1ef65646f44fae5"},{"title":"İçimizdeki Şeytan","author":{"name":"Sabahattin Ali","id":"6b0da03ad1ef65646f44fadf"},"year":1940,"genre":"fiction","read":true,"rating":4,"tags":["classic","novel"],"createdAt":"2026-11-30T16:11:38.958Z","updatedAt":"2026-11-30T16:11:38.958Z","id":"6b0da03ad1ef65646f44fae6"}]
```

### 3. `GET /api/books/:id` with Populated Author (`200 OK`)

```bash
curl -s --include http://localhost:3000/api/books/6b0da03ad1ef65646f44fae5
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 300
ETag: W/"12c-jnnDjGid+Lt2sd9F2U/Wmtiye64"
Date: Mon, 30 Nov 2026 16:11:39 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Kürk Mantolu Madonna","author":{"name":"Sabahattin Ali","id":"6b0da03ad1ef65646f44fadf"},"year":1943,"genre":"fiction","read":true,"rating":5,"tags":["classic","novel","turkish"],"createdAt":"2026-11-30T16:11:38.958Z","updatedAt":"2026-11-30T16:11:38.958Z","id":"6b0da03ad1ef65646f44fae5"}
```

### 4. `POST /api/books` Creating a Book with `Location` Header (`201 Created`)

```bash
curl -s --include -X POST http://localhost:3000/api/books \
  -H "Content-Type: application/json" \
  -d '{"title":"Istanbul Memories","author":"6b0da03ad1ef65646f44fae1","year":2021,"genre":"non-fiction","read":true,"rating":5,"tags":["Istanbul","Memoir"]}'
```

```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Location: /api/books/6b0da03b3ad48978703b5e8a
Content-Type: application/json; charset=utf-8
Content-Length: 289
ETag: W/"121-d3vjwF9KqWSLjbAlOZQlSWzY1xk"
Date: Mon, 30 Nov 2026 16:11:39 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Istanbul Memories","author":{"name":"Ahmet Ümit","id":"6b0da03ad1ef65646f44fae1"},"year":2021,"genre":"non-fiction","read":true,"rating":5,"tags":["istanbul","memoir"],"createdAt":"2026-11-30T16:11:39.104Z","updatedAt":"2026-11-30T16:11:39.104Z","id":"6b0da03b3ad48978703b5e8a"}
```

### 5. `GET /api/stats` (After Creating a Book — `200 OK`)

```bash
curl -s --include http://localhost:3000/api/stats
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 129
ETag: W/"81-FifgJpgKFVSRx32/hjkmwzv30O4"
Date: Mon, 30 Nov 2026 16:11:39 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":13,"read":7,"unread":6,"averageRating":4.57,"byGenre":{"fantasy":2,"non-fiction":2,"fiction":6,"history":1,"science":2}}
```

### 6. `POST /api/books` with Invalid Body Showing `details` (`400 Bad Request`)

```bash
curl -s --include -X POST http://localhost:3000/api/books \
  -H "Content-Type: application/json" \
  -d '{"title":"","author":"6b0da03ad1ef65646f44fae1","year":2099,"genre":"invalid-genre"}'
```

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 170
ETag: W/"aa-LrXpq7Y39l2nck/Rk3etmR8mo/Y"
Date: Mon, 30 Nov 2026 16:11:39 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Title is required","Year cannot be in the future","Genre must be one of fiction, non-fiction, science, history, fantasy, other"]}
```

### 7. `POST /api/books` with `rating` Sent for an Unread Book (`400 Bad Request`)

```bash
curl -s --include -X POST http://localhost:3000/api/books \
  -H "Content-Type: application/json" \
  -d '{"title":"Unread Rated Book","author":"6b0da03ad1ef65646f44fae1","year":2020,"genre":"fiction","read":false,"rating":4}'
```

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 84
ETag: W/"54-rfTvojZ+qRZKmTwoeGc3cQWpHpQ"
Date: Mon, 30 Nov 2026 16:11:39 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Rating is only allowed when read is true"]}
```

### 8. `GET /api/books/:id` with Malformed ID (`400 Bad Request`)

```bash
curl -s --include http://localhost:3000/api/books/not-a-valid-id
```

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 27
ETag: W/"1b-goxCJhkaRe4RNY94h7BDI5WMAnE"
Date: Mon, 30 Nov 2026 16:11:39 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid book id"}
```

### 9. `GET /api/books/:id` with Well-Formed Non-Existent ID (`404 Not Found`)

```bash
curl -s --include http://localhost:3000/api/books/64b000000000000000000000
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
Date: Mon, 30 Nov 2026 16:11:39 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

### 10. `POST /api/books` with Non-Existent Author ID (`400 Bad Request`)

```bash
curl -s --include -X POST http://localhost:3000/api/books \
  -H "Content-Type: application/json" \
  -d '{"title":"Ghost Author Book","author":"64b000000000000000000000","year":2020,"genre":"other"}'
```

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 33
ETag: W/"21-jqjIm7gflH5qz/cWGbdYXRXiACw"
Date: Mon, 30 Nov 2026 16:11:39 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Author does not exist"}
```

### 11. `POST /api/books` Duplicate Book — Case-Insensitive (`409 Conflict`)

```bash
curl -s --include -X POST http://localhost:3000/api/books \
  -H "Content-Type: application/json" \
  -d '{"title":"istanbul memories","author":"6b0da03ad1ef65646f44fae1","year":2021,"genre":"non-fiction"}'
```

```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 64
ETag: W/"40-Y8ZVtnRDFrTFCmvse+K/kdGoMVg"
Date: Mon, 30 Nov 2026 16:11:39 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"A book with the same title and author already exists"}
```

### 12. `DELETE /api/authors/:id` for an Author Who Still Has Books (`409 Conflict`)

```bash
curl -s --include -X DELETE http://localhost:3000/api/authors/6b0da03ad1ef65646f44fae1
```

```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 55
ETag: W/"37-D353Pe7P6Ls2vHxJ8x42via4/yc"
Date: Mon, 30 Nov 2026 16:11:39 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Cannot delete an author who still has books"}
```

### 13. `DELETE /api/books/:id` First Delete (`204 No Content`)

```bash
curl -s --include -X DELETE http://localhost:3000/api/books/6b0da03b3ad48978703b5e8a
```

```http
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Date: Mon, 30 Nov 2026 16:11:39 GMT
Connection: keep-alive
Keep-Alive: timeout=5
```

### 14. `DELETE /api/books/:id` Repeated Delete (`404 Not Found`)

```bash
curl -s --include -X DELETE http://localhost:3000/api/books/6b0da03b3ad48978703b5e8a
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
Date: Mon, 30 Nov 2026 16:11:39 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

---

### `mongosh` Inspection (Inside the Container)

#### `db.books.findOne()`

```js
{
  _id: ObjectId('6b0da03ad1ef65646f44fae5'),
  title: 'Kürk Mantolu Madonna',
  author: ObjectId('6b0da03ad1ef65646f44fadf'),
  year: 1943,
  genre: 'fiction',
  read: true,
  rating: 5,
  tags: [ 'classic', 'novel', 'turkish' ],
  __v: 0,
  createdAt: ISODate('2026-11-30T16:11:38.958Z'),
  updatedAt: ISODate('2026-11-30T16:11:38.958Z')
}
```

**What this shows:** Inside MongoDB, the `author` field is **not** embedded as a name string or subdocument; it is stored as a bare `ObjectId` reference (`ObjectId('6b0da03ad1ef65646f44fadf')`) pointing to the matching document in the `authors` collection. The `tags` array is embedded directly inside the book document, and raw documents still contain `_id` and `__v` (which only get transformed to `id` in JSON API responses).

#### `db.authors.findOne()`

```js
{
  _id: ObjectId('6b0da03ad1ef65646f44fadf'),
  name: 'Sabahattin Ali',
  born: 1907,
  __v: 0,
  createdAt: ISODate('2026-11-30T16:11:38.953Z'),
  updatedAt: ISODate('2026-11-30T16:11:38.953Z')
}
```

**What this shows:** The referenced `_id` (`6b0da03ad1ef65646f44fadf`) matches the `author` field in the book document above, confirming how `populate("author", "name")` resolves the author's name from the `authors` collection.

#### `db.books.getIndexes()`

```js
[
  {
    v: 2,
    key: { _id: 1 },
    name: "_id_",
  },
  {
    v: 2,
    key: { author: 1, title: 1 },
    name: "author_1_title_1",
    unique: true,
    collation: {
      locale: "en",
      caseLevel: false,
      caseFirst: "off",
      strength: 2,
      numericOrdering: false,
      alternate: "non-ignorable",
      maxVariable: "punct",
      normalization: false,
      backwards: false,
      version: "57.1",
    },
  },
];
```

**What this shows:** Beyond the default `_id_` index, MongoDB enforces the compound unique index `author_1_title_1` (`unique: true`) with `collation: { locale: 'en', strength: 2 }`. This guarantees at the database level that the same author cannot have two books with titles differing only in letter case.

---

## Reasoning Questions

### 1. Persistence

Restarting the Express server kept all authors and books intact because state lives in MongoDB rather than in Node.js memory. Running `docker compose down` followed by `docker compose up -d` removed and recreated the container and network, yet the data survived (`Authors: 5, Books: 12` right after the orphan test) because the named Docker volume remained on disk. Running `docker compose down -v` followed by `docker compose up -d` (without seeding) deleted the volume itself, so counts dropped to `Authors: 0, Books: 0`. In `docker-compose.yml`, the volume mount `mongo_data:/data/db` under `services.mongo.volumes` together with the top-level `volumes: mongo_data:` declaration explains why data survives container restarts but is wiped when `-v` removes named volumes.

### 2. `unique`

Creating the same book twice caused Mongoose to reject with `name: "MongoServerError"` and `code: 11000` (`E11000 duplicate key error` on the `author_1_title_1` index). `unique: true` is not a Mongoose validator; it instructs MongoDB to build a unique index because uniqueness cannot be safely validated in JavaScript without race conditions between concurrent requests. In `server/errors.js`, `handleDbError` checks `err.code === 11000`, inspects `err.keyPattern` (matching `author` and `title`), and translates the database error into HTTP `409 Conflict` with `{"error": "A book with the same title and author already exists"}`.

### 3. Update Validators

Running `Book.findByIdAndUpdate(id, { year: 2099 })` with no options silently succeeded and saved `2099` into MongoDB because Mongoose disables update validators by default. Adding `{ runValidators: true }` rejected `{ year: 2098 }` with `ValidationError: Validation failed: year: Year cannot be in the future`. Even with `runValidators: true`, update queries only validate the paths present in the update object and bind `this` to the Query rather than the full document, which breaks cross-field rules like disallowing a `rating` when `read` is `false`. Using `find -> mutate -> save()` for `PATCH` and `PUT` guarantees the entire schema and every cross-field validator run against the complete resulting document.

### 4. Not Found vs. Invalid

A malformed ID (such as `"not-a-valid-id"`) cannot be parsed as a 24-character hexadecimal MongoDB `ObjectId`, whereas a well-formed ID that matches nothing (such as `"64b000000000000000000000"`) is syntactically valid but points to no existing document. Passed directly into Mongoose, a malformed ID throws a `CastError`, while a well-formed non-existent ID executes the query and resolves to `null`. Our API validates the ID format upfront (and also maps any `CastError` in `server/errors.js`) to return `400 Bad Request`, while returning `404 Not Found` only when a valid ID yields `null`.

### 5. Embedding vs. Referencing

`tags` are embedded as an array of strings inside each `Book` document because tags are short, bounded (max 5), and have no independent attributes or lifecycle outside the book. `author` is referenced by `ObjectId` (`ref: "Author"`) because authors have their own fields (`name`, `born`) and one author writes many books; referencing avoids duplicating author data and allows updating an author in one place. If tags later needed their own metadata (such as descriptions, colors, or global renaming across all books), referencing a separate `Tag` collection would become the better design; conversely, if the app only needed a static author name string with no author management panel, embedding the name on each book would simplify reads.

### 6. Integrity and `populate`

When the author existence check was bypassed and an author with books was deleted directly, MongoDB allowed the deletion (since it has no foreign-key constraints) and requesting their book with `.populate("author", "name")` returned `"author": null`—an orphaned reference. Enabling `mongoose.set("debug", true)` for a list of 10 books showed that `populate` sends only **2 queries**, not 11: first `books.find({}, { limit: 10 })`, then a single batched query `authors.find({ _id: { '$in': [ ...unique author ObjectIds... ] } }, { projection: { name: 1 } })`, after which Mongoose attaches each matched author object to its book in JavaScript.

### 7. Secrets and Configuration

The active connection string (`MONGODB_URI`) lives in `server/.env`, which is listed in `.gitignore` and never committed to Git. Only `server/.env.example` (containing non-sensitive local defaults) is committed as a template, and both `server/server.js` and `server/seed.js` read `process.env.MONGODB_URI` via Node's `--env-file=.env` flag. A classmate or hosted deployment (such as MongoDB Atlas) can point the app to a different database simply by copying `.env.example` to `.env` and editing `MONGODB_URI`, or by setting the `MONGODB_URI` environment variable in their host environment without changing any code.

---

## Self-Study

- **Case-insensitive title uniqueness (`collation`):** Rather than storing a duplicate normalized `titleLower` field, I defined the compound index on `Book` with `collation: { locale: "en", strength: 2 }`:

  ```js
  bookSchema.index(
    { author: 1, title: 1 },
    { unique: true, collation: { locale: "en", strength: 2 } },
  );
  ```

  In MongoDB, collation `strength: 2` ignores letter case while preserving diacritics. I tested this by creating `"Istanbul Memories"` and immediately posting `"istanbul memories"` for the same author, which triggered `E11000` (`409 Conflict`).

- **Aggregation pipeline for `GET /api/stats` (`$facet` + `$group`):** Instead of fetching every book document with `Book.find()` and aggregating in JavaScript, `GET /api/stats` runs a single `Book.aggregate()` pipeline using `$facet`. One branch computes `total`, `read`, and `averageRating` (using `$avg`, which automatically skips `null` ratings) with `_id: null`; the second branch groups by `_id: "$genre"` to produce `byGenre`. This keeps memory usage constant in Node.js and returns all statistics in one database round-trip. - **`mongoose.isValidObjectId` vs. `mongoose.isObjectIdOrHexString`:** According to the Mongoose documentation, `mongoose.isValidObjectId(val)` returns `true` for any value Mongoose can cast to an `ObjectId`—including arbitrary 12-character strings like `"twelvechars!"` or integers. By contrast, `mongoose.isObjectIdOrHexString(val)` is stricter and only accepts actual `ObjectId` instances or 24-character hexadecimal strings. For URL parameters like `/api/books/:id`, checking strict 24-character hex format avoids false positives on 12-character non-hex strings. - **Query logging with `mongoose.set("debug", true)`:** Turning on Mongoose's debug mode prints every MongoDB command, filter, and projection sent by the driver. Running it during the `populate` experiment directly confirmed that Mongoose collects unique referenced IDs and batches them into a single `$in` query with `{ projection: { name: 1 } }`.

- **Effect of `.lean()` on `toJSON`:** Calling `.lean()` on a Mongoose query skips hydrating full Mongoose `Document` instances and returns plain JavaScript objects directly from the MongoDB driver, which reduces memory and CPU overhead for read-heavy endpoints. However, because lean results are plain objects rather than Mongoose documents, they bypass schema `toJSON` transforms (as well as virtuals and getters)—meaning raw `_id` and `__v` fields would leak into API responses unless mapped manually. I intentionally omitted `.lean()` on API routes so the shared `toJSON` transform consistently maps `_id` to `id` and strips `__v`.

- **Reading MongoDB logs with Docker Compose:** Container-level MongoDB logs (startup messages, client connections, index builds, and slow queries) can be inspected with `docker compose logs mongo` (or streamed live with `docker compose logs -f mongo`), which is useful for diagnosing connection or index issues without entering the container.

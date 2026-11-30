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

###

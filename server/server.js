import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import Author from "./models/Author.js";
import Book from "./models/Book.js";
import {
  getAllBooks,
  getBookById,
  hasDuplicateBook,
  createBook,
  replaceBook,
  updateBookPartial,
  deleteBook,
} from "./booksStore.js";
import {
  parsePositiveInt,
  validateCompleteBook,
  validatePatchBook,
  validateQueryOptions,
} from "./validate.js";
import { handleDbError, notFoundHandler, errorHandler } from "./errors.js";

const app = express();

const PORT = Number(process.env.PORT) || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";

app.use(
  cors({
    origin: CLIENT_ORIGIN,
    exposedHeaders: ["X-Total-Count"],
  }),
);
app.use(express.json());

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

app.get("/api/authors", async (req, res, next) => {
  try {
    const authors = await Author.find().sort({ name: 1 });
    return res.status(200).json(authors);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.get("/api/authors/:id", async (req, res, next) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ error: "Invalid author id" });
    }

    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: "Author not found" });
    }

    return res.status(200).json(author);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.post("/api/authors", async (req, res, next) => {
  try {
    if (!isPlainObject(req.body)) {
      return res
        .status(400)
        .json({ error: "Request body must be a JSON object" });
    }

    const { id, _id, ...payload } = req.body;
    const created = await Author.create(payload);
    return res.status(201).location(`/api/authors/${created.id}`).json(created);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.patch("/api/authors/:id", async (req, res, next) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ error: "Invalid author id" });
    }

    if (!isPlainObject(req.body)) {
      return res
        .status(400)
        .json({ error: "Request body must be a JSON object" });
    }

    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: "Author not found" });
    }

    if ("name" in req.body) {
      author.name = req.body.name;
    }
    if ("born" in req.body) {
      author.born = req.body.born;
    }

    await author.save();
    return res.status(200).json(author);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.delete("/api/authors/:id", async (req, res, next) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ error: "Invalid author id" });
    }

    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: "Author not found" });
    }

    const hasBooks = await Book.exists({ author: author._id });
    if (hasBooks) {
      return res
        .status(409)
        .json({ error: "Cannot delete an author who still has books" });
    }

    await author.deleteOne();
    return res.status(204).end();
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

function filterAndSortBooks(books, options) {
  let result = [...books];

  if (options.genre !== null) {
    result = result.filter((book) => book.genre === options.genre);
  }

  if (options.read !== null) {
    result = result.filter((book) => book.read === options.read);
  }

  if (options.q !== null) {
    result = result.filter(
      (book) =>
        book.title.toLowerCase().includes(options.q) ||
        book.author.toLowerCase().includes(options.q),
    );
  }

  const direction = options.order === "desc" ? -1 : 1;

  result.sort((a, b) => {
    if (options.sort === "title" || options.sort === "author") {
      return a[options.sort].localeCompare(b[options.sort], "tr") * direction;
    }

    if (options.sort === "year") {
      return (a.year - b.year) * direction;
    }

    if (options.sort === "rating") {
      if (a.rating === null && b.rating === null) return 0;
      if (a.rating === null) return 1;
      if (b.rating === null) return -1;
      return (a.rating - b.rating) * direction;
    }

    return (a.id - b.id) * direction;
  });

  const startIndex = (options.page - 1) * options.limit;
  return result.slice(startIndex, startIndex + options.limit);
}

app.get("/api/books", async (req, res, next) => {
  try {
    const { options, error } = validateQueryOptions(req.query);
    if (error) {
      return res.status(400).json({ error });
    }

    const books = await getAllBooks();
    const filtered = filterAndSortBooks(books, options);
    return res.status(200).json(filtered);
  } catch (err) {
    return next(err);
  }
});

app.get("/api/stats", async (req, res, next) => {
  try {
    const books = await getAllBooks();
    const total = books.length;
    const readCount = books.filter((book) => book.read).length;
    const unreadCount = total - readCount;

    const ratedBooks = books.filter((book) => book.rating !== null);
    let averageRating = null;
    if (ratedBooks.length > 0) {
      const sum = ratedBooks.reduce((acc, book) => acc + book.rating, 0);
      averageRating = Number((sum / ratedBooks.length).toFixed(2));
    }

    const byGenre = {};
    for (const book of books) {
      byGenre[book.genre] = (byGenre[book.genre] || 0) + 1;
    }

    return res.status(200).json({
      total,
      read: readCount,
      unread: unreadCount,
      averageRating,
      byGenre,
    });
  } catch (err) {
    return next(err);
  }
});

app.get("/api/crash", async (req, res, next) => {
  try {
    throw new Error("Simulated unexpected server failure");
  } catch (err) {
    return next(err);
  }
});

app.get("/api/books/:id", async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (id === null) {
      return res
        .status(400)
        .json({ error: "Book id must be a positive integer" });
    }

    const book = await getBookById(id);
    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }

    return res.status(200).json(book);
  } catch (err) {
    return next(err);
  }
});

app.post("/api/books", async (req, res, next) => {
  try {
    const { data, error } = validateCompleteBook(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    const duplicate = await hasDuplicateBook(data.title, data.author);
    if (duplicate) {
      return res.status(409).json({
        error: "A book with the same title and author already exists",
      });
    }

    const created = await createBook(data);
    return res.status(201).location(`/api/books/${created.id}`).json(created);
  } catch (err) {
    return next(err);
  }
});

app.put("/api/books/:id", async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (id === null) {
      return res
        .status(400)
        .json({ error: "Book id must be a positive integer" });
    }

    const existing = await getBookById(id);
    if (!existing) {
      return res.status(404).json({ error: "Book not found" });
    }

    const { data, error } = validateCompleteBook(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    const duplicate = await hasDuplicateBook(data.title, data.author, id);
    if (duplicate) {
      return res.status(409).json({
        error: "Another book with the same title and author already exists",
      });
    }

    const updated = await replaceBook(id, data);
    return res.status(200).json(updated);
  } catch (err) {
    return next(err);
  }
});

app.patch("/api/books/:id", async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (id === null) {
      return res
        .status(400)
        .json({ error: "Book id must be a positive integer" });
    }

    const existing = await getBookById(id);
    if (!existing) {
      return res.status(404).json({ error: "Book not found" });
    }

    const { data, error } = validatePatchBook(existing, req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    const duplicate = await hasDuplicateBook(data.title, data.author, id);
    if (duplicate) {
      return res.status(409).json({
        error: "Another book with the same title and author already exists",
      });
    }

    const updated = await updateBookPartial(id, data);
    return res.status(200).json(updated);
  } catch (err) {
    return next(err);
  }
});

app.delete("/api/books/:id", async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (id === null) {
      return res
        .status(400)
        .json({ error: "Book id must be a positive integer" });
    }

    const deleted = await deleteBook(id);
    if (!deleted) {
      return res.status(404).json({ error: "Book not found" });
    }

    return res.status(204).end();
  } catch (err) {
    return next(err);
  }
});

app.use("/api", notFoundHandler);
app.use(errorHandler);

async function start() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    await Promise.all([Author.init(), Book.init()]);
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Failed to connect to MongoDB:", err.message);
    process.exit(1);
  }
}

start();

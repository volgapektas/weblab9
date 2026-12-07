import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import Author from "./models/Author.js";
import Book from "./models/Book.js";
import User from "./models/User.js";
import { requestLogger } from "./middleware/logger.js";
import { validateId } from "./middleware/validateId.js";
import { requireAuth, requireRole } from "./middleware/auth.js";
import { handleDbError, notFoundHandler, errorHandler } from "./errors.js";

const app = express();

const PORT = Number(process.env.PORT) || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1h";
const BCRYPT_COST = 12;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

let dummyPasswordHash = "";

const VALID_GENRES = [
  "fiction",
  "non-fiction",
  "science",
  "history",
  "fantasy",
  "other",
];
const VALID_SORTS = ["title", "year", "rating", "createdAt"];
const VALID_ORDERS = ["asc", "desc"];

app.use(requestLogger);
app.use(
  cors({
    origin: CLIENT_ORIGIN,
    allowedHeaders: ["Content-Type", "Authorization"],
    exposedHeaders: ["X-Total-Count"],
  }),
);
app.use(express.json());

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseQueryOptions(query) {
  for (const [key, value] of Object.entries(query)) {
    if (Array.isArray(value)) {
      return { error: `Query parameter "${key}" cannot be repeated` };
    }
  }

  const filter = {};

  if (query.genre !== undefined) {
    if (!VALID_GENRES.includes(query.genre)) {
      return { error: "Invalid genre parameter" };
    }
    filter.genre = query.genre;
  }

  if (query.read !== undefined) {
    if (query.read === "true") {
      filter.read = true;
    } else if (query.read === "false") {
      filter.read = false;
    } else {
      return { error: 'Invalid read parameter: must be "true" or "false"' };
    }
  }

  if (query.author !== undefined) {
    if (!mongoose.isObjectIdOrHexString(query.author)) {
      return { error: "Invalid author id parameter" };
    }
    filter.author = query.author;
  }

  if (query.tag !== undefined) {
    const trimmedTag = String(query.tag).trim().toLowerCase();
    if (!trimmedTag) {
      return { error: "Tag parameter cannot be empty" };
    }
    filter.tags = trimmedTag;
  }

  if (query.q !== undefined) {
    const trimmedQ = String(query.q).trim();
    if (trimmedQ) {
      filter.title = { $regex: escapeRegex(trimmedQ), $options: "i" };
    }
  }

  let sort = "createdAt";
  if (query.sort !== undefined) {
    if (!VALID_SORTS.includes(query.sort)) {
      return { error: "Invalid sort parameter" };
    }
    sort = query.sort;
  }

  let order = "asc";
  if (query.order !== undefined) {
    if (!VALID_ORDERS.includes(query.order)) {
      return { error: 'Invalid order parameter: must be "asc" or "desc"' };
    }
    order = query.order;
  }

  let limit = 10;
  if (query.limit !== undefined) {
    if (!/^\d+$/.test(String(query.limit))) {
      return { error: "Limit must be an integer between 1 and 50" };
    }
    limit = Number(query.limit);
    if (limit < 1 || limit > 50) {
      return { error: "Limit must be an integer between 1 and 50" };
    }
  }

  let page = 1;
  if (query.page !== undefined) {
    if (!/^\d+$/.test(String(query.page))) {
      return { error: "Page must be an integer greater than or equal to 1" };
    }
    page = Number(query.page);
    if (page < 1) {
      return { error: "Page must be an integer greater than or equal to 1" };
    }
  }

  return { filter, sort, order, limit, page };
}

// Public routes
app.post("/api/auth/register", async (req, res, next) => {
  try {
    if (!isPlainObject(req.body)) {
      return res
        .status(400)
        .json({ error: "Request body must be a JSON object" });
    }

    const { email, password } = req.body;

    if (typeof email !== "string" || typeof password !== "string") {
      return res
        .status(400)
        .json({ error: "Email and password must be strings" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res
        .status(400)
        .json({ error: "Email must be a valid email address" });
    }

    if (password.length < 8) {
      return res
        .status(400)
        .json({ error: "Password must be at least 8 characters long" });
    }

    if (Buffer.byteLength(password, "utf8") > 72) {
      return res
        .status(400)
        .json({ error: "Password must be at most 72 bytes long" });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
    const user = await User.create({
      email: normalizedEmail,
      passwordHash,
    });

    return res.status(201).json(user);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.post("/api/auth/login", async (req, res, next) => {
  try {
    if (!isPlainObject(req.body)) {
      return res
        .status(400)
        .json({ error: "Request body must be a JSON object" });
    }

    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      email.trim().length === 0 ||
      password.length === 0
    ) {
      return res
        .status(400)
        .json({ error: "Email and password are required" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select(
      "+passwordHash",
    );

    const hashToCompare = user ? user.passwordHash : dummyPasswordHash;
    const isValidPassword = await bcrypt.compare(password, hashToCompare);

    if (!user || !isValidPassword) {
      res.set("WWW-Authenticate", "Bearer");
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET, {
      algorithm: "HS256",
      expiresIn: JWT_EXPIRES_IN,
    });

    return res.status(200).json({ token, user });
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

// Protect all authenticated API prefixes
app.use("/api/me", requireAuth);
app.use("/api/authors", requireAuth);
app.use("/api/books", requireAuth);
app.use("/api/stats", requireAuth);

app.get("/api/me", (req, res) => {
  return res.status(200).json(req.user);
});

app.get("/api/authors", async (req, res, next) => {
  try {
    const authors = await Author.find().sort({ name: 1 });
    return res.status(200).json(authors);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.get("/api/authors/:id", validateId, async (req, res, next) => {
  try {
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

app.patch(
  "/api/authors/:id",
  requireRole("admin"),
  validateId,
  async (req, res, next) => {
    try {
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
  },
);

app.delete(
  "/api/authors/:id",
  requireRole("admin"),
  validateId,
  async (req, res, next) => {
    try {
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
  },
);

app.get("/api/books", async (req, res, next) => {
  try {
    const parsed = parseQueryOptions(req.query);
    if (parsed.error) {
      return res.status(400).json({ error: parsed.error });
    }

    const { filter, sort, order, limit, page } = parsed;
    const ownerFilter = { ...filter, owner: req.user._id };
    const sortDirection = order === "desc" ? -1 : 1;
    const skip = (page - 1) * limit;

    const [books, total] = await Promise.all([
      Book.find(ownerFilter)
        .sort({ [sort]: sortDirection, _id: 1 })
        .skip(skip)
        .limit(limit)
        .populate("author", "name"),
      Book.countDocuments(ownerFilter),
    ]);

    res.set("X-Total-Count", String(total));
    return res.status(200).json(books);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.get("/api/stats", async (req, res, next) => {
  try {
    const [result] = await Book.aggregate([
      { $match: { owner: req.user._id } },
      {
        $facet: {
          summary: [
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                read: { $sum: { $cond: ["$read", 1, 0] } },
                averageRating: { $avg: "$rating" },
              },
            },
          ],
          byGenre: [
            {
              $group: {
                _id: "$genre",
                count: { $sum: 1 },
              },
            },
          ],
        },
      },
    ]);

    const summary = result?.summary?.[0] || {
      total: 0,
      read: 0,
      averageRating: null,
    };

    const byGenre = {};
    for (const item of result?.byGenre || []) {
      byGenre[item._id] = item.count;
    }

    const averageRating =
      summary.averageRating === null
        ? null
        : Number(summary.averageRating.toFixed(2));

    return res.status(200).json({
      total: summary.total,
      read: summary.read,
      unread: summary.total - summary.read,
      averageRating,
      byGenre,
    });
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.get("/api/books/:id", validateId, async (req, res, next) => {
  try {
    const book = await Book.findOne({
      _id: req.params.id,
      owner: req.user._id,
    }).populate("author", "name");

    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }

    return res.status(200).json(book);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.post("/api/books", async (req, res, next) => {
  try {
    if (!isPlainObject(req.body)) {
      return res
        .status(400)
        .json({ error: "Request body must be a JSON object" });
    }

    const { id, _id, owner, ...payload } = req.body;
    const book = new Book({
      ...payload,
      owner: req.user._id,
    });
    await book.validate();

    const authorExists = await Author.exists({ _id: book.author });
    if (!authorExists) {
      return res.status(400).json({ error: "Author does not exist" });
    }

    await book.save();
    await book.populate("author", "name");

    return res.status(201).location(`/api/books/${book.id}`).json(book);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.put("/api/books/:id", validateId, async (req, res, next) => {
  try {
    if (!isPlainObject(req.body)) {
      return res
        .status(400)
        .json({ error: "Request body must be a JSON object" });
    }

    const book = await Book.findOne({
      _id: req.params.id,
      owner: req.user._id,
    });
    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }

    book.title = req.body.title;
    book.author = req.body.author;
    book.year = req.body.year;
    book.genre = req.body.genre !== undefined ? req.body.genre : "other";
    book.read = req.body.read !== undefined ? req.body.read : false;
    book.rating = req.body.rating !== undefined ? req.body.rating : null;
    book.tags = req.body.tags !== undefined ? req.body.tags : [];

    await book.validate();

    const authorExists = await Author.exists({ _id: book.author });
    if (!authorExists) {
      return res.status(400).json({ error: "Author does not exist" });
    }

    await book.save();
    await book.populate("author", "name");

    return res.status(200).json(book);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.patch("/api/books/:id", validateId, async (req, res, next) => {
  try {
    if (!isPlainObject(req.body)) {
      return res
        .status(400)
        .json({ error: "Request body must be a JSON object" });
    }

    const book = await Book.findOne({
      _id: req.params.id,
      owner: req.user._id,
    });
    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }

    const allowedFields = [
      "title",
      "author",
      "year",
      "genre",
      "read",
      "rating",
      "tags",
    ];
    for (const field of allowedFields) {
      if (field in req.body) {
        book[field] = req.body[field];
      }
    }

    await book.validate();

    if ("author" in req.body) {
      const authorExists = await Author.exists({ _id: book.author });
      if (!authorExists) {
        return res.status(400).json({ error: "Author does not exist" });
      }
    }

    await book.save();
    await book.populate("author", "name");

    return res.status(200).json(book);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.delete("/api/books/:id", validateId, async (req, res, next) => {
  try {
    const deleted = await Book.findOneAndDelete({
      _id: req.params.id,
      owner: req.user._id,
    });
    if (!deleted) {
      return res.status(404).json({ error: "Book not found" });
    }

    return res.status(204).end();
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.use("/api", notFoundHandler);
app.use(errorHandler);

async function start() {
  if (!JWT_SECRET || JWT_SECRET.length < 32) {
    console.error(
      "Missing or weak JWT_SECRET: it must be set in the environment and at least 32 characters long.",
    );
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    await Promise.all([User.init(), Author.init(), Book.syncIndexes()]);
    dummyPasswordHash = await bcrypt.hash(
      "dummy-password-for-timing",
      BCRYPT_COST,
    );
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Failed to connect to MongoDB:", err.message);
    process.exit(1);
  }
}

start();

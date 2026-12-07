import mongoose from "mongoose";
import bcrypt from "bcrypt";
import User from "./models/User.js";
import Author from "./models/Author.js";
import Book from "./models/Book.js";

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";
const SEED_PASSWORD = process.env.SEED_PASSWORD;
const BCRYPT_COST = 12;

async function seed() {
  if (!SEED_PASSWORD) {
    console.error("Missing SEED_PASSWORD environment variable.");
    process.exit(1);
  }

  if (
    SEED_PASSWORD.length < 8 ||
    Buffer.byteLength(SEED_PASSWORD, "utf8") > 72
  ) {
    console.error(
      "SEED_PASSWORD must be between 8 characters and 72 bytes long.",
    );
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    await Promise.all([User.init(), Author.init(), Book.syncIndexes()]);

    await Book.deleteMany({});
    await Author.deleteMany({});
    await User.deleteMany({});

    const passwordHash = await bcrypt.hash(SEED_PASSWORD, BCRYPT_COST);

    const [zeynep, kerem, admin] = await User.insertMany([
      { email: "zeynep@example.com", passwordHash, role: "user" },
      { email: "kerem@example.com", passwordHash, role: "user" },
      { email: "admin@example.com", passwordHash, role: "admin" },
    ]);

    const authors = await Author.insertMany([
      { name: "Sabahattin Ali", born: 1907 },
      { name: "Zülfü Livaneli", born: 1946 },
      { name: "Ahmet Ümit", born: 1960 },
      { name: "İlber Ortaylı", born: 1947 },
      { name: "İhsan Oktay Anar", born: 1960 },
      { name: "Sinan Canan", born: 1972 },
      { name: "Orhan Pamuk", born: 1952 },
    ]);

    const [sabahattin, livaneli, ahmetUmit, ilber, ihsan, sinan] = authors;

    const books = await Book.insertMany([
      {
        title: "Kürk Mantolu Madonna",
        author: sabahattin._id,
        owner: zeynep._id,
        year: 1943,
        genre: "fiction",
        read: true,
        rating: 5,
        tags: ["classic", "novel", "turkish"],
      },
      {
        title: "İçimizdeki Şeytan",
        author: sabahattin._id,
        owner: zeynep._id,
        year: 1940,
        genre: "fiction",
        read: true,
        rating: 4,
        tags: ["classic", "novel"],
      },
      {
        title: "Serenad",
        author: livaneli._id,
        owner: zeynep._id,
        year: 2011,
        genre: "fiction",
        read: true,
        rating: 5,
        tags: ["novel", "drama", "turkish"],
      },
      {
        title: "Beyoğlu Rapsodisi",
        author: ahmetUmit._id,
        owner: zeynep._id,
        year: 2003,
        genre: "fiction",
        read: true,
        rating: 4,
        tags: ["mystery", "istanbul"],
      },
      {
        title: "Gazi Mustafa Kemal Atatürk",
        author: ilber._id,
        owner: zeynep._id,
        year: 2018,
        genre: "history",
        read: false,
        rating: null,
        tags: ["history", "biography"],
      },
      {
        title: "Puslu Kıtalar Atlası",
        author: ihsan._id,
        owner: zeynep._id,
        year: 1995,
        genre: "fantasy",
        read: false,
        rating: null,
        tags: ["fantasy", "classic", "istanbul"],
      },
      {
        title: "İnsanın Fabrika Ayarları",
        author: sinan._id,
        owner: zeynep._id,
        year: 2019,
        genre: "science",
        read: false,
        rating: null,
        tags: ["science", "psychology"],
      },
      {
        title: "Huzursuzluk",
        author: livaneli._id,
        owner: kerem._id,
        year: 2017,
        genre: "fiction",
        read: false,
        rating: null,
        tags: ["novel", "drama"],
      },
      {
        title: "İstanbul Hatırası",
        author: ahmetUmit._id,
        owner: kerem._id,
        year: 2010,
        genre: "fiction",
        read: true,
        rating: 5,
        tags: ["mystery", "istanbul", "history"],
      },
      {
        title: "Bir Ömür Nasıl Yaşanır",
        author: ilber._id,
        owner: kerem._id,
        year: 2019,
        genre: "non-fiction",
        read: true,
        rating: 3,
        tags: ["advice", "turkish"],
      },
      {
        title: "Suskunlar",
        author: ihsan._id,
        owner: kerem._id,
        year: 2007,
        genre: "fantasy",
        read: false,
        rating: null,
        tags: ["fantasy", "novel"],
      },
      {
        title: "Unutulacak Şeyler",
        author: sinan._id,
        owner: kerem._id,
        year: 2015,
        genre: "science",
        read: false,
        rating: null,
        tags: [],
      },
    ]);

    console.log(
      `Seeded 3 users (${zeynep.email}, ${kerem.email}, ${admin.email}), ${authors.length} authors and ${books.length} books.`,
    );
  } catch (err) {
    console.error("Seed failed:", err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();

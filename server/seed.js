import mongoose from "mongoose";
import Author from "./models/Author.js";
import Book from "./models/Book.js";

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    await Promise.all([Author.init(), Book.init()]);

    await Book.deleteMany({});
    await Author.deleteMany({});

    const authors = await Author.insertMany([
      { name: "Sabahattin Ali", born: 1907 },
      { name: "Zülfü Livaneli", born: 1946 },
      { name: "Ahmet Ümit", born: 1960 },
      { name: "İlber Ortaylı", born: 1947 },
      { name: "İhsan Oktay Anar", born: 1960 },
      { name: "Sinan Canan", born: 1972 },
    ]);

    const [sabahattin, livaneli, ahmetUmit, ilber, ihsan, sinan] = authors;

    const books = await Book.insertMany([
      {
        title: "Kürk Mantolu Madonna",
        author: sabahattin._id,
        year: 1943,
        genre: "fiction",
        read: true,
        rating: 5,
        tags: ["classic", "novel", "turkish"],
      },
      {
        title: "İçimizdeki Şeytan",
        author: sabahattin._id,
        year: 1940,
        genre: "fiction",
        read: true,
        rating: 4,
        tags: ["classic", "novel"],
      },
      {
        title: "Serenad",
        author: livaneli._id,
        year: 2011,
        genre: "fiction",
        read: true,
        rating: 5,
        tags: ["novel", "drama", "turkish"],
      },
      {
        title: "Huzursuzluk",
        author: livaneli._id,
        year: 2017,
        genre: "fiction",
        read: false,
        rating: null,
        tags: ["novel", "drama"],
      },
      {
        title: "Beyoğlu Rapsodisi",
        author: ahmetUmit._id,
        year: 2003,
        genre: "fiction",
        read: true,
        rating: 4,
        tags: ["mystery", "istanbul"],
      },
      {
        title: "İstanbul Hatırası",
        author: ahmetUmit._id,
        year: 2010,
        genre: "fiction",
        read: true,
        rating: 5,
        tags: ["mystery", "istanbul", "history"],
      },
      {
        title: "Gazi Mustafa Kemal Atatürk",
        author: ilber._id,
        year: 2018,
        genre: "history",
        read: false,
        rating: null,
        tags: ["history", "biography"],
      },
      {
        title: "Bir Ömür Nasıl Yaşanır",
        author: ilber._id,
        year: 2019,
        genre: "non-fiction",
        read: true,
        rating: 4,
        tags: ["advice", "turkish"],
      },
      {
        title: "Puslu Kıtalar Atlası",
        author: ihsan._id,
        year: 1995,
        genre: "fantasy",
        read: false,
        rating: null,
        tags: ["fantasy", "classic", "istanbul"],
      },
      {
        title: "Suskunlar",
        author: ihsan._id,
        year: 2007,
        genre: "fantasy",
        read: false,
        rating: null,
        tags: ["fantasy", "novel"],
      },
      {
        title: "İnsanın Fabrika Ayarları",
        author: sinan._id,
        year: 2019,
        genre: "science",
        read: false,
        rating: null,
        tags: ["science", "psychology"],
      },
      {
        title: "Unutulacak Şeyler",
        author: sinan._id,
        year: 2015,
        genre: "science",
        read: false,
        rating: null,
        tags: [],
      },
    ]);

    console.log(`Seeded ${authors.length} authors and ${books.length} books.`);
  } catch (err) {
    console.error("Seed failed:", err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();

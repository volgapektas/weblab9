import { useState, useEffect, useCallback } from "react";
import {
  fetchBooks,
  fetchStats,
  createBook,
  replaceBook,
  patchBook,
  deleteBook,
} from "../api/books.js";
import {
  fetchAuthors,
  createAuthor,
  patchAuthor,
  deleteAuthor,
} from "../api/authors.js";
import { useAuth } from "../AuthContext.jsx";
import StatsPanel from "../components/StatsPanel.jsx";
import AuthorPanel from "../components/AuthorPanel.jsx";
import FilterBar from "../components/FilterBar.jsx";
import BookForm from "../components/BookForm.jsx";
import BookList from "../components/BookList.jsx";

const DEFAULT_FILTERS = {
  q: "",
  genre: "all",
  read: "all",
  author: "all",
  tag: "",
  sort: "createdAt",
  order: "asc",
  page: 1,
  limit: 10,
};

export default function BooksPage() {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === "admin";

  const [books, setBooks] = useState([]);
  const [totalBooks, setTotalBooks] = useState(0);
  const [authors, setAuthors] = useState([]);
  const [stats, setStats] = useState(null);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  const [loadingBooks, setLoadingBooks] = useState(true);
  const [loadingAuthors, setLoadingAuthors] = useState(true);
  const [loadingStats, setLoadingStats] = useState(true);
  const [booksError, setBooksError] = useState("");
  const [actionError, setActionError] = useState("");
  const [formError, setFormError] = useState("");
  const [authorError, setAuthorError] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [authorSubmitting, setAuthorSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [busyAuthorId, setBusyAuthorId] = useState(null);
  const [editingBook, setEditingBook] = useState(null);

  const loadStats = useCallback(async (signal) => {
    setLoadingStats(true);
    try {
      const data = await fetchStats(signal);
      setStats(data);
    } catch (err) {
      if (err.name !== "AbortError") {
        setActionError(err.message);
      }
    } finally {
      setLoadingStats(false);
    }
  }, []);

  const loadAuthors = useCallback(async (signal) => {
    setLoadingAuthors(true);
    try {
      const data = await fetchAuthors(signal);
      setAuthors(data);
    } catch (err) {
      if (err.name !== "AbortError") {
        setAuthorError(err.message);
      }
    } finally {
      setLoadingAuthors(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadBooks() {
      setLoadingBooks(true);
      setBooksError("");
      try {
        const { items, total } = await fetchBooks(filters, controller.signal);
        setBooks(items);
        setTotalBooks(total);
      } catch (err) {
        if (err.name !== "AbortError") {
          setBooksError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingBooks(false);
        }
      }
    }

    loadBooks();

    return () => {
      controller.abort();
    };
  }, [filters]);

  useEffect(() => {
    const controller = new AbortController();
    loadStats(controller.signal);
    loadAuthors(controller.signal);
    return () => controller.abort();
  }, [loadStats, loadAuthors]);

  async function refreshListAndStats() {
    const [{ items, total }, freshStats] = await Promise.all([
      fetchBooks(filters),
      fetchStats(),
    ]);

    if (items.length === 0 && filters.page > 1) {
      setStats(freshStats);
      setFilters((prev) => ({ ...prev, page: prev.page - 1 }));
      return;
    }

    setBooks(items);
    setTotalBooks(total);
    setStats(freshStats);
  }

  async function handleCreateAuthor(payload) {
    setAuthorSubmitting(true);
    setAuthorError("");
    try {
      await createAuthor(payload);
      const freshAuthors = await fetchAuthors();
      setAuthors(freshAuthors);
      return true;
    } catch (err) {
      setAuthorError(err.message);
      return false;
    } finally {
      setAuthorSubmitting(false);
    }
  }

  async function handleUpdateAuthor(authorId, payload) {
    setBusyAuthorId(authorId);
    setAuthorError("");
    try {
      await patchAuthor(authorId, payload);
      const [freshAuthors, { items, total }] = await Promise.all([
        fetchAuthors(),
        fetchBooks(filters),
      ]);
      setAuthors(freshAuthors);
      setBooks(items);
      setTotalBooks(total);
      return true;
    } catch (err) {
      setAuthorError(err.message);
      return false;
    } finally {
      setBusyAuthorId(null);
    }
  }

  async function handleDeleteAuthor(authorId) {
    setBusyAuthorId(authorId);
    setAuthorError("");
    try {
      await deleteAuthor(authorId);
      const freshAuthors = await fetchAuthors();
      setAuthors(freshAuthors);
      if (filters.author === authorId) {
        setFilters((prev) => ({ ...prev, author: "all", page: 1 }));
      }
    } catch (err) {
      setAuthorError(err.message);
    } finally {
      setBusyAuthorId(null);
    }
  }

  async function handleFormSubmit(payload) {
    setSubmitting(true);
    setFormError("");
    setActionError("");

    try {
      if (editingBook) {
        await replaceBook(editingBook.id, payload);
        setEditingBook(null);
      } else {
        await createBook(payload);
      }

      await refreshListAndStats();
      return true;
    } catch (err) {
      setFormError(err.message);
      return false;
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleRead(book) {
    setBusyId(book.id);
    setActionError("");

    try {
      const nextRead = !book.read;
      const patchPayload = nextRead
        ? { read: true }
        : { read: false, rating: null };

      await patchBook(book.id, patchPayload);
      await refreshListAndStats();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleRate(bookId, rating) {
    setBusyId(bookId);
    setActionError("");

    try {
      await patchBook(bookId, { rating });
      await refreshListAndStats();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(bookId) {
    setBusyId(bookId);
    setActionError("");

    try {
      await deleteBook(bookId);
      if (editingBook && editingBook.id === bookId) {
        setEditingBook(null);
      }
      await refreshListAndStats();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  function handleResetFilters() {
    setFilters(DEFAULT_FILTERS);
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="header-row">
          <div>
            <h1>Reading List</h1>
            <p className="muted">
              Track books, manage authors, filter by genre or tag, and rate what
              you have read.
            </p>
          </div>

          {user && (
            <div className="user-bar">
              <span>
                Signed in as <strong>{user.email}</strong>
              </span>
              <span
                className={`role-badge ${
                  isAdmin ? "role-admin" : "role-user"
                }`}
              >
                {user.role}
              </span>
              <button
                type="button"
                className="btn-secondary btn-small"
                onClick={logout}
              >
                Log Out
              </button>
            </div>
          )}
        </div>
      </header>

      {actionError && (
        <div className="error-banner" role="alert">
          {actionError}
        </div>
      )}

      <StatsPanel stats={stats} loading={loadingStats} />

      <AuthorPanel
        authors={authors}
        loading={loadingAuthors}
        submitting={authorSubmitting}
        busyAuthorId={busyAuthorId}
        authorError={authorError}
        isAdmin={isAdmin}
        onCreateAuthor={handleCreateAuthor}
        onUpdateAuthor={handleUpdateAuthor}
        onDeleteAuthor={handleDeleteAuthor}
      />

      <BookForm
        authors={authors}
        editingBook={editingBook}
        onSubmit={handleFormSubmit}
        onCancelEdit={() => {
          setEditingBook(null);
          setFormError("");
        }}
        submitting={submitting}
        formError={formError}
      />

      <FilterBar
        filters={filters}
        authors={authors}
        onChange={setFilters}
        onReset={handleResetFilters}
      />

      <BookList
        books={books}
        total={totalBooks}
        page={filters.page}
        limit={filters.limit}
        loading={loadingBooks}
        error={booksError}
        busyId={busyId}
        onToggleRead={handleToggleRead}
        onRate={handleRate}
        onEdit={(book) => {
          setFormError("");
          setEditingBook(book);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onDelete={handleDelete}
        onPageChange={(nextPage) =>
          setFilters((prev) => ({ ...prev, page: nextPage }))
        }
        onLimitChange={(nextLimit) =>
          setFilters((prev) => ({ ...prev, limit: nextLimit, page: 1 }))
        }
      />
    </div>
  );
}

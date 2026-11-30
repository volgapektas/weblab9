export default function BookList({
  books,
  total,
  page,
  limit,
  loading,
  error,
  busyId,
  onToggleRead,
  onRate,
  onEdit,
  onDelete,
  onPageChange,
  onLimitChange,
}) {
  if (loading && books.length === 0) {
    return (
      <section className="panel">
        <h2>Books</h2>
        <p className="muted">Loading books...</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="panel">
        <h2>Books</h2>
        <div className="error-banner" role="alert">
          {error}
        </div>
      </section>
    );
  }

  if (books.length === 0) {
    return (
      <section className="panel">
        <h2>Books</h2>
        <p className="muted">No books match your current filters.</p>
      </section>
    );
  }

  const displayTotal = typeof total === "number" ? total : books.length;
  const totalPages = Math.max(1, Math.ceil(displayTotal / limit));

  return (
    <section className="panel">
      <div className="list-header">
        <h2>
          Books ({books.length} of {displayTotal})
        </h2>

        <label className="per-page-control">
          <span>Per page:</span>
          <select
            value={String(limit)}
            onChange={(e) => onLimitChange(Number(e.target.value))}
          >
            <option value="5">5</option>
            <option value="10">10</option>
            <option value="20">20</option>
          </select>
        </label>
      </div>

      <div className="book-list">
        {books.map((book) => {
          const isBusy = busyId === book.id;
          const authorName =
            typeof book.author === "string"
              ? book.author
              : book.author?.name || "Unknown author";

          return (
            <article
              key={book.id}
              className={`book-card ${book.read ? "is-read" : ""}`}
            >
              <div className="book-main">
                <div className="book-header">
                  <h3>{book.title}</h3>
                  <span className="badge">{book.genre}</span>
                  <span
                    className={`status-pill ${
                      book.read ? "pill-read" : "pill-unread"
                    }`}
                  >
                    {book.read ? "Read" : "Unread"}
                  </span>
                </div>

                <p className="book-meta">
                  by <strong>{authorName}</strong> ({book.year})
                </p>

                {Array.isArray(book.tags) && book.tags.length > 0 && (
                  <div className="tag-list">
                    {book.tags.map((tag) => (
                      <span key={tag} className="tag-badge">
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="book-rating-row">
                  <span>Rating: </span>
                  {book.read ? (
                    <select
                      aria-label={`Rating for ${book.title}`}
                      value={book.rating !== null ? String(book.rating) : ""}
                      disabled={isBusy}
                      onChange={(e) => {
                        const val = e.target.value;
                        onRate(book.id, val === "" ? null : Number(val));
                      }}
                    >
                      <option value="">Not rated</option>
                      <option value="1">1 ★</option>
                      <option value="2">2 ★★</option>
                      <option value="3">3 ★★★</option>
                      <option value="4">4 ★★★★</option>
                      <option value="5">5 ★★★★★</option>
                    </select>
                  ) : (
                    <span className="muted">Mark as read to rate</span>
                  )}
                </div>
              </div>

              <div className="book-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={isBusy}
                  onClick={() => onToggleRead(book)}
                >
                  {book.read ? "Mark Unread" : "Mark Read"}
                </button>

                <button
                  type="button"
                  className="btn-secondary"
                  disabled={isBusy}
                  onClick={() => onEdit(book)}
                >
                  Edit
                </button>

                <button
                  type="button"
                  className="btn-danger"
                  disabled={isBusy}
                  onClick={() => onDelete(book.id)}
                >
                  Delete
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <div className="pagination">
        <button
          type="button"
          className="btn-secondary"
          disabled={page <= 1 || loading}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </button>

        <span className="pagination-info">
          Page {page} of {totalPages}
        </span>

        <button
          type="button"
          className="btn-secondary"
          disabled={page >= totalPages || loading}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </button>
      </div>
    </section>
  );
}

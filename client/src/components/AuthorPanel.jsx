import { useState } from "react";

export default function AuthorPanel({
  authors,
  loading,
  submitting,
  busyAuthorId,
  authorError,
  onCreateAuthor,
  onDeleteAuthor,
}) {
  const [name, setName] = useState("");
  const [born, setBorn] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();

    const payload = { name };
    if (born.trim() !== "") {
      payload.born = Number(born);
    }

    const success = await onCreateAuthor(payload);
    if (success) {
      setName("");
      setBorn("");
    }
  }

  return (
    <section className="panel author-panel">
      <h2>Authors ({authors.length})</h2>

      {authorError && (
        <div className="error-banner" role="alert">
          {authorError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="author-form">
        <label className="field">
          <span>Author Name</span>
          <input
            type="text"
            placeholder="e.g. Orhan Pamuk"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={submitting}
          />
        </label>

        <label className="field">
          <span>Birth Year (optional)</span>
          <input
            type="number"
            placeholder="e.g. 1952"
            value={born}
            onChange={(e) => setBorn(e.target.value)}
            disabled={submitting}
          />
        </label>

        <div className="field filter-actions">
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? "Adding..." : "Add Author"}
          </button>
        </div>
      </form>

      {loading && authors.length === 0 ? (
        <p className="muted">Loading authors...</p>
      ) : authors.length === 0 ? (
        <p className="muted">No authors yet. Add an author first.</p>
      ) : (
        <div className="author-list">
          {authors.map((author) => {
            const isBusy = busyAuthorId === author.id;
            return (
              <div key={author.id} className="author-chip">
                <span>
                  <strong>{author.name}</strong>
                  {author.born ? ` (${author.born})` : ""}
                </span>
                <button
                  type="button"
                  className="btn-danger btn-small"
                  disabled={isBusy}
                  onClick={() => onDeleteAuthor(author.id)}
                >
                  {isBusy ? "..." : "Delete"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

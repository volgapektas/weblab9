import { useState } from "react";

export default function AuthorPanel({
  authors,
  loading,
  submitting,
  busyAuthorId,
  authorError,
  isAdmin,
  onCreateAuthor,
  onUpdateAuthor,
  onDeleteAuthor,
}) {
  const [name, setName] = useState("");
  const [born, setBorn] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editBorn, setEditBorn] = useState("");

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

  function startEdit(author) {
    setEditingId(author.id);
    setEditName(author.name);
    setEditBorn(author.born != null ? String(author.born) : "");
  }

  function cancelEdit() {
    setEditingId(null);
    setEditName("");
    setEditBorn("");
  }

  async function handleEditSubmit(e, authorId) {
    e.preventDefault();

    const payload = {
      name: editName,
      born: editBorn.trim() === "" ? null : Number(editBorn),
    };

    const success = await onUpdateAuthor(authorId, payload);
    if (success) {
      cancelEdit();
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
            const isEditing = isAdmin && editingId === author.id;

            if (isEditing) {
              return (
                <form
                  key={author.id}
                  className="author-chip author-edit-form"
                  onSubmit={(e) => handleEditSubmit(e, author.id)}
                >
                  <input
                    type="text"
                    aria-label="Author name"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    disabled={isBusy}
                    required
                  />
                  <input
                    type="number"
                    aria-label="Birth year"
                    placeholder="Year"
                    value={editBorn}
                    onChange={(e) => setEditBorn(e.target.value)}
                    disabled={isBusy}
                  />
                  <button
                    type="submit"
                    className="btn-primary btn-small"
                    disabled={isBusy}
                  >
                    {isBusy ? "..." : "Save"}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary btn-small"
                    disabled={isBusy}
                    onClick={cancelEdit}
                  >
                    Cancel
                  </button>
                </form>
              );
            }

            return (
              <div key={author.id} className="author-chip">
                <span>
                  <strong>{author.name}</strong>
                  {author.born ? ` (${author.born})` : ""}
                </span>
                {isAdmin && (
                  <div className="author-actions">
                    <button
                      type="button"
                      className="btn-secondary btn-small"
                      disabled={isBusy}
                      onClick={() => startEdit(author)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn-danger btn-small"
                      disabled={isBusy}
                      onClick={() => onDeleteAuthor(author.id)}
                    >
                      {isBusy ? "..." : "Delete"}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

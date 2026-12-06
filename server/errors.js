export function handleDbError(err, res, next) {
  if (err?.name === "ValidationError") {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      error: "Validation failed",
      details,
    });
  }

  if (err?.name === "CastError") {
    return res.status(400).json({
      error: `Invalid value for ${err.path || "id"}`,
    });
  }

  const code = err?.code ?? err?.cause?.code;
  if (code === 11000) {
    const keyPattern = err?.keyPattern || err?.cause?.keyPattern || {};
    let message = "A record with these values already exists";

    if (keyPattern.email) {
      message = "An account with this email already exists";
    } else if (keyPattern.name) {
      message = "An author with this name already exists";
    } else if (keyPattern.title || keyPattern.author || keyPattern.owner) {
      message = "A book with the same title and author already exists";
    }

    return res.status(409).json({ error: message });
  }

  return next(err);
}

export function notFoundHandler(req, res) {
  return res.status(404).json({ error: "Not found" });
}

export function errorHandler(err, req, res, next) {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ error: "Invalid JSON body" });
  }

  console.error(err);
  return res.status(500).json({ error: "Something went wrong" });
}

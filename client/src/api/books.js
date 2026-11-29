import { request } from "./request.js";

const VALID_SORTS = new Set(["title", "year", "rating", "createdAt"]);

export async function fetchBooks(filters = {}, signal) {
  const params = new URLSearchParams();

  if (filters.q && filters.q.trim() !== "") {
    params.set("q", filters.q.trim());
  }
  if (filters.genre && filters.genre !== "all") {
    params.set("genre", filters.genre);
  }
  if (filters.read === "true" || filters.read === "false") {
    params.set("read", filters.read);
  }
  if (filters.author && filters.author !== "all") {
    params.set("author", filters.author);
  }
  if (filters.tag && filters.tag.trim() !== "") {
    params.set("tag", filters.tag.trim().toLowerCase());
  }
  if (
    filters.sort &&
    VALID_SORTS.has(filters.sort) &&
    filters.sort !== "createdAt"
  ) {
    params.set("sort", filters.sort);
  }
  if (filters.order && filters.order !== "asc") {
    params.set("order", filters.order);
  }
  if (filters.page && Number(filters.page) > 1) {
    params.set("page", String(filters.page));
  }
  if (filters.limit) {
    params.set("limit", String(filters.limit));
  }

  const queryString = params.toString();
  const path = queryString ? `/api/books?${queryString}` : "/api/books";

  const { data, response } = await request(path, {
    method: "GET",
    signal,
    includeMeta: true,
  });

  const headerTotal = response.headers.get("X-Total-Count");
  const total = headerTotal !== null ? Number(headerTotal) : data.length;

  return { items: data, total };
}

export function fetchStats(signal) {
  return request("/api/stats", { method: "GET", signal });
}

export function createBook(bookData) {
  return request("/api/books", {
    method: "POST",
    body: bookData,
  });
}

export function replaceBook(id, bookData) {
  return request(`/api/books/${id}`, {
    method: "PUT",
    body: bookData,
  });
}

export function patchBook(id, partialData) {
  return request(`/api/books/${id}`, {
    method: "PATCH",
    body: partialData,
  });
}

export function deleteBook(id) {
  return request(`/api/books/${id}`, {
    method: "DELETE",
  });
}

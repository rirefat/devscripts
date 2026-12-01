const safeDecode = (value) => {
  if (typeof value !== "string") return "";
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

export const normalizeFilterValue = (value) => {
  return safeDecode(value).trim().toLowerCase();
};

// Filtering documents based on category
export const docFilterByCategory = (docs, category) => {
  const target = normalizeFilterValue(category);
  if (!target) return [];
  return docs.filter(
    (doc) => doc.category && normalizeFilterValue(doc.category) === target
  );
};

// Filtering documents based on tags
export const docFilterByTag = (docs, tag) => {
  const target = normalizeFilterValue(tag);
  if (!target) return [];
  return docs.filter(
    (doc) =>
      Array.isArray(doc.tags) &&
      doc.tags.some((inputTag) => normalizeFilterValue(inputTag) === target)
  );
};

// Filtering documents based on author
export const docFilterByAuthor = (docs, author) => {
  const target = normalizeFilterValue(author);
  if (!target) return [];
  return docs.filter(
    (doc) => doc.author && normalizeFilterValue(doc.author) === target
  );
};

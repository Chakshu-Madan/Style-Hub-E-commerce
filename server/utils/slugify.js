// "Women's Clothing" -> "womens-clothing"
const slugify = (text) =>
  text
    .toLowerCase()
    .trim()
    .replace(/'/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export default slugify;

export function slugify(name: string) {
  const base = name
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "atelier";
  const rand = Math.random().toString(36).slice(2, 6);
  return `${base}-${rand}`;
}

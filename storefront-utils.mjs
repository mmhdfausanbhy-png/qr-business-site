export function normalizeStoreSlug(value) {
  const slug = String(value ?? "").trim();
  if (slug.length < 3 || slug.length > 48) return "";
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ? slug : "";
}

export function visibleProducts(products, categoryId = "all") {
  if (!Array.isArray(products)) return [];
  return products.filter((product) => {
    if (!product || product.is_available !== true) return false;
    return categoryId === "all" || product.category_id === categoryId;
  });
}

export function formatBaht(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) return "—";
  return new Intl.NumberFormat("th-TH", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(amount) + " บาท";
}

export function publicBusinessType(value) {
  return ({
    restaurant: "ร้านอาหาร",
    cafe: "คาเฟ่ / เครื่องดื่ม",
    retail: "ร้านค้าทั่วไป",
    service: "ธุรกิจบริการ",
    other: "ธุรกิจ"
  })[value] ?? "ธุรกิจ";
}

import { supabase, isSupabaseConfigured } from "./supabase-client.js";
import {
  normalizeStoreSlug,
  visibleProducts,
  formatBaht,
  publicBusinessType
} from "./storefront-utils.mjs";

const storeName = document.getElementById("store-name");
const storeType = document.getElementById("store-type");
const storeDescription = document.getElementById("store-description");
const productGrid = document.getElementById("product-grid");
const categoryBar = document.getElementById("category-bar");
const pageStatus = document.getElementById("page-status");
const storeHeader = document.getElementById("store-header");

let allProducts = [];
let activeCategory = "all";

function showStatus(message, kind = "info") {
  pageStatus.textContent = message;
  pageStatus.dataset.kind = kind;
  pageStatus.hidden = false;
}

function clearStatus() {
  pageStatus.textContent = "";
  pageStatus.hidden = true;
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function renderCategories(categories) {
  categoryBar.replaceChildren();
  const options = [{ id: "all", name: "ทั้งหมด" }, ...categories];
  for (const category of options) {
    const button = createElement("button", "store-category", category.name);
    button.type = "button";
    button.dataset.categoryId = category.id;
    button.setAttribute("aria-pressed", String(category.id === activeCategory));
    categoryBar.append(button);
  }
  categoryBar.hidden = options.length <= 1;
}

function renderProducts() {
  const products = visibleProducts(allProducts, activeCategory);
  productGrid.replaceChildren();

  if (!products.length) {
    productGrid.append(createElement(
      "p",
      "store-empty",
      activeCategory === "all"
        ? "ร้านนี้ยังไม่มีเมนูที่เปิดจำหน่าย"
        : "ไม่มีสินค้าในหมวดหมู่นี้"
    ));
    return;
  }

  for (const product of products) {
    const card = createElement("article", "store-product-card");
    const category = createElement(
      "p",
      "store-product-category",
      product.category_name || "เมนูของร้าน"
    );
    const name = createElement("h2", "store-product-name", product.name);
    const description = createElement(
      "p",
      "store-product-description",
      product.description || " "
    );
    const price = createElement("p", "store-product-price", formatBaht(product.price));

    card.append(category, name, description, price);
    productGrid.append(card);
  }
}

async function loadStorefront() {
  if (!isSupabaseConfigured || !supabase) {
    showStatus("หน้าร้านยังเชื่อมต่อฐานข้อมูลไม่ได้ กรุณาติดต่อผู้ดูแลระบบ", "error");
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const slug = normalizeStoreSlug(params.get("slug"));
  if (!slug) {
    showStatus("ลิงก์ร้านค้าไม่ถูกต้อง กรุณาตรวจสอบ QR Code หรือลิงก์อีกครั้ง", "error");
    return;
  }

  showStatus("กำลังโหลดข้อมูลร้านค้า…");
  try {
    const { data: business, error: businessError } = await supabase
      .from("businesses")
      .select("id, name, slug, business_type, description")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();

    if (businessError) throw businessError;
    if (!business) {
      showStatus("ไม่พบร้านค้านี้ หรือร้านค้ายังไม่ได้เผยแพร่หน้าร้าน", "error");
      return;
    }

    const [categoryResult, productResult] = await Promise.all([
      supabase
        .from("product_categories")
        .select("id, name, sort_order")
        .eq("business_id", business.id)
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true }),
      supabase
        .from("products")
        .select("id, category_id, name, description, price, is_available, sort_order")
        .eq("business_id", business.id)
        .eq("is_available", true)
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true })
    ]);

    if (categoryResult.error) throw categoryResult.error;
    if (productResult.error) throw productResult.error;

    const categoryNames = new Map(
      (categoryResult.data ?? []).map((category) => [category.id, category.name])
    );
    allProducts = (productResult.data ?? []).map((product) => ({
      ...product,
      category_name: categoryNames.get(product.category_id) ?? ""
    }));

    storeName.textContent = business.name;
    storeType.textContent = publicBusinessType(business.business_type);
    storeDescription.textContent = business.description || "ยินดีต้อนรับสู่หน้าร้านของเรา";
    document.title = business.name + " | QR BUSINESS";
    storeHeader.hidden = false;
    clearStatus();
    renderCategories(categoryResult.data ?? []);
    renderProducts();
  } catch (error) {
    console.error("Public storefront load failed", error);
    showStatus("โหลดหน้าร้านไม่สำเร็จ กรุณาลองใหม่อีกครั้งภายหลัง", "error");
  }
}

categoryBar.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-category-id]");
  if (!button) return;
  activeCategory = button.dataset.categoryId;
  for (const item of categoryBar.querySelectorAll("button[data-category-id]")) {
    item.setAttribute("aria-pressed", String(item === button));
  }
  renderProducts();
});

loadStorefront();

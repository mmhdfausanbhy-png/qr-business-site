import { supabase, isSupabaseConfigured, configError } from "./supabase-client.js";

const currentUserElement = document.getElementById("current-user");
const storeList = document.getElementById("store-list");
const dashboardMessage = document.getElementById("dashboard-message");
const createMessage = document.getElementById("create-store-message");
const createForm = document.getElementById("create-store-form");
const createButton = document.getElementById("create-store-submit");
const signOutButton = document.getElementById("sign-out");
const nameInput = document.getElementById("store-name");
const slugInput = document.getElementById("store-slug");
const configHelp = document.getElementById("config-help");
const productStoreSelect = document.getElementById("product-store-select");
const productForm = document.getElementById("product-form");
const productNameInput = document.getElementById("product-name");
const productSkuInput = document.getElementById("product-sku");
const productDescriptionInput = document.getElementById("product-description");
const productPriceInput = document.getElementById("product-price");
const productAvailableInput = document.getElementById("product-available");
const productSubmitButton = document.getElementById("product-submit");
const productCancelEditButton = document.getElementById("product-cancel-edit");
const productFormTitle = document.getElementById("product-form-title");
const productReadOnlyNote = document.getElementById("product-readonly-note");
const productList = document.getElementById("product-list");
const productMessage = document.getElementById("product-message");
const productRefreshButton = document.getElementById("product-refresh");

let currentUser = null;
let slugWasEdited = false;
let isCreatingStore = false;
let productRoleByStore = new Map();
let selectedProductStoreId = "";
let editingProductId = null;
let isSavingProduct = false;
let productLoadSequence = 0;

function createSlugSuffix() {
  return (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2))
    .replace(/[^a-z0-9]/gi, "")
    .slice(0, 6)
    .toLowerCase() || "store1";
}

let generatedSlugSuffix = createSlugSuffix();

function message(target, text, kind = "success") {
  target.textContent = text;
  target.dataset.kind = kind;
  target.style.display = text ? "block" : "none";
}

function setFormBusy(busy) {
  isCreatingStore = busy;
  createButton.disabled = busy || !isSupabaseConfigured || !currentUser;
  createButton.textContent = busy ? "กำลังสร้างร้าน…" : "สร้างร้านค้า";
}

function makeSuggestedSlug(name) {
  const base = String(name ?? "")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 34);
  return (base || "shop") + "-" + generatedSlugSuffix;
}

function roleLabel(role) {
  return ({ owner: "เจ้าของร้าน", manager: "ผู้จัดการ", staff: "พนักงาน" })[role] ?? "สมาชิก";
}

function typeLabel(type) {
  return ({
    restaurant: "ร้านอาหาร",
    cafe: "คาเฟ่ / เครื่องดื่ม",
    retail: "ร้านค้าทั่วไป",
    service: "ธุรกิจบริการ",
    other: "ธุรกิจอื่น ๆ"
  })[type] ?? "ธุรกิจ";
}

function createStoreCard(business, role) {
  const card = document.createElement("article");
  card.className = "merchant-store-card";

  const heading = document.createElement("h3");
  heading.textContent = business.name || "ร้านค้า";

  const slug = document.createElement("p");
  slug.className = "merchant-store-meta";
  slug.textContent = "Store ID: " + business.id;

  const type = document.createElement("p");
  type.className = "merchant-store-meta";
  type.textContent = typeLabel(business.business_type) + " · " + (business.is_published ? "เผยแพร่แล้ว" : "ยังไม่เผยแพร่");

  const roleChip = document.createElement("span");
  roleChip.className = "merchant-chip";
  roleChip.textContent = roleLabel(role);

  const route = document.createElement("p");
  route.className = "merchant-store-meta";
  route.textContent = "รหัสร้าน: " + business.slug + " · หน้าร้านสาธารณะจะเปิดหลังพัฒนาระบบ QR";

  card.append(heading, slug, type, roleChip, route);
  return card;
}

async function loadStores() {
  storeList.replaceChildren();
  const loading = document.createElement("p");
  loading.className = "merchant-loading";
  loading.textContent = "กำลังโหลดร้านของบัญชีนี้…";
  storeList.append(loading);

  const { data: memberships, error: membershipError } = await supabase
    .from("business_memberships")
    .select("business_id, role")
    .eq("user_id", currentUser.id);

  if (membershipError) throw membershipError;

  if (!memberships?.length) {
    const empty = document.createElement("div");
    empty.className = "merchant-empty";
    empty.textContent = "บัญชีนี้ยังไม่มีร้านค้า เริ่มต้นได้จากแบบฟอร์มสร้างร้านทางด้านขวา";
    storeList.replaceChildren(empty);
    productRoleByStore = new Map();
    await populateProductStoreSelect([]);
    return;
  }

  const businessIds = memberships.map((membership) => membership.business_id);
  const roleByBusinessId = new Map(
    memberships.map((membership) => [membership.business_id, membership.role])
  );

  const { data: businesses, error: businessesError } = await supabase
    .from("businesses")
    .select("id, name, slug, business_type, is_published, created_at")
    .in("id", businessIds);

  if (businessesError) throw businessesError;

  productRoleByStore = roleByBusinessId;
  await populateProductStoreSelect(businesses ?? []);

  const cards = (businesses ?? []).map((business) =>
    createStoreCard(business, roleByBusinessId.get(business.id))
  );

  if (cards.length) {
    storeList.replaceChildren(...cards);
  } else {
    const empty = document.createElement("div");
    empty.className = "merchant-empty";
    empty.textContent = "ไม่พบร้านที่บัญชีนี้มีสิทธิ์เข้าถึง กรุณาโหลดหน้าใหม่หรือติดต่อผู้ดูแลระบบ";
    storeList.replaceChildren(empty);
  }
}

nameInput.addEventListener("input", () => {
  if (!slugWasEdited) slugInput.value = makeSuggestedSlug(nameInput.value);
});
slugInput.addEventListener("input", () => {
  slugWasEdited = true;
});

createForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!isSupabaseConfigured || !currentUser || isCreatingStore) return;

  const name = nameInput.value.trim();
  const slug = slugInput.value.trim().toLowerCase();
  const businessType = document.getElementById("store-type").value;

  if (name.length < 2 || name.length > 100) {
    message(createMessage, "ชื่อร้านต้องมีความยาว 2–100 ตัวอักษร", "error");
    nameInput.focus();
    return;
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length < 3 || slug.length > 48) {
    message(createMessage, "รหัสร้านต้องมี 3–48 ตัวอักษร ใช้ a-z ตัวเลข และขีดกลางเท่านั้น", "error");
    slugInput.focus();
    return;
  }

  setFormBusy(true);
  message(createMessage, "");

  try {
    const { data: businessId, error } = await supabase.rpc("create_business", {
      p_name: name,
      p_slug: slug,
      p_business_type: businessType
    });
    if (error) throw error;
    if (!businessId) throw new Error("Missing business identifier");

    createForm.reset();
    slugWasEdited = false;
    generatedSlugSuffix = createSlugSuffix();
    message(createMessage, "สร้างร้านเรียบร้อยแล้ว และกำหนดบัญชีนี้เป็นเจ้าของร้าน");
    await loadStores();
  } catch (error) {
    const raw = String(error?.message ?? "").toLowerCase();
    if (raw.includes("businesses_slug_uidx") || raw.includes("duplicate key")) {
      message(createMessage, "รหัสร้านนี้ถูกใช้แล้ว กรุณาเปลี่ยนรหัสร้าน", "error");
    } else if (raw.includes("invalid") || raw.includes("between")) {
      message(createMessage, "ข้อมูลร้านไม่ผ่านเงื่อนไข กรุณาตรวจชื่อร้าน ประเภทร้าน และรหัสร้าน", "error");
    } else {
      message(createMessage, "สร้างร้านไม่สำเร็จ กรุณาตรวจการเชื่อมต่อและลองอีกครั้ง", "error");
    }
  } finally {
    setFormBusy(false);
  }
});

signOutButton.addEventListener("click", async () => {
  signOutButton.disabled = true;
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) {
    signOutButton.disabled = false;
    message(dashboardMessage, "ออกจากระบบไม่สำเร็จ กรุณาลองอีกครั้ง", "error");
  } else {
    window.location.replace("merchant-auth.html");
  }
});


function setProductMessage(text, kind = "success") {
  message(productMessage, text, kind);
}

function currentProductRole() {
  return productRoleByStore.get(selectedProductStoreId) ?? "";
}

function canManageProducts() {
  return ["owner", "manager"].includes(currentProductRole());
}

function setProductEditorAccess() {
  const canManage = canManageProducts() && Boolean(selectedProductStoreId);
  const fields = [
    productNameInput,
    productSkuInput,
    productDescriptionInput,
    productPriceInput,
    productAvailableInput
  ];
  fields.forEach((field) => {
    field.disabled = !canManage || isSavingProduct;
  });
  productSubmitButton.disabled = !canManage || isSavingProduct;
  productCancelEditButton.disabled = isSavingProduct;
  productRefreshButton.disabled = !selectedProductStoreId;
  productReadOnlyNote.hidden = !selectedProductStoreId || canManage;
}

function resetProductForm() {
  productForm.reset();
  productAvailableInput.checked = true;
  editingProductId = null;
  productFormTitle.textContent = "เพิ่มสินค้าใหม่";
  productSubmitButton.textContent = "เพิ่มสินค้า";
  productCancelEditButton.hidden = true;
  setProductEditorAccess();
}

function populateProductStoreSelect(businesses) {
  const previousId = selectedProductStoreId;
  productStoreSelect.replaceChildren();
  for (const business of businesses) {
    const option = document.createElement("option");
    option.value = business.id;
    option.textContent = business.name + " · " + roleLabel(productRoleByStore.get(business.id));
    productStoreSelect.append(option);
  }

  selectedProductStoreId = businesses.some((business) => business.id === previousId)
    ? previousId
    : (businesses[0]?.id ?? "");
  productStoreSelect.value = selectedProductStoreId;
  productStoreSelect.disabled = !selectedProductStoreId;

  if (!selectedProductStoreId) {
    resetProductForm();
    productList.replaceChildren();
    const empty = document.createElement("div");
    empty.className = "merchant-empty";
    empty.textContent = "บัญชีนี้ยังไม่มีร้านค้าให้จัดการสินค้า";
    productList.append(empty);
    setProductMessage("");
    return;
  }

  resetProductForm();
  return loadProducts();
}

function renderProductCard(product) {
  const card = document.createElement("article");
  card.className = "merchant-product-card";

  const heading = document.createElement("div");
  heading.className = "merchant-product-card-heading";
  const title = document.createElement("h4");
  title.textContent = product.name;
  const availability = document.createElement("span");
  availability.className = product.is_available ? "merchant-chip" : "merchant-chip merchant-chip-muted";
  availability.textContent = product.is_available ? "พร้อมจำหน่าย" : "ไม่พร้อมจำหน่าย";
  heading.append(title, availability);

  const price = document.createElement("p");
  price.className = "merchant-product-price";
  price.textContent = new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: "THB",
    minimumFractionDigits: 2
  }).format(Number(product.price));

  card.append(heading, price);

  if (product.description) {
    const description = document.createElement("p");
    description.className = "merchant-product-meta";
    description.textContent = product.description;
    card.append(description);
  }
  if (product.sku) {
    const sku = document.createElement("p");
    sku.className = "merchant-product-meta";
    sku.textContent = "รหัสสินค้า: " + product.sku;
    card.append(sku);
  }

  if (canManageProducts()) {
    const actions = document.createElement("div");
    actions.className = "merchant-product-card-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "merchant-secondary";
    editButton.textContent = "แก้ไข";
    editButton.addEventListener("click", () => {
      editingProductId = product.id;
      productNameInput.value = product.name ?? "";
      productSkuInput.value = product.sku ?? "";
      productDescriptionInput.value = product.description ?? "";
      productPriceInput.value = String(product.price);
      productAvailableInput.checked = Boolean(product.is_available);
      productFormTitle.textContent = "แก้ไขสินค้า";
      productSubmitButton.textContent = "บันทึกการแก้ไข";
      productCancelEditButton.hidden = false;
      setProductEditorAccess();
      productNameInput.focus();
      setProductMessage("กำลังแก้ไขสินค้า: " + product.name, "info");
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "merchant-danger";
    deleteButton.textContent = "ลบ";
    deleteButton.addEventListener("click", () => deleteProduct(product));
    actions.append(editButton, deleteButton);
    card.append(actions);
  }
  return card;
}

async function loadProducts() {
  const storeId = selectedProductStoreId;
  const requestSequence = ++productLoadSequence;
  productList.replaceChildren();
  const loading = document.createElement("p");
  loading.className = "merchant-loading";
  loading.textContent = "กำลังโหลดสินค้า…";
  productList.append(loading);
  setProductEditorAccess();

  if (!storeId) return;
  const { data: products, error } = await supabase
    .from("products")
    .select("id, business_id, name, description, sku, price, is_available, created_at, sort_order")
    .eq("business_id", storeId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (requestSequence !== productLoadSequence || storeId !== selectedProductStoreId) return;
  if (error) {
    productList.replaceChildren();
    setProductMessage("โหลดสินค้าไม่สำเร็จ กรุณาตรวจการเชื่อมต่อและสิทธิ์ RLS", "error");
    return;
  }

  if (!products?.length) {
    const empty = document.createElement("div");
    empty.className = "merchant-empty";
    empty.textContent = "ยังไม่มีสินค้าในร้านนี้ เริ่มเพิ่มสินค้าได้จากแบบฟอร์ม";
    productList.replaceChildren(empty);
    setProductMessage("");
    return;
  }

  const cards = products.map(renderProductCard);
  productList.replaceChildren(...cards);
  setProductMessage("แสดงสินค้า " + products.length + " รายการ");
}

productStoreSelect.addEventListener("change", async () => {
  selectedProductStoreId = productStoreSelect.value;
  resetProductForm();
  setProductMessage("");
  await loadProducts();
});

productForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!canManageProducts() || isSavingProduct || !selectedProductStoreId) return;

  const name = productNameInput.value.trim();
  const sku = productSkuInput.value.trim();
  const description = productDescriptionInput.value.trim();
  const rawPrice = productPriceInput.value.trim();
  const price = Number(rawPrice);

  if (name.length < 1 || name.length > 120) {
    setProductMessage("ชื่อสินค้าต้องมีความยาว 1–120 ตัวอักษร", "error");
    productNameInput.focus();
    return;
  }
  if (sku.length > 64 || description.length > 500) {
    setProductMessage("รหัสสินค้าหรือรายละเอียดมีความยาวเกินกำหนด", "error");
    return;
  }
  if (!rawPrice || !Number.isFinite(price) || price < 0 || price > 9999999999.99 ||
      Math.abs(price * 100 - Math.round(price * 100)) > 0.000001) {
    setProductMessage("กรุณากรอกราคาเป็นตัวเลขตั้งแต่ 0 บาท และไม่เกิน 2 ตำแหน่งทศนิยม", "error");
    productPriceInput.focus();
    return;
  }

  const wasEditing = Boolean(editingProductId);
  const payload = {
    business_id: selectedProductStoreId,
    name,
    sku: sku || null,
    description: description || null,
    price,
    is_available: productAvailableInput.checked
  };

  isSavingProduct = true;
  setProductEditorAccess();
  setProductMessage("");
  try {
    let result;
    if (editingProductId) {
      result = await supabase
        .from("products")
        .update(payload)
        .eq("id", editingProductId)
        .eq("business_id", selectedProductStoreId)
        .select("id")
        .maybeSingle();
    } else {
      result = await supabase
        .from("products")
        .insert(payload)
        .select("id")
        .maybeSingle();
    }

    if (result.error) throw result.error;
    if (!result.data?.id) {
      throw new Error("ไม่พบสินค้าหรือบัญชีนี้ไม่มีสิทธิ์จัดการสินค้า");
    }
    resetProductForm();
    setProductMessage(wasEditing ? "บันทึกการแก้ไขสินค้าแล้ว" : "เพิ่มสินค้าเรียบร้อยแล้ว");
    await loadProducts();
  } catch (error) {
    const raw = String(error?.message ?? "").toLowerCase();
    if (raw.includes("products_business_sku_uidx") || raw.includes("duplicate key")) {
      setProductMessage("รหัสสินค้านี้ถูกใช้แล้วในร้านเดียวกัน กรุณาเปลี่ยนรหัส", "error");
    } else if (raw.includes("row-level security") || raw.includes("permission")) {
      setProductMessage("บัญชีนี้ไม่มีสิทธิ์จัดการสินค้าในร้านที่เลือก", "error");
    } else {
      setProductMessage("บันทึกสินค้าไม่สำเร็จ กรุณาตรวจข้อมูลและลองอีกครั้ง", "error");
    }
  } finally {
    isSavingProduct = false;
    setProductEditorAccess();
  }
});

async function deleteProduct(product) {
  if (!canManageProducts() || isSavingProduct || !selectedProductStoreId) return;
  const confirmed = window.confirm("ต้องการลบสินค้า “" + product.name + "” ใช่หรือไม่? การลบนี้ไม่สามารถย้อนกลับได้");
  if (!confirmed) return;

  isSavingProduct = true;
  setProductEditorAccess();
  setProductMessage("");
  try {
    const { data, error } = await supabase
      .from("products")
      .delete()
      .eq("id", product.id)
      .eq("business_id", selectedProductStoreId)
      .select("id")
      .maybeSingle();
    if (error) throw error;
    if (!data?.id) throw new Error("Product not found or access denied");
    if (editingProductId === product.id) resetProductForm();
    setProductMessage("ลบสินค้าเรียบร้อยแล้ว");
    await loadProducts();
  } catch (error) {
    setProductMessage("ลบสินค้าไม่สำเร็จ หรือบัญชีนี้ไม่มีสิทธิ์จัดการสินค้า", "error");
  } finally {
    isSavingProduct = false;
    setProductEditorAccess();
  }
}

productCancelEditButton.addEventListener("click", () => {
  resetProductForm();
  setProductMessage("ยกเลิกการแก้ไขแล้ว", "info");
});

productRefreshButton.addEventListener("click", () => loadProducts());

if (!isSupabaseConfigured) {
  configHelp.hidden = false;
  createButton.disabled = true;
  signOutButton.disabled = true;
  currentUserElement.textContent = "ยังไม่ได้เชื่อมบัญชีร้านค้า";
  message(dashboardMessage, configError, "info");
  storeList.replaceChildren();
} else {
  supabase.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT") window.location.replace("merchant-auth.html");
  });

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) {
    currentUserElement.textContent = "ตรวจสอบ session ไม่สำเร็จ";
    setFormBusy(true);
    message(dashboardMessage, "ตรวจสอบสถานะบัญชีไม่ได้ กรุณาโหลดหน้านี้อีกครั้ง", "error");
  } else if (!sessionData.session) {
    window.location.replace("merchant-auth.html");
  } else {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      currentUserElement.textContent = "ยืนยันบัญชีไม่สำเร็จ";
      setFormBusy(true);
      message(dashboardMessage, "ไม่สามารถยืนยันบัญชีกับ Supabase ได้ กรุณาตรวจการเชื่อมต่อแล้วโหลดหน้าใหม่", "error");
    } else {
      currentUser = data.user;
      currentUserElement.textContent = currentUser.email || "บัญชีที่เข้าสู่ระบบ";
      setFormBusy(false);
      try {
        await loadStores();
      } catch (error) {
        storeList.replaceChildren();
        message(dashboardMessage, "โหลดข้อมูลร้านไม่ได้ กรุณาตรวจสอบสิทธิ์ RLS และการเชื่อมต่อฐานข้อมูล", "error");
      }
    }
  }
}

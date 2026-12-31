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

let currentUser = null;
let slugWasEdited = false;
let isCreatingStore = false;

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

import { supabase, isSupabaseConfigured, configError, authCallbackUrl } from "./supabase-client.js";

const form = document.getElementById("auth-form");
const emailInput = document.getElementById("auth-email");
const passwordInput = document.getElementById("auth-password");
const confirmInput = document.getElementById("auth-confirm");
const emailGroup = document.getElementById("email-group");
const passwordGroup = document.getElementById("password-group");
const confirmGroup = document.getElementById("confirm-group");
const submitButton = document.getElementById("auth-submit");
const messageBox = document.getElementById("auth-message");
const title = document.getElementById("auth-title");
const description = document.getElementById("auth-description");
const tabs = document.getElementById("auth-tabs");
const forgotLink = document.getElementById("forgot-link");
const resendLink = document.getElementById("resend-link");
const backLink = document.getElementById("back-link");
const configHelp = document.getElementById("config-help");

let mode = new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery"
  ? "recovery"
  : "signin";
let isBusy = false;

function showMessage(message, kind = "success") {
  messageBox.textContent = message;
  messageBox.dataset.kind = kind;
  messageBox.style.display = message ? "block" : "none";
}

function setBusy(busy) {
  isBusy = busy;
  submitButton.disabled = busy || !isSupabaseConfigured;
  submitButton.textContent = busy ? "กำลังดำเนินการ…" : buttonTextForMode();
}

function buttonTextForMode() {
  return ({
    signin: "เข้าสู่ระบบ",
    signup: "สร้างบัญชีร้านค้า",
    forgot: "ส่งลิงก์ตั้งรหัสผ่านใหม่",
    resend: "ส่งอีเมลยืนยันอีกครั้ง",
    recovery: "บันทึกรหัสผ่านใหม่"
  })[mode];
}

function setMode(nextMode, notice = "") {
  mode = nextMode;
  const normalMode = mode === "signin" || mode === "signup";
  tabs.hidden = !normalMode;
  document.querySelectorAll("[data-mode]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
  });

  emailGroup.hidden = mode === "recovery";
  passwordGroup.hidden = mode === "forgot" || mode === "resend";
  confirmGroup.hidden = mode !== "signup" && mode !== "recovery";
  forgotLink.hidden = mode !== "signin";
  resendLink.hidden = mode !== "signin";
  backLink.hidden = mode !== "forgot" && mode !== "recovery" && mode !== "resend";

  emailInput.required = mode !== "recovery";
  passwordInput.required = mode !== "forgot" && mode !== "resend";
  confirmInput.required = mode === "signup" || mode === "recovery";
  passwordInput.minLength = mode === "signin" ? 1 : 10;
  passwordInput.autocomplete = mode === "signin" ? "current-password" : "new-password";
  passwordInput.value = "";
  confirmInput.value = "";

  title.textContent = ({
    signin: "ยินดีต้อนรับ",
    signup: "สร้างบัญชีร้านค้า",
    forgot: "ตั้งรหัสผ่านใหม่",
    resend: "ยืนยันอีเมลอีกครั้ง",
    recovery: "กำหนดรหัสผ่านใหม่"
  })[mode];

  description.textContent = ({
    signin: "เข้าสู่ระบบเพื่อจัดการร้านค้าของคุณ",
    signup: "ใช้อีเมลที่คุณเข้าถึงได้จริง เพื่อรับลิงก์ยืนยันบัญชี",
    forgot: "กรอกอีเมลที่ใช้สมัคร แล้วเราจะส่งลิงก์สำหรับตั้งรหัสผ่านใหม่",
    resend: "กรอกอีเมลที่ใช้สมัครเพื่อขอส่งลิงก์ยืนยันบัญชีอีกครั้ง",
    recovery: "ตั้งรหัสผ่านใหม่อย่างน้อย 10 ตัวอักษร"
  })[mode];

  document.getElementById("password-label").textContent =
    mode === "recovery" ? "รหัสผ่านใหม่" : "รหัสผ่าน";

  setBusy(false);
  if (notice) showMessage(notice, "info");
  else showMessage("");
}

function safeAuthError(error, context) {
  const raw = String(error?.message ?? "").toLowerCase();
  if (raw.includes("invalid login credentials")) {
    return "อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบแล้วลองอีกครั้ง";
  }
  if (raw.includes("email not confirmed")) {
    return "กรุณายืนยันอีเมลจากกล่องจดหมายก่อนเข้าสู่ระบบ";
  }
  if (raw.includes("password should be at least") || raw.includes("weak password")) {
    return "รหัสผ่านยังไม่ผ่านเงื่อนไขความปลอดภัย กรุณาใช้รหัสผ่านที่ยาวขึ้น";
  }
  if (raw.includes("rate limit") || raw.includes("too many requests")) {
    return "มีการส่งคำขอถี่เกินไป กรุณาลองใหม่ภายหลัง";
  }
  if (raw.includes("duplicate key") || raw.includes("already registered")) {
    return "ไม่สามารถสร้างบัญชีได้ กรุณาตรวจข้อมูล หรือเข้าสู่ระบบหากเคยสมัครแล้ว";
  }
  if (context === "signup") {
    return "สมัครสมาชิกไม่สำเร็จ กรุณาตรวจอีเมลและรหัสผ่าน แล้วลองอีกครั้ง";
  }
  if (context === "recovery") {
    return "เปลี่ยนรหัสผ่านไม่สำเร็จ กรุณาเปิดลิงก์ล่าสุดจากอีเมลอีกครั้ง";
  }
  if (context === "resend") {
    return "ส่งอีเมลยืนยันไม่สำเร็จ กรุณาตรวจอีเมลและลองใหม่ภายหลัง";
  }
  return "ดำเนินการไม่สำเร็จ กรุณาตรวจการเชื่อมต่อและลองอีกครั้ง";
}

function redirectToDashboard() {
  window.location.replace("merchant-dashboard.html");
}

document.querySelectorAll("[data-mode]").forEach((button) => {
  button.addEventListener("click", () => setMode(button.dataset.mode));
});

forgotLink.addEventListener("click", () => {
  setMode("forgot");
  emailInput.focus();
});

resendLink.addEventListener("click", () => {
  setMode("resend");
  emailInput.focus();
});

backLink.addEventListener("click", () => {
  setMode("signin");
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!isSupabaseConfigured || isBusy) return;

  const email = emailInput.value.trim().toLowerCase();
  const password = passwordInput.value;
  const confirmPassword = confirmInput.value;

  if ((mode === "signin" || mode === "signup" || mode === "forgot" || mode === "resend") &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showMessage("กรุณากรอกอีเมลให้ถูกต้อง", "error");
    emailInput.focus();
    return;
  }

  if ((mode === "signup" || mode === "recovery") && password.length < 10) {
    showMessage("รหัสผ่านต้องมีอย่างน้อย 10 ตัวอักษร", "error");
    passwordInput.focus();
    return;
  }

  if ((mode === "signup" || mode === "recovery") && password !== confirmPassword) {
    showMessage("รหัสผ่านทั้งสองช่องไม่ตรงกัน", "error");
    confirmInput.focus();
    return;
  }

  setBusy(true);
  showMessage("");

  try {
    if (mode === "signin") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      redirectToDashboard();
      return;
    }

    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: authCallbackUrl() }
      });
      if (error) throw error;

      if (data.session) {
        redirectToDashboard();
        return;
      }

      setMode("signin", "ส่งอีเมลยืนยันแล้ว กรุณาเปิดกล่องจดหมายและกดลิงก์ยืนยันก่อนเข้าสู่ระบบ");
      return;
    }

    if (mode === "forgot") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: authCallbackUrl()
      });
      if (error) throw error;
      setMode("signin", "หากอีเมลนี้มีบัญชีอยู่ ระบบจะส่งลิงก์ตั้งรหัสผ่านใหม่ให้ กรุณาตรวจกล่องจดหมายและโฟลเดอร์สแปม");
      return;
    }

    if (mode === "resend") {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: authCallbackUrl() }
      });
      if (error) throw error;
      setMode("signin", "หากบัญชีนี้ต้องยืนยันอีเมล ระบบจะส่งลิงก์ยืนยันให้อีกครั้ง กรุณาตรวจกล่องจดหมายและโฟลเดอร์สแปม");
      return;
    }

    if (mode === "recovery") {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      await supabase.auth.signOut({ scope: "local" });
      setMode("signin", "เปลี่ยนรหัสผ่านสำเร็จ กรุณาเข้าสู่ระบบด้วยรหัสผ่านใหม่");
      return;
    }
  } catch (error) {
    showMessage(safeAuthError(error, mode), "error");
  } finally {
    setBusy(false);
  }
});

if (!isSupabaseConfigured) {
  configHelp.hidden = false;
  submitButton.disabled = true;
  showMessage(configError, "info");
} else {
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY") {
      setMode("recovery", "ตรวจพบลิงก์ตั้งรหัสผ่านใหม่แล้ว กรุณากำหนดรหัสผ่าน");
      return;
    }
    if (event === "SIGNED_IN" && session && mode !== "recovery") {
      redirectToDashboard();
    }
  });

  const hashParams = new URLSearchParams(window.location.hash.slice(1));
  const authError = hashParams.get("error_description");
  if (authError) {
    showMessage("ลิงก์ยืนยันไม่สมบูรณ์หรือหมดอายุ กรุณาขอลิงก์ใหม่", "error");
    history.replaceState(null, "", window.location.pathname + window.location.search);
  }

  if (mode === "recovery") {
    setMode("recovery", "ตั้งรหัสผ่านใหม่ด้วยลิงก์ที่ส่งไปยังอีเมลของคุณ");
  } else {
    const { data, error } = await supabase.auth.getSession();
    if (!error && data.session) redirectToDashboard();
    else setMode("signin");
  }
}

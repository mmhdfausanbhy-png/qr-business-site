import { createClient } from "https://esm.sh/@supabase/supabase-js@2.121.0";

let suppliedConfig = null;
try {
  const configModule = await import("./supabase-config.js");
  suppliedConfig = configModule.supabaseConfig ?? null;
} catch (error) {
  // A missing local config is an expected first-run state.
}

function validateConfig(config) {
  if (!config || typeof config !== "object") {
    return "ไม่พบไฟล์ supabase-config.js กรุณาคัดลอกไฟล์ตัวอย่างและใส่ Project URL กับ Publishable key ก่อนใช้งาน";
  }

  const urlValue = String(config.url ?? "").trim();
  const keyValue = String(config.publishableKey ?? "").trim();
  if (!urlValue || !keyValue || keyValue.includes("REPLACE_WITH")) {
    return "กรุณากรอก Project URL และ Publishable key ใน supabase-config.js";
  }

  try {
    const url = new URL(urlValue);
    const localHost = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (url.protocol !== "https:" && !(localHost && url.protocol === "http:")) {
      return "Project URL ต้องใช้ HTTPS ยกเว้น local development";
    }
  } catch {
    return "รูปแบบ Project URL ไม่ถูกต้อง";
  }

  return "";
}

export const configError = validateConfig(suppliedConfig);
export const isSupabaseConfigured = !configError;

export const supabase = isSupabaseConfigured
  ? createClient(
      String(suppliedConfig.url).trim().replace(/\/$/, ""),
      String(suppliedConfig.publishableKey).trim(),
      {
        auth: {
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: true
        }
      }
    )
  : null;

export function authCallbackUrl() {
  return new URL("./merchant-auth.html", window.location.href).href;
}

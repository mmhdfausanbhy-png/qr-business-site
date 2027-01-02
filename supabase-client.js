import { createClient } from "https://esm.sh/@supabase/supabase-js@2.121.0";

let suppliedConfig = null;
try {
  const localConfigModule = await import("./supabase-config.js");
  suppliedConfig = localConfigModule.supabaseConfig ?? null;
} catch {
  // Local override is optional; use the tracked public development config below.
}

if (!suppliedConfig) {
  const publicConfigModule = await import("./supabase-config.public.js");
  suppliedConfig = publicConfigModule.supabaseConfig ?? null;
}

function validateConfig(config) {
  if (!config || typeof config !== "object") {
    return "ไม่พบการตั้งค่า Supabase กรุณาตรวจไฟล์ supabase-config.public.js";
  }

  const urlValue = String(config.url ?? "").trim();
  const keyValue = String(config.publishableKey ?? "").trim();
  if (!urlValue || !keyValue || keyValue.includes("REPLACE_WITH")) {
    return "กรุณากรอก Project URL และ Modern Publishable key ในไฟล์ตั้งค่า Supabase";
  }

  if (!keyValue.startsWith("sb_publishable_")) {
    return "ต้องใช้ Modern Publishable key ที่ขึ้นต้นด้วย sb_publishable_ เท่านั้น ห้ามใช้ Secret key";
  }

  try {
    const url = new URL(urlValue);
    const localHost = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (url.protocol !== "https:" && !(localHost && url.protocol === "http:")) {
      return "Project URL ต้องใช้ HTTPS ยกเว้น local development";
    }
    if (!localHost && !url.hostname.endsWith(".supabase.co")) {
      return "Project URL ต้องเป็นโดเมน Supabase ที่ถูกต้อง";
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

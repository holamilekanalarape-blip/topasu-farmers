export const LIMITS = {
  name: 80,
  email: 254,
  phone: 16,
  password: 128,
  farmName: 80,
  farmLocation: 120,
  city: 80,
  region: 40,
  address: 160,
  bio: 400,
  notes: 500,
  reviewNote: 500,
  listingName: 80,
  description: 500,
  unit: 40,
  social: 200,
  purpose: 80,
  crop: 40,
  category: 40,
} as const;

export type SocialNetwork = "facebook" | "instagram" | "x" | "tiktok";

const SOCIAL_HOSTS: Record<SocialNetwork, string[]> = {
  facebook: ["facebook.com", "www.facebook.com", "m.facebook.com", "fb.com", "www.fb.com"],
  instagram: ["instagram.com", "www.instagram.com"],
  x: ["x.com", "www.x.com", "twitter.com", "www.twitter.com"],
  tiktok: ["tiktok.com", "www.tiktok.com", "vm.tiktok.com"],
};

const SOCIAL_BASE: Record<SocialNetwork, string> = {
  facebook: "https://www.facebook.com/",
  instagram: "https://www.instagram.com/",
  x: "https://x.com/",
  tiktok: "https://www.tiktok.com/@",
};

export function normalizePhone(value: string) {
  return value.trim().replace(/[\s()-]/g, "");
}

export function e164Error(value: string, required = true) {
  const phone = normalizePhone(value);
  if (!phone) return required ? "Enter a phone number in international format, like +15550100." : "";
  if (phone.length > LIMITS.phone) return "Keep the phone number under 16 characters.";
  if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
    return "Use international format, starting with + and the country code.";
  }
  return "";
}

export function whatsappLink(value: string) {
  const phone = normalizePhone(value);
  if (/^\+[1-9]\d{7,14}$/.test(phone)) return `https://wa.me/${phone.slice(1)}`;
  return "";
}

export function parseWhatsapp(value: string) {
  const raw = value.trim();
  if (!raw) return { value: "", error: "" };
  if (raw.length > LIMITS.social) return { value: "", error: "Keep the WhatsApp contact under 200 characters." };
  if (hasUnsafeUrlText(raw)) return { value: "", error: "Enter a WhatsApp number or a https://wa.me link." };

  const asPhone = normalizePhone(raw);
  if (/^\+[1-9]\d{7,14}$/.test(asPhone)) return { value: asPhone, error: "" };

  const url = parseHttpsUrl(raw);
  if (!url) return { value: "", error: "Enter a WhatsApp number in international format, or a https://wa.me link." };
  const host = url.hostname.toLowerCase();
  if (!["wa.me", "api.whatsapp.com", "whatsapp.com", "www.whatsapp.com"].includes(host)) {
    return { value: "", error: "WhatsApp links must use wa.me or whatsapp.com." };
  }
  const digits = `${url.pathname}${url.search}`.replace(/\D/g, "");
  if (!/^[1-9]\d{7,14}$/.test(digits)) {
    return { value: "", error: "That WhatsApp link does not include a valid phone number." };
  }
  return { value: `+${digits}`, error: "" };
}

export function parseSocial(network: SocialNetwork, value: string) {
  const raw = value.trim();
  if (!raw) return { value: "", error: "" };
  if (raw.length > LIMITS.social) return { value: "", error: "Keep this link under 200 characters." };
  if (hasUnsafeUrlText(raw)) return { value: "", error: "Enter a profile handle or an https link." };

  if (!/^https?:\/\//i.test(raw) && !raw.includes("://")) {
    const handle = raw.replace(/^@/, "");
    if (!/^[A-Za-z0-9._]{1,50}$/.test(handle)) {
      return { value: "", error: "Use a short handle, or paste the full https profile link." };
    }
    return { value: `${SOCIAL_BASE[network]}${handle}`, error: "" };
  }

  const url = parseHttpsUrl(raw);
  if (!url) return { value: "", error: "Use an https profile link." };
  if (!SOCIAL_HOSTS[network].includes(url.hostname.toLowerCase())) {
    return { value: "", error: `Use a ${network === "x" ? "X" : network} profile link.` };
  }
  url.hash = "";
  url.username = "";
  url.password = "";
  return { value: url.toString().replace(/\/$/, ""), error: "" };
}

function hasUnsafeUrlText(value: string) {
  return /[\s<>"'`]/.test(value) || /javascript:/i.test(value) || /data:/i.test(value) || value.includes("\\");
}

function parseHttpsUrl(value: string) {
  try {
    const url = new URL(value.startsWith("http://") ? `https://${value.slice(7)}` : value);
    if (url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    return url;
  } catch {
    return null;
  }
}

export type FieldErrors = Record<string, string>;

export function required(value: string, label: string) {
  if (!value.trim()) return `${label} is required.`;
  return "";
}

export function emailError(value: string) {
  const email = value.trim().toLowerCase();
  if (!email) return "Enter your email address.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Enter a valid email address, like name@example.com.";
  return "";
}

export function passwordError(value: string) {
  if (!value) return "Enter a password.";
  if (value.length < 8) return "Use at least 8 characters.";
  if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) return "Include at least one letter and one number.";
  return "";
}

export function phoneError(value: string) {
  const phone = value.trim();
  if (!phone) return "Enter a phone number.";
  if (!/^[+0-9][0-9\s-]{7,18}$/.test(phone)) return "Enter a phone number with 8 to 15 digits.";
  return "";
}

export function positiveInt(value: string, label: string, min: number, max: number) {
  const trimmed = value.trim();
  if (!trimmed) return `${label} is required.`;
  if (!/^\d+$/.test(trimmed)) return `${label} must be a whole number.`;
  const number = Number(trimmed);
  if (number < min || number > max) return `${label} must be between ${min.toLocaleString("en-NG")} and ${max.toLocaleString("en-NG")}.`;
  return "";
}

export function positiveNumber(value: string, label: string, min: number, max: number) {
  const trimmed = value.trim();
  if (!trimmed) return `${label} is required.`;
  const number = Number(trimmed);
  if (!Number.isFinite(number)) return `${label} must be a number.`;
  if (number < min || number > max) return `${label} must be between ${min} and ${max}.`;
  return "";
}

export function firstError(errors: FieldErrors) {
  return Object.values(errors).find(Boolean) ?? "";
}

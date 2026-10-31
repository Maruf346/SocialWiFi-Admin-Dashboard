const UNLABELED_KEYS = new Set([
  "message",
  "detail",
  "error",
  "errors",
  "data",
  "non_field_errors",
  "nonFieldErrors",
  "__all__",
]);

const IGNORED_KEYS = new Set(["success", "status", "status_code"]);

const humanizeKey = (key) => {
  const words = key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim();

  return words ? `${words[0].toUpperCase()}${words.slice(1)}` : "";
};

const collectMessages = (value, fieldName, messages, seen) => {
  if (value === null || value === undefined || typeof value === "boolean") return;

  if (typeof value === "string" || typeof value === "number") {
    const text = String(value).trim();
    if (!text) return;

    const label = fieldName && !UNLABELED_KEYS.has(fieldName) ? humanizeKey(fieldName) : "";
    const message = label ? `${label}: ${text}` : text;

    if (!seen.has(message)) {
      seen.add(message);
      messages.push(message);
    }
    return;
  }

  if (Array.isArray(value)) {
    value.forEach((item) => collectMessages(item, fieldName, messages, seen));
    return;
  }

  if (typeof value !== "object") return;

  const entries = Object.entries(value).filter(([key]) => !IGNORED_KEYS.has(key));
  entries.forEach(([key, nestedValue]) => {
    const nestedField = UNLABELED_KEYS.has(key) ? fieldName : key;
    collectMessages(nestedValue, nestedField, messages, seen);
  });
};

export const getApiErrorMessage = (data, fallback = "Request failed") => {
  const messages = [];
  collectMessages(data, undefined, messages, new Set());
  return messages.length > 0 ? messages.join(" ") : fallback;
};

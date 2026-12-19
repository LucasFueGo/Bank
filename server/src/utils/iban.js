export const normalizeIban = (str) =>
  (str ?? "").replace(/\s/g, "").toUpperCase();

export const isValidIbanFormat = (iban) =>
  /^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(iban);
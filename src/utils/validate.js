// Fungsi validasi sederhana yang dipakai di route.

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FREQUENCIES = ["daily", "weekly"];
const HABIT_STATUSES = ["active", "inactive"];
const LOG_STATUSES = ["completed", "skipped"];

const isNonEmptyString = (value, max) =>
  typeof value === "string" &&
  value.trim().length > 0 &&
  value.trim().length <= max;

const isValidEmail = value =>
  typeof value === "string" &&
  value.length <= 255 &&
  EMAIL_REGEX.test(value.trim());

// Bilangan bulat positif dalam rentang [min, max]
const isIntInRange = (value, min, max) => {
  const number = Number(value);
  return Number.isInteger(number) && number >= min && number <= max;
};

// Tanggal YYYY-MM-DD yang benar-benar ada di kalender (menolak 2025-02-31)
const isValidDate = value => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
};

module.exports = {
  FREQUENCIES,
  HABIT_STATUSES,
  LOG_STATUSES,
  isNonEmptyString,
  isValidEmail,
  isIntInRange,
  isValidDate
};

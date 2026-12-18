import { UNITS } from './constants.js';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

/** Turns a backend path such as /uploads/a.png into a full image URL. */
export function imageUrl(path) {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return API_BASE + path;
}

/** 100.00 -> "100", 12.50 -> "12.5", with thousands separators. */
export function formatQty(value) {
  if (value === null || value === undefined || value === '') return '-';
  const n = Number(value);
  if (Number.isNaN(n)) return '-';
  return n.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

export function unitShort(unit) {
  return UNITS.find((u) => u.value === unit)?.short || (unit || '').toLowerCase();
}

export function qtyWithUnit(value, unit) {
  return `${formatQty(value)} ${unitShort(unit)}`;
}

export function formatMoney(value) {
  if (value === null || value === undefined || value === '') return '-';
  return Number(value).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
}

export function formatDate(value) {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(value) {
  if (!value) return '-';
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

/** LIKE_NEW -> "Like new", AWAITING_COLLECTION -> "Awaiting collection" */
export function humanize(value) {
  if (!value) return '';
  const text = String(value).replace(/_/g, ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function initials(name) {
  if (!name) return '?';
  return name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
}

/** Value for <input type="datetime-local"> from now plus some days. */
export function defaultSchedule(daysAhead = 2) {
  const d = new Date(Date.now() + daysAhead * 86400000);
  d.setMinutes(0, 0, 0);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
}

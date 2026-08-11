import { randomUUID } from 'node:crypto';

export function uuid(): string {
  return randomUUID();
}

export function bookingNo(): string {
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `BK-${stamp}-${randomUUID().slice(0, 8).toUpperCase()}`;
}

export function orderNo(): string {
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `OR-${stamp}-${randomUUID().slice(0, 8).toUpperCase()}`;
}

export function paymentNo(): string {
  return `PAY-${randomUUID().slice(0, 12).toUpperCase()}`;
}

export function ticketNo(): string {
  return `TK-${randomUUID().slice(0, 12).toUpperCase()}`;
}

export function memberNo(): string {
  return `MM-${Date.now().toString().slice(-8)}${Math.floor(Math.random() * 100)}`;
}

export function waitingToken(): string {
  return `WL-${randomUUID().slice(0, 8).toUpperCase()}`;
}

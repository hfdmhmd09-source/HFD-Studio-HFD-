/* خطوات الصفحة: بطاقة واحدة مفتوحة في كل مرة؛ الحالة مشتركة وتُحفظ في الهاتف (بلا طلبات) */
import { useSyncExternalStore } from 'react';
const KEY = 'hfd_step';
let cur = '';
try { cur = localStorage.getItem(KEY) ?? 'text'; } catch { cur = 'text'; }
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const save = () => { try { localStorage.setItem(KEY, cur); } catch { /* تجاهل */ } };
export const openStep = (id: string) => { if (cur !== id) { cur = id; save(); emit(); } };
export const toggleStep = (id: string) => { cur = cur === id ? '' : id; save(); emit(); };
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
const get = () => cur;
export const useStep = (): string => useSyncExternalStore(sub, get, get);

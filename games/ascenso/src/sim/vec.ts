// Vectores planos {x,y,z}. Y arriba, metros. Adelante con yaw 0 es +Z; la derecha es -X.
export interface V3 { x: number; y: number; z: number }
export const v3 = (x = 0, y = 0, z = 0): V3 => ({ x, y, z });
export const copia = (a: V3): V3 => ({ x: a.x, y: a.y, z: a.z });
export const pon = (d: V3, a: V3): V3 => { d.x = a.x; d.y = a.y; d.z = a.z; return d; };
export const suma = (a: V3, b: V3): V3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
export const resta = (a: V3, b: V3): V3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
export const por = (a: V3, k: number): V3 => ({ x: a.x * k, y: a.y * k, z: a.z * k });
/** a + b·k */
export const mas = (a: V3, b: V3, k: number): V3 => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k });
export const punto = (a: V3, b: V3): number => a.x * b.x + a.y * b.y + a.z * b.z;
export const cruz = (a: V3, b: V3): V3 => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
export const largo = (a: V3): number => Math.hypot(a.x, a.y, a.z);
export const largoH = (a: V3): number => Math.hypot(a.x, a.z);
export const dist = (a: V3, b: V3): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
export const distH = (a: V3, b: V3): number => Math.hypot(a.x - b.x, a.z - b.z);
export const unidad = (a: V3): V3 => { const l = largo(a); return l > 1e-9 ? por(a, 1 / l) : v3(); };
export const unidadH = (a: V3): V3 => { const l = largoH(a); return l > 1e-9 ? v3(a.x / l, 0, a.z / l) : v3(); };
export const mezcla = (a: V3, b: V3, t: number): V3 => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });
export const lim = (x: number, a: number, b: number): number => (x < a ? a : x > b ? b : x);
export const mirada = (yaw: number, pitch: number): V3 => v3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
export const adelante = (yaw: number): V3 => v3(Math.sin(yaw), 0, Math.cos(yaw));
export const derecha = (yaw: number): V3 => v3(-Math.cos(yaw), 0, Math.sin(yaw));
/** Diferencia de ángulos en (-π, π]. */
export const difAng = (a: number, b: number): number => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d <= -Math.PI) d += Math.PI * 2; return d; };

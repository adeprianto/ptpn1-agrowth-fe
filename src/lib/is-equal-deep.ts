/**
 * Bandingkan dua nilai isian form secara mendalam: primitif, tanggal, array,
 * dan objek biasa. Objek lain (mis. `File`) dianggap sama hanya kalau
 * objeknya persis sama, karena isinya tidak bisa dibandingkan dengan murah.
 *
 * Sengaja tidak memakai `JSON.stringify`: `undefined` dan `File` hilang di
 * sana, sehingga dua isian yang berbeda bisa dianggap sama.
 */
export function isEqualDeep(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;

  if (a instanceof Date || b instanceof Date) {
    return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();
  }

  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((item, index) => isEqualDeep(item, b[index]));
  }

  // hanya objek biasa yang dibandingkan per key
  if (!isPlainObject(a) || !isPlainObject(b)) return false;

  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;

  return keysA.every(
    (key) => Object.prototype.hasOwnProperty.call(b, key) && isEqualDeep(a[key], b[key]),
  );
}

function isPlainObject(value: object): value is Record<string, unknown> {
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

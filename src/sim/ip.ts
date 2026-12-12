const OCTET = /^(0|[1-9]\d{0,2})$/;

/** Parses a dotted-quad IPv4 string. Returns an unsigned 32-bit number, or null if invalid. */
export function parseIPv4(s: string): number | null {
  const parts = s.split('.');
  if (parts.length !== 4) return null;
  let n = 0;
  for (const part of parts) {
    if (!OCTET.test(part)) return null;
    const v = Number(part);
    if (v > 255) return null;
    n = n * 256 + v;
  }
  return n >>> 0;
}

export function formatIPv4(n: number): string {
  const u = n >>> 0;
  return [u >>> 24, (u >>> 16) & 255, (u >>> 8) & 255, u & 255].join('.');
}

/** Returns the prefix length of a contiguous mask, or null if the mask is invalid or non-contiguous. */
export function maskToPrefix(mask: string): number | null {
  const m = parseIPv4(mask);
  if (m === null) return null;
  const inverted = ~m >>> 0;
  // A contiguous mask has an inverse of the form 0...01...1, i.e. inverted + 1 is a power of two.
  if ((inverted & (inverted + 1)) !== 0) return null;
  let prefix = 0;
  for (let bit = 31; bit >= 0 && (m >>> bit) & 1; bit--) prefix++;
  return prefix;
}

export function prefixToMask(prefix: number): string {
  return formatIPv4(prefixMaskBits(prefix));
}

export function prefixMaskBits(prefix: number): number {
  return prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
}

/** True when ip and network share the same network part under mask. False if any input is invalid. */
export function inSubnet(ip: string, network: string, mask: string): boolean {
  const a = parseIPv4(ip);
  const b = parseIPv4(network);
  const prefix = maskToPrefix(mask);
  if (a === null || b === null || prefix === null) return false;
  const bits = prefixMaskBits(prefix);
  return ((a & bits) >>> 0) === ((b & bits) >>> 0);
}

export function isPrivate(ip: string): boolean {
  return (
    inSubnet(ip, '10.0.0.0', '255.0.0.0') ||
    inSubnet(ip, '172.16.0.0', '255.240.0.0') ||
    inSubnet(ip, '192.168.0.0', '255.255.0.0')
  );
}

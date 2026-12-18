import dns from 'node:dns/promises';
import net from 'node:net';

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata',
  'metadata.google.internal',
  'metadata.goog',
]);

const BLOCKED_SUFFIXES = ['.localhost', '.local', '.internal', '.home.arpa'];

function isPrivateIPv4(ip) {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }

  const [a, b] = parts;

  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8 private
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 private
  if (a === 192 && b === 0) return true; // 192.0.0.0/24 & 192.0.2.0/24
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 private
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 benchmark
  if (a >= 224) return true; // multicast & reserved (224.0.0.0 - 255.255.255.255)

  return false;
}

function isPrivateIPv6(rawIp) {
  const ip = rawIp.toLowerCase().split('%')[0];

  if (ip === '::' || ip === '::1') return true;

  // IPv4-mapped IPv6 e.g. ::ffff:127.0.0.1
  if (ip.startsWith('::ffff:')) {
    const mapped = ip.slice(7);
    if (net.isIPv4(mapped)) {
      return isPrivateIPv4(mapped);
    }
    // Hex-encoded IPv4-mapped e.g. ::ffff:7f00:1
    const hexMatch = mapped.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (hexMatch) {
      const hi = parseInt(hexMatch[1], 16);
      const lo = parseInt(hexMatch[2], 16);
      const v4 = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
      return isPrivateIPv4(v4);
    }
  }

  // Unique local (fc00::/7), link-local (fe80::/10), multicast (ff00::/8)
  if (ip.startsWith('fc') || ip.startsWith('fd')) return true;
  if (
    ip.startsWith('fe8') ||
    ip.startsWith('fe9') ||
    ip.startsWith('fea') ||
    ip.startsWith('feb')
  ) {
    return true;
  }
  if (ip.startsWith('ff')) return true;

  return false;
}

/**
 * Returns true if an IPv4 or IPv6 address belongs to loopback, private, link-local, or reserved ranges.
 */
export function isBlockedIp(ip) {
  const version = net.isIP(ip);
  if (version === 4) return isPrivateIPv4(ip);
  if (version === 6) return isPrivateIPv6(ip);
  return true;
}

/**
 * Validates that a user-supplied URL is a public HTTP/HTTPS target (SSRF protection).
 */
export async function validateExternalUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    const err = new Error('Please enter a valid API URL.');
    err.statusCode = 400;
    throw err;
  }

  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    const err = new Error(
      'Invalid URL format. Include http:// or https:// (e.g., https://jsonplaceholder.typicode.com/posts/1).'
    );
    err.statusCode = 400;
    throw err;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    const err = new Error('Only http:// and https:// URLs are permitted.');
    err.statusCode = 400;
    throw err;
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (!hostname) {
    const err = new Error('URL must include a valid hostname.');
    err.statusCode = 400;
    throw err;
  }

  if (
    BLOCKED_HOSTNAMES.has(hostname) ||
    BLOCKED_SUFFIXES.some((suffix) => hostname.endsWith(suffix))
  ) {
    const err = new Error(
      `Target host "${hostname}" is blocked by SSRF security policy.`
    );
    err.statusCode = 403;
    throw err;
  }

  // Literal IP address check
  if (net.isIP(hostname)) {
    if (isBlockedIp(hostname)) {
      const err = new Error(
        `Target IP "${hostname}" is blocked by SSRF security policy.`
      );
      err.statusCode = 403;
      throw err;
    }
    return parsed;
  }

  // DNS resolution check so hostnames pointing to private/loopback IPs are also blocked
  let records;
  try {
    records = await dns.lookup(hostname, { all: true });
  } catch {
    const err = new Error(`Could not resolve hostname "${hostname}".`);
    err.statusCode = 502;
    err.errorType = 'network';
    throw err;
  }

  if (!records || records.length === 0) {
    const err = new Error(`No DNS records found for "${hostname}".`);
    err.statusCode = 502;
    err.errorType = 'network';
    throw err;
  }

  for (const record of records) {
    if (isBlockedIp(record.address)) {
      const err = new Error(
        `Target "${hostname}" resolves to a private or internal IP and is blocked by SSRF policy.`
      );
      err.statusCode = 403;
      throw err;
    }
  }

  return parsed;
}

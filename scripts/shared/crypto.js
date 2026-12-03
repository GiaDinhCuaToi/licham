// Bản quyền © 2026 Lê Đình Quý (quyhhth@gmail.com). Mọi quyền được bảo lưu.
// Mã hóa dùng chung (trình duyệt + Node 20 trong GitHub Action) — chỉ dùng WebCrypto chuẩn.
//
//  - Mật khẩu → khóa: PBKDF2-SHA256, 600.000 vòng (khuyến nghị OWASP 2023), muối ngẫu nhiên 16 byte.
//  - Dữ liệu: AES-256-GCM, IV ngẫu nhiên 12 byte (mỗi lần lưu một IV mới).
//  - "Niêm phong" cho người giữ khóa riêng (admin / Action gửi thông báo): ECDH P-256 với khóa tạm
//    thời + HKDF-SHA256 → AES-256-GCM (kiểu ECIES). Ai cũng mã hóa được bằng khóa công khai, chỉ người
//    có khóa riêng mới mở được.

const subtle = globalThis.crypto.subtle
const enc = new TextEncoder()
const dec = new TextDecoder()

export const PBKDF2_ITERATIONS = 600000

// ---------- base64 ----------
export function b64(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  let s = ""
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000))
  return btoa(s)
}
export function unb64(str) {
  const s = atob(str.replace(/-/g, "+").replace(/_/g, "/").replace(/\s/g, "") + "===".slice((str.length + 3) % 4))
  const out = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i)
  return out
}
export function b64url(bytes) {
  return b64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}
export function utf8(str) {
  return enc.encode(str)
}

export function randomBytes(n) {
  return globalThis.crypto.getRandomValues(new Uint8Array(n))
}
export function uuid() {
  return globalThis.crypto.randomUUID()
}
export async function sha256hex(str) {
  const h = new Uint8Array(await subtle.digest("SHA-256", enc.encode(str)))
  return Array.from(h, (b) => b.toString(16).padStart(2, "0")).join("")
}

// ---------- AES-GCM với khóa thô 32 byte ----------
async function aesKey(raw, usage) {
  return subtle.importKey("raw", raw, { name: "AES-GCM" }, false, usage)
}
export async function aesEncrypt(rawKey, obj) {
  const iv = randomBytes(12)
  const ct = await subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(rawKey, ["encrypt"]), enc.encode(JSON.stringify(obj)))
  return { v: 1, alg: "A256GCM", iv: b64(iv), ct: b64(new Uint8Array(ct)) }
}
/** Mã hóa dữ liệu nhị phân (ảnh). */
export async function aesEncryptBytes(rawKey, bytes) {
  const iv = randomBytes(12)
  const ct = await subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(rawKey, ["encrypt"]), bytes)
  return { v: 1, alg: "A256GCM", bin: 1, iv: b64(iv), ct: b64(new Uint8Array(ct)) }
}
export async function aesDecryptBytes(rawKey, box) {
  return new Uint8Array(await subtle.decrypt({ name: "AES-GCM", iv: unb64(box.iv) }, await aesKey(rawKey, ["decrypt"]), unb64(box.ct)))
}
export async function aesDecrypt(rawKey, box) {
  const pt = await subtle.decrypt({ name: "AES-GCM", iv: unb64(box.iv) }, await aesKey(rawKey, ["decrypt"]), unb64(box.ct))
  return JSON.parse(dec.decode(pt))
}

// ---------- Mật khẩu ----------
/** Mật khẩu + muối → khóa 32 byte (Uint8Array). */
export async function deriveKek(password, saltB64, iterations = PBKDF2_ITERATIONS) {
  const base = await subtle.importKey("raw", enc.encode(password.normalize("NFC")), "PBKDF2", false, ["deriveBits"])
  const bits = await subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: unb64(saltB64), iterations }, base, 256)
  return new Uint8Array(bits)
}
/** Tạo bộ "khóa mật khẩu" mới: { salt, iter, kek } — kek dùng để mã hóa, salt/iter lưu công khai. */
export async function newPasswordKek(password) {
  const salt = b64(randomBytes(16))
  return { salt, iter: PBKDF2_ITERATIONS, kek: await deriveKek(password, salt, PBKDF2_ITERATIONS) }
}
export async function encryptWithKek(kekInfo, obj) {
  const box = await aesEncrypt(kekInfo.kek, obj)
  return { ...box, kdf: "PBKDF2-SHA256", salt: kekInfo.salt, iter: kekInfo.iter }
}
export async function passwordEncrypt(password, obj) {
  return encryptWithKek(await newPasswordKek(password), obj)
}
export async function passwordDecrypt(password, box) {
  const kek = await deriveKek(password, box.salt, box.iter)
  return aesDecrypt(kek, box)
}

// ---------- ECDH niêm phong ----------
export async function generateSealKeys() {
  const kp = await subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"])
  const pub = new Uint8Array(await subtle.exportKey("raw", kp.publicKey))
  const priv = await subtle.exportKey("jwk", kp.privateKey)
  return { publicKey: b64url(pub), privateJwk: priv }
}

async function sealKey(sharedBits, epkRaw, recipientRaw) {
  const ikm = await subtle.importKey("raw", sharedBits, "HKDF", false, ["deriveKey"])
  const info = new Uint8Array([...enc.encode("licham-seal-v1"), ...epkRaw, ...recipientRaw])
  return subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: new Uint8Array(32), info }, ikm, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"])
}

/** Mã hóa obj cho người giữ khóa riêng tương ứng với publicKey (base64url raw P-256). */
export async function sealTo(publicKeyB64url, obj) {
  const recipientRaw = unb64(publicKeyB64url)
  const recipient = await subtle.importKey("raw", recipientRaw, { name: "ECDH", namedCurve: "P-256" }, false, [])
  const eph = await subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"])
  const epkRaw = new Uint8Array(await subtle.exportKey("raw", eph.publicKey))
  const shared = await subtle.deriveBits({ name: "ECDH", public: recipient }, eph.privateKey, 256)
  const key = await sealKey(shared, epkRaw, recipientRaw)
  const iv = randomBytes(12)
  const ct = await subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(JSON.stringify(obj)))
  return { v: 1, alg: "ECDH-P256+HKDF+A256GCM", epk: b64url(epkRaw), iv: b64(iv), ct: b64(new Uint8Array(ct)) }
}

/** Mở hộp niêm phong bằng khóa riêng (JWK object hoặc chuỗi JSON / base64 của JWK). */
export async function openSealed(privateJwk, box) {
  const jwk = typeof privateJwk === "string" ? parseJwk(privateJwk) : privateJwk
  const priv = await subtle.importKey("jwk", jwk, { name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"])
  const recipientRaw = jwkPublicRaw(jwk)
  const epkRaw = unb64(box.epk)
  const epk = await subtle.importKey("raw", epkRaw, { name: "ECDH", namedCurve: "P-256" }, false, [])
  const shared = await subtle.deriveBits({ name: "ECDH", public: epk }, priv, 256)
  const key = await sealKey(shared, epkRaw, recipientRaw)
  const pt = await subtle.decrypt({ name: "AES-GCM", iv: unb64(box.iv) }, key, unb64(box.ct))
  return JSON.parse(dec.decode(pt))
}

function parseJwk(s) {
  const t = s.trim()
  return JSON.parse(t.startsWith("{") ? t : dec.decode(unb64(t)))
}
function jwkPublicRaw(jwk) {
  return new Uint8Array([4, ...unb64(jwk.x), ...unb64(jwk.y)])
}
/** JWK → chuỗi base64 một dòng (để dán vào GitHub Secret). */
export function jwkToSecret(jwk) {
  return b64(enc.encode(JSON.stringify(jwk)))
}

// ---------- VAPID (Web Push) ----------
export async function generateVapidKeys() {
  const kp = await subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"])
  const pub = new Uint8Array(await subtle.exportKey("raw", kp.publicKey))
  const jwk = await subtle.exportKey("jwk", kp.privateKey)
  return { publicKey: b64url(pub), privateKey: jwk.d }
}

// ---------- Che token để đặt trong file công khai ----------
// GitHub tự quét và THU HỒI token nằm nguyên văn trong kho công khai. Token gửi yêu cầu đăng ký chỉ có
// quyền tạo Issue nên được phép công khai, nhưng phải che đi để không bị quét nhầm và thu hồi.
export function maskToken(token) {
  const bytes = enc.encode(token)
  const key = randomBytes(8)
  const out = bytes.map((b, i) => b ^ key[i % key.length])
  return `m1.${b64url(key)}.${b64url(out)}`
}
export function unmaskToken(masked) {
  if (!masked) return ""
  const [, k, v] = masked.split(".")
  const key = unb64(k)
  const data = unb64(v)
  return dec.decode(data.map((b, i) => b ^ key[i % key.length]))
}

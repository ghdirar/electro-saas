// Mirrors the server-side check in public_create_trade_in_request() for
// immediate UX feedback only - the database is the source of truth.
const ALGERIAN_MOBILE_RE = /^0[5-7][0-9]{8}$/

export function isValidAlgerianMobile(phone: string): boolean {
  return ALGERIAN_MOBILE_RE.test(phone.trim())
}

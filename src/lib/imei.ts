/** Client-side mirror of the server-side is_valid_imei() SQL function (Luhn check over 15 digits). */
export function isValidImei(value: string): boolean {
  const digits = value.replace(/\D/g, '')
  if (digits.length !== 15) return false

  let total = 0
  let double = false
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = Number(digits[i])
    if (double) {
      digit *= 2
      if (digit > 9) digit -= 9
    }
    total += digit
    double = !double
  }
  return total % 10 === 0
}

const BN_DIGITS = '০১২৩৪৫৬৭৮৯'

/** Bangla digits to ASCII, spaces/dashes/brackets dropped, +880/880 prefixes folded to 0. */
export function normalizePhone(input: string): string {
  const ascii = input.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)))
  let p = ascii.replace(/[\s\-().]/g, '')
  if (p.startsWith('+880')) p = `0${p.slice(4)}`
  else if (p.startsWith('880') && p.length === 13) p = `0${p.slice(3)}`
  return p
}

/** Bangladesh mobile numbers: 01 then an operator digit 3-9, 11 digits in all. */
export function isValidPhone(normalized: string): boolean {
  return /^01[3-9]\d{8}$/.test(normalized)
}

/** 01711000000 -> 017******00. Enough to recognise, not enough to call. */
export function maskPhone(phone: string): string {
  if (phone.length < 6) return '***'
  return `${phone.slice(0, 3)}${'*'.repeat(phone.length - 5)}${phone.slice(-2)}`
}

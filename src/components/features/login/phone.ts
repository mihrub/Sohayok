const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

/** Bangla digits to ASCII, so a Bangla keyboard works. */
export function toAsciiDigits(input: string): string {
  return input.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
}

/** Strips spaces and dashes, then expects 01 followed by 9 more digits. */
export function normalizePhone(input: string): string {
  return toAsciiDigits(input).replace(/[\s-]/g, "");
}

export function isValidPhone(input: string): boolean {
  return /^01\d{9}$/.test(normalizePhone(input));
}

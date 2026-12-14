/** The calendar day of an instant in Dhaka, as YYYY-MM-DD (the API sends UTC timestamps). */
export function dhakaDay(iso: string): string {
  return new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' })
}

import { L, type Localized } from '../common/localized.js'

export const LESSON_IDS = ['hygiene', 'cooking', 'childcare', 'elder-care', 'first-aid'] as const
export type LessonId = (typeof LESSON_IDS)[number]

export const LESSONS: { id: LessonId; title: Localized; minutes: number; certificate: Localized; forServices: string[] }[] = [
  { id: 'hygiene', title: L('স্বাস্থ্যবিধি ও পরিচ্ছন্নতা', 'Hygiene and cleanliness'), minutes: 20, certificate: L('স্বাস্থ্যবিধি সনদ', 'Hygiene certificate'), forServices: ['part-time', 'instant'] },
  { id: 'cooking', title: L('নিরাপদ রান্না', 'Safe cooking'), minutes: 25, certificate: L('নিরাপদ রান্নার সনদ', 'Safe-cooking certificate'), forServices: ['daily-cook'] },
  { id: 'childcare', title: L('শিশুর যত্ন', 'Childcare'), minutes: 30, certificate: L('শিশু যত্নের সনদ', 'Childcare certificate'), forServices: ['japa'] },
  { id: 'elder-care', title: L('বয়স্কের সেবা (উন্নত)', 'Elder care (advanced)'), minutes: 30, certificate: L('বয়স্ক সেবার সনদ', 'Elder-care certificate'), forServices: ['elderly-care'] },
  { id: 'first-aid', title: L('প্রাথমিক চিকিৎসা ও কাজের অধিকার', 'First aid and workplace rights'), minutes: 25, certificate: L('প্রাথমিক চিকিৎসার সনদ', 'First-aid certificate'), forServices: [] },
]

/**
 * Each quiz has three questions with two answers; this is the position of the right
 * answer in each (the app shows the same order). The server grades: a client never
 * reports its own score.
 */
export const ANSWER_KEY: Record<LessonId, number[]> = {
  hygiene: [1, 0, 1],
  cooking: [1, 0, 1],
  childcare: [1, 0, 1],
  'elder-care': [1, 0, 1],
  'first-aid': [1, 0, 1],
}
export const PASS_MARK = 2

export function grade(lessonId: LessonId, answers: number[]): { right: number; total: number; score: number; passed: boolean } {
  const key = ANSWER_KEY[lessonId]
  const right = key.reduce((n, k, i) => n + (answers[i] === k ? 1 : 0), 0)
  return { right, total: key.length, score: Math.round((right / key.length) * 100), passed: right >= PASS_MARK }
}

/** The course that most helps this worker reach the next tier. */
export function suggestedLesson(services: string[], done: string[]): (typeof LESSONS)[number] | null {
  const open = LESSONS.filter((l) => !done.includes(l.id))
  return open.find((l) => l.forServices.some((s) => services.includes(s))) ?? open[0] ?? null
}

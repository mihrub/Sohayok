import { Inject, Injectable } from '@nestjs/common'
import { inspectImage, MAX_IMAGE_BYTES, type ImageInfo } from '../ai/image.js'
import { decide, isValidNid, normalizeNid, registryCheck, type OcrRead } from '../ai/verification.js'
import { CONFIG, type AppConfig } from '../config/env.js'
import { Clock } from '../common/clock.js'
import { nextNumber } from '../common/counters.js'
import { sha256 } from '../common/crypto.js'
import { CryptoService } from '../common/crypto.service.js'
import { badRequest, unprocessable } from '../common/errors.js'
import { bnDigits, L, type Localized } from '../common/localized.js'
import { PrismaService } from '../common/prisma.service.js'
import { ageOn, dhakaDate } from '../common/time.js'
import { ReputationService } from './reputation.service.js'

export type Upload = { buffer: Buffer; size: number }

/**
 * Stand-ins for the perception models (OCR, face match, liveness), clearly labelled
 * "simulated": the decision rules that use their output are real and tested.
 * Swap these for a contracted provider without touching anything else.
 */
export const SimulatedProviders = {
  name: 'simulated',
  /** OCR confidence falls with resolution: a small, blurry photo reads badly. */
  ocrConfidence(doc: ImageInfo, field: number): number {
    const px = Math.min(doc.width, doc.height)
    const base = px >= 900 ? 0.97 : px >= 600 ? 0.93 : px >= 400 ? 0.86 : 0.72
    return Number(Math.max(0.5, base - field * 0.01).toFixed(2))
  },
  /** Deterministic for the same pair of photos; never 1.0. */
  faceMatch(docSha: string, selfieSha: string): number {
    if (docSha === selfieSha) return 0.5
    const n = parseInt(sha256(`${docSha}:${selfieSha}`).slice(0, 6), 16) / 0xffffff
    return Number((0.82 + n * 0.15).toFixed(2))
  },
  liveness(selfie: ImageInfo, selfieSha: string, docSha: string): boolean {
    return selfieSha !== docSha && Math.min(selfie.width, selfie.height) >= 240
  },
}

const NOT_CHECKED = L('স্বয়ংক্রিয় যাচাই এখনো চালু নয়। কার্ড ও মুখ একজন মানুষকে মিলিয়ে দেখতে হবে', 'No automatic check is connected yet. A person must compare the card and the face')

type OcrKey = 'name' | 'nid' | 'dob' | 'father'
const OCR_LABELS: Record<OcrKey, Localized> = {
  name: L('নাম', 'Name'),
  nid: L('এনআইডি নম্বর', 'NID number'),
  dob: L('জন্ম তারিখ', 'Date of birth'),
  father: L('পিতার নাম', 'Father’s name'),
}
type StoredOcr = { key?: OcrKey; field: Localized; value: Localized | null; confidence: number }

/**
 * What is kept of the OCR read at rest: the name (already on the profile), the NID masked
 * to its last 3 digits, and only the confidence for the date of birth and father's name.
 * Those two live encrypted in their own columns and are decrypted when the case is opened.
 */
export function ocrAtRest(name: { bn: string; en: string }, nid: string, confidence: number[]): StoredOcr[] {
  return [
    { key: 'name', field: OCR_LABELS.name, value: L(name.bn, name.en), confidence: confidence[0] },
    { key: 'nid', field: OCR_LABELS.nid, value: L(maskNid(nid, true), maskNid(nid, false)), confidence: confidence[1] },
    { key: 'dob', field: OCR_LABELS.dob, value: null, confidence: confidence[2] },
    { key: 'father', field: OCR_LABELS.father, value: null, confidence: confidence[3] },
  ]
}

export type VerificationInput = { documentType: 'smart' | 'legacy' | 'birth' | 'passport'; name: string; nid: string; dob: string; fatherName: string }

@Injectable()
export class VerificationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly reputation: ReputationService,
    private readonly clock: Clock,
    @Inject(CONFIG) private readonly config: AppConfig,
  ) {}

  inspect(file: Upload | undefined, label: string): ImageInfo {
    if (!file) throw badRequest('upload_missing', `Add the ${label} photo.`)
    if (file.size > MAX_IMAGE_BYTES) throw badRequest('upload_too_large', 'Each photo must be 5 MB or less.')
    const info = inspectImage(file.buffer)
    if (!info) throw unprocessable('upload_type', 'Send a JPEG, PNG or WebP photo.')
    return info
  }

  /**
   * Runs every check and records the decision. The photos themselves are never stored:
   * only their SHA-256, so a reused photo can still be recognised.
   */
  async submit(workerId: string, input: VerificationInput, document: Upload | undefined, selfie: Upload | undefined) {
    const doc = this.inspect(document, 'document')
    const face = this.inspect(selfie, 'selfie')
    const nid = normalizeNid(input.nid)
    if (!isValidNid(nid)) throw badRequest('nid_invalid', 'An NID number has 10, 13 or 17 digits.')
    const today = dhakaDate(this.clock.now())
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.dob) || input.dob > today || input.dob < '1930-01-01') throw badRequest('dob_invalid', 'Enter the date of birth from the document.')
    const age = ageOn(input.dob, today)
    const docSha = sha256(document!.buffer)
    const selfieSha = sha256(selfie!.buffer)
    const nidHash = this.crypto.blindIndex(nid, 'nid')

    const [other, reused] = await Promise.all([
      this.prisma.verificationCase.findFirst({ where: { nidHash, workerId: { not: workerId } }, select: { workerId: true } }),
      this.prisma.verificationCase.findFirst({ where: { workerId: { not: workerId }, imageSha256: { hasSome: [docSha, selfieSha] } }, select: { workerId: true } }),
    ])
    const P = SimulatedProviders
    const reads: OcrRead[] = [
      { field: 'name', value: input.name, confidence: P.ocrConfidence(doc, 0) },
      { field: 'nid', value: nid, confidence: P.ocrConfidence(doc, 1) },
      { field: 'dob', value: input.dob, confidence: P.ocrConfidence(doc, 2) },
      { field: 'father', value: input.fatherName, confidence: P.ocrConfidence(doc, 3) },
    ]
    const faceMatch = P.faceMatch(docSha, selfieSha)
    const liveness = P.liveness(face, selfieSha, docSha)
    const tamper = doc.editedWith ? 'suspicious' : 'clear'
    const registry = registryCheck(nid, input.dob)
    const duplicate = !!other || !!reused
    const ai = decide({ ocr: reads, faceMatch, liveness, tamper, registry, age, duplicate })

    // The checks above are simulated, so outside the demo they can hold a person back but never clear one.
    const decision = ai.status === 'auto_approved' && !this.config.DEMO_MODE ? { status: 'needs_review' as const, flags: [NOT_CHECKED] } : ai

    const now = this.clock.now()
    const vc = await this.prisma.$transaction(async (tx) => {
      const n = await nextNumber(tx, 'verification', 10)
      const row = await tx.verificationCase.create({
        data: {
          code: `v${n}`,
          workerId,
          documentType: input.documentType,
          status: decision.status,
          nidHash,
          nidEnc: this.crypto.encrypt(nid, 'verification.nid'),
          dobEnc: this.crypto.encrypt(input.dob, 'verification.dob'),
          parentNameEnc: this.crypto.encrypt(input.fatherName, 'verification.parentName'),
          ocr: ocrAtRest({ bn: input.name, en: input.name }, nid, reads.map((r) => r.confidence)),
          faceMatch,
          liveness,
          tamper,
          registry,
          age,
          duplicate: duplicate ? 'possible' : 'none',
          duplicateOfWorkerId: other?.workerId ?? reused?.workerId ?? null,
          flags: decision.flags,
          imageSha256: [docSha, selfieSha],
          provider: P.name,
          submittedAt: now,
          ...(decision.status === 'auto_approved' ? { decidedAt: now } : {}),
        },
      })
      await tx.worker.update({
        where: { id: workerId },
        data: {
          age,
          status: decision.status === 'auto_approved' ? 'ACTIVE' : 'PENDING_VERIFICATION',
          ...(decision.status === 'auto_approved' ? { verifiedAt: now } : {}),
        },
      })
      return row
    })
    await this.reputation.recompute(workerId)
    return this.view(vc)
  }

  view(v: { code: string; status: string; ocr: unknown; faceMatch: number; liveness: boolean; tamper: string; registry: string; age: number; duplicate: string; flags: unknown; submittedAt: Date; documentType: string; policeClearanceAt: Date | null; localReferenceAt: Date | null; provider: string; dobEnc?: string | null; parentNameEnc?: string | null }) {
    const dob = v.dobEnc ? this.crypto.decrypt(v.dobEnc, 'verification.dob') : null
    const father = v.parentNameEnc ? this.crypto.decrypt(v.parentNameEnc, 'verification.parentName') : null
    const revealed: Partial<Record<OcrKey, Localized>> = { ...(dob ? { dob: L(bnDigits(dob), dob) } : {}), ...(father ? { father: L(father, father) } : {}) }
    const ocr = (v.ocr as StoredOcr[]).map((o) => ({ field: o.field, value: o.value ?? (o.key && revealed[o.key]) ?? L('—', '—'), confidence: o.confidence }))
    return {
      id: v.code,
      status: v.status.replace('_', '-') as 'auto-approved' | 'needs-review' | 'blocked-review' | 'approved' | 'rejected',
      documentType: v.documentType,
      submittedAt: v.submittedAt.toISOString(),
      ocr,
      faceMatch: v.faceMatch,
      liveness: v.liveness,
      tamper: v.tamper as 'clear' | 'suspicious',
      registry: v.registry,
      age: v.age,
      duplicate: v.duplicate as 'none' | 'possible',
      flags: v.flags as Localized[],
      police: v.policeClearanceAt?.toISOString() ?? null,
      reference: v.localReferenceAt?.toISOString() ?? null,
      provider: v.provider,
    }
  }
}

/** Shows the last 3 digits only. */
export function maskNid(nid: string, bangla: boolean): string {
  const masked = `${'•'.repeat(Math.max(0, nid.length - 3))}${nid.slice(-3)}`
  return bangla ? bnDigits(masked) : masked
}

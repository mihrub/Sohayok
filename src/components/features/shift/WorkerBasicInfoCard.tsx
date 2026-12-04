'use client'

import Image from 'next/image'
import { CircleCheck, Droplet, Home, IdCard, MapPin, Phone, PhoneCall, ShieldCheck } from 'lucide-react'
import { SectionTitle } from '@/components/features/booking/parts'
import { Tag, digits, fill } from '@/components/features/landing/parts'
import { Panel, smallText } from '@/components/features/verify/parts'
import { SUBJECT } from '@/components/features/verify/subject'
import { getDemoWorkerId, getWorker } from '@/data'
import { useLang } from '@/i18n/LanguageProvider'
import { WORKER_PROFILE } from './today'

const worker = getWorker(getDemoWorkerId())!

/**
 * Worker basic profile card on `/partner`: portrait photo, name, 5-digit worker ID,
 * blood group, phone number, NID info, emergency contact (husband), present address,
 * and permanent address.
 */
export function WorkerBasicInfoCard() {
  const { t, lang, pick } = useLang()
  const info = t.shift.workerInfo
  const name = pick(worker.name)

  const rows = [
    {
      icon: Phone,
      label: info.phone,
      value: digits(WORKER_PROFILE.phone, lang),
      extra: null,
      badge: null,
    },
    {
      icon: ShieldCheck,
      label: info.nid,
      value: pick(SUBJECT.nid),
      extra: null,
      badge: info.nidVerified,
    },
    {
      icon: PhoneCall,
      label: info.emergencyContact,
      value: pick(WORKER_PROFILE.emergencyContact.name),
      extra: digits(WORKER_PROFILE.emergencyContact.phone, lang),
      badge: null,
    },
    {
      icon: MapPin,
      label: info.presentAddress,
      value: pick(WORKER_PROFILE.presentAddress),
      extra: null,
      badge: null,
    },
    {
      icon: Home,
      label: info.permanentAddress,
      value: pick(WORKER_PROFILE.permanentAddress),
      extra: null,
      badge: null,
    },
  ]

  return (
    <section aria-labelledby="worker-info-title" data-testid="worker-basic-info" className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionTitle id="worker-info-title">{info.title}</SectionTitle>
        <Tag>{t.landing.demoData}</Tag>
      </div>

      <Panel className="grid gap-4">
        <div className="flex items-center gap-3.5">
          <div className="relative size-[72px] shrink-0 overflow-hidden rounded-2xl border-2 border-green-700/25 bg-tin-200 shadow-card">
            <Image
              src={WORKER_PROFILE.photo}
              alt={fill(info.photoAlt, { name })}
              fill
              unoptimized
              sizes="72px"
              className="object-cover object-[50%_18%]"
            />
          </div>
          <div className="grid min-w-0 gap-1.5">
            <p className="text-[19px] leading-snug font-bold text-ink [&:lang(bn)]:text-[20px]">{name}</p>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="tabular inline-flex min-h-7 items-center gap-1.5 rounded-full border border-green-700/25 bg-green-700/8 px-2.5 text-[13px] font-bold text-green-700 [&:lang(bn)]:text-[14px]">
                <IdCard aria-hidden className="size-3.5 shrink-0" />
                {info.workerId}: {pick(worker.plateId)}
              </span>
              <span className="inline-flex min-h-7 items-center gap-1 rounded-full border border-alert/30 bg-alert/8 px-2.5 text-[13px] font-bold text-alert-700 [&:lang(bn)]:text-[14px]">
                <Droplet aria-hidden className="size-3.5 shrink-0" />
                {info.bloodGroup}: {pick(WORKER_PROFILE.bloodGroup)}
              </span>
            </div>
          </div>
        </div>

        <dl className="grid gap-2.5 border-t border-tin-200 pt-3.5 sm:grid-cols-2">
          {rows.map(({ icon: Icon, label, value, extra, badge }, idx) => (
            <div
              key={label}
              className={`flex items-start gap-2.5 rounded-xl border border-tin-200 bg-tin/45 px-3.5 py-2.5 ${
                idx === rows.length - 1 ? 'sm:col-span-2' : ''
              }`}
            >
              <Icon aria-hidden className="mt-0.5 size-[18px] shrink-0 text-green-700" />
              <div className="grid min-w-0 flex-1 gap-0.5">
                <dt className={`${smallText} text-ink-muted`}>{label}</dt>
                <dd className="tabular text-[15.5px] leading-snug font-semibold text-ink [&:lang(bn)]:text-[16.5px]">
                  {value}
                  {extra ? <span className="mt-0.5 block font-medium text-ink-muted">{extra}</span> : null}
                </dd>
              </div>
              {badge ? (
                <span className={`${smallText} inline-flex shrink-0 items-center gap-1 pt-0.5 font-semibold text-ok-700`}>
                  <CircleCheck aria-hidden className="size-4" />
                  {badge}
                </span>
              ) : null}
            </div>
          ))}
        </dl>
      </Panel>
    </section>
  )
}

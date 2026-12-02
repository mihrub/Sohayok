'use client'

// Temporary primitives showcase (Task 2). Task 6 replaces this page with the landing.
import { useState } from 'react'
import { toast } from 'sonner'
import { BadgeCheck, Medal, ShieldCheck, TriangleAlert, Info } from 'lucide-react'
import { LanguageToggle } from '@/components/shell/LanguageToggle'
import { Logo } from '@/components/brand/Logo'
import { PanelBorder } from '@/components/brand/PanelBorder'
import { TrustPlate } from '@/components/brand/TrustPlate'
import { DisplayText } from '@/components/brand/DisplayText'
import { PaintedRule } from '@/components/brand/Ornament'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { Field, inputClass } from '@/components/ui/Field'
import { Progress } from '@/components/ui/Progress'
import { Sheet } from '@/components/ui/Sheet'
import { Stat } from '@/components/ui/Stat'
import { useLang } from '@/i18n/LanguageProvider'

export default function Home() {
  const { t, pick, fmt } = useLang()
  const [open, setOpen] = useState(false)
  const district = pick({ bn: 'ঢাকা মেট্রো-স', en: 'Dhaka Metro-S' })
  const plateId = pick({ bn: '১২-৩৪৫', en: '12-345' })
  const v = t.common.verbs

  return (
    <>
      <header className="surface-dark bg-green-900">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-2.5">
          <Logo size="sm" tone="green" />
          <LanguageToggle />
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-12 px-4 py-8 sm:py-12">
        <PanelBorder tone="green">
          <div className="grid items-center gap-8 lg:grid-cols-[1fr_auto]">
            <div className="grid gap-5">
              <DisplayText as="h1" className="text-[3.25rem] text-marigold sm:text-[4.5rem]">
                {t.common.brand}
              </DisplayText>
              <div className="flex flex-wrap gap-3">
                <Button variant="primary" size="lg">{v.book}</Button>
                <Button variant="ghost" size="lg">{v.continue}</Button>
              </div>
            </div>
            <div className="grid justify-items-start gap-4">
              <TrustPlate district={district} plateId={plateId} score={86} size="lg" />
              <TrustPlate district={district} plateId={plateId} score={86} size="sm" />
            </div>
          </div>
        </PanelBorder>

        <section className="grid gap-4">
          <h2 className="text-xl font-bold">Button</h2>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary">{v.book}</Button>
            <Button variant="secondary">{v.continue}</Button>
            <Button variant="ghost">{v.back}</Button>
            <Button variant="danger">{v.cancel}</Button>
            <Button variant="primary" disabled>{v.book}</Button>
            <Button variant="secondary" href="/">{v.close}</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" size="lg">{v.book}</Button>
            <Button variant="secondary" size="lg">{v.continue}</Button>
            <Button variant="ghost" size="lg">{v.back}</Button>
            <Button variant="danger" size="lg">{v.cancel}</Button>
          </div>
        </section>

        <section className="grid gap-4">
          <h2 className="text-xl font-bold">Badge</h2>
          <div className="flex flex-wrap gap-2">
            <Badge tone="ok" icon={<BadgeCheck />}>{pick({ bn: 'এনআইডি যাচাই হয়েছে', en: 'NID verified' })}</Badge>
            <Badge tone="gold" icon={<Medal />}>{pick({ bn: 'গোল্ড', en: 'Gold' })}</Badge>
            <Badge tone="silver" icon={<Medal />}>{pick({ bn: 'সিলভার', en: 'Silver' })}</Badge>
            <Badge tone="bronze" icon={<Medal />}>{pick({ bn: 'ব্রোঞ্জ', en: 'Bronze' })}</Badge>
            <Badge tone="info" icon={<Info />}>{pick({ bn: 'তথ্য', en: 'Info' })}</Badge>
            <Badge tone="alert" icon={<TriangleAlert />}>{pick({ bn: 'সতর্কতা', en: 'Alert' })}</Badge>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          <Card>
            <Stat
              label={pick({ bn: 'যাচাই করা কর্মী', en: 'Workers verified' })}
              value={fmt.num(1284)}
              delta={fmt.pct(0.12)}
              history={[3, 5, 4, 8, 9, 12, 11, 15]}
            />
          </Card>
          <Card className="grid content-start gap-5">
            <Progress value={3} max={8} label={pick({ bn: 'যাচাইয়ের ধাপ', en: 'Verification step' })} />
            <Progress value={86} label={pick({ bn: 'আস্থা', en: 'Trust' })} />
          </Card>
          <Card>
            <Field
              label={pick({ bn: 'মোবাইল নম্বর', en: 'Mobile number' })}
              hint={pick({ bn: 'ওটিপি এই নম্বরে যাবে', en: 'We send the OTP to this number' })}
            >
              <input className={inputClass} inputMode="tel" placeholder="01XXXXXXXXX" />
            </Field>
          </Card>
        </section>

        <section className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => setOpen(true)}>
            <ShieldCheck aria-hidden />
            Sheet
          </Button>
          <Button variant="ghost" onClick={() => toast.error(pick({ bn: 'উচ্চ রক্তচাপ', en: 'High BP' }), { description: 'Toast' })}>
            Toast
          </Button>
        </section>

        <PaintedRule tone="tin" />

        <PanelBorder tone="tin">
          <DisplayText as="h2" className="text-[2.5rem] text-green-700">
            {t.common.brand}
          </DisplayText>
        </PanelBorder>
      </main>

      <Sheet open={open} onOpenChange={setOpen} title={t.common.brand} description={t.common.synthetic}>
        <div className="grid gap-4 pb-2">
          <TrustPlate district={district} plateId={plateId} score={86} size="lg" />
          <Button variant="primary" size="lg" onClick={() => setOpen(false)}>
            {v.close}
          </Button>
        </div>
      </Sheet>
    </>
  )
}

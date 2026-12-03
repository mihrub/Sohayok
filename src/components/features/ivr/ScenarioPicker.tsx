'use client'

import { PhoneCall, PhoneMissed, Siren, TriangleAlert } from 'lucide-react'
import { Segmented } from '@/components/features/booking/parts'
import { useLang } from '@/i18n/LanguageProvider'
import { SCENARIO_IDS, type ScenarioId } from './call'

const ICONS = { confirm: PhoneCall, problem: TriangleAlert, checkin: PhoneMissed, sos: Siren }

/** The four calls the demo can place. Choosing one resets the phone. */
export function ScenarioPicker({ value, onChange }: { value: ScenarioId; onChange: (id: ScenarioId) => void }) {
  const { t } = useLang()
  const s = t.ivr.scenarios
  return (
    <Segmented
      name="ivr-scenario"
      legend={s.legend}
      size="lg"
      value={value}
      onChange={onChange}
      options={SCENARIO_IDS.map((id) => ({ value: id, label: s[id], icon: ICONS[id] }))}
    />
  )
}

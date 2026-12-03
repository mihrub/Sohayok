'use client'

import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { Drawer } from 'vaul'
import { useLang } from '@/i18n/LanguageProvider'
import { useInPhoneColumn } from './PhoneColumn'

/** Inside a phone shell the sheet is the column's width; from lg it is centred on the column, not the viewport. */
const phoneColumn = 'max-w-(--phone-width) lg:left-(--phone-offset)'

type SheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description?: ReactNode
  className?: string
  /** `alertdialog` for an urgent confirmation (SOS). */
  role?: 'dialog' | 'alertdialog'
  /** `right`: a full-height side drawer for wide screens (admin tables). */
  side?: 'bottom' | 'right'
  children?: ReactNode
}

/** Bottom sheet (vaul). Drag the handle or the header down to dismiss. Lines up with the phone column inside the app shells. */
export function Sheet({ open, onOpenChange, title, description, className = '', role, side = 'bottom', children }: SheetProps) {
  const { t } = useLang()
  const inPhone = useInPhoneColumn()
  const right = side === 'right'
  const frame = right
    ? 'inset-y-0 right-0 h-full w-full max-w-[32rem] border-l border-tin-300'
    : `inset-x-0 bottom-0 mx-auto max-h-[88dvh] w-full ${inPhone ? phoneColumn : 'max-w-xl'} rounded-t-[20px] border border-b-0 border-tin-300`
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} direction={right ? 'right' : 'bottom'}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-ink/45" />
        <Drawer.Content
          {...(description ? {} : { 'aria-describedby': undefined })}
          {...(role ? { role } : {})}
          className={`fixed z-50 flex flex-col bg-tin-50 text-ink shadow-raised outline-none ${frame} ${className}`.trim()}
        >
          {right ? null : <Drawer.Handle className="mt-2.5! mb-1! h-1.5! w-11! bg-tin-300! opacity-100!" />}
          <div className={`flex items-start gap-3 px-5 pb-3 ${right ? 'border-b border-tin-300 pt-4' : 'pt-2'}`}>
            <div className="min-w-0 flex-1 pt-1.5">
              <Drawer.Title className="text-lg font-bold leading-snug text-ink">{title}</Drawer.Title>
              {description ? (
                <Drawer.Description className="mt-1 text-[15px] leading-snug text-ink-muted">
                  {description}
                </Drawer.Description>
              ) : null}
            </div>
            <Drawer.Close
              aria-label={t.common.verbs.close}
              className="press -mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-ink/6 hover:text-ink"
            >
              <X aria-hidden className="size-5" />
            </Drawer.Close>
          </div>
          <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] ${right ? 'pt-4' : ''}`}>
            {children}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}

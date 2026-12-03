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
  children?: ReactNode
}

/** Bottom sheet (vaul). Drag the handle or the header down to dismiss. Lines up with the phone column inside the app shells. */
export function Sheet({ open, onOpenChange, title, description, className = '', role, children }: SheetProps) {
  const { t } = useLang()
  const inPhone = useInPhoneColumn()
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-ink/45" />
        <Drawer.Content
          {...(description ? {} : { 'aria-describedby': undefined })}
          {...(role ? { role } : {})}
          className={`fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[88dvh] w-full ${inPhone ? phoneColumn : 'max-w-xl'} flex-col rounded-t-[20px] border border-b-0 border-tin-300 bg-tin-50 text-ink shadow-raised outline-none ${className}`.trim()}
        >
          <Drawer.Handle className="mt-2.5! mb-1! h-1.5! w-11! bg-tin-300! opacity-100!" />
          <div className="flex items-start gap-3 px-5 pt-2 pb-3">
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
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            {children}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}

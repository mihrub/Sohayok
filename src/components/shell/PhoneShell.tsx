"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleHelp } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { useLang } from "@/i18n/LanguageProvider";
import { LanguageToggle } from "./LanguageToggle";
import { isActive, type NavItem } from "./NavLinks";
import { SyntheticNote } from "./SyntheticNote";

type PhoneShellProps = {
  area: "customerArea" | "partnerArea" | "supportArea";
  tabs: NavItem[];
  children: React.ReactNode;
};

/**
 * Phone-width column for the customer and partner apps. On wide screens it sits
 * centred on the green ground with the logo and tagline beside it.
 */
export function PhoneShell({ area, tabs, children }: PhoneShellProps) {
  const { t } = useLang();
  const pathname = usePathname();

  return (
    <div className="surface-dark min-h-dvh bg-green-900">
      <div className="mx-auto flex min-h-dvh w-full max-w-[1000px] items-stretch justify-center gap-14 lg:px-8">
        <aside className="hidden w-80 shrink-0 flex-col justify-center lg:flex">
          <Logo size="md" tone="green" />
          <p className="mt-5 max-w-[16rem] text-lg leading-snug text-tin/85">
            {t.shell.tagline}
          </p>
          <p className="mt-6 text-sm font-semibold tracking-wide text-marigold uppercase">
            {t.shell[area]}
          </p>
        </aside>

        <div className="relative flex min-h-dvh w-full max-w-[440px] flex-col bg-tin text-ink shadow-raised lg:my-0">
          <a
            href="#content"
            className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-marigold focus:px-3 focus:py-2 focus:font-semibold focus:text-ink"
          >
            {t.shell.skipToContent}
          </a>
          <header className="surface-dark sticky top-0 z-30 flex items-center justify-between gap-3 bg-green-900 px-4 py-2">
            <div className="min-w-0">
              <Logo size="sm" tone="green" />
              <p className="mt-0.5 text-xs leading-tight text-tin/80">
                {t.shell[area]}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <Link
                href="/support"
                aria-current={
                  pathname.replace(/\/$/, "") === "/support"
                    ? "page"
                    : undefined
                }
                className="press inline-flex min-h-11 items-center gap-1.5 min-w-11 justify-center rounded-full px-2.5 text-sm font-semibold no-underline hover:bg-tin/10"
              >
                <CircleHelp aria-hidden className="size-[18px]" />
                <span className="sr-only sm:not-sr-only">
                  {t.common.nav.help}
                </span>
              </Link>
              <LanguageToggle />
            </div>
          </header>

          <main id="content" className="flex-1 px-4 pt-5 pb-8">
            {children}
          </main>

          <footer
            className={`border-t border-tin-300 px-4 pt-4 md:pb-4 ${tabs.length > 0 ? "pb-24" : "pb-32"}`}
          >
            <SyntheticNote />
          </footer>

          {tabs.length > 0 ? (
            <nav
              aria-label={t.shell.tabs}
              className="sticky bottom-0 z-30 grid border-t border-tin-300 bg-tin-50 pb-[env(safe-area-inset-bottom)]"
              style={{
                gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))`,
              }}
            >
              {tabs.map((item) => {
                const active = isActive(pathname, item);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`press relative flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 pt-1.5 pb-1 text-[13px] leading-tight no-underline ${
                      active
                        ? "font-bold text-green-700"
                        : "font-medium text-ink-muted hover:text-ink"
                    }`}
                  >
                    {active ? (
                      <span
                        aria-hidden
                        className="absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-marigold"
                      />
                    ) : null}
                    <Icon
                      aria-hidden
                      className="size-[22px]"
                      strokeWidth={active ? 2.4 : 2}
                    />
                    <span>{item.label(t)}</span>
                  </Link>
                );
              })}
            </nav>
          ) : null}
        </div>
      </div>
    </div>
  );
}

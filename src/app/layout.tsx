import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "@fontsource-variable/bricolage-grotesque/opsz.css";
import "@fontsource-variable/anek-bangla";
import "@fontsource-variable/alegreya";
import "@fontsource/tiro-bangla/400.css";
import "./globals.css";
import { Toaster } from "sonner";
import { CircleCheck, Info, TriangleAlert, OctagonAlert } from "lucide-react";
import { DemoSwitcher } from "@/components/shell/DemoSwitcher";
import { LanguageProvider } from "@/i18n/LanguageProvider";
import { LANG_STORAGE_KEY } from "@/i18n/types";
import { DEMO } from "@/lib/config";

export const metadata: Metadata = {
  title: "Shohayok",
  description: "Shohayok, a verified home-care marketplace in Dhaka.",
};

export const viewport: Viewport = {
  // The browser bar cannot read CSS variables: this is --color-teal from globals.css, by value.
  themeColor: "#194c48",
};

const toastIcon = "size-5 shrink-0";

// The server HTML is always Bangla. When English is saved, mark <html> before first paint so the
// Bangla copy and the toggle never flash; LanguageProvider clears the mark once React shows English.
// The timeout is a safety net in case the app's JS never runs.
const langBootScript = `(function(){try{if(localStorage.getItem(${JSON.stringify(LANG_STORAGE_KEY)})==="en"){var d=document.documentElement;d.lang="en";d.setAttribute("data-lang-pending","");setTimeout(function(){d.removeAttribute("data-lang-pending")},3000)}}catch(e){}})()`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Set by src/proxy.ts: the Content-Security-Policy only runs inline scripts that carry it.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="bn" suppressHydrationWarning>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: langBootScript }} />
      </head>
      <body className="min-h-dvh">
        <LanguageProvider>
          {children}
          {DEMO ? <DemoSwitcher /> : null}
        </LanguageProvider>
        <Toaster
          position="top-center"
          richColors={false}
          gap={10}
          offset={16}
          mobileOffset={12}
          style={
            {
              fontFamily: "var(--font-sans)",
              "--normal-bg": "var(--color-tin-50)",
              "--normal-text": "var(--color-ink)",
              "--normal-border": "var(--color-tin-300)",
              "--border-radius": "12px",
            } as React.CSSProperties
          }
          icons={{
            success: <CircleCheck className={`${toastIcon} text-ok`} aria-hidden />,
            info: <Info className={`${toastIcon} text-sky-700`} aria-hidden />,
            warning: <TriangleAlert className={`${toastIcon} text-marigold-600`} aria-hidden />,
            error: <OctagonAlert className={`${toastIcon} text-alert`} aria-hidden />,
          }}
          toastOptions={{
            classNames: {
              toast: "shadow-raised! text-[15px]! leading-snug! gap-3! px-4! py-3.5!",
              title: "font-semibold!",
              description: "text-ink-muted! text-sm!",
            },
          }}
        />
      </body>
    </html>
  );
}

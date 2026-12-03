import type { Metadata, Viewport } from "next";
import "@fontsource/galada/400.css";
import "@fontsource/shrikhand/400.css";
import "@fontsource-variable/anek-bangla";
import "./globals.css";
import { Toaster } from "sonner";
import { CircleCheck, Info, TriangleAlert, OctagonAlert } from "lucide-react";
import { DemoSwitcher } from "@/components/shell/DemoSwitcher";
import { LanguageProvider } from "@/i18n/LanguageProvider";

export const metadata: Metadata = {
  title: "Shohayok",
  description: "Shohayok, a verified home-care marketplace in Dhaka.",
};

export const viewport: Viewport = {
  // The browser bar cannot read CSS variables: this is --color-green-900 from globals.css, by value.
  themeColor: "#0B3B2E",
};

const toastIcon = "size-5 shrink-0";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn">
      <body className="min-h-dvh">
        <LanguageProvider>
          {children}
          <DemoSwitcher />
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

"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { inputClass } from "@/components/ui/Field";
import { useLang } from "@/i18n/LanguageProvider";
import { toBanglaDigits } from "@/i18n/format";
import { toAsciiDigits } from "./phone";

export const DEMO_OTP = "482913";
const LENGTH = 6;
const AUTOFILL_MS = 800;

type Props = {
  phone: string;
  otp: string;
  onChange: (otp: string) => void;
  onVerify: () => void;
  onChangeNumber: () => void;
};

/** Six boxes. The demo code lands 800ms after the step opens, as if the SMS had arrived. */
export function OtpStep({
  phone,
  otp,
  onChange,
  onVerify,
  onChangeNumber,
}: Props) {
  const { t, lang, fmt } = useLang();
  const local = (s: string) => (lang === "bn" ? toBanglaDigits(s) : s);
  const c = t.login.otp;
  const [autofilled, setAutofilled] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [pending, setPending] = useState(otp.length === 0);
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const otpRef = useRef(otp);
  useEffect(() => {
    otpRef.current = otp;
  }, [otp]);

  useEffect(() => {
    if (otpRef.current.length > 0) return;
    const id = window.setTimeout(() => {
      // Never overwrite digits the person has already typed.
      if (otpRef.current.length === 0) {
        onChange(DEMO_OTP);
        setAutofilled(true);
      }
      setPending(false);
    }, AUTOFILL_MS);
    return () => window.clearTimeout(id);
    // Runs once per visit to this step.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setDigits = (value: string, from: number) => {
    const digits = toAsciiDigits(value).replace(/\D/g, "");
    const chars = otp.padEnd(LENGTH, " ").split("");
    for (let i = 0; i < digits.length && from + i < LENGTH; i++)
      chars[from + i] = digits[i];
    // Boxes fill left to right; a gap (space) ends the code.
    onChange(chars.join("").trimEnd().replace(/ .*/, ""));
    setWrong(false);
    refs.current[
      Math.min(from + Math.max(digits.length, 1), LENGTH - 1)
    ]?.focus();
  };

  const ready = otp.length === LENGTH;

  return (
    <div className="grid gap-5">
      <p className="text-[15px] text-ink-muted">
        {c.sentTo}{" "}
        <span className="tabular font-semibold text-ink">{local(phone)}</span>
      </p>

      <div
        role="group"
        aria-label={c.groupLabel}
        data-otp
        className="grid grid-cols-6 gap-2"
      >
        {Array.from({ length: LENGTH }, (_, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            aria-label={`${c.digit} ${fmt.num(i + 1)}`}
            aria-invalid={wrong || undefined}
            aria-describedby={wrong ? "otp-error" : "otp-status"}
            value={otp[i] ? local(otp[i]) : ""}
            onChange={(e) => setDigits(e.target.value.slice(-1) || "", i)}
            onPaste={(e) => {
              e.preventDefault();
              setDigits(e.clipboardData.getData("text"), 0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && !otp[i])
                refs.current[i - 1]?.focus();
              if (e.key === "Backspace" && otp[i]) {
                e.preventDefault();
                onChange(otp.slice(0, i));
              }
            }}
            className={`${inputClass} tabular !px-0 text-center text-xl font-semibold`}
          />
        ))}
      </div>

      <p
        id="otp-status"
        role="status"
        className="min-h-5 text-sm font-medium text-ok-700"
      >
        {autofilled ? c.autofilled : pending ? c.waiting : ""}
      </p>
      {wrong ? (
        <p
          id="otp-error"
          role="alert"
          className="-mt-3 text-sm font-medium text-alert-700"
        >
          {c.wrong}
        </p>
      ) : null}

      <Button
        size="lg"
        className="w-full"
        disabled={!ready}
        onClick={() => {
          if (otp === DEMO_OTP) onVerify();
          else setWrong(true);
        }}
      >
        {c.verify}
      </Button>
      <Button variant="ghost" onClick={onChangeNumber} className="w-full">
        {c.change}
      </Button>
    </div>
  );
}

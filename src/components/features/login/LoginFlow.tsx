"use client";

import { useEffect, useReducer, useRef } from "react";
import { ArrowLeft } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import { LanguageToggle } from "@/components/shell/LanguageToggle";
import { useLang } from "@/i18n/LanguageProvider";
import { ConsentStep } from "./ConsentStep";
import { OtpStep } from "./OtpStep";
import { PhoneStep } from "./PhoneStep";
import { normalizePhone } from "./phone";
import { ROLES, ROLE_HOME, RoleStep, type Role } from "./RoleStep";

type Step = "phone" | "otp" | "role" | "consent";
const STEPS: readonly Step[] = ["phone", "otp", "role", "consent"];

type State = { step: Step; phone: string; otp: string; role: Role | null };
type Action =
  | { type: "phoneSubmitted"; phone: string }
  | { type: "otpChanged"; otp: string }
  | { type: "otpVerified" }
  | { type: "roleSelected"; role: Role }
  | { type: "roleConfirmed" }
  | { type: "changeNumber" }
  | { type: "back" };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "phoneSubmitted":
      return {
        ...state,
        step: "otp",
        phone: normalizePhone(action.phone),
        otp: "",
      };
    case "otpChanged":
      return { ...state, otp: action.otp };
    case "otpVerified":
      return state.step === "otp" ? { ...state, step: "role" } : state;
    case "roleSelected":
      return { ...state, role: action.role };
    case "roleConfirmed":
      return state.role ? { ...state, step: "consent" } : state;
    case "changeNumber":
      return { ...state, step: "phone", otp: "" };
    case "back":
      return state.step === "role"
        ? { ...state, step: "otp" }
        : state.step === "consent"
          ? { ...state, step: "role" }
          : state;
  }
}

function parseRole(value: string | null): Role | null {
  return ROLES.find((r) => r === value) ?? null;
}

export function LoginFlow() {
  const { t, fmt } = useLang();
  const router = useRouter();
  const params = useSearchParams();
  const [state, dispatch] = useReducer(reducer, {
    step: "phone",
    phone: "",
    otp: "",
    role: parseRole(params.get("role")),
  });
  const headingRef = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  const l = t.login;

  // Move focus to the new step's heading, but not on first load.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [state.step]);

  const index = STEPS.indexOf(state.step);
  const title = {
    phone: l.phone.title,
    otp: l.otp.title,
    role: l.role.title,
    consent: l.consent.title,
  }[state.step];

  return (
    <div className="surface-dark flex min-h-dvh flex-col bg-green-900 px-4 pt-2 pb-32 md:pb-10">
      <header className="mx-auto flex w-full max-w-md items-center justify-between gap-3">
        <Logo size="md" tone="green" />
        <LanguageToggle />
      </header>

      <main
        id="content"
        className="mx-auto flex w-full max-w-md flex-1 flex-col justify-start py-4 md:justify-center md:py-6"
      >
        <div className="rounded-2xl bg-tin-50 p-4 text-ink shadow-raised md:p-7">
          <div className="flex min-h-11 items-center justify-between gap-3">
            <p className="tabular text-sm font-semibold text-green-700">
              {l.step
                .replace("{n}", fmt.num(index + 1))
                .replace("{total}", fmt.num(STEPS.length))}
            </p>
            {state.step === "role" || state.step === "consent" ? (
              <button
                type="button"
                onClick={() => dispatch({ type: "back" })}
                className="press -mr-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-green-700"
              >
                <ArrowLeft aria-hidden className="size-4" />
                {t.common.verbs.back}
              </button>
            ) : null}
          </div>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="mb-4 text-2xl leading-snug font-bold outline-none"
          >
            {title}
          </h1>

          {state.step === "phone" ? (
            <PhoneStep
              initial={state.phone}
              onSubmit={(phone) => dispatch({ type: "phoneSubmitted", phone })}
            />
          ) : null}
          {state.step === "otp" ? (
            <OtpStep
              phone={state.phone}
              otp={state.otp}
              onChange={(otp) => dispatch({ type: "otpChanged", otp })}
              onVerify={() => dispatch({ type: "otpVerified" })}
              onChangeNumber={() => dispatch({ type: "changeNumber" })}
            />
          ) : null}
          {state.step === "role" ? (
            <RoleStep
              role={state.role}
              onSelect={(role) => dispatch({ type: "roleSelected", role })}
              onContinue={() => dispatch({ type: "roleConfirmed" })}
              onBack={() => dispatch({ type: "back" })}
            />
          ) : null}
          {state.step === "consent" && state.role ? (
            <ConsentStep
              role={state.role}
              onAgree={() => router.push(ROLE_HOME[state.role as Role])}
              onDecline={() => router.push("/")}
              onBack={() => dispatch({ type: "back" })}
            />
          ) : null}
        </div>
        <p className="mt-4 text-center text-[13px] leading-snug text-tin/80">
          {l.demoNote}
        </p>
      </main>
    </div>
  );
}

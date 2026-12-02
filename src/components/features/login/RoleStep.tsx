"use client";

import { House, Shield, Wrench, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useLang } from "@/i18n/LanguageProvider";

export type Role = "household" | "worker" | "admin";
export const ROLES: readonly Role[] = ["household", "worker", "admin"];
export const ROLE_HOME: Record<Role, string> = {
  household: "/app",
  worker: "/partner/join",
  admin: "/admin",
};

const icons: Record<Role, LucideIcon> = {
  household: House,
  worker: Wrench,
  admin: Shield,
};

type Props = {
  role: Role | null;
  onSelect: (r: Role) => void;
  onContinue: () => void;
  onBack: () => void;
};

export function RoleStep({ role, onSelect, onContinue }: Props) {
  const { t } = useLang();
  const c = t.login.role;
  return (
    <div className="grid gap-5">
      <p className="text-[15px] text-ink-muted">{c.hint}</p>
      <div role="radiogroup" aria-label={c.groupLabel} className="grid gap-2.5">
        {ROLES.map((r) => {
          const Icon = icons[r];
          return (
            <label
              key={r}
              className="press relative flex min-h-16 cursor-pointer items-center gap-3.5 rounded-xl border border-tin-300 bg-tin-50 px-4 py-3 transition-[border-color,background-color,box-shadow] duration-150 ease-out has-checked:border-green-700 has-checked:bg-tin-200 has-checked:shadow-[inset_0_0_0_1px_var(--color-green-700)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-green-700"
            >
              <input
                type="radio"
                name="role"
                value={r}
                checked={role === r}
                onChange={() => onSelect(r)}
                className="peer absolute inset-0 size-full cursor-pointer opacity-0"
              />
              <Icon aria-hidden className="size-6 shrink-0 text-green-700" />
              <span className="min-w-0 flex-1">
                <span className="block text-[17px] leading-tight font-bold">
                  {c[r].name}
                </span>
                <span className="block text-sm leading-snug text-ink-muted">
                  {c[r].note}
                </span>
              </span>
              <span
                aria-hidden
                className="size-5 shrink-0 rounded-full border-2 border-tin-300 transition-[border-color,background-color] duration-150 ease-out peer-checked:border-green-700 peer-checked:bg-green-700 peer-checked:shadow-[inset_0_0_0_3px_var(--color-tin-50)]"
              />
            </label>
          );
        })}
      </div>
      <Button
        size="lg"
        className="w-full"
        disabled={role === null}
        onClick={onContinue}
      >
        {c.continue}
      </Button>
    </div>
  );
}

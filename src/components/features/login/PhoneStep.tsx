"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, inputClass } from "@/components/ui/Field";
import { useLang } from "@/i18n/LanguageProvider";
import { isValidPhone } from "./phone";

type Props = { initial: string; onSubmit: (phone: string) => void };

export function PhoneStep({ initial, onSubmit }: Props) {
  const { t } = useLang();
  const c = t.login.phone;
  const [value, setValue] = useState(initial);
  const [invalid, setInvalid] = useState(false);
  const formId = useId();

  return (
    <form
      id={formId}
      noValidate
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!isValidPhone(value)) return setInvalid(true);
        setInvalid(false);
        onSubmit(value);
      }}
    >
      <Field
        label={c.label}
        hint={c.hint}
        error={invalid ? c.error : undefined}
      >
        <input
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder={c.placeholder}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (invalid) setInvalid(false);
          }}
          className={`${inputClass} tabular text-lg tracking-wide`}
        />
      </Field>
      <Button type="submit" size="lg" className="w-full">
        {c.send}
      </Button>
    </form>
  );
}

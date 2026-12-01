"use client";

import { useState, type InputHTMLAttributes } from "react";
import { Icon, type IconName } from "../icons";

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "name" | "placeholder"> {
  id: string;
  label: string;
  icon: IconName;
  error?: string;
}

/** Text input with a floating label, a leading icon, an inline error and, for passwords, a show/hide toggle. */
export function AuthField({ id, label, icon, error, type = "text", ...rest }: Props) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";

  return (
    <div>
      <div className="field" data-invalid={error ? "true" : undefined}>
        <input
          {...rest}
          id={id}
          name={id}
          type={isPassword && visible ? "text" : type}
          placeholder=" "
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="field-input"
        />
        <label htmlFor={id} className="field-label">{label}</label>
        <span aria-hidden className="field-icon"><Icon name={icon} className="size-5" /></span>
        {isPassword && (
          <button
            type="button"
            className="field-toggle"
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
            onClick={() => setVisible((v) => !v)}
          >
            <Icon name={visible ? "eyeOff" : "eye"} className="size-5" />
          </button>
        )}
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="field-error mt-1.5 flex items-start gap-1.5 text-sm text-danger">
          <Icon name="alert" className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

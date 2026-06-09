import type { InputHTMLAttributes } from "react";
import {
  formErrorClass,
  formInputClass,
  formInputDisabledClass,
  formInputErrorClass,
  formInputPlaceholderClass,
  formLabelClass,
} from "./formFieldStyles";

type FormInputProps = {
  label: string;
  error?: string;
  showPlaceholderStyles?: boolean;
} & InputHTMLAttributes<HTMLInputElement>;

function FormInput({
  label,
  error,
  showPlaceholderStyles = false,
  className = "",
  disabled,
  id,
  name,
  ...inputProps
}: FormInputProps) {
  const inputId = id ?? name;

  return (
    <label className="block" htmlFor={inputId}>
      <span className={formLabelClass}>{label}</span>
      <input
        id={inputId}
        name={name}
        disabled={disabled}
        aria-invalid={Boolean(error)}
        className={[
          formInputClass,
          disabled ? formInputDisabledClass : "",
          showPlaceholderStyles ? formInputPlaceholderClass : "",
          error ? formInputErrorClass : "",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...inputProps}
      />
      {error && <p className={formErrorClass}>{error}</p>}
    </label>
  );
}

export default FormInput;

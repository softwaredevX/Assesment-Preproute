import type { SelectHTMLAttributes } from "react";
import {
  formErrorClass,
  formInputClass,
  formInputDisabledClass,
  formLabelClass,
} from "./formFieldStyles";

export type FormSelectOption = {
  value: string;
  label: string;
};

type FormSelectProps = {
  label: string;
  error?: string;
  placeholder?: string;
  options: FormSelectOption[];
} & SelectHTMLAttributes<HTMLSelectElement>;

function FormSelect({
  label,
  error,
  placeholder,
  options,
  className = "",
  disabled,
  id,
  name,
  ...selectProps
}: FormSelectProps) {
  const selectId = id ?? name;

  return (
    <label className="block" htmlFor={selectId}>
      <span className={formLabelClass}>{label}</span>
      <select
        id={selectId}
        name={name}
        disabled={disabled}
        aria-invalid={Boolean(error)}
        className={[formInputClass, formInputDisabledClass, className]
          .filter(Boolean)
          .join(" ")}
        {...selectProps}
      >
        {placeholder !== undefined && (
          <option value="">{placeholder}</option>
        )}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && <p className={formErrorClass}>{error}</p>}
    </label>
  );
}

export default FormSelect;

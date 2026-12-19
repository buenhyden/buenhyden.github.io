import React from 'react';

interface SearchFilterInputProps {
    value: string;
    onChange: (nextValue: string) => void;
    placeholder?: string;
    ariaLabel?: string;
    clearLabel?: string;
    resultCountBadge?: string | number;
    shortcutHint?: string;
    size?: 'sm' | 'md';
    className?: string;
}
/**
 * `<SearchFilterInput />` (`@buenhyden/design-system/primitives/FormFields`)
 * Dual-theme search & filter input with leading icon, instant clear button,
 * optional tabular match count, and keyboard shortcut indicator.
 */
declare function SearchFilterInput({ value, onChange, placeholder, ariaLabel, clearLabel, resultCountBadge, shortcutHint, size, className, }: SearchFilterInputProps): React.JSX.Element;
interface TextFieldProps {
    label: string;
    value: string;
    onChange: (nextValue: string) => void;
    type?: 'text' | 'email' | 'url' | 'tel' | 'number' | 'password';
    name?: string;
    placeholder?: string;
    hint?: string;
    error?: string;
    required?: boolean;
    optionalLabel?: string;
    disabled?: boolean;
    autoComplete?: string;
    leadingAddon?: React.ReactNode;
    trailingAddon?: React.ReactNode;
    className?: string;
}
declare function TextField({ label, value, onChange, type, name, placeholder, hint, error, required, optionalLabel, disabled, autoComplete, leadingAddon, trailingAddon, className, }: TextFieldProps): React.JSX.Element;
interface TextareaFieldProps {
    label: string;
    value: string;
    onChange: (nextValue: string) => void;
    name?: string;
    rows?: number;
    maxLength?: number;
    placeholder?: string;
    hint?: string;
    error?: string;
    required?: boolean;
    optionalLabel?: string;
    disabled?: boolean;
    className?: string;
}
declare function TextareaField({ label, value, onChange, name, rows, maxLength, placeholder, hint, error, required, optionalLabel, disabled, className, }: TextareaFieldProps): React.JSX.Element;
interface SelectFieldOption<T extends string = string> {
    value: T;
    label: string;
    disabled?: boolean;
}
interface SelectFieldProps<T extends string = string> {
    label?: string;
    name?: string;
    ariaLabel?: string;
    options: readonly SelectFieldOption<T>[];
    value: T;
    onChange: (nextValue: T) => void;
    hint?: string;
    error?: string;
    required?: boolean;
    disabled?: boolean;
    size?: 'sm' | 'md';
    className?: string;
}
declare function SelectField<T extends string = string>({ label, name, ariaLabel, options, value, onChange, hint, error, required, disabled, size, className, }: SelectFieldProps<T>): React.JSX.Element;
interface SwitchToggleProps {
    checked: boolean;
    onChange: (nextChecked: boolean) => void;
    label: string;
    description?: string;
    disabled?: boolean;
    className?: string;
}
declare function SwitchToggle({ checked, onChange, label, description, disabled, className, }: SwitchToggleProps): React.JSX.Element;
interface CheckboxFieldProps {
    checked: boolean;
    onChange: (nextChecked: boolean) => void;
    label: string;
    name?: string;
    hint?: string;
    error?: string;
    required?: boolean;
    disabled?: boolean;
    className?: string;
}
/**
 * `<CheckboxField />` (`@buenhyden/design-system/primitives/FormFields`)
 * Native `<input type="checkbox">` with `>= 44px` touch hit area, combined
 * `aria-describedby` hint/error wiring, and `.ds-field-control:user-invalid` support.
 */
declare function CheckboxField({ checked, onChange, label, name, hint, error, required, disabled, className, }: CheckboxFieldProps): React.JSX.Element;
interface RadioCardOption<T extends string = string> {
    value: T;
    label: string;
    description?: string;
    badge?: string;
    disabled?: boolean;
}
interface RadioCardGroupProps<T extends string = string> {
    legend: string;
    name?: string;
    options: readonly RadioCardOption<T>[];
    value: T;
    onChange: (nextValue: T) => void;
    hint?: string;
    error?: string;
    required?: boolean;
    columns?: 1 | 2 | 3;
    className?: string;
}
/**
 * `<RadioCardGroup />` (`@buenhyden/design-system/primitives/FormFields`)
 * Semantic `<fieldset>` + `<legend>` + native `<input type="radio">` card selector
 * preserving browser arrow-key navigation, `>= 44px` touch targets, and focus-visible rings.
 */
declare function RadioCardGroup<T extends string = string>({ legend, name, options, value, onChange, hint, error, required, columns, className, }: RadioCardGroupProps<T>): React.JSX.Element;

export { CheckboxField, type CheckboxFieldProps, RadioCardGroup, type RadioCardGroupProps, type RadioCardOption, SearchFilterInput, type SearchFilterInputProps, SelectField, type SelectFieldOption, type SelectFieldProps, SwitchToggle, type SwitchToggleProps, TextField, type TextFieldProps, TextareaField, type TextareaFieldProps };

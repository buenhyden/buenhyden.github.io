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
declare function SelectField<T extends string = string>({ label, ariaLabel, options, value, onChange, hint, error, required, disabled, size, className, }: SelectFieldProps<T>): React.JSX.Element;
interface SwitchToggleProps {
    checked: boolean;
    onChange: (nextChecked: boolean) => void;
    label: string;
    description?: string;
    disabled?: boolean;
    className?: string;
}
declare function SwitchToggle({ checked, onChange, label, description, disabled, className, }: SwitchToggleProps): React.JSX.Element;

export { SearchFilterInput, type SearchFilterInputProps, SelectField, type SelectFieldOption, type SelectFieldProps, SwitchToggle, type SwitchToggleProps, TextField, type TextFieldProps, TextareaField, type TextareaFieldProps };

import React from "react";
import {cn} from "@/app/libs/utils.ts";

interface InputTOTPProps
    extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
    value: string
    forBackupCode?: boolean
    onChange: (value: string) => void
}

export const InputTOTP = ({
                              className,
                              value,
                              onChange,
                              forBackupCode,
                              ...props
                          }: InputTOTPProps) => {

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const raw = e.target.value.replace(/[^A-Za-z0-9]/g, "").slice(0, 10)
        const next = forBackupCode
            ? (raw.length > 5 ? `${raw.slice(0, 5)}-${raw.slice(5)}` : raw)
            : e.target.value.replace(/\D/g, "").slice(0, 6)
        onChange(next)
    }

    return (
        <input
            {...props}
            type="text"
            inputMode={forBackupCode ? "text" : "numeric"}
            autoComplete="one-time-code"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            value={value}
            onChange={handleChange}
            maxLength={forBackupCode ? 11 : 6}
            placeholder={forBackupCode ? "ab12C-9xzQ1" : "123456"}
            className={cn(
                'w-full text-center tracking-widest text-lg font-mono',
                'border rounded-lg px-4 py-2',
                'focus:ring-1 focus:ring-blue-600 focus:outline-none',
                className
            )}
        />
    )
}

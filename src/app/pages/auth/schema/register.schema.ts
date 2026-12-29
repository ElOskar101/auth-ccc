import { z } from 'zod'

export const registerSchema = z.object({
    fullName: z.string()
        .min(1, "register.formRules.defaultRequired")
        .max(24, "register.formRules.fullNameRule1")
        .refine(
            (value) => !/\d/.test(value),
            {
                message: "register.formRules.fullNameRule2",
            }
        )
        .trim(),
    username: z.string()
        .trim()
        .min(3, "register.formRules.usernameRule3")
        .max(30, "register.formRules.usernameRule1")
        .regex(/^[a-zA-Z0-9._-]+$/, "register.formRules.usernameRule2"),
    password: z.string()
        .min(12)
        .max(128)
        .trim()
        .regex(/[0-9]/, "register.formRules.passwordRule3")
        .regex(/[a-zA-Z]/, "register.formRules.passwordRule4")
        .refine((value) => !/\s/.test(value), {
            message: "register.formRules.passwordRule6",
        }),
    repeatedPassword: z.string().min(12).max(128).trim(),
    email: z.email("register.formRules.emailRule1").trim().max(68),
}).refine((value) => value.password === value.repeatedPassword, {
    path: ["repeatedPassword"],
    message: "register.formRules.passwordRule5",
});

export const forgotPasswordSchema = z.object({
    password: z.string()
        .min(12)
        .max(128)
        .trim()
        .regex(/[0-9]/, "register.formRules.passwordRule3")
        .regex(/[a-zA-Z]/, "register.formRules.passwordRule4")
        .refine((value) => !/\s/.test(value), {
            message: "register.formRules.passwordRule6",
        }),
    repeatedPassword: z.string().min(12).max(128).trim(),
}).refine((value) => value.password === value.repeatedPassword, {
    path: ["repeatedPassword"],
    message: "register.formRules.passwordRule5",
});

export const passwordRules = [
    {
        label: "register.formRules.passwordRule1",
        test: (v: string) => v.length <= 128,
    },
    {
        label: "register.formRules.passwordRule2",
        test: (v: string) => v.length >= 12,
    },
    {
        label: "register.formRules.passwordRule3",
        test: (v: string) => /[0-9]/.test(v),
    },
    {
        label: "register.formRules.passwordRule4",
        test: (v: string) => /[a-zA-Z]/.test(v),
    },
    {
        label: "register.formRules.passwordRule6",
        test: (v: string) => !/\s/.test(v),
    },
];

export type RegisterFormData = z.infer<typeof registerSchema>;
export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;

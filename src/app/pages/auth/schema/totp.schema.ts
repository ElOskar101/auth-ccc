import {z} from "zod";

export const totpSchema = z.object({
    code: z.string().trim(),
    backupCodeInstead: z.boolean(),
}).superRefine((value, ctx) => {
    const valid = value.backupCodeInstead
        ? /^[A-Za-z0-9]{5}-[A-Za-z0-9]{5}$/.test(value.code)
        : /^\d{6}$/.test(value.code);
    if (!valid) {
        ctx.addIssue({
            code: "custom",
            path: ["code"],
            message: value.backupCodeInstead ? "login.backupRule" : "login.totpRule1",
        });
    }
});

export type TotpForm = z.infer<typeof totpSchema>;

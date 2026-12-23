import React from "react";
import {z} from "zod";
import i18n from "i18next";
import {LoginFormData} from "@/app/pages/auth/schema/login.schema.ts";
import {authClient} from "@/app/libs/auth-client.ts";
import {readToken, throwAuthError} from "@/app/libs/auth-error.ts";
import {ApiError} from "@/app/types/error.type.ts";

const emailIdentifier = z.email();

export interface SessionUser {
    id: string;
    username: string;
    email: string;
    name: string;
}

const asSessionUser = (value: object): SessionUser => {
    const user = value as Partial<SessionUser> & {displayUsername?: string | null};
    return {
        id: user.id || "",
        username: user.displayUsername || user.username || "",
        email: user.email || "",
        name: user.name || "",
    };
};

export const useLogin = () => {
    const [isLoading, setIsLoading] = React.useState(false);

    const executeLogin = async (data: LoginFormData) => {
        setIsLoading(true);
        try {
            const identifier = data.username.trim();
            const result = emailIdentifier.safeParse(identifier).success
                ? await authClient.signIn.email({email: identifier, password: data.password})
                : await authClient.signIn.username({username: identifier, password: data.password});
            if (result.error) throwAuthError(result.error);
            return {
                twoFactorRequired: Boolean(result.data && "twoFactorRedirect" in result.data && result.data.twoFactorRedirect),
                token: readToken(result.data),
            };
        } finally {
            setIsLoading(false);
        }
    };

    const executeGetSession = async () => {
        const result = await authClient.getSession();
        if (result.error) throwAuthError(result.error);
        if (!result.data?.user) return null;
        return {
            user: asSessionUser(result.data.user),
            token: readToken(result.data),
        };
    };

    const finishSecondFactor = async (error: {message?: string; status?: number; code?: string} | null, data: unknown) => {
        if (error) throwAuthError(error);
        const session = await executeGetSession();
        if (!session) throw new ApiError(i18n.t("authErrors.SESSION_NOT_CREATED"), 401, null);
        return {
            user: session.user,
            token: readToken(data) || session.token,
        };
    };

    const executeTotp = async (code: string) => {
        setIsLoading(true);
        try {
            const result = await authClient.twoFactor.verifyTotp({code, trustDevice: true});
            return await finishSecondFactor(result.error, result.data);
        } finally {
            setIsLoading(false);
        }
    };

    const executeBackupCodeVerification = async (code: string) => {
        setIsLoading(true);
        try {
            const result = await authClient.twoFactor.verifyBackupCode({code, trustDevice: true});
            return await finishSecondFactor(result.error, result.data);
        } finally {
            setIsLoading(false);
        }
    };

    const executeRecover = async (email: string) => {
        setIsLoading(true);
        try {
            const result = await authClient.requestPasswordReset({
                email,
                redirectTo: `${window.location.origin}/forgot-password`,
            });
            if (result.error) throwAuthError(result.error);
            return result;
        } finally {
            setIsLoading(false);
        }
    };

    return {
        executeLogin,
        executeRecover,
        executeTotp,
        executeBackupCodeVerification,
        isLoading,
    };
};

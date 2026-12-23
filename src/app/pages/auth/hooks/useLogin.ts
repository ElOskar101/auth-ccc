import React, {useMemo} from "react";
import {z} from "zod";
import {LoginFormData} from "@/app/pages/auth/schema/login.schema.ts";
import {useAppSelectorContext} from "@/app/pages/auth/context/AppSelectorContext.tsx";
import {createHttpClient} from "@/app/libs/https.ts";
import {
    createBackupCodeVerification,
    createRecoverPassword,
    createTOTP
} from "@/app/pages/auth/services/login.service.ts";
import {authClient} from "@/app/libs/auth-client.ts";
import {readToken, throwAuthError} from "@/app/libs/auth-error.ts";
import {ApiError} from "@/app/types/error.type.ts";

const emailIdentifier = z.email();

export interface LoginResponse {
    token: string;
    deviceId?: string;
}

export interface UserInterface {
    _id: string;
    username: string;
    email: string;
    fullName: string;
    urlImage: string;
}


export const useLogin = () => {
    const [isLoading, setIsLoading] = React.useState(false);
    const { currentApp } = useAppSelectorContext();
    const http = useMemo(() =>
        createHttpClient(currentApp?.apiUrl || ''), [currentApp?.apiUrl])

    const authService = useMemo(() => {
        const totpCodeService = createTOTP(http)
        const backupCode = createBackupCodeVerification(http)
        const recoverService =  createRecoverPassword(http)
        return {
            ...recoverService,
            ...totpCodeService,
            ...backupCode
        }}, [http])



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
            setIsLoading(false)
        }
    }

    const executeRecover = async (email: string) => {
        setIsLoading(true)

        try {
            return await authService.recover(email);
        } catch (err: any) {
            throw err as ApiError
        } finally {
            setIsLoading(false)
        }
    }

    const executeTotp = async (code: string, token:string) => {
        setIsLoading(true)
        try {
            return await authService.verifyTotp(code, token);
        } catch (err: any) {
            throw err as ApiError
        } finally {
            setIsLoading(false)
        }
    }

    const executeBackupCodeVerification = async (code: string, email:string) => {
        setIsLoading(true)
        try {
            return await authService.verifyBackupCode(code, email);
        } catch (err: any) {
            throw err as ApiError
        } finally {
            setIsLoading(false)
        }
    }

    return {
        executeLogin,
        executeRecover,
        executeTotp,
        executeBackupCodeVerification,
        isLoading
    }
}

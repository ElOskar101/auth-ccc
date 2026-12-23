import React, {useMemo} from "react";
import {RegisterFormData, ForgotPasswordFormData} from "@/app/pages/auth/schema/register.schema.ts";
import {createChangePassword} from "@/app/pages/auth/services/register.service.ts";
import {useAppSelectorContext} from "@/app/pages/auth/context/AppSelectorContext.tsx";
import {createHttpClient} from "@/app/libs/https.ts";
import {authClient} from "@/app/libs/auth-client.ts";
import {throwAuthError} from "@/app/libs/auth-error.ts";
import {ApiError} from "@/app/types/error.type.ts";

export interface ChangePasswordInterface extends ForgotPasswordFormData {
    email?: string | undefined;
    recoveringCode?:string,
}

export const useRegister = () => {
    const [isLoading, setIsLoading] = React.useState(false);
    const { currentApp } = useAppSelectorContext()

    const http = useMemo(() =>
        createHttpClient(currentApp?.apiUrl || ''), [currentApp?.apiUrl])

    const registerService = useMemo(() => createChangePassword(http), [http])

    const executeRegister = async (data: RegisterFormData) => {
        setIsLoading(true);
        try {
            const result = await authClient.signUp.email({
                name: data.fullName,
                email: data.email,
                password: data.password,
                username: data.username,
            });
            if (result.error) throwAuthError(result.error);
            return result;
        } finally {
            setIsLoading(false);
        }
    };

    const executeChangePassword = async (data: ChangePasswordInterface) => {
        setIsLoading(true)
        try {
            return await registerService.validateCode(data);
        } catch (err: any) {
            throw err as ApiError
        } finally {
            setIsLoading(false)
        }
    }

    return {
        executeRegister,
        executeChangePassword,
        isLoading
    }
}

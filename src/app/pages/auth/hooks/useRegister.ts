import React from "react";
import {RegisterFormData} from "@/app/pages/auth/schema/register.schema.ts";
import {authClient} from "@/app/libs/auth-client.ts";
import {throwAuthError} from "@/app/libs/auth-error.ts";

export const useRegister = () => {
    const [isLoading, setIsLoading] = React.useState(false);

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

    const executeResetPassword = async (token: string, newPassword: string) => {
        setIsLoading(true);
        try {
            const result = await authClient.resetPassword({token, newPassword});
            if (result.error) throwAuthError(result.error);
            return result;
        } finally {
            setIsLoading(false);
        }
    };

    return {
        executeRegister,
        executeResetPassword,
        isLoading,
    };
};

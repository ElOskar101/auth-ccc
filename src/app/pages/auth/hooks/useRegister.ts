import React from "react";
import {RegisterFormData} from "@/app/pages/auth/schema/register.schema.ts";
import {authClient} from "@/app/libs/auth-client.ts";

export const useRegister = () => {
    const [isLoading, setIsLoading] = React.useState(false);

    const executeRegister = async (data: RegisterFormData) => {
        setIsLoading(true);
        try {
            await authClient.signUp({
                name: data.fullName,
                email: data.email,
                password: data.password,
                username: data.username,
            });
        } finally {
            setIsLoading(false);
        }
    };

    const executeResetPassword = async (token: string, newPassword: string) => {
        setIsLoading(true);
        try {
            await authClient.resetPassword({token, newPassword});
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

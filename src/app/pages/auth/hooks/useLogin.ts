import {useState} from "react";
import {LoginFormData} from "@/app/pages/auth/schema/login.schema.ts";
import {authClient} from "@/app/libs/auth-client.ts";

export const useLogin = () => {
    const [isLoading, setIsLoading] = useState(false);

    const run = async <T>(operation: () => Promise<T>) => {
        setIsLoading(true);
        try {
            return await operation();
        } finally {
            setIsLoading(false);
        }
    };

    return {
        isLoading,
        executeLogin: ({username, password}: LoginFormData) =>
            run(() => authClient.signIn({identifier: username, password})),
        executeTotp: (code: string) =>
            run(() => authClient.verifyTotp({code, trustDevice: true})),
        executeBackupCodeVerification: (code: string) =>
            run(() => authClient.verifyBackupCode({code, trustDevice: true})),
        executeRecover: (email: string) =>
            run(() => authClient.requestPasswordReset({
                email,
                redirectTo: `${window.location.origin}/forgot-password`,
            })),
    };
};

import {createAuthClient} from "better-auth/react";
import {inferAdditionalFields, twoFactorClient, usernameClient} from "better-auth/client/plugins";
import {AUTH_API_BASE_URL} from "@/app/config/auth-api.ts";

let sessionToken: string | undefined;
export const getSessionToken = () => sessionToken;
export const clearSessionToken = () => {
    sessionToken = undefined;
};

export const authClient = createAuthClient({
    baseURL: AUTH_API_BASE_URL || undefined,
    basePath: "/api/auth",
    fetchOptions: {
        credentials: "include",
        onRequest({headers}) {
            if (sessionToken) headers.set("Authorization", `Bearer ${sessionToken}`);
        },
        onSuccess({response}) {
            const token = response.headers.get("set-auth-token");
            if (token) sessionToken = token;
        },
    },
    plugins: [
        usernameClient(),
        twoFactorClient(),
        inferAdditionalFields({
            user: {
                role: {type: "string", required: false, input: false},
                approved: {type: "boolean", required: false, input: false},
                lastLogin: {type: "date", required: false, input: false},
            },
        }),
    ],
});

export const signOut = async () => {
    try {
        return await authClient.signOut();
    } finally {
        clearSessionToken();
    }
};

import {createAuthClient} from "better-auth/react";
import {inferAdditionalFields, twoFactorClient, usernameClient} from "better-auth/client/plugins";
import {AUTH_API_BASE_URL} from "@/app/config/auth-api.ts";

export const authClient = createAuthClient({
    baseURL: AUTH_API_BASE_URL || undefined,
    basePath: "/api/auth",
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

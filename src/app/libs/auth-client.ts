import {createAuthClient} from "@dr/secure-exchange/auth";
import {AUTH_API_BASE_URL} from "@/app/config/auth-api.ts";

export const authClient = createAuthClient({baseURL: AUTH_API_BASE_URL || undefined});

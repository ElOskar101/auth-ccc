import {createAuthClient} from "@dr/auth-client";
import {AUTH_API_BASE_URL} from "@/app/config/auth-api.ts";

export const authClient = createAuthClient({baseURL: AUTH_API_BASE_URL || undefined});

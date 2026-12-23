import i18n from "i18next";
import {ApiError} from "@/app/types/error.type.ts";

interface AuthClientError {
    message?: string;
    status?: number;
    code?: string;
}

export const throwAuthError = (error: AuthClientError): never => {
    const code = error.status === 429 ? "TOO_MANY_REQUESTS" : error.code || "";
    const key = `authErrors.${code}`;
    const message = code && i18n.exists(key)
        ? i18n.t(key)
        : error.message || i18n.t("authErrors.UNKNOWN");

    throw new ApiError(message, error.status || 400, error);
};

export const readToken = (value: unknown) => {
    if (!value || typeof value !== "object" || !("token" in value)) return undefined;
    return typeof value.token === "string" && value.token.length > 0 ? value.token : undefined;
};

export const readAuthErrorCode = (error: unknown) => {
    if (!error || typeof error !== "object" || !("data" in error)) return "";
    const data = error.data;
    if (!data || typeof data !== "object" || !("code" in data)) return "";
    return typeof data.code === "string" ? data.code : "";
};

import {AuthError} from "@dr/secure-exchange/auth";
import {toast} from "sonner";
import i18n from "i18next";

export const useApiHandler = () => {
    const handleError = (error: unknown) => {
        if (error instanceof AuthError) {
            toast.warning(mapErrorMessage(error));
        } else {
            toast.warning(i18n.t("authErrors.UNEXPECTED"));
        }
    };

    return { handleError };
};

export const mapErrorMessage = (error: AuthError) => {
    if (error.status >= 500)
        return i18n.t("authErrors.SERVER");
    const key = `authErrors.${error.code}`;
    if (i18n.exists(key)) return i18n.t(key);
    return error.message || i18n.t("authErrors.UNKNOWN")
};

import {ApiError} from "@/app/types/error.type.ts";
import {toast} from "sonner";
import i18n from "i18next";

export const useApiHandler = () => {
    const handleError = (error: unknown) => {
        if (error instanceof ApiError) {
            toast.warning(mapErrorMessage(error));
        } else {
            toast.warning(i18n.t("authErrors.UNEXPECTED"));
        }
    };

    return { handleError };
};

export const mapErrorMessage = (error: ApiError) => {
    if (error.status >= 500)
        return i18n.t("authErrors.SERVER");
    return error.message || i18n.t("authErrors.UNKNOWN")
};

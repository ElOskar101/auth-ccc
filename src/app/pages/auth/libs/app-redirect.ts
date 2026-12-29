import {AppInfo} from "@/app/pages/auth/types/AppInfo.ts";

export const findAppForReturnUrl = (url: URL, apps: AppInfo[]) =>
    apps.find((app) => {
        try {
            return new URL(app.url).origin === url.origin;
        } catch {
            return false;
        }
    });

export const buildAppRedirect = (token: string, returnUrl: URL | null, appUrl?: string) => {
    // Temporary compatibility with apps that decode the key query parameter.
    const key = btoa(token);
    if (returnUrl) {
        const [path, hashQuery = ""] = returnUrl.hash.split("?");
        const params = new URLSearchParams(hashQuery);
        params.set("key", key);
        return `${returnUrl.origin}/${path}?${params}`;
    }
    return appUrl ? `${appUrl.replace(/\/$/, "")}/?${new URLSearchParams({key})}` : "";
};

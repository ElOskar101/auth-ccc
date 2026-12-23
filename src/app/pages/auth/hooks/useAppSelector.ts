import {AppInfo} from "@/app/pages/auth/types/AppInfo.ts";
import {useState} from "react";

const APPS: AppInfo[] = [
    {
        id: 'cc',
        name: 'Control Central',
        logo: '/new-ccc-isolated-logo.svg',
        type: 'prod',
        disabled: false,
        url:"https://controlcentralcarrier.com/#",
        apiUrl:"https://carriers.dentalautomation.ai/api/v2"
    },
    {
        id: 'incidents',
        name: 'Incidents',
        logo: '/new-incidents-logo.svg',
        type: 'prod',
        disabled: false,
        url:"https://incidents.controlcentralcarrier.com/#",
        apiUrl:"https://carriers.dentalautomation.ai/api/v2"
    },
    /*{
        id: 'agent',
        name: 'Agent dashboard',
        logo: '/agent-logo.svg',
        type: 'dev',
        disabled: false,
        url:"https://agent.controlcentralcarrier.com",
        apiUrl:"https://dev-carrier.dentalautomation.ai/api/v2"
    },*/
    {
        id: 'agent',
        name: 'Agent dashboard',
        logo: '/agent-logo.svg',
        type: 'prod',
        disabled: false,
        url:"https://agent.controlcentralcarrier.com",
        apiUrl:"https://carriers.dentalautomation.ai/api/v2"
    },
    {
        id: 'orioris',
        name: 'Oriois Playground',
        logo: '/orioris-logo.svg',
        type: 'prod',
        disabled: false,
        url:"https://orioris.controlcentralcarrier.com/",
        apiUrl:"https://carriers.dentalautomation.ai/api/v2"
    },
    {
        id: 'dev-cc',
        name: 'Dev Control Central',
        logo: '/new-ccc-isolated-logo.svg',
        type: 'dev',
        disabled: false,
        url:"https://dev.controlcentralcarrier.com/#",
        apiUrl:"https://dev-carrier.dentalautomation.ai/api/v2"
    },
    {
        id: 'dev-incidents',
        name: 'Dev Incidents',
        logo: '/new-incidents-logo.svg',
        type: 'dev',
        disabled: false,
        url:"https://dev-incidents.controlcentralcarrier.com/#",
        apiUrl:"https://dev-carrier.dentalautomation.ai/api/v2"
    }

];

if (import.meta.env.DEV && import.meta.env.VITE_LOCAL_CCC_API && import.meta.env.VITE_LOCAL_DASHBOARD) {
    const api = new URL(import.meta.env.VITE_LOCAL_CCC_API);
    const dashboard = new URL(import.meta.env.VITE_LOCAL_DASHBOARD);
    if (![api, dashboard].every(url => ['127.0.0.1', 'localhost'].includes(url.hostname) && url.protocol === 'http:')) {
        throw new Error('Local overrides require loopback URLs');
    }
    const app = APPS.find(item => item.id === 'cc')!;
    app.apiUrl = api.origin + '/api/v2';
    app.url = dashboard.origin + '/#';
}

export const useAppSelector = () => {
    const [currentApp, setCurrentApp] = useState<AppInfo | null>(APPS[0] ?? null);

    return ({
        currentApp,
        setCurrentApp,
        APPS
    })
}
import {AppInfo} from "@/app/pages/auth/types/AppInfo.ts";
import {useState} from "react";

const APPS: AppInfo[] = [
    {
        id: 'cc',
        name: 'Control Central',
        logo: '/new-ccc-isolated-logo.svg',
        type: 'prod',
        disabled: false,
        url:"https://controlcentralcarrier.com/#"
    },
    {
        id: 'incidents',
        name: 'Incidents',
        logo: '/new-incidents-logo.svg',
        type: 'prod',
        disabled: false,
        url:"https://incidents.controlcentralcarrier.com/#"
    },
    /*{
        id: 'agent',
        name: 'Agent dashboard',
        logo: '/agent-logo.svg',
        type: 'dev',
        disabled: false,
        url:"https://agent.controlcentralcarrier.com"
    },*/
    {
        id: 'agent',
        name: 'Agent dashboard',
        logo: '/agent-logo.svg',
        type: 'prod',
        disabled: false,
        url:"https://agent.controlcentralcarrier.com"
    },
    {
        id: 'orioris',
        name: 'Oriois Playground',
        logo: '/orioris-logo.svg',
        type: 'prod',
        disabled: false,
        url:"https://orioris.controlcentralcarrier.com/"
    },
    {
        id: 'dev-cc',
        name: 'Dev Control Central',
        logo: '/new-ccc-isolated-logo.svg',
        type: 'dev',
        disabled: false,
        url:"https://dev.controlcentralcarrier.com/#"
    },
    {
        id: 'dev-incidents',
        name: 'Dev Incidents',
        logo: '/new-incidents-logo.svg',
        type: 'dev',
        disabled: false,
        url:"https://dev-incidents.controlcentralcarrier.com/#"
    }

];

export const useAppSelector = () => {
    const [currentApp, setCurrentApp] = useState<AppInfo | null>(APPS[0] ?? null);

    return ({
        currentApp,
        setCurrentApp,
        APPS
    })
}

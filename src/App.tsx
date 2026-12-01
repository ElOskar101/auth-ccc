import {AppRoutes} from "./AppRoutes.tsx";
import {useTheme} from "@/app/hooks/useTheme.ts";
import {Toaster} from "sonner";
import {Snowfall} from "@/app/components/snowfall/snowfall.tsx";

export const App = ()=>{
    const { theme } = useTheme()
    return(
        <><Snowfall/><Toaster theme={theme} position="top-right"/><AppRoutes/></>
    );
}



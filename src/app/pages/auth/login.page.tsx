import { Label, Input, Button, LinkButton } from "../../components/ui/";
import {useNavigate} from "react-router-dom";
import {AppSelector} from "@/app/pages/auth/components/app-selector.tsx";
import React, {useEffect, useState} from "react";
import {useTranslation} from "react-i18next";
import { zodResolver } from '@hookform/resolvers/zod';
import { useSearchParams } from 'react-router-dom';
import i18n from 'i18next';
import { toast } from 'sonner'
import {LoginFormData, loginSchema} from "@/app/pages/auth/schema/login.schema.ts";
import {TotpForm, totpSchema} from "@/app/pages/auth/schema/totp.schema.ts";
import {PageWrapper} from "@/app/components/page-wrapper.tsx";
import {LogoImage} from "@/app/components/ui/logo-image.tsx";
import {LangAndThemeSelector} from "@/app/pages/auth/components/lang-and-theme-selector.tsx";
import {useLanguageContext} from "@/app/context/LanguageContext.tsx";
import {InputPassword} from "@/app/components/ui/input-password.tsx";
import {Controller, useForm} from "react-hook-form";
import {Modal, ModalBody, ModalHeader} from "@/app/components/modal";
import {IoCloseOutline} from "react-icons/io5";
import {RoundedTinyButton} from "@/app/components/ui/rounded-tiny-button.tsx";
import {Spinner} from "@/app/components/ui/spinner.tsx";
import {useAppSelectorContext} from "@/app/pages/auth/context/AppSelectorContext.tsx";
import {SessionUser, useLogin} from "@/app/pages/auth/hooks/useLogin.ts";
import {Card, CardBody, CardFooter, CardHeader} from "@/app/components/card";
import {InputTOTP} from "@/app/components/ui/totp-input-masked.tsx";
import {useApiHandler} from "@/app/hooks/userApiErrorHandler.ts";
import {useNoIndex} from "@/app/hooks/useNoIndex.ts";
import {buildAppRedirect, findAppForReturnUrl} from "@/app/pages/auth/libs/app-redirect.ts";
import {readAuthErrorCode} from "@/app/libs/auth-error.ts";
import {ApiError} from "@/app/types/error.type.ts";

export const LoginPage = ()=> {
    useNoIndex();

    const navigate = useNavigate();
    const {isLoading, executeLogin, executeRecover, executeTotp, executeBackupCodeVerification} = useLogin();
    const [email, setEmail] = useState('');
    const [user, setUser] = useState<SessionUser | null>(null);
    const {handleError} = useApiHandler();
    const {language} = useLanguageContext();
    const {currentApp, APPS, setCurrentApp} = useAppSelectorContext();
    const [searchParams] = useSearchParams();
    const [url, setUrl] = useState<URL|null>(null);
    const mode:string = searchParams.get('mode') || 'prod';
    const { t } = useTranslation();
    const [isOpenModal, setIsOpenModal] = useState<boolean>(false);
    const [isLostPasswordOpenModal, setIsLostPasswordOpenModal] = useState<boolean>(false);
    const [accountNotice, setAccountNotice] = useState("");
    const form = useForm<LoginFormData>({
        resolver: zodResolver(loginSchema),
        mode: 'onChange',
    });

    const totpForm = useForm<TotpForm>({
        resolver: zodResolver(totpSchema),
        mode: 'onChange',
        defaultValues: {
            code: '',
            backupCodeInstead: false
        }
    });

    useEffect(() => {
        void i18n.changeLanguage(language);
    }, [language]);

    useEffect(() => {

        try {
            const decodedURL = atob(searchParams.get("url") || "");
            const validURL = new URL(decodedURL);
            const localReturn = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
            const app = findAppForReturnUrl(validURL, APPS)
                || (localReturn && (validURL.hostname === "localhost" || validURL.hostname === "127.0.0.1")
                    ? APPS.find((item) => item.type === mode)
                    : undefined);
            if (!app) return;
            setCurrentApp(app);
            setUrl(validURL);
        } catch {
            // The return URL is optional.
        }
    }, []);

    const handleRedirect = (token:string) => {
        const href = buildAppRedirect(token, url, currentApp?.url);
        if (href) navigate(href);
    }

    const finishLogin = (token?: string) => {
        if (!token) {
            toast.warning(t("login.sessionWithoutToken"));
            return;
        }
        handleRedirect(token);
    };

    const showAccountNotice = (error: unknown) => {
        if (error instanceof ApiError && readAuthErrorCode(error) === "ACCOUNT_NOT_APPROVED") {
            setIsOpenModal(false);
            setAccountNotice(t("login.accountNotApproved"));
            return true;
        }
        return false;
    };

    const onHandleLogin = async (data: LoginFormData) => {
        setAccountNotice("");
        executeLogin(data).then(
            (result)=>{
                if (result.twoFactorRequired) {
                    setUser({
                        id: "",
                        username: data.username,
                        email: data.username,
                        name: data.username,
                    });
                    setIsOpenModal(true);
                    return;
                }
                finishLogin(result.token);
            }
        ).catch( (e: unknown) => {
            if (!showAccountNotice(e)) handleError(e);
        });
    }

    const onHandleTwoStep = (data: TotpForm) => {
        const verify = data.backupCodeInstead
            ? executeBackupCodeVerification(data.code)
            : executeTotp(data.code);

        verify.then((result) => {
            setIsOpenModal(false);
            setUser(result.user);
            finishLogin(result.token);
        }).catch((e: unknown) => {
            if (!showAccountNotice(e)) handleError(e);
        });
    }

    const handleRecover = async (e: React.FormEvent) => {
        e.preventDefault();
        if (email.length == 0 || !/\S+@\S+\.\S+/.test(email)) return;
        executeRecover(email).then(async () => {
            toast.success(t('forgotPassword.successNotification'),{
                onAutoClose: ()=>{
                    setIsLostPasswordOpenModal(false);
                    setEmail('');
                }
            });
        }).catch((e: any) => {
            handleError(e);
        });
    }

    return (
        <PageWrapper>
            <section className="flex flex-col space-y-5 sm:flex-row max-w-md w-full mt-3">

                <Card>
                    <CardHeader>
                        {/* Theme Toggle Button */}
                        <div className="flex">
                            <LangAndThemeSelector/>
                        </div>
                        {currentApp &&
                            (
                                <>
                                    <LogoImage className={`${currentApp.type === 'dev' ? 'grayscale' : ''}`} src={currentApp.logo} alt={currentApp.name} width={100} />
                                    <p className="text-center dark:text-gray-50 text-lg font-semibold text-gray-700 py-3">
                                        {`${t('login.loginTo')} ${currentApp.name}`}
                                    </p>
                                </>
                            )
                        }
                    </CardHeader>
                    <CardBody>
                        {/* LoginPage Form */}
                        <form className="" noValidate onSubmit={form.handleSubmit(onHandleLogin)}>
                            {/*<p className="text-center font-semibold dark:text-amber-500 text-md text-orange-600">{error || ' '}</p>*/}
                            <fieldset className="space-y-5">
                                <div className="">
                                    <Label htmlFor="username">{t('login.username')}</Label>
                                    <Input type="text" id="username" autoComplete="username"
                                           {...form.register("username")}
                                           placeholder={t('login.usernamePlaceholder')} required/>
                                </div>
                                <div className="">
                                    <Label htmlFor="password">{t('login.password')}</Label>
                                    <InputPassword placeholder="●●●●●●●●" className="placeholder:tracking-wide"
                                                   {...form.register("password")}/>
                                </div>
                                {accountNotice && (
                                    <p role="alert" className="rounded-md border border-amber-400/70 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-500/50 dark:bg-amber-950/40 dark:text-amber-100">
                                        {accountNotice}
                                    </p>
                                )}
                                <div className="mb-3 flex justify-end">

                                <Button
                                    disabled={!form.formState.isValid || isLoading}
                                    className="w-full"
                                    variant={currentApp?.type === "dev" ? "neutral" : "primary"}
                                    type="submit">
                                    <Spinner variant="white" hidden={!isLoading} />
                                    {t('login.logIn')}
                                </Button>

                                </div>
                            </fieldset>
                        </form>
                    </CardBody>
                    <CardFooter>
                        <div className="flex flex-col items-center gap-3">
                            <div className="flex gap-2">
                                <p className="text-gray-700 dark:text-gray-50">{t('login.isNewUser')}</p>
                                <LinkButton href="/register">
                                    {t('login.createAccount')}
                                </LinkButton>
                            </div>
                            <div className="flex gap-2">
                                <p className="text-gray-700 dark:text-gray-50">{t('login.haveLostTheirPassword')}</p>
                                <LinkButton href="" action={()=> setIsLostPasswordOpenModal(true)}>
                                    {t('login.resetPassword')}
                                </LinkButton>

                            </div>
                        </div>
                    </CardFooter>
                </Card>
                {/* App Selector Component */}
                <AppSelector
                    apps={APPS}
                    selectedAppId={currentApp && currentApp.id || ''}
                    onSelect={(appInfo) => {
                        setUrl(null);
                        setCurrentApp(appInfo)
                    }}
                />
            </section>
            {/* TOTP code modal */}
            <Modal isOpen={isOpenModal} onClose={() => setIsOpenModal(!isOpenModal)} size="md">
                <ModalHeader>
                    {user?.username ? (

                        <div className="flex gap-3 items-center">
                            <img
                                className="rounded-full w-10 h-10 ring-1 ring-blue-400 p-1"
                                alt="user"
                                src="/new-ccc-isolated-logo.svg"
                            />
                            <div>
                                <h2 className="font-semibold capitalize">
                                    {user.name}
                                </h2>
                                <p className="text-sm text-zinc-700 dark:text-gray-200 capitalize">
                                    {'@' + user.username}
                                </p>
                            </div>
                        </div>
                    ) : (
                        <p className="font-semibold">{t("login.confirmIdentification")}</p>
                    )}

                    <RoundedTinyButton onClick={() => setIsOpenModal(!isOpenModal)}>
                        <IoCloseOutline />
                    </RoundedTinyButton>
                </ModalHeader>

                <form onSubmit={totpForm.handleSubmit(onHandleTwoStep)}>
                    <ModalBody className="space-y-2">
                        <Label>
                            <Label>{totpForm.watch('backupCodeInstead')
                                ? t('login.insertBackupCode')
                                : t('login.insertTotpCode')}</Label>
                        </Label>

                        <div className="flex items-center gap-2 mt-1">
                            <Controller
                                name="code"
                                control={totpForm.control}
                                render={({ field }) => (
                                    <InputTOTP
                                        forBackupCode={totpForm.watch('backupCodeInstead')}
                                        {...field}
                                    />
                                )}
                            />
                            <Button
                                type="submit"
                                disabled={!totpForm.formState.isValid}
                                variant="primary"
                            >
                                <Spinner hidden={!isLoading} />
                                {t('defaults.accept')}
                            </Button>
                        </div>

                        <div className="flex gap-1">
                            <input
                                type="checkbox"
                                {...totpForm.register('backupCodeInstead')}
                            />
                            <p className="text-gray-500 dark:text-gray-50">
                                {t('login.backupCodeInstead')}
                            </p>
                        </div>
                    </ModalBody>
                </form>
            </Modal>
            {/* Lost password modal */}
            <Modal isOpen={isLostPasswordOpenModal} onClose={() => setIsLostPasswordOpenModal(!isLostPasswordOpenModal)} size="md">
                <ModalHeader>

                    <p className="font-semibold capitalize self-center">
                        {t('login.resetPassword')}
                    </p>
                    <RoundedTinyButton className="cursor-pointer" onClick={()=> setIsLostPasswordOpenModal(false)}>
                        <IoCloseOutline/>
                    </RoundedTinyButton>
                </ModalHeader>

                <ModalBody>
                    <form  onSubmit={handleRecover}>
                        <fieldset>
                            <Label htmlFor="email">{t('register.email')}</Label>
                            <div className="flex gap-2">
                                <Input
                                    type="email"
                                    id="email"
                                    disabled={isLoading}
                                    required
                                    placeholder={t('register.emailPlaceholder')}
                                    onChange={(e) => setEmail(e.target.value)}/>
                                <Button disabled={email.length == 0 || !/\S+@\S+\.\S+/.test(email) || isLoading} type="submit" variant="primary">
                                    <Spinner variant="white" hidden={!isLoading} />
                                    {t('defaults.accept')}
                                </Button>
                            </div>
                        </fieldset>
                    </form>
                    <div className="mt-4">
                        <p className="dark:text-blue-400 text-blue-500">{t('forgotPassword.emailInstructions')}</p>
                    </div>
                </ModalBody>


            </Modal>
        </PageWrapper>
    );
}
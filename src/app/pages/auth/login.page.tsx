import { Label, Input, Button, LinkButton } from "../../components/ui/";
import type {LoginStep} from "./services/dashboard-login.ts";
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
import {LoginResponse, useLogin, UserInterface} from "@/app/pages/auth/hooks/useLogin.ts";
import {Card, CardBody, CardFooter, CardHeader} from "@/app/components/card";
import {InputTOTP} from "@/app/components/ui/totp-input-masked.tsx";
import {useApiHandler} from "@/app/hooks/userApiErrorHandler.ts";
import {useNoIndex} from "@/app/hooks/useNoIndex.ts";

export const LoginPage = ()=> {
    useNoIndex();

    const {isLoading, executeLogin, executeGetUserInfo, executeRecover, executeTotp, executeBackupCodeVerification} = useLogin();
    const [email, setEmail] = useState('');
    const [step, setStep] = useState<Exclude<LoginStep, {kind: 'complete'}> | null>(null);
    const [user, setUser] = useState<UserInterface | null>(null);
    const {handleError} = useApiHandler();
    const {language} = useLanguageContext();
    const {currentApp, APPS, setCurrentApp} = useAppSelectorContext();
    const [searchParams] = useSearchParams();
    const [url, setUrl] = useState<URL|null>(null);

    const { t } = useTranslation();
    const isOpenModal = step !== null;
    const [isLostPasswordOpenModal, setIsLostPasswordOpenModal] = useState<boolean>(false);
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
        const encoded = searchParams.get('url');
        if (!encoded) return;
        try {
            const target = new URL(atob(encoded.replaceAll(' ', '+')));
            const app = APPS.find(item => new URL(item.url).origin === target.origin);
            if (!app || target.username || target.password) return;
            setCurrentApp(app);
            setUrl(target);
        } catch {
            // Invalid return addresses are ignored. Only registered apps can receive a token.
        }
    }, [APPS, searchParams, setCurrentApp]);

    const handleRedirect = (token: string) => {
        if (!currentApp || !token) return;
        const target = new URL(currentApp.url);
        if (currentApp.url.endsWith('#')) {
            const hash = url?.origin === target.origin ? url.hash.slice(1) : '';
            const route = new URL(target.origin + (hash.startsWith('/') ? hash : '/'));
            const params = route.searchParams;
            params.set('key', btoa(token));
            target.hash = route.pathname + '?' + params;
        } else {
            target.searchParams.set('key', btoa(token));
        }
        window.location.assign(target.href);
    };

    const closeChallenge = () => {
        if (totpForm.formState.isSubmitting) return;
        setStep(null);
        setUser(null);
        totpForm.reset();
    };

    const onHandleLogin = async (data: LoginFormData, backup = false) => {
        try {
            const result = await executeLogin(data, backup);
            if (result.kind === 'complete') return handleRedirect(result.token);
            if (result.kind === 'legacy') {
                const profile = await executeGetUserInfo(result.token);
                setUser(profile.data as UserInterface);
            }
            totpForm.reset({code: '', backupCodeInstead: backup});
            setStep(result);
        } catch (error) {
            handleError(error);
        }
    };

    const onHandleTwoStep = async (data: TotpForm) => {
        if (!step) return;
        try {
            if (step.kind === 'modern') {
                handleRedirect(await step.verify(data.code));
                return;
            }
            const response = data.backupCodeInstead && user
                ? await executeBackupCodeVerification(data.code, user.email)
                : await executeTotp(data.code, step.token);
            const result = response.data as LoginResponse;
            if (result.deviceId) localStorage.setItem('deviceId', result.deviceId);
            handleRedirect(result.token);
        } catch (error) {
            handleError(error);
        }
    };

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
                        <form className="" noValidate onSubmit={form.handleSubmit(data => onHandleLogin(data))}>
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
                                <div className="mb-3 flex justify-end">

                                <Button
                                    disabled={!form.formState.isValid || isLoading || form.formState.isSubmitting}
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
                        if (isLoading || form.formState.isSubmitting || isOpenModal) return;
                        setUrl(null);
                        setCurrentApp(appInfo)
                    }}
                />
            </section>
            {/* TOTP code modal */}
            <Modal isOpen={isOpenModal} onClose={closeChallenge} size="md">
                <ModalHeader>
                    {user?.username ? (

                        <div className="flex gap-3 items-center">
                            <img
                                className="rounded-full w-10 h-10 ring-1 ring-blue-400 p-1"
                                alt="user"
                                src={currentApp?.apiUrl.replace('api/v2', 'pictures/') + user.urlImage || '/new-ccc-isolated-logo.svg'}
                            />
                            <div>
                                <h2 className="font-semibold capitalize">
                                    {user.fullName}
                                </h2>
                                <p className="text-sm text-zinc-700 dark:text-gray-200 capitalize">
                                    {'@' + user.username}
                                </p>
                            </div>
                        </div>
                    ) : (
                        <p className="font-semibold">{t('login.confirmIdentity')}</p>
                    )}

                    <RoundedTinyButton onClick={closeChallenge}>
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
                                disabled={!totpForm.formState.isValid || totpForm.formState.isSubmitting}
                                variant="primary"
                            >
                                <Spinner hidden={!totpForm.formState.isSubmitting} />
                                {t('defaults.accept')}
                            </Button>
                        </div>

                        {step?.kind === 'modern' ? (
                            <button type="button" className="text-blue-600 dark:text-blue-300"
                                    disabled={totpForm.formState.isSubmitting}
                                    onClick={() => {
                                        closeChallenge();
                                        void onHandleLogin(form.getValues(), true);
                                    }}>
                                {t('login.legacyBackup')}
                            </button>
                        ) : (
                            <label className="flex gap-1 text-gray-500 dark:text-gray-50">
                                <input type="checkbox" {...totpForm.register('backupCodeInstead')} />
                                {t('login.backupCodeInstead')}
                            </label>
                        )}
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
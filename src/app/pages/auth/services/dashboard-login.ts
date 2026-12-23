import {z} from 'zod';
import type {HttpClient} from '@/app/libs/https.ts';
import type {LoginFormData} from '../schema/login.schema.ts';

const nonce = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
const credential = z.object({token: z.string().min(1)}).strict();
const authorization = z.object({code: nonce}).strict();
const challenge = z.object({ticket: nonce}).strict();

export type LoginStep =
    | {kind: 'complete'; token: string}
    | {kind: 'legacy'; token: string}
    | {kind: 'modern'; verify: (code: string) => Promise<string>};

function base64Url(bytes: Uint8Array) {
    return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

// The verifier lives only in this attempt's closure. Neither it nor the short-lived
// authorization code is passed to the Dashboard.
export async function dashboardLogin(http: HttpClient, data: LoginFormData, deviceId: string): Promise<LoginStep> {
    const verifier = base64Url(crypto.getRandomValues(new Uint8Array(32)));
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
    const post = (url: string, body: object) => http(url, {
        method: 'POST', redirect: 'error',
        headers: {'Content-Type': 'application/json', 'x-device-id': deviceId},
        body: JSON.stringify(body),
    });
    const redeem = async (body: unknown) => {
        const {code} = authorization.parse(body);
        const result = await post('/auth/exchange', {code, verifier});
        if (result.status !== 200) throw new Error('Exchange failed');
        return credential.parse(result.data).token;
    };
    const response = await post('/auth/dashboard/login', {...data, challenge: base64Url(new Uint8Array(digest))});
    const legacy = credential.safeParse(response.data);
    if (response.status === 206) {
        if (legacy.success) return {kind: 'legacy', token: legacy.data.token};
        const {ticket} = challenge.parse(response.data);
        return {
            kind: 'modern',
            verify: async code => {
                const result = await post('/auth/dashboard/totp', {ticket, code});
                if (result.status !== 200) throw new Error('Verification failed');
                return redeem(result.data);
            },
        };
    }
    if (response.status !== 200) throw new Error('Login failed');
    return {kind: 'complete', token: legacy.success ? legacy.data.token : await redeem(response.data)};
}

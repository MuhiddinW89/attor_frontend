import axios from "axios";
import { api, setCSRFToken } from "./api";

export type UserRole = "owner" | "employee";

export function getAuthErrorMessage(error: unknown) {
    if (axios.isAxiosError<{ error?: string }>(error)) {
        return error.response?.data?.error ?? "Unable to connect to the server.";
    }
    return error instanceof Error
        ? error.message
        : "Unable to complete the request.";
}

export interface CurrentUser {
    user_id: string;
    store_id: string;
    role: UserRole;
    expires_at: string;
    csrf_token?: string;
    telegram_enabled?: boolean;
}

interface LoginResponse {
    user_id: string;
    store_id: string;
    email: string;
    role: UserRole;
    csrf_token: string;
}

const launch = new URLSearchParams(location.hash.slice(1)).get("tgWebAppData");
export let telegramData: string | null = null;

async function check<T>(path: string) {
    try {
        return await api.get<T>(path);
    } catch (error) {
        if (!axios.isAxiosError(error) || (error.response && error.response.status < 500)) throw error;
        await new Promise(resolve => setTimeout(resolve, 1800));
        return api.get<T>(path);
    }
}

export async function login(email: string, password: string) {
    const response = telegramData
        ? await api.post<LoginResponse>("/auth/telegram", { initData: telegramData, login: email, password })
        : await api.post<LoginResponse>("/auth/login", { email, password });
    telegramData = null;
    return response.data;
}

export async function openSession() {
    if (launch && (await check<{telegram: boolean}>("/auth/features")).data.telegram) {
        telegramData = launch;
        try {
            const { data } = await api.post<LoginResponse>("/auth/telegram", { initData: telegramData });
            telegramData = null;
            setCSRFToken(data.csrf_token);
        } catch (error) {
            if (axios.isAxiosError(error) && error.response?.status === 409) return null;
            if (axios.isAxiosError(error) && error.response?.status === 401) {
                telegramData = null;
                return null;
            }
            throw error;
        }
    }
    return getCurrentUser();
}

export async function getCurrentUser(): Promise<CurrentUser> {
    const { data: user } = await check<CurrentUser>("/auth/me");

    if (
        !user.user_id ||
        !user.store_id ||
        !["owner", "employee"].includes(user.role)
    ) {
        throw new Error("The server returned an invalid user session.");
    }

    if (user.csrf_token) setCSRFToken(user.csrf_token);
    return user;
}

export async function logout() {
    await api.post("/auth/logout");
}

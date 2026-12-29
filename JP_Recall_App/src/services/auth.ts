import { supabase } from "../lib/supbase";

function getAuthCallbackUrl() {
    const appUrl = import.meta.env.VITE_APP_URL?.trim() || window.location.origin;
    return new URL("/auth-callback", appUrl).toString();
}

export async function register(email: string, password: string) {

    const { data, error } = await supabase.auth.signUp({
        email: email,
        password: password,
        options: {
            emailRedirectTo: getAuthCallbackUrl(),
        }
    });

    if (error) {
        throw error;
    }

    return data;

}

export async function login(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
    });

    if (error) {
        throw error;
    }

    return data;
}

export async function logout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
        throw error;
    }
}

export async function loginWithGoogle() {
    const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
            redirectTo: getAuthCallbackUrl(),
        },
    });

    if (error) {
        throw error;
    }
}

/** Permanently deletes the signed-in user and all of their data. */
export async function deleteAccount() {
    const { error } = await supabase.rpc("delete_my_account", { p_confirm: "DELETE" });

    if (error) {
        // The reply can get lost after the database has already deleted the account.
        const { error: userError } = await supabase.auth.getUser();
        if (userError?.code !== "user_not_found") throw error;
    }

    // "local" clears this device's session first, so it works even if the request fails.
    await supabase.auth.signOut({ scope: "local" });
}
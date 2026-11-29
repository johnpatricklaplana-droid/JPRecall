import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { supabase } from "./lib/supbase";
import { login, loginWithGoogle } from "./services/auth";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputBase =
    "mt-2 w-full rounded-md border bg-white px-4 py-3 text-base text-[#14161F] placeholder:text-[#9AA0B2] focus:outline-none focus:ring-1";
const inputOk =
    "border-[#D9DDE7] focus:border-blue-600 focus:ring-blue-600";
const inputBad =
    "border-rose-400 focus:border-rose-400 focus:ring-rose-400";

type LoginLocationState = {
    from?: string;
};

export default function LoginPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [emailError, setEmailError] = useState("");
    const [passwordError, setPasswordError] = useState("");
    const [loginError, setLoginError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isCheckingSession, setIsCheckingSession] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    useEffect(() => {
        let isMounted = true;

        const checkSession = async () => {
            const { data } = await supabase.auth.getSession();
            if (isMounted) {
                setIsAuthenticated(Boolean(data.session));
                setIsCheckingSession(false);
            }
        };

        void checkSession();

        return () => {
            isMounted = false;
        };
    }, []);

    if (isCheckingSession) {
        return (
            <div className="flex min-h-screen items-center justify-center gap-3 bg-[#F6F7FC] text-sm font-medium text-blue-600">
                <span
                    aria-hidden="true"
                    className="h-5 w-5 animate-spin rounded-full border-2 border-blue-100 border-t-blue-600 motion-reduce:animate-none"
                />
                <span>Checking your session...</span>
            </div>
        );
    }

    if (isAuthenticated) {
        return <Navigate to="/review" replace />;
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setLoginError("");

        const trimmedEmail = email.trim();
        let isValid = true;

        if (!trimmedEmail) {
            setEmailError("Enter your email address.");
            isValid = false;
        } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
            setEmailError("Enter a valid email address.");
            isValid = false;
        } else {
            setEmailError("");
        }

        if (!password) {
            setPasswordError("Enter your password.");
            isValid = false;
        } else {
            setPasswordError("");
        }

        if (!isValid || isSubmitting) return;

        setIsSubmitting(true);

        try {
            await login(trimmedEmail, password);
            const state = location.state as LoginLocationState | null;
            navigate(state?.from ?? "/review", { replace: true });
        } catch (error) {
            console.error("Failed to log in:", error);
            setLoginError(
                error instanceof Error
                    ? error.message
                    : "Unable to log in. Please try again."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleGoogleLogin = async () => {
        if (isSubmitting) return;

        setIsSubmitting(true);
        setLoginError("");

        try {
            await loginWithGoogle();
        } catch (error) {
            console.error("Failed to start Google login:", error);
            setLoginError(
                error instanceof Error
                    ? error.message
                    : "Unable to log in with Google. Please try again."
            );
            setIsSubmitting(false);
        }
    };

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#F6F7FC] px-4 py-12 text-[#14161F]">
            <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-md bg-blue-600 text-sm font-semibold tracking-tight text-white shadow-sm shadow-blue-600/30">
                    JP
                </span>
                <span className="text-lg font-semibold tracking-tight">JPRecall</span>
            </div>

            <div className="mt-8 w-full max-w-md rounded-lg border border-[#E1E4EC] bg-white p-6 shadow-sm sm:p-8">
                <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
                <p className="mt-2 text-sm text-[#6B7185]">
                    Log in to continue reviewing your topics.
                </p>

                <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={isSubmitting}
                    className="mt-6 flex w-full items-center justify-center gap-3 rounded-md border border-[#D9DDE7] bg-white px-4 py-3 text-sm font-medium text-[#14161F] transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                        <path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.4a4.6 4.6 0 0 1-2 3v2.5h3.3c1.9-1.8 2.9-4.4 2.9-7.4Z" />
                        <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.7-2.4l-3.3-2.5c-.9.6-2.1 1-3.4 1a5.9 5.9 0 0 1-5.5-4.1H3.1v2.6A10 10 0 0 0 12 22Z" />
                        <path fill="#FBBC05" d="M6.5 14a6 6 0 0 1 0-3.9V7.5H3.1a10 10 0 0 0 0 9l3.4-2.6Z" />
                        <path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.5l3.4 2.6A5.9 5.9 0 0 1 12 6Z" />
                    </svg>
                    Continue with Google
                </button>

                <div className="my-6 flex items-center gap-4">
                    <span className="h-px flex-1 bg-[#E1E4EC]" />
                    <span className="text-xs uppercase tracking-wider text-[#8A90A2]">or</span>
                    <span className="h-px flex-1 bg-[#E1E4EC]" />
                </div>

                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                    <div>
                        <label htmlFor="login-email" className="block text-sm font-medium text-[#2B2F40]">
                            Email
                        </label>
                        <input
                            id="login-email"
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(event) => {
                                setEmail(event.target.value);
                                setEmailError("");
                                setLoginError("");
                            }}
                            placeholder="you@example.com"
                            aria-invalid={!!emailError}
                            aria-describedby={emailError ? "login-email-error" : undefined}
                            className={`${inputBase} ${emailError ? inputBad : inputOk}`}
                        />
                        {emailError && (
                            <p id="login-email-error" className="mt-2 text-sm text-rose-600">
                                {emailError}
                            </p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="login-password" className="block text-sm font-medium text-[#2B2F40]">
                            Password
                        </label>
                        <div className="relative">
                            <input
                                id="login-password"
                                type={showPassword ? "text" : "password"}
                                autoComplete="current-password"
                                value={password}
                                onChange={(event) => {
                                    setPassword(event.target.value);
                                    setPasswordError("");
                                    setLoginError("");
                                }}
                                placeholder="Enter your password"
                                aria-invalid={!!passwordError}
                                aria-describedby={passwordError ? "login-password-error" : undefined}
                                className={`${inputBase} pr-16 ${passwordError ? inputBad : inputOk}`}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((visible) => !visible)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                className="absolute right-2 top-1/2 mt-1 -translate-y-1/2 rounded px-2 py-1 text-xs font-medium text-[#6B7185] hover:text-[#14161F] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                            >
                                {showPassword ? "Hide" : "Show"}
                            </button>
                        </div>
                        {passwordError && (
                            <p id="login-password-error" className="mt-2 text-sm text-rose-600">
                                {passwordError}
                            </p>
                        )}
                    </div>

                    {loginError && (
                        <div
                            role="alert"
                            className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-600"
                        >
                            {loginError}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full rounded-md bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {isSubmitting ? "Logging in..." : "Log in"}
                    </button>
                </form>
            </div>

            <p className="mt-6 text-sm text-[#6B7185]">
                Don&apos;t have an account?{" "}
                <Link
                    to="/register"
                    className="font-medium text-blue-600 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                    Create one
                </Link>
            </p>
        </div>
    );
}
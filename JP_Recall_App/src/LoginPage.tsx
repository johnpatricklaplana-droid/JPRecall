import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import logoMark from "./assets/logo-mark.png";
import { supabase } from "./lib/supbase";
import { login, loginWithGoogle } from "./services/auth";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputBase =
    "mt-1.5 h-11 w-full rounded-lg border bg-[var(--surface-muted)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-1";
const inputOk =
    "border-[var(--border-subtle)] focus:border-blue-600 focus:ring-blue-600";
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
        <div className="grid min-h-screen bg-[var(--page-bg)] font-content text-[var(--text-primary)] lg:grid-cols-2">
            <main className="flex items-center justify-center px-6 py-12">
                <div className="w-full max-w-[340px]">
                    <img src={logoMark} alt="JPRecall" className="h-9 w-9 rounded-[10px] object-cover" />

                    <h1 className="mt-[22px] text-2xl font-bold tracking-tight">Log in to JP Recall</h1>

                    <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => void handleGoogleLogin()}
                        className="mt-3 h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] text-sm font-medium transition-colors hover:border-[var(--text-secondary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        Continue with Google
                    </button>

                    <p className="my-4 text-center text-xs text-[var(--text-secondary)]">or</p>

                    <form onSubmit={handleSubmit} noValidate className="space-y-4">
                        <div>
                            <label htmlFor="login-email" className="block text-[13px] font-medium">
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
                            <label htmlFor="login-password" className="block text-[13px] font-medium">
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
                                    aria-invalid={!!passwordError}
                                    aria-describedby={passwordError ? "login-password-error" : undefined}
                                    className={`${inputBase} pr-16 ${passwordError ? inputBad : inputOk}`}
                                />
                                {password && (
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((visible) => !visible)}
                                        aria-label={showPassword ? "Hide password" : "Show password"}
                                        className="absolute right-2 top-1/2 mt-[3px] -translate-y-1/2 rounded px-2 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                                    >
                                        {showPassword ? "Hide" : "Show"}
                                    </button>
                                )}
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
                            className="h-11 w-full rounded-lg bg-blue-600 text-sm font-semibold text-white transition-colors hover:bg-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isSubmitting ? "Logging in..." : "Log in"}
                        </button>
                    </form>

                    <p className="mt-4 text-[13px] text-[var(--text-secondary)]">
                        No account yet?{" "}
                        <Link
                            to="/register"
                            className="font-semibold text-[var(--accent-text)] underline focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                            Create one
                        </Link>
                    </p>
                </div>
            </main>

            <aside className="hidden items-center justify-center bg-[var(--surface-muted)] px-16 py-12 lg:flex">
                <div className="w-full max-w-[480px]">
                    <h2 className="text-4xl font-bold leading-[44px] tracking-tight">
                        Review it just before you forget it.
                    </h2>

                    {/* Forgetting curve: each review resets it and the next one decays more slowly. */}
                    <svg viewBox="704 400 480 170" className="mt-[41px] w-full" fill="none" aria-hidden="true">
                        <path
                            d="M714 411Q733 489 764 516V411Q794 478 844 503V411Q899 466 984 489V411Q1066 445 1174 461"
                            stroke="var(--accent-fill)"
                            strokeWidth="2.5"
                            strokeLinejoin="round"
                        />
                        <path d="M704 561H1184" stroke="var(--border-subtle)" strokeWidth="2" />
                    </svg>

                    <p className="mt-8 max-w-[360px] text-sm leading-[22px] text-[var(--text-secondary)]">
                        Each review resets the curve, and the gaps between reviews can get longer.
                    </p>
                </div>
            </aside>
        </div>
    );
}
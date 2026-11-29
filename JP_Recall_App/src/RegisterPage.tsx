import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { loginWithGoogle, register } from "./services/auth";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputBase =
    "mt-2 w-full rounded-md border bg-white px-4 py-3 text-base text-[#14161F] placeholder:text-[#9AA0B2] focus:outline-none focus:ring-1";
const inputOk = "border-[#D9DDE7] focus:border-indigo-600 focus:ring-indigo-600";
const inputBad = "border-rose-400 focus:border-rose-400 focus:ring-rose-400";

export default function RegisterPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [emailError, setEmailError] = useState("");
    const [passwordError, setPasswordError] = useState("");
    const [authError, setAuthError] = useState("");
    const [done, setDone] = useState(false);

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setDone(false);
        setAuthError("");

        const trimmed = email.trim();
        let valid = true;

        if (!trimmed) {
            setEmailError("Enter your email address.");
            valid = false;
        } else if (!EMAIL_PATTERN.test(trimmed)) {
            setEmailError("Enter a valid email address.");
            valid = false;
        } else {
            setEmailError("");
        }

        if (!password) {
            setPasswordError("Enter a password.");
            valid = false;
        } else if (password.length < 8) {
            setPasswordError("Use at least 8 characters.");
            valid = false;
        } else {
            setPasswordError("");
        }

        if (!valid) return;

        try {
            const data = await register(email, password);
            setDone(true);
        } catch (error) {
            console.error("Failed to create account:", error);
            setAuthError(
                error instanceof Error
                    ? error.message
                    : "Unable to create your account. Please try again."
            );
        }
    };

    const handleGoogle = async () => {
        setAuthError("");
        try {
            await loginWithGoogle();
        } catch (error) {
            console.error("Failed to start Google sign-up:", error);
            setAuthError(
                error instanceof Error
                    ? error.message
                    : "Unable to continue with Google. Please try again."
            );
        }
    };

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#F6F7FC] px-4 py-12 text-[#14161F]">
            {/* Brand */}
            <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-md bg-indigo-600 text-sm font-semibold tracking-tight text-white shadow-sm shadow-indigo-600/30">
                    JP
                </span>
                <span className="text-lg font-semibold tracking-tight">JPRecall</span>
            </div>

            <div className="mt-8 w-full max-w-md rounded-lg border border-[#E1E4EC] bg-white p-6 shadow-sm sm:p-8">
                <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
                <p className="mt-2 text-sm text-[#6B7185]">
                    Start tracking what you study and when to review it.
                </p>

                {/* Google */}
                <button
                    type="button"
                    onClick={handleGoogle}
                    className="mt-6 flex w-full items-center justify-center gap-3 rounded-md border border-[#D9DDE7] bg-white px-4 py-3 text-sm font-medium text-[#14161F] transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                        <path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.4a4.6 4.6 0 0 1-2 3v2.5h3.3c1.9-1.8 2.9-4.4 2.9-7.4Z" />
                        <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.7-2.4l-3.3-2.5c-.9.6-2.1 1-3.4 1a5.9 5.9 0 0 1-5.5-4.1H3.1v2.6A10 10 0 0 0 12 22Z" />
                        <path fill="#FBBC05" d="M6.5 14a6 6 0 0 1 0-3.9V7.5H3.1a10 10 0 0 0 0 9l3.4-2.6Z" />
                        <path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.5l3.4 2.6A5.9 5.9 0 0 1 12 6Z" />
                    </svg>
                    Sign up with Google
                </button>

                {/* Divider */}
                <div className="my-6 flex items-center gap-4">
                    <span className="h-px flex-1 bg-[#E1E4EC]" />
                    <span className="text-xs uppercase tracking-wider text-[#8A90A2]">or</span>
                    <span className="h-px flex-1 bg-[#E1E4EC]" />
                </div>

                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                    {/* Email */}
                    <div>
                        <label htmlFor="email" className="block text-sm font-medium text-[#2B2F40]">
                            Email
                        </label>
                        <input
                            id="email"
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => {
                                setEmail(e.target.value);
                                setEmailError("");
                                setDone(false);
                            }}
                            placeholder="you@example.com"
                            aria-invalid={emailError ? true : undefined}
                            aria-describedby={emailError ? "email-error" : undefined}
                            className={`${inputBase} ${emailError ? inputBad : inputOk}`}
                        />
                        {emailError && (
                            <p id="email-error" className="mt-2 text-sm text-rose-600">
                                {emailError}
                            </p>
                        )}
                    </div>

                    {/* Password */}
                    <div>
                        <label htmlFor="password" className="block text-sm font-medium text-[#2B2F40]">
                            Password
                        </label>
                        <div className="relative">
                            <input
                                id="password"
                                type={showPassword ? "text" : "password"}
                                autoComplete="new-password"
                                value={password}
                                onChange={(e) => {
                                    setPassword(e.target.value);
                                    setPasswordError("");
                                    setDone(false);
                                }}
                                placeholder="At least 8 characters"
                                aria-invalid={passwordError ? true : undefined}
                                aria-describedby={passwordError ? "password-error" : "password-hint"}
                                className={`${inputBase} pr-16 ${passwordError ? inputBad : inputOk}`}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((v) => !v)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                className="absolute right-2 top-1/2 mt-1 -translate-y-1/2 rounded px-2 py-1 text-xs font-medium text-[#6B7185] hover:text-[#14161F] focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                            >
                                {showPassword ? "Hide" : "Show"}
                            </button>
                        </div>
                        {passwordError ? (
                            <p id="password-error" className="mt-2 text-sm text-rose-600">
                                {passwordError}
                            </p>
                        ) : (
                            <p id="password-hint" className="mt-2 text-xs text-[#6B7185]">
                                Use 8 or more characters.
                            </p>
                        )}
                    </div>

                    <button
                        type="submit"
                        className="w-full rounded-md bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white"
                    >
                        Create account
                    </button>

                    {authError && (
                        <div
                            role="alert"
                            className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-600"
                        >
                            {authError}
                        </div>
                    )}

                    <div role="status" aria-live="polite">
                        {done && (
                            <p className="flex items-start gap-2 text-sm text-emerald-700">
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth={2}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                    className="mt-0.5 h-4 w-4 shrink-0"
                                >
                                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                                </svg>
                                <span>Account details look good.</span>
                            </p>
                        )}
                    </div>
                </form>
            </div>

            <p className="mt-6 text-sm text-[#6B7185]">
                Already have an account?{" "}
                <Link
                    to="/login"
                    className="font-medium text-indigo-600 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                    Log in
                </Link>
            </p>
        </div>
    );
}
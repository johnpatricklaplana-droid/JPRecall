import { useEffect, useState, type ReactNode } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useNavigate } from "react-router-dom";
import ProfileAvatar from "./components/ProfileAvatar";
import { useTheme } from "./contexts/ThemeContext";
import { supabase } from "./lib/supbase";
import { logout } from "./services/auth";

const THEME_OPTIONS = [
    { value: "light", label: "Light", description: "Always light", Icon: Sun },
    { value: "dark", label: "Dark", description: "Always dark", Icon: Moon },
    { value: "system", label: "System", description: "Follow your device", Icon: Monitor },
] as const;

type SettingsSectionProps = {
    title: string;
    description: string;
    danger?: boolean;
    children: ReactNode;
};

function SettingsSection({
    title,
    description,
    danger = false,
    children,
}: Readonly<SettingsSectionProps>) {
    return (
        <section className="grid grid-cols-1 gap-4 border-t border-[#E5E7EE] py-7 last:border-b md:grid-cols-[220px_minmax(0,1fr)] md:gap-10">
            <div>
                <h2
                    className={`text-sm font-semibold ${danger ? "text-[#A32D2D]" : "text-[#14161F]"}`}
                >
                    {title}
                </h2>
                <p className="mt-1 text-[13px] leading-relaxed text-[#6B7185]">
                    {description}
                </p>
            </div>
            <div className="min-w-0">{children}</div>
        </section>
    );
}

export default function ProfilePage() {
    const navigate = useNavigate();
    const { preference, setPreference } = useTheme();
    const [email, setEmail] = useState("");
    const [avatarUrl, setAvatarUrl] = useState("");
    const [displayName, setDisplayName] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [showLogoutConfirmation, setShowLogoutConfirmation] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        let isMounted = true;

        const loadProfile = async () => {
            const { data, error: sessionError } = await supabase.auth.getUser();

            if (!isMounted) return;

            if (sessionError) {
                console.error("Failed to load profile:", sessionError);
                setError("Unable to load your profile.");
            } else {
                const user = data.user;
                const metadata = user?.user_metadata ?? {};
                const identityMetadata = user?.identities?.find(
                    (identity) => identity.identity_data
                )?.identity_data ?? {};
                const firstString = (...values: unknown[]) =>
                    values.find((value): value is string =>
                        typeof value === "string" && value.trim().length > 0
                    ) ?? "";

                setEmail(user?.email ?? "");
                setAvatarUrl(firstString(
                    metadata.avatar_url,
                    metadata.picture,
                    identityMetadata.avatar_url,
                    identityMetadata.picture
                ));
                setDisplayName(firstString(
                    metadata.full_name,
                    metadata.name,
                    identityMetadata.full_name,
                    identityMetadata.name
                ));
            }

            setIsLoading(false);
        };

        void loadProfile();

        return () => {
            isMounted = false;
        };
    }, []);

    const handleLogout = async () => {
        if (isLoggingOut) return;

        setIsLoggingOut(true);
        setError("");

        try {
            await logout();
            navigate("/login", { replace: true });
        } catch (logoutError) {
            console.error("Failed to log out:", logoutError);
            setError("Unable to log out. Please try again.");
            setIsLoggingOut(false);
        }
    };

    const closeLogoutConfirmation = () => {
        if (isLoggingOut) return;
        setShowLogoutConfirmation(false);
        setError("");
    };

    return (
        <>
            <div className="min-h-screen bg-[#FBFBFD] font-sans">
                <div className="mx-auto w-full max-w-[1000px] px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
                    <header className="mb-6">
                        <h1 className="text-3xl font-semibold tracking-tight text-[#14161F] sm:text-[34px]">
                            Profile
                        </h1>
                        <p className="mt-1.5 text-sm text-[#6B7185] sm:text-[15px]">
                            Manage your JPRecall account.
                        </p>
                    </header>

                    {/* Account */}
                    <SettingsSection
                        title="Account"
                        description="Your sign-in details."
                    >
                        <div className="divide-y divide-[#ECEEF4] rounded-xl border border-[#E1E4EC] bg-white shadow-sm">
                            <div className="flex items-center gap-3.5 px-5 py-4">
                                {isLoading ? (
                                    <div className="h-11 w-11 shrink-0 animate-pulse rounded-full bg-blue-100" />
                                ) : (
                                    <ProfileAvatar
                                        avatarUrl={avatarUrl}
                                        displayName={displayName}
                                        email={email}
                                        sizeClass="h-11 w-11"
                                    />
                                )}
                                <p className="text-sm font-medium text-[#14161F]">
                                    Your profile
                                </p>
                            </div>

                            {isLoading ? (
                                <div className="px-5 py-4">
                                    <p className="text-sm text-[#6B7185]">Loading profile...</p>
                                </div>
                            ) : (
                                <>
                                    {displayName && (
                                        <div className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:gap-4">
                                            <span className="w-28 shrink-0 text-[13px] text-[#6B7185]">
                                                Name
                                            </span>
                                            <span className="min-w-0 break-words text-sm text-[#14161F]">
                                                {displayName}
                                            </span>
                                        </div>
                                    )}
                                    <div className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:gap-4">
                                        <span className="w-28 shrink-0 text-[13px] text-[#6B7185]">
                                            Signed in as
                                        </span>
                                        <span className="min-w-0 break-all text-sm text-[#14161F]">
                                            {email || "Unavailable"}
                                        </span>
                                    </div>
                                </>
                            )}
                        </div>
                    </SettingsSection>

                    <SettingsSection
                        title="Appearance"
                        description="Choose a look that feels right, or follow your device."
                    >
                        <div className="rounded-xl border border-[#E1E4EC] bg-white shadow-sm">
                            <div className="px-5 pt-4">
                                <h3 className="text-sm font-semibold text-[#14161F]">
                                    Color theme
                                </h3>
                                <p className="mt-1 text-[13px] text-[#6B7185]">
                                    Your choice is saved on this device.
                                </p>
                            </div>

                            <div
                                role="group"
                                aria-label="Color theme"
                                className="grid gap-2 p-4 sm:grid-cols-3"
                            >
                                {THEME_OPTIONS.map(({ value, label, description, Icon }) => {
                                    const isSelected = preference === value;

                                    return (
                                        <button
                                            key={value}
                                            type="button"
                                            aria-pressed={isSelected}
                                            onClick={() => setPreference(value)}
                                            className={`flex min-h-[76px] items-center gap-3 rounded-lg border px-3 py-3 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:flex-col sm:items-start ${
                                                isSelected
                                                    ? "border-blue-200 bg-blue-50 shadow-sm"
                                                    : "border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                                            }`}
                                        >
                                            <span
                                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                                                    isSelected
                                                        ? "bg-blue-100/80 text-blue-600"
                                                        : "bg-slate-100 text-slate-500"
                                                }`}
                                            >
                                                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                                            </span>
                                            <span>
                                                <span className="block text-sm font-semibold text-[#14161F]">
                                                    {label}
                                                </span>
                                                <span className="mt-0.5 block text-xs text-[#6B7185]">
                                                    {description}
                                                </span>
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </SettingsSection>

                    {/* Session */}
                    <SettingsSection
                        title="Current session"
                        description="Log out securely from this device."
                    >
                        <div className="rounded-xl border border-[#E1E4EC] bg-white shadow-sm">
                            <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                                <p className="text-sm text-[#2B2F40]">
                                    End your session on this device.
                                </p>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setError("");
                                        setShowLogoutConfirmation(true);
                                    }}
                                    disabled={isLoading}
                                    className="inline-flex h-9 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[9px] bg-[#14161F] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#2B2F40] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <svg
                                        className="h-4 w-4"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        strokeWidth={1.8}
                                        aria-hidden="true"
                                    >
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M10 5H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h5M14 8l4 4-4 4m4-4H9" />
                                    </svg>
                                    Log out
                                </button>
                            </div>

                            {error && (
                                <div className="px-5 pb-4">
                                    <div
                                        role="alert"
                                        className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-600"
                                    >
                                        {error}
                                    </div>
                                </div>
                            )}
                        </div>
                    </SettingsSection>

                    {/* Delete account (visual only, no action attached) */}
                    <SettingsSection
                        title="Delete account"
                        description="Permanently remove your account."
                        danger
                    >
                        <div className="rounded-xl border border-[#F0CACE] bg-white shadow-sm">
                            <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                                <p className="max-w-xs text-sm text-[#2B2F40]">
                                    Your account and all of your topics will be removed. This can't be undone.
                                </p>

                                <button
                                    type="button"
                                    className="inline-flex h-9 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[9px] border border-[#E58B95] bg-[#FFF1F2] px-4 text-[13px] font-medium text-[#B4262F] transition-colors hover:bg-[#FFE4E6] focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2"
                                >
                                    <svg
                                        className="h-4 w-4"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        strokeWidth={1.8}
                                        aria-hidden="true"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14M10 11v5m4-5v5"
                                        />
                                    </svg>
                                    Delete account
                                </button>
                            </div>
                        </div>
                    </SettingsSection>
                </div>
            </div>

            {showLogoutConfirmation && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-900/40 px-4 py-6 backdrop-blur-sm">
                    <section
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="logout-dialog-title"
                        aria-describedby="logout-dialog-description"
                        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-900/20"
                    >
                        <h2 id="logout-dialog-title" className="text-lg font-semibold text-slate-900">
                            Log out?
                        </h2>
                        <p className="mt-0.5 text-sm text-slate-500">
                            End your current session.
                        </p>

                        <p id="logout-dialog-description" className="mt-5 text-sm leading-relaxed text-slate-600">
                            Are you sure you want to log out of JPRecall?
                        </p>

                        {error && (
                            <div
                                role="alert"
                                className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-600"
                            >
                                {error}
                            </div>
                        )}

                        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                onClick={closeLogoutConfirmation}
                                disabled={isLoggingOut}
                                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleLogout}
                                disabled={isLoggingOut}
                                className="rounded-xl bg-[#14161F] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#2B2F40] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {isLoggingOut ? "Logging out..." : "Log out"}
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </>
    );
}
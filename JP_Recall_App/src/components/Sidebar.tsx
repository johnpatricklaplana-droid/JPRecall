import { Brain, CalendarDays, ChevronDown, Menu, Network, Sparkles, Swords, X } from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import ProfileAvatar from "./ProfileAvatar";
import { getProfileDetails, type ProfileDetails } from "../helpers/profileHelper";
import { supabase } from "../lib/supbase";
import logoMark from "../assets/logo-mark.png";

const base =
    "flex w-full cursor-pointer items-center gap-3 rounded-full px-4 py-3 text-left text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500";
const active = `${base} bg-[var(--text-primary)] font-semibold text-[var(--page-bg)]`;
const idle = `${base} font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-900`;
const icon = "h-[18px] w-[18px] shrink-0";

export default function Sidebar() {
    const [open, setOpen] = useState(false);
    const [profile, setProfile] = useState<ProfileDetails>({
        avatarUrl: "",
        displayName: "",
        email: "",
    });

    useEffect(() => {
        let isMounted = true;

        const loadProfile = async () => {
            const { data, error } = await supabase.auth.getUser();

            if (!isMounted) return;

            if (error) {
                console.error("Failed to load sidebar profile:", error);
                return;
            }

            const user = data.user;
            if (!user) return;

            setProfile(getProfileDetails(user));
        };

        void loadProfile();

        return () => {
            isMounted = false;
        };
    }, []);

    return (
        <>
            {/* Mobile top bar */}
            <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-[var(--sidebar-bg)] px-4 md:hidden">
                <div className="flex items-center gap-2">
                    <img
                        src={logoMark}
                        alt=""
                        className="h-9 w-9 rounded-md object-cover"
                        aria-hidden="true"
                    />
                    <span className="text-base font-bold tracking-tight text-slate-900">
                        JPRecall
                    </span>
                </div>
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    aria-label="Open navigation"
                    className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                    <Menu className="h-5 w-5" aria-hidden="true" />
                </button>
            </header>

            {/* Mobile overlay */}
            {open && (
                <div
                    className="fixed inset-0 z-40 bg-slate-900/40 md:hidden"
                    onClick={() => setOpen(false)}
                    aria-hidden="true"
                />
            )}

            {/* Sidebar */}
            <aside
                aria-label="Primary"
                className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-[var(--sidebar-bg)] transition-transform duration-200 md:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"
                    }`}
            >
                {/* Brand */}
                <div className="flex h-14 items-center justify-between px-5 md:h-20">
                    <div className="flex items-center gap-3">
                        <img
                            src={logoMark}
                            alt=""
                            className="h-11 w-11 rounded-lg object-cover"
                            aria-hidden="true"
                        />
                        <span className="text-lg font-bold tracking-tight text-slate-900">
                            JPRecall
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setOpen(false)}
                        aria-label="Close navigation"
                        className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 md:hidden"
                    >
                        <X className="h-5 w-5" aria-hidden="true" />
                    </button>
                </div>

                {/* Navigation */}
                <nav className="flex-1 overflow-y-auto px-3 pb-4 pt-2">
                    <ul className="space-y-1">
                        <li>
                            <NavLink
                                to="/review"
                                end
                                onClick={() => setOpen(false)}
                                className={({ isActive }) => isActive ? active : idle}
                            >
                                <CalendarDays className={icon} strokeWidth={1.75} aria-hidden="true" />
                                <span>Review Schedule</span>
                            </NavLink>
                        </li>
                        <li>
                            <NavLink
                                to="/long-term-memory"
                                end
                                onClick={() => setOpen(false)}
                                className={({ isActive }) => isActive ? active : idle}
                            >
                                <Brain
                                    className={icon}
                                    strokeWidth={1.75}
                                    aria-hidden="true"
                                />
                                <span>Long-term memory</span>
                            </NavLink>
                        </li>
                        <li>
                            <NavLink
                                to="/revenge-list"
                                end
                                onClick={() => setOpen(false)}
                                className={({ isActive }) => isActive ? active : idle}
                            >
                                <Swords className={icon} strokeWidth={1.75} aria-hidden="true" />
                                <span>Revenge list</span>
                            </NavLink>
                        </li>
                        <li>
                            <NavLink
                                to="/assistant"
                                end
                                onClick={() => setOpen(false)}
                                className={({ isActive }) => isActive ? active : idle}
                            >
                                <Sparkles
                                    className={icon}
                                    strokeWidth={1.75}
                                    aria-hidden="true"
                                />
                                <span>AI Assistant</span>
                            </NavLink>
                        </li>
                        <li>
                            <NavLink
                                to="/roadmaps"
                                onClick={() => setOpen(false)}
                                className={({ isActive }) => isActive ? active : idle}
                            >
                                <Network
                                    className={icon}
                                    strokeWidth={1.75}
                                    aria-hidden="true"
                                />
                                <span>Roadmaps</span>
                            </NavLink>
                        </li>
                    </ul>

                </nav>

                {/* Bottom */}
                <div className="border-t border-slate-100 px-3 py-3">
                    <NavLink
                        to="/profile"
                        end
                        onClick={() => setOpen(false)}
                        className={({ isActive }) =>
                            `flex w-full items-center gap-3 rounded-full px-3 py-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${isActive ? "bg-[var(--surface-muted)] ring-1 ring-[var(--text-primary)]" : "hover:bg-slate-50"
                            }`
                        }
                    >
                        <ProfileAvatar
                            {...profile}
                            sizeClass="h-8 w-8"
                            decorative
                        />
                        <span
                            className="min-w-0 flex-1 truncate text-sm font-medium text-slate-700"
                            title={profile.displayName || profile.email || "Profile"}
                        >
                            {profile.displayName || profile.email || "Profile"}
                        </span>
                        <ChevronDown
                            className="h-4 w-4 shrink-0 text-slate-400"
                            strokeWidth={2}
                            aria-hidden="true"
                        />
                    </NavLink>
                </div>
            </aside>
        </>
    );
}
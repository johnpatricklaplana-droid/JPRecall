import { Monitor, Moon, Sun } from "lucide-react";
import type { ThemePreference } from "../../contexts/ThemeContext";

const THEME_OPTIONS = [
    { value: "light", label: "Light", description: "Always light", Icon: Sun },
    { value: "dark", label: "Dark", description: "Always dark", Icon: Moon },
    { value: "system", label: "System", description: "Follow your device", Icon: Monitor },
] as const;

type ThemePreferencePickerProps = {
    preference: ThemePreference;
    onChange: (preference: ThemePreference) => void;
};

export default function ThemePreferencePicker({
    preference,
    onChange,
}: Readonly<ThemePreferencePickerProps>) {
    return (
        <div className="rounded-xl border border-[#E1E4EC] bg-white shadow-sm">
            <div className="px-5 pt-4">
                <h3 className="text-sm font-semibold text-[#14161F]">Color theme</h3>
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
                            onClick={() => onChange(value)}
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
    );
}

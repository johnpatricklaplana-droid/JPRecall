import type { ReactNode } from "react";

type SettingsSectionProps = {
    title: string;
    description: string;
    danger?: boolean;
    children: ReactNode;
};

export default function SettingsSection({
    title,
    description,
    danger = false,
    children,
}: Readonly<SettingsSectionProps>) {
    return (
        <section
            className={`rounded-[18px] p-5 ${danger
                ? "border border-[var(--danger-border)]"
                : "bg-[var(--surface-muted)]"
                }`}
        >
            <h2 className={`text-base font-semibold ${danger ? "text-[var(--danger-text)]" : "text-slate-900"}`}>
                {title}
            </h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-slate-500">
                {description}
            </p>
            <div className="mt-4 min-w-0">{children}</div>
        </section>
    );
}
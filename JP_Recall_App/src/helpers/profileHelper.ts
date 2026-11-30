import type { User } from "@supabase/supabase-js";

export type ProfileDetails = {
    avatarUrl: string;
    displayName: string;
    email: string;
};

export function getProfileDetails(user: User | null): ProfileDetails {
    if (!user) {
        return { avatarUrl: "", displayName: "", email: "" };
    }

    const metadata = user.user_metadata ?? {};
    const identityMetadata = user.identities?.find(
        identity => identity.identity_data
    )?.identity_data ?? {};
    const firstString = (...values: unknown[]) =>
        values.find((value): value is string =>
            typeof value === "string" && value.trim().length > 0
        ) ?? "";

    return {
        avatarUrl: firstString(
            metadata.avatar_url,
            metadata.picture,
            identityMetadata.avatar_url,
            identityMetadata.picture
        ),
        displayName: firstString(
            metadata.full_name,
            metadata.name,
            identityMetadata.full_name,
            identityMetadata.name
        ),
        email: user.email ?? "",
    };
}

// The only account that sees the admin area. Compared case-insensitively.
export const ADMIN_USERNAME = "Agbabina";

export function isAdmin(userName: string): boolean {
    return userName.trim().toLowerCase() === ADMIN_USERNAME.toLowerCase();
}

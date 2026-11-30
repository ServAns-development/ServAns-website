/**
 * Maximum number of accounts saved on one device for the account switcher.
 * Kept in a client-safe module so components can import it without pulling in
 * the server-only cookie helpers.
 */
export const MAX_SWITCHABLE_ACCOUNTS = 3;

export function loadEnv(): void;
export function getDataDir(): { dir: string };
export function getJwtSecret(): string;
export function getRoomTtlMs(): number;
export function getReportRetentionMs(): number;
export function getAllowedOrigins(): string[];
export function validateStartupEnv(options?: { requireNextAuth?: boolean }): void;

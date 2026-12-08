import * as jwt from "jsonwebtoken";

export function getJwtAccessSecret(): string {
    const secret = process.env.JWT_ACCESS_SECRET?.trim();
    if (!secret) {
        throw new Error(
            "Server configuration error: JWT_ACCESS_SECRET environment variable is not set.",
        );
    }
    return secret;
}

export function getJwtRefreshSecret(): string {
    const secret = process.env.JWT_REFRESH_SECRET?.trim();
    if (!secret) {
        throw new Error(
            "Server configuration error: JWT_REFRESH_SECRET environment variable is not set.",
        );
    }
    return secret;
}

export const verifyAuth = (reqHeaders: Headers) => {
    const authHeader = reqHeaders.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) return null;

    try {
        const token = authHeader.split(" ")[1];
        return jwt.verify(token, getJwtAccessSecret()) as {
            userId: string;
            role: string;
        };
    } catch {
        return null;
    }
};

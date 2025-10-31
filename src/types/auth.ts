type AccessTokenPayloadType = { id: number, name: string, email: string, role: string, sessionId: number };

type RefreshTokenPayloadType = { sessionId: number };

export {
    AccessTokenPayloadType,
    RefreshTokenPayloadType
}
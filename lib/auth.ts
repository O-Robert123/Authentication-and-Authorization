import { SignJWT, jwtVerify } from "jose";

const secretKey = process.env.JWT_SECRET;

if (!secretKey) {
    throw new Error("JWT_SECRET is not defined.")
};

const secret = new TextEncoder().encode(secretKey);

export async function signToken(userId: string) {
    return new SignJWT({}) 
    .setProtectedHeader({alg: "HS256"})
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime("1d")
    .sign(secret);
}

export async function verifyToken(token : string) {
    try {
        const {payload} = await jwtVerify(token , secret , {
            algorithms: ["HS256"],
        });
        return payload;
    }
    catch (error) {
        console.error("JWT verification failed:", error);
        return null
    };
}
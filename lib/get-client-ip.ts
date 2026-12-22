export function getClientIp(request: Request) {
    const ip = request.headers.get("x-forwarded-for");
    
    return ip?.split(",")[0].trim() || "undefined"
}
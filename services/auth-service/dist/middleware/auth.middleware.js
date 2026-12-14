import jwt from "jsonwebtoken";
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
    throw new Error("JWT_SECRET is not defined");
}
export const authenticate = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader) {
            return res.status(401).json({
                message: "Authorization header is required",
            });
        }
        const token = authHeader.split(" ")[1];
        if (!token) {
            return res.status(401).json({
                message: "Token is required",
            });
        }
        const decoded = jwt.verify(token, JWT_SECRET);
        if (typeof decoded === "string") {
            return res.status(401).json({
                message: "Invalid token",
            });
        }
        req.user = decoded;
        next();
        next();
    }
    catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token",
        });
    }
};
//# sourceMappingURL=auth.middleware.js.map
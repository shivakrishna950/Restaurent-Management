import { registerUser } from "../services/auth.service.js";
import { loginUser } from "../services/auth.service.js";
export const register = async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Name, email and password are required",
            });
        }
        const user = await registerUser(name, email, password);
        return res.status(201).json({
            message: "User registered successfully",
            user,
        });
    }
    catch (error) {
        if (error.message === "EMAIL_ALREADY_EXISTS") {
            return res.status(409).json({
                message: "Email already registered",
            });
        }
        console.error(error);
        return res.status(500).json({
            message: "Internal server error",
        });
    }
};
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required",
            });
        }
        const user = await loginUser(email, password);
        return res.status(200).json({
            message: "Login successful",
            token: user.token,
            user: user.user,
        });
    }
    catch (error) {
        return res.status(401).json({
            message: "Invalid email or password",
        });
    }
};
export const me = async (req, res) => {
    const user = req.user;
    return res.status(200).json({
        message: "Authenticated user",
        user,
    });
};
//# sourceMappingURL=auth.controller.js.map
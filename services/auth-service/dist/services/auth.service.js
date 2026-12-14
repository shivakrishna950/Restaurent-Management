import { findUserByEmail, createUser, } from "../repositories/user.repository.js";
import { hashPassword, comparePassword, } from "../utils/password.js";
import { generateToken } from "../utils/jwt.js";
export const registerUser = async (name, email, password) => {
    const existingUser = await findUserByEmail(email);
    if (existingUser) {
        throw new Error("EMAIL_ALREADY_EXISTS");
    }
    const hashedPassword = await hashPassword(password);
    const user = await createUser(name, email, hashedPassword);
    return {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
    };
};
export const loginUser = async (email, password) => {
    const user = await findUserByEmail(email);
    if (!user) {
        throw new Error("INVALID_CREDENTIALS");
    }
    const isPasswordCorrect = await comparePassword(password, user.password);
    if (!isPasswordCorrect) {
        throw new Error("INVALID_CREDENTIALS");
    }
    const token = generateToken(user.id);
    return {
        token,
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
        },
    };
};
//# sourceMappingURL=auth.service.js.map
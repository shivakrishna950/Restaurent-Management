import { prisma } from "../lib/prisma.js";
export const findUserByEmail = async (email) => {
    return prisma.user.findUnique({
        where: {
            email,
        },
    });
};
export const createUser = async (name, email, password) => {
    return prisma.user.create({
        data: {
            name,
            email,
            password,
        },
    });
};
//# sourceMappingURL=user.repository.js.map
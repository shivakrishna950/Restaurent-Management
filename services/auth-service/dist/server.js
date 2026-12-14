import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.routes.js";
import { prisma } from "./lib/prisma.js";
console.log("Starting auth service...");
const app = express();
app.use(cors());
app.use(express.json());
app.get("/health", async (_req, res) => {
    try {
        const users = await prisma.user.count();
        res.status(200).json({
            service: "auth-service",
            status: "OK",
            database: "connected",
            users,
        });
    }
    catch (error) {
        res.status(500).json({
            service: "auth-service",
            status: "ERROR",
            database: "disconnected",
        });
    }
});
app.use("/auth", authRoutes);
const PORT = 3001;
app.listen(PORT, () => {
    console.log(`Auth service running on port ${PORT}`);
});
//# sourceMappingURL=server.js.map
import mongoose from "mongoose";
import dotenv from "dotenv";
import dns from "node:dns";

dotenv.config();

export const connectDatabase = async () => {
    const mongoUri = process.env.MONGODB_URI;

    if (!mongoUri) {
        console.error("MongoDB connection error: MONGODB_URI is not defined");
        process.exit(1);
    }

    const connect = async () => {
        return mongoose.connect(mongoUri, {
            serverSelectionTimeoutMS: 15000,
        });
    };

    try {
        const connection = await connect();
        console.log(`MongoDB connected: ${connection.connection.host}`);
    } catch (error: any) {
        const message = (error as Error).message || "Unknown MongoDB error";
        const isSrvRefused = message.includes("querySrv") && message.includes("ECONNREFUSED");

        if (!isSrvRefused) {
            console.error(`MongoDB connection error: ${message}`);
            process.exit(1);
        }

        try {
            dns.setServers(["8.8.8.8", "1.1.1.1"]);
            const connection = await connect();
            console.log(`MongoDB connected: ${connection.connection.host}`);
        } catch (retryError: any) {
            console.error(
                `MongoDB connection error after DNS fallback: ${(retryError as Error).message}`
            );
            process.exit(1);
        }
    }

    mongoose.connection.on("error", (dbError) => {
        console.error(`MongoDB runtime error: ${dbError.message}`);
    });

    mongoose.connection.on("disconnected", () => {
        console.error("MongoDB disconnected");
    });
};

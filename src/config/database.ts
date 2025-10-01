import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

export const connectDatabase = async () => {
    try {
        const connection = await mongoose.connect(process.env.MONGODB_URI as string);
        console.log(`MongoDB connected: ${connection.connection.host}`);

    } catch (error) {
        console.error(`MongoDB connection error: ${(error as Error).message}`);
        process.exit(1);
    }
}
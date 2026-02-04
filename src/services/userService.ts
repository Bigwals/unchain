import { User } from "../models/userModel";
import { findCardById } from "./cardService";

export const findUser = async (key: string, value: string | number) => {
    try {
        return await User.findOne({ [key]: value });
    } catch (error: any) {
        console.error("Error finding user:", error.message);
        return null;
    }
};

export const findUserByEmail = async (email: string) => {
    try {
        return await User.findOne({ email });
    } catch (error) {
        console.error("Error finding user:", error);
        return null;
    }
};

export const findUserAndUpdate = async (id: string, password: string) => {
    try {
        return await User.findByIdAndUpdate({ id },
            { $set: { password } },
            { new: true }
        );
    } catch (error) {
        console.error("Error finding user:", error);
        return null;
    }
}

export const deleteMedia = async (id: string,) => {
} 
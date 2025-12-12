import { Request, Response, NextFunction } from "express";
import { StatusCode } from "../constants/statusCodes";
import { Messages } from "../constants/responseMessages";

export const authorizeAdmin = (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user;
    // return res.json({ user })
    console.log("User-->>", user.role);
    if (!user || user.role.toLowerCase() !== "admin") {
        return res
            .status(StatusCode.FORBIDDEN)
            .json({ message: "Access denied. Admins only." });
    }

    next();
};
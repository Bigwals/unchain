import { Request, Response, NextFunction } from "express";
import { verifyToken } from "../utils/jwt";
import { StatusCode } from "../constants/statusCodes";
import { Messages } from "../constants/responseMessages";

export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(StatusCode.BAD_REQUEST).json({ message: Messages.AUTHORIZATION_TOKEN_MISSINGs });
        return;
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = verifyToken(token);
        if (!decoded) {
            res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
            return;
        }
        (req as any).user = decoded;
        next();
    } catch (err: any) {
        res.status(StatusCode.BAD_REQUEST).json({ message: Messages.INVALID_OR_EXPIRED_TOKEN });
        return;
    }
}
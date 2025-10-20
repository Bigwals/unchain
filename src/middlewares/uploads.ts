// import multer, { StorageEngine } from 'multer';
// import { Request, Response, NextFunction } from 'express';
// import fs from 'fs';
// import path from 'path';
// import { fileTypeFilter } from './fileValidator';

// const storage: StorageEngine = multer.diskStorage({
//     destination: function (
//         req: Request,
//         file: Express.Multer.File,
//         cb: (error: Error | null, destination: string) => void
//     ) {
//         cb(null, 'uploads/');
//     },
//     filename: function (
//         req: Request,
//         file: Express.Multer.File,
//         cb: (error: Error | null, filename: string) => void
//     ) {
//         cb(null, Date.now() + '-' + file.originalname);
//     },
// });

// export const upload = multer({
//     storage,
//     fileFilter: fileTypeFilter,
//     // limits: {
//     //     fileSize: 10 * 1024 * 1024, // 2MB
//     // },
// }).any();

// old
// src/middleware/upload.ts
// import multer from "multer";
// import path from "path";
// import fs from "fs";

// const uploadDir = path.join(__dirname, "../../uploads");

// // ✅ Ensure uploads folder exists
// if (!fs.existsSync(uploadDir)) {
//   fs.mkdirSync(uploadDir, { recursive: true });
// }

// // ✅ Configure storage
// const storage = multer.diskStorage({
//   destination: (_req, _file, cb) => cb(null, uploadDir),
//   filename: (_req, file, cb) => {
//     const safeName = file.originalname.replace(/\s+/g, "_");
//     const uniqueName = `${safeName}`;
//     cb(null, uniqueName);
//   },
// });

// // ✅ Configure Multer upload
// export const upload = multer({
//   storage,
//   limits: { fileSize: 50 * 1024 * 1024 }, // ✅ 50 MB
// });

// new
import multer from "multer";
import path from "path";
import fs from "fs";

// ✅ Always create uploads folder at the project root (not inside dist)
const uploadDir = path.resolve(process.cwd(), "uploads");

// ✅ Ensure uploads folder exists
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// ✅ Configure storage
const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => {
        const safeName = file.originalname.replace(/\s+/g, "_");
        const uniqueName = `${Date.now()}_${safeName}`;
        cb(null, uniqueName);
    },
});

// ✅ File filter (optional)
const fileFilter = (_req: any, file: Express.Multer.File, cb: any) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp|svg/;
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.test(ext)) {
        cb(null, true);
    } else {
        cb(new Error("Only image files are allowed!"));
    }
};

// ✅ Multer setup
export const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter,
});

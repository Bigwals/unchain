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

// src/middleware/upload.ts
import multer from "multer";
import path from "path";
import fs from "fs";

// const uploadDir = path.join(__dirname, "../../uploads");
// if (!fs.existsSync(uploadDir)) {
//     fs.mkdirSync(uploadDir, { recursive: true });
// }

// const storage = multer.diskStorage({
//     destination: (_req, _file, cb) => cb(null, uploadDir),
//     filename: (_req, file, cb) => {
//         const safe = file.originalname.replace(/\s+/g, "_");
//         cb(null, `${safe}`);
//     },
// });

// export const upload = multer({ storage });

const uploadDir = path.join(__dirname, "../../uploads");

// ✅ Ensure uploads folder exists
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// ✅ Configure storage
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/\s+/g, "_");
    const uniqueName = `${safeName}`;
    cb(null, uniqueName);
  },
});

// ✅ File filter (optional, to restrict to images only)
// const fileFilter = (_req: any, file: Express.Multer.File, cb: any) => {
//   const allowedTypes = /jpeg|jpg|png|gif|webp|svg/;
//   const ext = path.extname(file.originalname).toLowerCase();
//   if (allowedTypes.test(ext)) {
//     cb(null, true);
//   } else {
//     cb(new Error("Only image files are allowed!"));
//   }
// };

// ✅ Configure Multer upload
export const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // ✅ 50 MB
//   fileFilter,
});


// --- Step 1: Multer memory storage
// const storage = multer.memoryStorage();

// const multerUpload = multer({
//     storage,
//     fileFilter: fileTypeFilter,
// }).any()

// // --- Step 2: Custom middleware to validate & save files
// export const uploadAndValidate = (req: Request, res: Response, next: NextFunction) => {
//     multerUpload(req, res, (err: any) => {
//         if (err) {
//             return res.status(400).json({ message: err.message });
//         }

//         if (!req.files || (req.files as Express.Multer.File[]).length === 0) {
//             return next(); // no files, just continue (maybe text-only form)
//         }

//         const uploadedFiles: string[] = [];
//         const uploadedFilesFieldName: string[] = [];
//         const files = req.files as Express.Multer.File[];

//         for (const file of files) {
//             const isImage = file.mimetype.startsWith('image/');
//             const isVideo = file.mimetype.startsWith('video/');

//             // ✅ Size validation
//             if (isImage && file.size > 2 * 1024 * 1024) {
//                 return res.status(400).json({ message: 'Image must not exceed 2MB' });
//             }

//             if (isVideo && file.size < 10 * 1024 * 1024) {
//                 return res.status(400).json({ message: 'Video must be at least 10MB' });
//             }

//             // ✅ Save file only if it passes validation
//             const uploadDir = path.join(__dirname, '../uploads');
//             if (!fs.existsSync(uploadDir)) {
//                 fs.mkdirSync(uploadDir, { recursive: true });
//             }

//             const fileName = `${Date.now()}-${file.originalname}`;
//             const filePath = path.join(uploadDir, fileName);
//             const fieldname = file.fieldname;

//             fs.writeFileSync(filePath, file.buffer);

//             uploadedFiles.push(fileName);
//             uploadedFilesFieldName.push(fieldname);
//         }

//         // attach file paths to request so controller can use them
//         (req as any).uploadedFiles = uploadedFiles;
//         (req as any).uploadedFilesFieldName = uploadedFilesFieldName;

//         next();
//     });
// };

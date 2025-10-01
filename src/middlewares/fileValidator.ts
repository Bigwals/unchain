import { Request } from 'express';
import { FileFilterCallback } from 'multer';

export const fileTypeFilter = (
    req: Request,
    file: Express.Multer.File,
    cb: FileFilterCallback
) => {
    const allowedMimeTypes = [
        'image/jpeg',
        'image/png',
        'image/jpg',
        'image/gif',
        'application/pdf',
        'video/mp4',
        'video/mpeg',
        'video/quicktime', // for .mov
        'video/x-msvideo', // for .avi
        'video/webm',
        'video/mkv',
    ];

    if (allowedMimeTypes.includes(file.mimetype)) {
        cb(null, true); // Accept the file
    } else {
        cb(new Error('Invalid file type. Only images, PDFs, and videos are allowed.'));
    }
};

// import { Request } from 'express';
// import { FileFilterCallback } from 'multer';

// export const fileTypeFilter = (
//   req: Request,
//   file: Express.Multer.File,
//   cb: FileFilterCallback
// ) => {
//   const allowedMimeTypes = [
//     'image/jpeg',
//     'image/png',
//     'image/jpg',
//     'image/gif',
//     'application/pdf',
//     'video/mp4',
//     'video/mpeg',
//     'video/quicktime', // .mov
//     'video/x-msvideo', // .avi
//     'video/webm',
//     'video/mkv',
//   ];

//   if (!allowedMimeTypes.includes(file.mimetype)) {
//     return cb(new Error('Invalid file type. Only images, PDFs, and videos are allowed.'));
//   }

//   cb(null, true);
// };
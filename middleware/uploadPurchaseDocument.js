const multer = require("multer");

// =====================================================
// STORAGE - MEMORY STORAGE (Vercel Serverless Compatible)
// =====================================================
// Memory storage keeps file buffer in memory so Vercel's
// read-only filesystem is never touched.
const storage = multer.memoryStorage();

// =====================================================
// FILE FILTER
// =====================================================

const fileFilter = (req, file, cb) => {
    const allowedMimeTypes = [
        "application/pdf",
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    ];

    if (allowedMimeTypes.includes((file.mimetype || "").toLowerCase())) {
        cb(null, true);
    } else {
        cb(new Error("Only PDF, image, Word and Excel files are allowed"));
    }
};

// =====================================================
// MULTER
// =====================================================

const uploadPurchaseDocument = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024
    }
});

// =====================================================
// EXPORT
// =====================================================

module.exports = {
    uploadPurchaseDocument
};

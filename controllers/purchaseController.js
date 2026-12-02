const fs = require("fs");
const path = require("path");

const purchaseModel =
    require("../models/purchaseModel");


// =====================================================
// GET ALL PURCHASES
// =====================================================

const getPurchases = async (req, res) => {

    try {

        const purchases =
            await purchaseModel.getAllPurchases();

        res.json({
            success: true,
            count: purchases.length,
            data: purchases
        });

    } catch (error) {

        console.error(
            "Get Purchases Error:",
            error
        );

        res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });

    }

};


// =====================================================
// GET PURCHASE BY ID
// =====================================================

const getPurchaseById = async (req, res) => {

    try {

        const purchases =
            await purchaseModel.getPurchaseById(
                req.params.id
            );

        if (
            !purchases ||
            purchases.length === 0
        ) {

            return res.status(404).json({
                success: false,
                message: "Purchase not found"
            });

        }

        res.json({
            success: true,
            data: purchases[0]
        });

    } catch (error) {

        console.error(
            "Get Purchase Error:",
            error
        );

        res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });

    }

};


// =====================================================
// ADD PURCHASE
// =====================================================

const addPurchase = async (req, res) => {

    try {

        const result =
            await purchaseModel.addPurchase(
                req.body
            );

        res.status(201).json({

            success: true,

            message:
                "Purchase added successfully",

            purchase_id:
                result.insertId

        });

    } catch (error) {

        console.error(
            "Add Purchase Error:",
            error
        );

        // Duplicate PO number
        if (
            error.code === "ER_DUP_ENTRY"
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "PO Number already exists"

            });

        }

        res.status(500).json({

            success: false,

            message:
                "Internal Server Error"

        });

    }

};


// =====================================================
// UPDATE PURCHASE
// =====================================================

const updatePurchase = async (
    req,
    res
) => {

    try {

        const result =
            await purchaseModel.updatePurchase(
                req.params.id,
                req.body
            );


        if (
            result.affectedRows === 0
        ) {

            return res.status(404).json({

                success: false,

                message:
                    "Purchase not found"

            });

        }


        res.json({

            success: true,

            message:
                "Purchase updated successfully"

        });

    } catch (error) {

        console.error(
            "Update Purchase Error:",
            error
        );


        // Duplicate PO number
        if (
            error.code === "ER_DUP_ENTRY"
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "PO Number already exists"

            });

        }


        res.status(500).json({

            success: false,

            message:
                "Internal Server Error"

        });

    }

};


// =====================================================
// DELETE PURCHASE
// =====================================================

const deletePurchase = async (
    req,
    res
) => {

    try {

        const purchaseId =
            req.params.id;


        // -------------------------------------------------
        // GET PURCHASE FIRST
        // -------------------------------------------------

        const purchases =
            await purchaseModel.getPurchaseById(
                purchaseId
            );


        if (
            !purchases ||
            purchases.length === 0
        ) {

            return res.status(404).json({

                success: false,

                message:
                    "Purchase not found"

            });

        }


        const purchase =
            purchases[0];


        // -------------------------------------------------
        // DELETE DATABASE RECORD
        // -------------------------------------------------

        const result =
            await purchaseModel.deletePurchase(
                purchaseId
            );


        if (
            result.affectedRows === 0
        ) {

            return res.status(404).json({

                success: false,

                message:
                    "Purchase not found"

            });

        }


        // -------------------------------------------------
        // DELETE PO FILE
        // -------------------------------------------------

        if (
            purchase.po_document
        ) {

            deletePhysicalFile(
                purchase.po_document
            );

        }


        // -------------------------------------------------
        // DELETE INVOICE FILE
        // -------------------------------------------------

        if (
            purchase.invoice_document
        ) {

            deletePhysicalFile(
                purchase.invoice_document
            );

        }


        res.json({

            success: true,

            message:
                "Purchase deleted successfully"

        });

    } catch (error) {

        console.error(
            "Delete Purchase Error:",
            error
        );


        // Foreign key reference
        if (
            error.code ===
            "ER_ROW_IS_REFERENCED_2"
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Purchase cannot be deleted because it is referenced by another record"

            });

        }


        if (
            error.code ===
            "ER_ROW_IS_REFERENCED"
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Purchase cannot be deleted because it is referenced by another record"

            });

        }


        res.status(500).json({

            success: false,

            message:
                "Internal Server Error"

        });

    }

};


// =====================================================
// PURCHASE SUMMARY
// =====================================================

const getPurchaseSummary = async (
    req,
    res
) => {

    try {

        const summary =
            await purchaseModel.getPurchaseSummary();


        res.json({

            success: true,

            data: summary

        });

    } catch (error) {

        console.error(
            "Purchase Summary Error:",
            error
        );


        res.status(500).json({

            success: false,

            message:
                "Internal Server Error"

        });

    }

};


// =====================================================
// UPLOAD / REPLACE PURCHASE DOCUMENT
// =====================================================

const uploadPurchaseDocument = async (
    req,
    res
) => {

    try {

        const purchaseId =
            req.params.id;

        const documentType =
            req.params.type;


        // -------------------------------------------------
        // VALIDATE DOCUMENT TYPE
        // -------------------------------------------------

        if (
            documentType !== "po" &&
            documentType !== "invoice"
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Invalid document type. Use po or invoice"

            });

        }


        // -------------------------------------------------
        // CHECK UPLOADED FILE
        // -------------------------------------------------

        if (!req.file) {

            return res.status(400).json({

                success: false,

                message:
                    "Please upload a document"

            });

        }


        // -------------------------------------------------
        // CHECK PURCHASE EXISTS
        // -------------------------------------------------

        const purchases =
            await purchaseModel.getPurchaseById(
                purchaseId
            );


        if (
            !purchases ||
            purchases.length === 0
        ) {

            return res.status(404).json({

                success: false,

                message:
                    "Purchase not found"

            });

        }


        const purchase =
            purchases[0];


        // -------------------------------------------------
        // GET OLD DOCUMENT
        // -------------------------------------------------

        const oldDocuments =
            await purchaseModel.getPurchaseDocument(
                purchaseId,
                documentType
            );


        const oldDocument =
            oldDocuments &&
            oldDocuments.length > 0
                ? oldDocuments[0].document
                : null;


        // -------------------------------------------------
        // GENERATE FILENAME & METADATA
        // -------------------------------------------------

        const extension =
            path.extname(
                req.file.originalname
            ).toLowerCase();

        const storedFileName =
            `${documentType}_${purchaseId}_${Date.now()}${extension}`;

        const documentPath =
            `/uploads/purchases/${storedFileName}`;


        // -------------------------------------------------
        // SAVE BINARY FILE TO MYSQL (VERCEL COMPATIBLE)
        // -------------------------------------------------

        await purchaseModel.savePurchaseDocumentFile({
            purchase_id: purchase.purchase_id,
            vendor_id: purchase.vendor_id,
            document_type: documentType,
            document_name: req.file.originalname,
            stored_file_name: storedFileName,
            original_file_name: req.file.originalname,
            file_path: documentPath,
            mime_type: req.file.mimetype,
            file_size: req.file.size,
            file_data: req.file.buffer
        });


        // -------------------------------------------------
        // UPDATE PURCHASE RECORD DOCUMENT PATH
        // -------------------------------------------------

        const result =
            await purchaseModel.updatePurchaseDocument(
                purchaseId,
                documentType,
                documentPath
            );


        if (
            result.affectedRows === 0
        ) {

            return res.status(404).json({

                success: false,

                message:
                    "Purchase not found"

            });

        }


        // -------------------------------------------------
        // DELETE OLD PHYSICAL FILE IF PRESENT LOCALLY
        // -------------------------------------------------

        if (
            oldDocument &&
            oldDocument !== documentPath
        ) {

            deletePhysicalFile(
                oldDocument
            );

        }


        // -------------------------------------------------
        // SUCCESS
        // -------------------------------------------------

        res.json({

            success: true,

            message:
                documentType === "po"
                    ? "PO document uploaded successfully"
                    : "Invoice document uploaded successfully",

            document:
                documentPath

        });

    } catch (error) {

        console.error(
            "Upload Purchase Document Error:",
            error
        );


        res.status(500).json({

            success: false,

            message:
                error.message || "Failed to upload purchase document"

        });

    }

};


// =====================================================
// GET PURCHASE DOCUMENT
// =====================================================

const getPurchaseDocument = async (
    req,
    res
) => {

    try {

        const purchaseId =
            req.params.id;

        const documentType =
            req.params.type;


        // -------------------------------------------------
        // VALIDATE TYPE
        // -------------------------------------------------

        if (
            documentType !== "po" &&
            documentType !== "invoice"
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Invalid document type. Use po or invoice"

            });

        }


        // -------------------------------------------------
        // 1. TRY MYSQL BLOB FIRST (VERCEL PERSISTENT)
        // -------------------------------------------------

        const dbDocument =
            await purchaseModel.getPurchaseDocumentFile(
                purchaseId,
                documentType
            );

        if (dbDocument && dbDocument.file_data) {
            res.setHeader(
                "Content-Type",
                dbDocument.mime_type || "application/octet-stream"
            );
            res.setHeader(
                "Content-Disposition",
                `inline; filename="${dbDocument.original_file_name || dbDocument.stored_file_name}"`
            );
            return res.send(dbDocument.file_data);
        }


        // -------------------------------------------------
        // 2. FALLBACK TO DISK FILE (HISTORICAL FILES)
        // -------------------------------------------------

        const rows =
            await purchaseModel.getPurchaseDocument(
                purchaseId,
                documentType
            );


        if (
            !rows ||
            rows.length === 0
        ) {

            return res.status(404).json({

                success: false,

                message:
                    "Purchase not found"

            });

        }


        const documentPath =
            rows[0].document;


        if (!documentPath) {

            return res.status(404).json({

                success: false,

                message:
                    documentType === "po"
                        ? "PO document not found"
                        : "Invoice document not found"

            });

        }


        const candidatePaths = [
            path.isAbsolute(documentPath)
                ? documentPath
                : path.resolve(process.cwd(), documentPath),
            path.join(
                __dirname,
                "..",
                "uploads",
                "purchases",
                path.basename(documentPath.replace(/\\/g, "/"))
            )
        ];

        const existingPath = candidatePaths.find((p) => fs.existsSync(p));

        if (!existingPath) {

            return res.status(404).json({

                success: false,

                message:
                    "Document file not found on server"

            });

        }


        // -------------------------------------------------
        // SEND FILE
        // -------------------------------------------------

        res.sendFile(
            existingPath
        );

    } catch (error) {

        console.error(
            "Get Purchase Document Error:",
            error
        );


        res.status(500).json({

            success: false,

            message:
                "Failed to retrieve document"

        });

    }

};


// =====================================================
// DELETE PURCHASE DOCUMENT
// =====================================================

const deletePurchaseDocument = async (
    req,
    res
) => {

    try {

        const purchaseId =
            req.params.id;

        const documentType =
            req.params.type;


        // -------------------------------------------------
        // VALIDATE TYPE
        // -------------------------------------------------

        if (
            documentType !== "po" &&
            documentType !== "invoice"
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Invalid document type. Use po or invoice"

            });

        }


        // -------------------------------------------------
        // GET CURRENT DOCUMENT
        // -------------------------------------------------

        const rows =
            await purchaseModel.getPurchaseDocument(
                purchaseId,
                documentType
            );


        if (
            !rows ||
            rows.length === 0
        ) {

            return res.status(404).json({

                success: false,

                message:
                    "Purchase not found"

            });

        }


        const documentPath =
            rows[0].document;


        // -------------------------------------------------
        // DOCUMENT NOT FOUND
        // -------------------------------------------------

        if (!documentPath) {

            return res.status(404).json({

                success: false,

                message:
                    "Document not found"

            });

        }


        // -------------------------------------------------
        // DELETE DATABASE PATH
        // -------------------------------------------------

        const result =
            await purchaseModel.deletePurchaseDocument(
                purchaseId,
                documentType
            );


        if (
            result.affectedRows === 0
        ) {

            return res.status(404).json({

                success: false,

                message:
                    "Purchase not found"

            });

        }


        // -------------------------------------------------
        // DELETE PHYSICAL FILE
        // -------------------------------------------------

        deletePhysicalFile(
            documentPath
        );


        // -------------------------------------------------
        // SUCCESS
        // -------------------------------------------------

        res.json({

            success: true,

            message:
                documentType === "po"
                    ? "PO document deleted successfully"
                    : "Invoice document deleted successfully"

        });

    } catch (error) {

        console.error(
            "Delete Purchase Document Error:",
            error
        );


        res.status(500).json({

            success: false,

            message:
                "Failed to delete document"

        });

    }

};


// =====================================================
// DELETE PHYSICAL FILE
// =====================================================

const deletePhysicalFile = (
    filePath
) => {

    try {

        if (!filePath) {
            return;
        }


        const absolutePath =
            path.isAbsolute(filePath)
                ? filePath
                : path.resolve(
                    process.cwd(),
                    filePath
                );


        if (
            fs.existsSync(
                absolutePath
            )
        ) {

            fs.unlinkSync(
                absolutePath
            );

            console.log(
                "Deleted file:",
                absolutePath
            );

        }

    } catch (error) {

        console.error(
            "Physical File Delete Error:",
            error
        );

    }

};


// =====================================================
// EXPORTS
// =====================================================

module.exports = {

    getPurchases,

    getPurchaseById,

    addPurchase,

    updatePurchase,

    deletePurchase,

    getPurchaseSummary,

    uploadPurchaseDocument,

    getPurchaseDocument,

    deletePurchaseDocument

};
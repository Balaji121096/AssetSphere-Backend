const db = require("../config/db");


// =====================================================
// GET ALL PURCHASES
// =====================================================

const getAllPurchases = async (month = null) => {

    let query = `
        SELECT
            p.purchase_id,
            p.po_number,
            p.invoice_number,

            p.vendor_id,
            v.vendor_code,
            v.vendor_name,

            p.product_category,
            p.product_name,
            p.product_description,

            p.purchase_date,
            p.amount,
            p.payment_status,
            p.warranty_expiry,
            p.remarks,

            p.po_document,
            p.invoice_document,

            p.created_at,
            p.updated_at

        FROM purchase_orders p

        LEFT JOIN vendors v
            ON p.vendor_id = v.vendor_id
    `;

    const params = [];

    // month format: YYYY-MM
    if (month) {

        query += `
            WHERE DATE_FORMAT(
                p.purchase_date,
                '%Y-%m'
            ) = ?
        `;

        params.push(month);
    }

    query += `
        ORDER BY
            p.purchase_id DESC
    `;

    const [rows] = await db.query(
        query,
        params
    );

    return rows;
};


// =====================================================
// GET PURCHASE BY ID
// =====================================================

const getPurchaseById = async (
    purchaseId
) => {

    const [rows] = await db.query(
        `
        SELECT
            p.purchase_id,
            p.po_number,
            p.invoice_number,

            p.vendor_id,
            v.vendor_code,
            v.vendor_name,

            p.product_category,
            p.product_name,
            p.product_description,

            p.purchase_date,
            p.amount,
            p.payment_status,
            p.warranty_expiry,
            p.remarks,

            p.po_document,
            p.invoice_document,

            p.created_at,
            p.updated_at

        FROM purchase_orders p

        LEFT JOIN vendors v
            ON p.vendor_id = v.vendor_id

        WHERE p.purchase_id = ?

        LIMIT 1
        `,
        [purchaseId]
    );

    return rows;
};


// =====================================================
// ADD PURCHASE
// =====================================================

const addPurchase = async (
    purchase
) => {

    const [result] = await db.query(
        `
        INSERT INTO purchase_orders
        (
            po_number,
            invoice_number,
            vendor_id,

            product_category,
            product_name,
            product_description,

            purchase_date,
            amount,
            payment_status,
            warranty_expiry,
            remarks
        )

        VALUES
        (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [

            purchase.po_number,

            purchase.invoice_number ||
            null,

            purchase.vendor_id,

            purchase.product_category ||
            null,

            purchase.product_name ||
            null,

            purchase.product_description ||
            null,

            purchase.purchase_date,

            purchase.amount ||
            0,

            purchase.payment_status ||
            "Pending",

            purchase.warranty_expiry ||
            null,

            purchase.remarks ||
            null

        ]
    );

    return result;
};


// =====================================================
// UPDATE PURCHASE
// =====================================================

const updatePurchase = async (
    purchaseId,
    purchase
) => {

    const [result] = await db.query(
        `
        UPDATE purchase_orders

        SET

            po_number = ?,

            invoice_number = ?,

            vendor_id = ?,

            product_category = ?,

            product_name = ?,

            product_description = ?,

            purchase_date = ?,

            amount = ?,

            payment_status = ?,

            warranty_expiry = ?,

            remarks = ?

        WHERE purchase_id = ?
        `,
        [

            purchase.po_number,

            purchase.invoice_number ||
            null,

            purchase.vendor_id,

            purchase.product_category ||
            null,

            purchase.product_name ||
            null,

            purchase.product_description ||
            null,

            purchase.purchase_date,

            purchase.amount ||
            0,

            purchase.payment_status ||
            "Pending",

            purchase.warranty_expiry ||
            null,

            purchase.remarks ||
            null,

            purchaseId

        ]
    );

    return result;
};


// =====================================================
// DELETE PURCHASE
// =====================================================

const deletePurchase = async (
    purchaseId
) => {

    const [result] = await db.query(
        `
        DELETE FROM purchase_orders

        WHERE purchase_id = ?
        `,
        [purchaseId]
    );

    return result;
};


// =====================================================
// PURCHASE SUMMARY
// =====================================================

const getPurchaseSummary = async (
    month = null
) => {

    let query = `
        SELECT

            COUNT(*) AS total_purchases,

            COALESCE(
                SUM(amount),
                0
            ) AS total_purchase_amount,

            SUM(
                CASE
                    WHEN payment_status = 'Pending'
                    THEN 1
                    ELSE 0
                END
            ) AS pending_payments,

            SUM(
                CASE
                    WHEN payment_status = 'Paid'
                    THEN 1
                    ELSE 0
                END
            ) AS paid_purchases

        FROM purchase_orders
    `;

    const params = [];

    if (month) {

        query += `
            WHERE DATE_FORMAT(
                purchase_date,
                '%Y-%m'
            ) = ?
        `;

        params.push(month);
    }

    const [[summary]] =
        await db.query(
            query,
            params
        );

    return {

        total_purchases:
            Number(
                summary.total_purchases ||
                0
            ),

        total_purchase_amount:
            Number(
                summary.total_purchase_amount ||
                0
            ),

        pending_payments:
            Number(
                summary.pending_payments ||
                0
            ),

        paid_purchases:
            Number(
                summary.paid_purchases ||
                0
            )

    };
};


// =====================================================
// GET PURCHASE DOCUMENT
// =====================================================

const getPurchaseDocument = async (
    purchaseId,
    documentType
) => {

    let column;

    if (documentType === "po") {

        column = "po_document";

    } else if (
        documentType === "invoice"
    ) {

        column = "invoice_document";

    } else {

        throw new Error(
            "Invalid document type"
        );

    }

    const [rows] = await db.query(
        `
        SELECT

            purchase_id,

            ${column} AS document

        FROM purchase_orders

        WHERE purchase_id = ?

        LIMIT 1
        `,
        [purchaseId]
    );

    return rows;
};


// =====================================================
// UPDATE PURCHASE DOCUMENT
// =====================================================

const updatePurchaseDocument = async (
    purchaseId,
    documentType,
    documentPath
) => {

    let column;

    if (documentType === "po") {

        column = "po_document";

    } else if (
        documentType === "invoice"
    ) {

        column = "invoice_document";

    } else {

        throw new Error(
            "Invalid document type"
        );

    }

    const [result] = await db.query(
        `
        UPDATE purchase_orders

        SET
            ${column} = ?

        WHERE purchase_id = ?
        `,
        [
            documentPath,
            purchaseId
        ]
    );

    return result;
};


// =====================================================
// SAVE PURCHASE DOCUMENT FILE (BLOB IN MYSQL)
// =====================================================

const savePurchaseDocumentFile = async (docData) => {
    const {
        purchase_id,
        vendor_id,
        document_type,
        document_name,
        stored_file_name,
        original_file_name,
        file_path,
        mime_type,
        file_size,
        file_data
    } = docData;

    // Remove previous document of the same type for this purchase (replace behavior)
    await db.query(
        `
        DELETE FROM purchase_documents
        WHERE purchase_id = ? AND document_type = ?
        `,
        [purchase_id, document_type]
    );

    const [result] = await db.query(
        `
        INSERT INTO purchase_documents
        (
            purchase_id,
            vendor_id,
            document_type,
            document_name,
            stored_file_name,
            original_file_name,
            file_path,
            mime_type,
            file_size,
            file_data
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
            purchase_id,
            vendor_id,
            document_type,
            document_name,
            stored_file_name,
            original_file_name,
            file_path,
            mime_type,
            file_size,
            file_data
        ]
    );

    return result;
};


// =====================================================
// GET PURCHASE DOCUMENT FILE (FROM MYSQL BLOB)
// =====================================================

const getPurchaseDocumentFile = async (purchaseId, documentType) => {
    const [rows] = await db.query(
        `
        SELECT
            document_id,
            purchase_id,
            vendor_id,
            document_type,
            document_name,
            stored_file_name,
            original_file_name,
            file_path,
            mime_type,
            file_size,
            file_data
        FROM purchase_documents
        WHERE purchase_id = ? AND document_type = ?
        ORDER BY document_id DESC
        LIMIT 1
        `,
        [purchaseId, documentType]
    );

    return rows.length > 0 ? rows[0] : null;
};


// =====================================================
// DELETE PURCHASE DOCUMENT
// =====================================================

const deletePurchaseDocument = async (
    purchaseId,
    documentType
) => {

    let column;

    if (documentType === "po") {

        column = "po_document";

    } else if (
        documentType === "invoice"
    ) {

        column = "invoice_document";

    } else {

        throw new Error(
            "Invalid document type"
        );

    }

    await db.query(
        `
        DELETE FROM purchase_documents
        WHERE purchase_id = ? AND document_type = ?
        `,
        [purchaseId, documentType]
    );

    const [result] = await db.query(
        `
        UPDATE purchase_orders

        SET
            ${column} = NULL

        WHERE purchase_id = ?
        `,
        [purchaseId]
    );

    return result;
};


// =====================================================
// EXPORTS
// =====================================================

module.exports = {

    getAllPurchases,

    getPurchaseById,

    addPurchase,

    updatePurchase,

    deletePurchase,

    getPurchaseSummary,

    getPurchaseDocument,

    savePurchaseDocumentFile,

    getPurchaseDocumentFile,

    updatePurchaseDocument,

    deletePurchaseDocument

};
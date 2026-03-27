import fetch from "node-fetch";
import { createTransaction, createTransactionsBatch } from "../models/transaction.model.js";
import { triggerUserProfileUpdate } from "../services/userProfile.service.js";
import { getUserProfilesByUpiIds } from "../models/userProfile.model.js";
import csvParser from "csv-parser";
import { Readable } from "stream";

export async function createTransactionController(req, res) {
    try {
        const { upi_id, amount, tx_status, is_refund, device_id, geo_location, upi_created_date } = req.body;
        
        // 1. Save transaction to MySQL
        const transactionId = await createTransaction({
            upi_id,
            amount,
            tx_status: tx_status || 'success',
            is_refund: is_refund || 0,
            device_id,
            geo_location,
            upi_created_date
        });

        // 2. Trigger real User Profile recalculation
        // We await it here so the response confirms sync, but you could also do it in background
        await triggerUserProfileUpdate([upi_id]);

        res.status(201).json({
            success: true,
            transactionId,
            message: "Real-time transaction recorded and profile sync completed."
        });

    } catch (error) {
        console.error("❌ Transaction Recording Error:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to record transaction in MySQL",
            error: error.message
        });
    }
}

export const uploadCSVController = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: "No CSV file uploaded." });
        }

        const transactions = [];
        const upiIds = new Set();

        const csvContent = req.file.buffer.toString();
        const stream = Readable.from(csvContent);
        
        await new Promise((resolve, reject) => {
            stream.pipe(csvParser())
                .on("data", (row) => {
                    // Normalize keys (handle potential BOM or whitespace)
                    const normalizedRow = {};
                    Object.keys(row).forEach(key => {
                        normalizedRow[key.trim()] = row[key];
                    });
                    
                    transactions.push(normalizedRow);
                    if (normalizedRow.upi_id) upiIds.add(normalizedRow.upi_id);
                })
                .on("end", resolve)
                .on("error", reject);
        });

        if (transactions.length === 0) {
            return res.status(400).json({ success: false, message: "CSV file is empty or invalid." });
        }

        console.log(`📦 Processing CSV: ${transactions.length} rows, ${upiIds.size} unique users.`);

        // 1. Bulk Insert into Database
        await createTransactionsBatch(transactions);

        // 2. Trigger Profile Updates (Await)
        await triggerUserProfileUpdate(Array.from(upiIds));

        // 3. Fetch Features for ML Prediction
        const profiles = await getUserProfilesByUpiIds(Array.from(upiIds));
        
        if (profiles.length === 0) {
            return res.status(200).json({
                success: true,
                message: "Transactions recorded, but no user profiles could be generated for prediction.",
                rowCount: transactions.length,
                predictions: []
            });
        }

        // 4. Prepare Batch Request for ML
        const batchItems = profiles.map(profile => ({
            userId: profile.upi_id,
            transactionId: `BATCH-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            features: [
                profile.account_age_days,
                profile.days_active,
                profile.txn_count_day,
                profile.avg_txn_amount,
                profile.failed_txn_ratio,
                profile.refund_ratio,
                profile.device_switch_ratio,
                profile.geo_switch_ratio,
                profile.avg_txn_time_gap
            ]
        }));

        // 5. Call ML API
        const ML_BATCH_URL = (process.env.ML_BATCH_URL || "").trim() || "http://localhost:8000/predict-batch";
        
        console.log("🤖 Calling ML Batch API...");
        const mlResponse = await fetch(ML_BATCH_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ items: batchItems })
        });

        if (!mlResponse.ok) {
            const err = await mlResponse.text();
            throw new Error(`ML Service Error: ${err}`);
        }

        const mlData = await mlResponse.json();

        // 6. Return structured results
        // Sort for frontend consistency
        const sortedPredictions = mlData.predictions.sort((a,b) => b.fraud_probability - a.fraud_probability);

        res.status(200).json({
            success: true,
            message: "Batch processing complete.",
            rowCount: transactions.length,
            predictions: sortedPredictions
        });

    } catch (error) {
        console.error("❌ CSV Upload Error:", error);
        res.status(500).json({ success: false, message: "Failed to process CSV file.", error: error.message });
    }
};

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sidebar } from "@/components/Sidebar";
import { AnimatedBackground } from "@/components/AnimatedBackground";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dice5, Send, AlertTriangle, CheckCircle, RefreshCw } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { predictFraudAPI, uploadTransactionsCSV, getRandomUserAPI } from "@/services/api";
import { toast } from "sonner";
import { UploadCloud } from "lucide-react";

export default function TransactionSimulator() {
    const [formData, setFormData] = useState({
        senderId: "",
        receiverId: "",
        amount: "",
    });

    const [result, setResult] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    
    // Batch results
    const [batchResults, setBatchResults] = useState(null);

    const [csvFile, setCsvFile] = useState(null);
    const [isCsvUploading, setIsCsvUploading] = useState(false);

    const generateRandomTransaction = async () => {
        try {
            const response = await getRandomUserAPI();
            const randomReceivers = ["merchant@upi", "shop@upi", "friend@upi", "charity@upi"];
            
            setFormData({
                senderId: response.data.upi_id,
                receiverId: randomReceivers[Math.floor(Math.random() * randomReceivers.length)],
                amount: String(Math.floor(Math.random() * 50000) + 100),
            });
            toast.info("Generated transaction for real user: " + response.data.upi_id);
        } catch (error) {
            console.error("Failed to fetch random user:", error);
            // Fallback
            const randomSenders = ["user123@upi", "john.doe@upi", "alice@upi", "bob.smith@upi"];
            const randomReceivers = ["merchant@upi", "shop@upi", "friend@upi", "charity@upi"];
    
            setFormData({
                senderId: randomSenders[Math.floor(Math.random() * randomSenders.length)],
                receiverId: randomReceivers[Math.floor(Math.random() * randomReceivers.length)],
                amount: String(Math.floor(Math.random() * 50000) + 100),
            });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const response = await predictFraudAPI(formData);
            const data = response.data;

            if (data.require_csv) {
                // Existing user - show requirement for CSV
                setResult({
                    status: "history_required",
                    reason: data.message,
                    details: {
                        senderId: formData.senderId,
                        receiverId: formData.receiverId,
                        amount: `₹${parseFloat(formData.amount).toLocaleString('en-IN')}`
                    }
                });
                toast.info("Transaction History Required");
                } else {
                // New user - standard prediction
                const riskLevel = data.risk_level?.toLowerCase() || "safe";
                setResult({
                    transactionId: data.transactionId,
                    status: riskLevel, // "safe", "suspicious", or "fraud"
                    riskScore: Math.round(data.fraud_probability * 100),
                    reason: data.message || (riskLevel === "safe" ? "This transaction appears normal based on historical patterns." : "Risk patterns detected. Transaction assessment complete."),
                    details: {
                        senderId: formData.senderId,
                        receiverId: formData.receiverId,
                        amount: `₹${parseFloat(formData.amount).toLocaleString('en-IN')}`
                    }
                });
                toast.success("Analysis Complete");
            }

        } catch (error) {
            console.error("Simulation Error:", error);
            toast.error("Analysis Failed", {
                description: error.response?.data?.message || "Failed to connect to fraud detection service"
            });
        } finally {
            setIsLoading(false);
        }
    };

    const resetForm = () => {
        setFormData({
            senderId: "",
            receiverId: "",
            amount: "",
        });
        setResult(null);
        setBatchResults(null);
    };

    const handleCsvUpload = async (e) => {
        e.preventDefault();
        if (!csvFile) {
            toast.error("Please select a CSV file to upload");
            return;
        }

        setIsCsvUploading(true);
        const formDataUpload = new FormData();
        formDataUpload.append("file", csvFile);

        try {
            const response = await uploadTransactionsCSV(formDataUpload);
            if (response.data.success) {
                toast.success(`Successfully uploaded and parsed ${response.data.rowCount} transactions.`);
                setCsvFile(null);
                setBatchResults(response.data.predictions || null);
                
                // Clear single transaction result if showing warning
                if (result?.status === "history_required") {
                    setResult(null);
                }

                // Reset the file input if possible
                const fileInput = document.getElementById("csvUpload");
                if (fileInput) fileInput.value = "";
            }
        } catch (error) {
            console.error("CSV Upload Error:", error);
            toast.error("Upload Failed", {
                description: error.response?.data?.message || "Failed to upload CSV file"
            });
        } finally {
            setIsCsvUploading(false);
        }
    };

    return (
        <div className="flex min-h-screen">
            <AnimatedBackground />
            <Sidebar />

            <main className="flex-1 p-8 overflow-auto">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                >
                    <div className="mb-8">
                        <h1 className="text-4xl font-bold mb-2 gradient-text">Transaction Simulator</h1>
                        <p className="text-muted-foreground">Test UPI transactions for fraud detection</p>
                    </div>

                    <div className="grid lg:grid-cols-2 gap-8">
                        {/* Transaction Form */}
                        <Card className="glass-card border-border/50">
                            <CardHeader>
                                <CardTitle className="text-2xl">1️⃣ Single Transaction Simulation (New User)</CardTitle>
                                <p className="text-sm text-muted-foreground mt-2">
                                    This option is used when a new user performs a transaction and there is no prior transaction history available.
                                </p>
                            </CardHeader>
                            <CardContent>
                                <form onSubmit={handleSubmit} className="space-y-6">
                                    <div className="grid grid-cols-1 gap-4">
                                        <motion.div
                                            initial={{ opacity: 0, x: -20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: 0.1 }}
                                        >
                                            <Label htmlFor="senderId">Sender ID</Label>
                                            <Input
                                                id="senderId"
                                                placeholder="user@upi"
                                                value={formData.senderId}
                                                onChange={(e) => setFormData({ ...formData, senderId: e.target.value })}
                                                required
                                                className="glass-card border-border/50 mt-1"
                                            />
                                        </motion.div>

                                        <motion.div
                                            initial={{ opacity: 0, x: -20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: 0.2 }}
                                        >
                                            <Label htmlFor="receiverId">Receiver ID</Label>
                                            <Input
                                                id="receiverId"
                                                placeholder="merchant@upi"
                                                value={formData.receiverId}
                                                onChange={(e) => setFormData({ ...formData, receiverId: e.target.value })}
                                                required
                                                className="glass-card border-border/50 mt-1"
                                            />
                                        </motion.div>

                                        <motion.div
                                            initial={{ opacity: 0, x: -20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: 0.3 }}
                                        >
                                            <Label htmlFor="amount">Amount</Label>
                                            <Input
                                                id="amount"
                                                type="text"
                                                inputMode="numeric"
                                                placeholder="1000"
                                                value={formData.amount}
                                                onChange={(e) => {
                                                    const value = e.target.value;
                                                    if (value === '' || /^\d*$/.test(value)) {
                                                        setFormData({ ...formData, amount: value });
                                                    }
                                                }}
                                                required
                                                className="glass-card border-border/50 mt-1"
                                            />
                                        </motion.div>
                                    </div>

                                    <motion.div
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: 0.9 }}
                                        className="flex gap-4 pt-4"
                                    >
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={generateRandomTransaction}
                                            className="flex-1 border-primary/50 hover:bg-primary/10"
                                        >
                                            <Dice5 className="mr-2 h-4 w-4" />
                                            Generate Random
                                        </Button>
                                        <Button
                                            type="submit"
                                            disabled={isLoading}
                                            className="flex-1 glow-cyan"
                                        >
                                            {isLoading ? (
                                                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                                            ) : (
                                                <Send className="mr-2 h-4 w-4" />
                                            )}
                                            Submit Transaction
                                        </Button>
                                    </motion.div>
                                </form>
                            </CardContent>
                        </Card>

                        {/* CSV Upload Form */}
                        <Card className="glass-card border-border/50">
                            <CardHeader>
                                <CardTitle className="text-2xl">2️⃣ Batch CSV Upload Simulation (Existing User)</CardTitle>
                                <p className="text-sm text-muted-foreground mt-2">
                                    This feature is used when we already have multiple transactions for a user.<br />
                                    Instead of entering them manually, they are uploaded using a CSV file.<br />
                                    This helps the ML model analyze transaction patterns and user behavior.
                                </p>
                            </CardHeader>
                            <CardContent>
                                <form onSubmit={handleCsvUpload} className="space-y-6">
                                    <div className="grid grid-cols-1 gap-4">
                                        <motion.div
                                            initial={{ opacity: 0, x: -20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: 0.1 }}
                                        >
                                            <Label htmlFor="csvUpload">Upload CSV File</Label>
                                            <Input
                                                id="csvUpload"
                                                type="file"
                                                accept=".csv"
                                                onChange={(e) => setCsvFile(e.target.files[0])}
                                                required
                                                className="glass-card border-border/50 mt-1 cursor-pointer"
                                            />
                                            <p className="text-sm text-muted-foreground mt-2">
                                                Accepted columns: upi_id, tx_timestamp, amount, tx_status, is_refund, device_id, geo_location, upi_created_date, is_fraud_txn
                                            </p>
                                        </motion.div>
                                    </div>
                                    <motion.div
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: 0.2 }}
                                        className="flex gap-4 pt-4"
                                    >
                                        <Button
                                            type="submit"
                                            disabled={isCsvUploading}
                                            className="w-full glow-purple"
                                        >
                                            {isCsvUploading ? (
                                                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                                            ) : (
                                                <UploadCloud className="mr-2 h-4 w-4" />
                                            )}
                                            Upload Transactions
                                        </Button>
                                    </motion.div>
                                </form>
                            </CardContent>
                        </Card>

                        {/* Result Display */}
                        <AnimatePresence mode="wait">
                            {result && (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.9 }}
                                    transition={{ duration: 0.5 }}
                                >
                                    <Card className={`glass-card border-2 ${
                                        result.status === "fraud" ? "border-red-600 shadow-[0_0_15px_rgba(220,38,38,0.5)]" 
                                        : result.status === "suspicious" ? "border-orange-500 shadow-[0_0_15px_rgba(249,115,22,0.5)]" 
                                        : result.status === "safe" ? "border-success/50" 
                                        : result.status === "history_required" ? "border-purple-500/50"
                                        : "border-border/50"
                                    }`}>
                                        <CardHeader>
                                            <CardTitle className="flex items-center justify-between text-2xl">
                                                <span>Analysis Result</span>
                                                {result.status === "suspicious" ? (
                                                    <AlertTriangle className="h-8 w-8 text-destructive" />
                                                ) : result.status === "safe" ? (
                                                    <CheckCircle className="h-8 w-8 text-success" />
                                                ) : result.status === "history_required" ? (
                                                    <UploadCloud className="h-8 w-8 text-purple-500" />
                                                ) : (
                                                    <RefreshCw className="h-8 w-8 text-muted-foreground" />
                                                )}
                                            </CardTitle>
                                        </CardHeader>
                                        <CardContent className="space-y-6">
                                            {result.transactionId && (
                                                <div className="p-4 rounded-lg glass-card">
                                                    <div className="text-sm text-muted-foreground mb-1">Transaction ID</div>
                                                    <div className="text-xl font-mono font-bold">{result.transactionId}</div>
                                                </div>
                                            )}

                                            <div className="p-4 rounded-lg glass-card">
                                                <div className="text-sm text-muted-foreground mb-1">Status</div>
                                                <div className={`text-2xl font-bold ${
                                                    result.status === "fraud" ? "text-red-500 animate-pulse" 
                                                    : result.status === "suspicious" ? "text-orange-500" 
                                                    : result.status === "safe" ? "text-success" 
                                                    : result.status === "history_required" ? "text-purple-500"
                                                    : "text-muted-foreground"
                                                }`}>
                                                    {result.status.toUpperCase()}
                                                </div>
                                            </div>

                                            {result.riskScore !== undefined && (
                                                <div className="p-4 rounded-lg glass-card">
                                                    <div className="text-sm text-muted-foreground mb-3">Risk Score</div>
                                                    <div className="flex items-center gap-4">
                                                        <Progress
                                                            value={result.riskScore}
                                                            className={`flex-1 ${result.status === "suspicious" ? "[&>div]:bg-destructive" : result.status === "safe" ? "[&>div]:bg-success" : "[&>div]:bg-muted"}`}
                                                        />
                                                        <span className="text-3xl font-bold">{result.riskScore}%</span>
                                                    </div>
                                                </div>
                                            )}

                                            <div className="p-4 rounded-lg glass-card">
                                                <div className="text-sm text-muted-foreground mb-1">Analysis / Next Steps</div>
                                                <p className="text-foreground leading-relaxed">{result.reason}</p>
                                            </div>

                                            <Button
                                                onClick={resetForm}
                                                className="w-full"
                                                variant="outline"
                                            >
                                                Clear Transaction
                                            </Button>
                                        </CardContent>
                                    </Card>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Batch Results Table */}
                    <AnimatePresence>
                        {batchResults && batchResults.length > 0 && (
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 20 }}
                                transition={{ duration: 0.5 }}
                                className="mt-8"
                            >
                                <Card className="glass-card border-border/50">
                                    <CardHeader>
                                        <CardTitle className="text-2xl flex items-center justify-between">
                                            <span>Batch Analysis Results</span>
                                            <span className="text-sm font-normal text-muted-foreground">
                                                {batchResults.length} records processed
                                            </span>
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="rounded-md border border-border/50 overflow-hidden">
                                            <div className="max-h-[400px] overflow-auto">
                                                <table className="w-full text-sm text-left">
                                                    <thead className="text-xs uppercase bg-black/20 sticky top-0 backdrop-blur-md">
                                                        <tr>
                                                            <th className="px-6 py-3">Row</th>
                                                            <th className="px-6 py-3">Status</th>
                                                            <th className="px-6 py-3">Risk Score</th>
                                                            <th className="px-6 py-3">Original Values</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {batchResults.map((row, idx) => {
                                                            const riskScore = Math.round(row.fraud_probability * 100);
                                                            const riskLevel = row.risk_level || (riskScore >= 70 ? 'FRAUD' : riskScore >= 40 ? 'SUSPICIOUS' : 'SAFE');
                                                            
                                                            return (
                                                                <tr key={idx} className="border-b border-border/20 hover:bg-white/5 transition-colors">
                                                                    <td className="px-6 py-4 font-medium">#{idx + 1}</td>
                                                                    <td className="px-6 py-4">
                                                                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                                                            riskLevel === 'FRAUD' ? 'bg-destructive/40 text-red-400 border border-destructive' : 
                                                                            riskLevel === 'SUSPICIOUS' ? 'bg-orange-500/20 text-orange-400 border border-orange-500/50' : 
                                                                            'bg-success/20 text-success'
                                                                        }`}>
                                                                            {riskLevel}
                                                                        </span>
                                                                    </td>
                                                                    <td className="px-6 py-4">
                                                                        <div className="flex items-center gap-2">
                                                                            <Progress 
                                                                                value={riskScore} 
                                                                                className={`w-24 h-2 ${riskLevel === 'FRAUD' || riskLevel === 'SUSPICIOUS' ? '[&>div]:bg-destructive' : '[&>div]:bg-success'}`}
                                                                            />
                                                                            <span className={riskLevel !== 'SAFE' ? 'text-destructive font-bold' : ''}>
                                                                                {riskScore}%
                                                                            </span>
                                                                        </div>
                                                                    </td>
                                                                    <td className="px-6 py-4 font-mono text-xs max-w-[200px] truncate text-muted-foreground" title={row.upi_id}>
                                                                        User: {row.upi_id}
                                                                    </td>
                                                                </tr>
                                                            );
                                                        })}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                        <div className="mt-4 flex justify-end">
                                            <Button variant="outline" onClick={() => setBatchResults(null)}>
                                                Clear Results
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </motion.div>
            </main>
        </div>
    );
}

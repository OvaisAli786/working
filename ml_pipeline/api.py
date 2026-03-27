from fastapi import FastAPI, UploadFile, File, HTTPException
from pydantic import BaseModel
import pandas as pd
import io
import os
from ml_pipeline.predict import predict as predict_logic
from ml_pipeline.db import get_connection

app = FastAPI(title="UPI Fraud Detection ML Service")

from typing import List, Optional
from pydantic import BaseModel, Field

class PredictionRequest(BaseModel):
    userId: str
    transactionId: str
    features: Optional[List[float]] = Field(default=None)

class BatchPredictionRequest(BaseModel):
    items: list[PredictionRequest]

@app.get("/")
async def health_check():
    return {"status": "ok", "service": "ML Service"}

@app.post("/predict-batch")
async def predict_batch(request: BatchPredictionRequest):
    results = []
    try:
        for item in request.items:
            res = predict_logic(item.userId)
            results.append({
                "upi_id": item.userId,
                "fraud_probability": res["fraud_score"],
                "risk_level": res["risk_level"],
                "transactionId": item.transactionId
            })
        
        return {"success": True, "predictions": results}
    except Exception as e:
        print(f"Batch API Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/predict")
async def predict(request: PredictionRequest):
    try:
        # Always use engineered features from user_profiles table via DB fetch
        result = predict_logic(request.userId)
        
        return {
            "fraud_probability": result["fraud_score"],
            "risk_level": result["risk_level"],
            "transactionId": request.transactionId
        }
    except Exception as e:
        print(f"API Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/upload-csv")
async def upload_csv(file: UploadFile = File(...)):
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are allowed")
    
    try:
        contents = await file.read()
        df = pd.read_csv(io.BytesIO(contents))
        
        # Backend expects a list of predictions
        predictions = []
        
        # We need a predictable column for UPI ID
        # Looking at load_csv_to_transactions_test.py, it uses whatever is in the CSV
        # But for prediction, we need the upi_id.
        
        upi_col = None
        for col in df.columns:
            if 'upi' in col.lower() or 'user' in col.lower() or 'id' in col.lower():
                upi_col = col
                break
        
        if not upi_col:
            raise HTTPException(status_code=400, detail="Could not find a UPI ID or User column in CSV")

        for _, row in df.iterrows():
            upi_id = str(row[upi_col])
            res = predict_logic(upi_id)
            predictions.append({
                "upi_id": upi_id,
                "fraud_probability": res["fraud_score"],
                "risk_level": res["risk_level"]
            })
            
        return {
            "success": True,
            "message": f"Processed {len(predictions)} rows",
            "predictions": predictions
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

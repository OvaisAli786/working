# 🚀 UPI Fraud Detection System

A complete **end-to-end fraud detection system** using:

* 🗄️ MySQL (Database)
* 🧠 Python (ML Model)
* ⚙️ Node.js (Backend API)
* 🎨 React + Vite (Frontend)

---

# 📌 1. PROJECT ARCHITECTURE

```
Frontend (React UI)
        ↓
Backend (Node.js API)
        ↓
ML Model API (Python - FastAPI/Flask)
        ↓
MySQL Database
```

---

# 📂 2. FOLDER STRUCTURE

```
UPI_FRAUD_DETECTION/
│
├── Database/
│   ├── generate_dataset.py
│   ├── update_user_profile.py
│   ├── label_user_profile.py
│
├── ml_pipeline/
│   ├── train_model_main.py
│   ├── fraud_model_lgbm.joblib
│   ├── app.py (ML API)
│
├── backend/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── config/db.js
│   ├── app.js
│   ├── server.js
│
├── FRONTEND/
│   ├── src/
│   ├── package.json
│
└── README.md
```

---

# 🧠 3. DATABASE (MySQL)

## 🔹 Tables

### 1. `transactions`

Stores raw transaction data

| Column       | Purpose            |
| ------------ | ------------------ |
| upi_id       | User identifier    |
| amount       | Transaction amount |
| tx_status    | success/failed     |
| device_id    | Device used        |
| geo_location | Location           |
| is_fraud_txn | Fraud label        |

---

### 2. `user_profiles`

Stores ML features

| Feature             | Meaning              |
| ------------------- | -------------------- |
| txn_count_day       | Transactions per day |
| avg_txn_amount      | Average amount       |
| failed_txn_ratio    | Failure %            |
| refund_ratio        | Refund %             |
| device_switch_ratio | Device change        |
| geo_switch_ratio    | Location change      |
| avg_txn_time_gap    | Time gap             |

---

### 3. `users`

Application login users

---

### 4. `fraud_alerts`

Stores fraud predictions

---

# ⚙️ 4. DATABASE SCRIPTS

## 🔹 `generate_dataset.py`

👉 Creates fake transaction data

## 🔹 `update_user_profile.py`

👉 Converts transactions → ML features

## 🔹 `label_user_profile.py`

👉 Adds fraud labels using rules

---

# 🤖 5. ML MODEL

## 🔹 File: `train_model_main.py`

👉 Trains model using:

* txn_count_day
* avg_txn_amount
* failed_txn_ratio
* refund_ratio
* device_switch_ratio
* geo_switch_ratio
* avg_txn_time_gap

## 🔹 Output:

```
fraud_model_lgbm.joblib
```

---

## 🔹 ML API (`app.py`)

Runs a server:

```
POST /predict
```

### Input:

```json
{
  "txn_count_day": 5,
  "avg_txn_amount": 2000,
  "failed_txn_ratio": 0.1,
  "refund_ratio": 0.05,
  "device_switch_ratio": 0.1,
  "geo_switch_ratio": 0.1,
  "avg_txn_time_gap": 60
}
```

### Output:

```json
{
  "fraud_probability": 0.23
}
```

---

# ⚙️ 6. BACKEND (Node.js)

## 🔹 Key Files

### `server.js`

Starts backend server

---

### `app.js`

Registers routes:

```
/api/auth
/api/transactions
/api/fraud
```

---

### Controllers

#### `auth.controller.js`

👉 Register & login users

#### `transaction.controller.js`

👉 Saves transaction to DB
👉 Triggers feature update

#### `fraud.controller.js`

👉 Calls ML model
👉 Returns fraud result

---

### Services

#### `fraudPrediction.service.js`

👉 Calls Python ML API
👉 Applies risk rules
👉 Logs fraud events

---

#### `userProfile.service.js`

👉 Runs Python script:

```
update_user_profile.py
```

---

### Utils

#### `riskRules.js`

👉 Converts probability → SAFE / WARNING / BLOCK

#### `logger.js`

👉 Saves fraud logs

---

# 🎨 7. FRONTEND

Built using:

* React
* Vite
* ShadCN UI

## Features:

* Send transaction
* Show fraud result
* Charts (analytics)

---

# 🔗 8. HOW EVERYTHING CONNECTS

## 🔄 Flow:

```
User → Frontend
        ↓
POST /api/fraud/check
        ↓
Backend
        ↓
fraudPrediction.service
        ↓
Python ML API (/predict)
        ↓
Return probability
        ↓
Apply rules
        ↓
Send response to frontend
```

---

# 🧪 9. HOW TO RUN PROJECT

## ✅ Step 1: Start MySQL

Make sure DB exists:

```
upi_fraud_db
```

---

## ✅ Step 2: Generate Data

```bash
cd Database
python generate_dataset.py
```

---

## ✅ Step 3: Create Features

```bash
python update_user_profile.py
```

---

## ✅ Step 4: Label Data

```bash
python label_user_profile.py
```

---

## ✅ Step 5: Train Model

```bash
cd ../ml_pipeline
python -m ml_pipeline.train_model_main
```

---

## ✅ Step 6: Start ML API

```bash
uvicorn app:app --reload --port 8000
```

---

## ✅ Step 7: Start Backend

```bash
cd ../backend
npm install
node server.js
```

---

## ✅ Step 8: Start Frontend

```bash
cd ../FRONTEND
npm install
npm run dev
```

---

# 🌐 PORTS

| Service  | Port |
| -------- | ---- |
| Frontend | 5173 |
| Backend  | 5000 |
| ML API   | 8000 |
| MySQL    | 3306 |

---

# ⚠️ COMMON ERRORS

## ❌ Vite not found

```
npm install
```

---

## ❌ ML API not working

```
Check port 8000 running
```

---

## ❌ DB connection failed

Check:

```
host: localhost
user: root
password
```

---

# 🚀 FEATURES

✔ Fraud detection using ML
✔ Real-time API
✔ Feature engineering pipeline
✔ Logging system
✔ Authentication
✔ Dashboard ready

---

# 💯 FINAL RESULT

This project simulates a **real fintech fraud detection system**:

```
Transaction → ML → Risk Detection → Alert 🚨
```

---

# 🎯 FUTURE IMPROVEMENTS

* Real-time streaming (WebSockets)
* Dashboard with charts
* Deployment (AWS / Render)
* Improve recall (fraud detection)

---


# ⭐ NOTE

This is an **industry-level project** suitable for:

* Placements
* Internships
* Portfolio
* Resume

---
**🔥 You built a complete AI-powered system — great work!**

---

# 📊 10. MODEL PERFORMANCE METRICS

The current LightGBM model (`fraud_model_lgbm.joblib`) was evaluated on the test set with the following performance metrics for Fraud Detection (Class 1):

* **Accuracy**: 0.91 (91%)
* **Precision**: 0.47 (47%)
* **Recall**: 0.62 (62%)
* **F1-Score**: 0.54 (54%)

*Note: The model is threshold-optimized to `0.4` to balance false positives with high risk detection.*

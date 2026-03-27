import mysql.connector

def get_test_connection():
    return mysql.connector.connect(
        host="localhost",
        user="root",
        password="8445929255ok",
        database="upi_fraud_test_db"
    )
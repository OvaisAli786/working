import mysql.connector

def get_connection():
    return mysql.connector.connect(
        host="localhost",
        user="root",
        password="8445929255ok",
        database="upi_fraud_db"
    )
from sqlalchemy import create_engine, text
from database import DATABASE_URL

engine = create_engine(DATABASE_URL)

def fix_database():
    print("Checking database schema updates...")
    
    # Internal Messages updates
    columns_messages = [
        ("is_important", "BOOLEAN DEFAULT FALSE"),
        ("is_spam", "BOOLEAN DEFAULT FALSE"),
        ("is_deleted", "BOOLEAN DEFAULT FALSE")
    ]
    
    for col_name, col_type in columns_messages:
        with engine.begin() as conn:
            try:
                conn.execute(text(f"ALTER TABLE internal_messages ADD COLUMN {col_name} {col_type}"))
                print(f"Added column {col_name} to internal_messages.")
            except Exception as e:
                if "already exists" in str(e).lower():
                    print(f"Column {col_name} already exists in internal_messages.")
                else:
                    print(f"Error checking/adding {col_name} to internal_messages: {e}")

    # Internal Emails updates
    columns_emails = [
        ("is_important", "BOOLEAN DEFAULT FALSE"),
        ("is_spam", "BOOLEAN DEFAULT FALSE"),
        ("is_deleted", "BOOLEAN DEFAULT FALSE")
    ]
    
    for col_name, col_type in columns_emails:
        with engine.begin() as conn:
            try:
                conn.execute(text(f"ALTER TABLE internal_emails ADD COLUMN {col_name} {col_type}"))
                print(f"Added column {col_name} to internal_emails.")
            except Exception as e:
                if "already exists" in str(e).lower():
                    print(f"Column {col_name} already exists in internal_emails.")
                else:
                    print(f"Error checking/adding {col_name} to internal_emails: {e}")

    # Analysis updates
    columns_analysis = [
        ("processing_time", "FLOAT"),
        ("faces_detected", "INTEGER"),
        ("model_version", "VARCHAR(50)"),
        ("is_deleted", "BOOLEAN DEFAULT FALSE"),
        ("deleted_at", "TIMESTAMP"),
        ("is_favorite", "BOOLEAN DEFAULT FALSE")
    ]
    
    for col_name, col_type in columns_analysis:
        with engine.begin() as conn:
            try:
                conn.execute(text(f"ALTER TABLE analysis ADD COLUMN {col_name} {col_type}"))
                print(f"Added column {col_name} to analysis.")
            except Exception as e:
                if "already exists" in str(e).lower():
                    print(f"Column {col_name} already exists in analysis.")
                else:
                    print(f"Error checking/adding {col_name} to analysis: {e}")

    # Users updates
    columns_users = [
        ("role", "VARCHAR(50) DEFAULT 'user'"),
        ("created_at", "TIMESTAMP DEFAULT CURRENT_TIMESTAMP")
    ]
    
    for col_name, col_type in columns_users:
        with engine.begin() as conn:
            try:
                conn.execute(text(f"ALTER TABLE users ADD COLUMN {col_name} {col_type}"))
                print(f"Added column {col_name} to users.")
            except Exception as e:
                if "already exists" in str(e).lower():
                    print(f"Column {col_name} already exists in users.")
                else:
                    print(f"Error checking/adding {col_name} to users: {e}")

if __name__ == "__main__":
    fix_database()

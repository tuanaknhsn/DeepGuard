from database import engine
from sqlalchemy import text

def fix_database():
    with engine.connect() as conn:
        print("Veritabanı kontrol ediliyor...")
        
        # users tablosuna role sütunu ekle
        try:
            conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(50) DEFAULT 'user'"))
            print("'users' tablosuna 'role' sütunu eklendi (veya zaten vardı).")
        except Exception as e:
            print(f"Hata (users.role): {e}")

        # analysis tablosuna yeni sütunları ekle
        try:
            conn.execute(text("ALTER TABLE analysis ADD COLUMN IF NOT EXISTS processing_time FLOAT"))
            conn.execute(text("ALTER TABLE analysis ADD COLUMN IF NOT EXISTS faces_detected INTEGER"))
            conn.execute(text("ALTER TABLE analysis ADD COLUMN IF NOT EXISTS model_version VARCHAR(50)"))
            conn.execute(text("ALTER TABLE analysis ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE"))
            conn.execute(text("ALTER TABLE analysis ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP"))
            print("'analysis' tablosuna eksik sütunlar eklendi (veya zaten vardı).")
        except Exception as e:
            print(f"Hata (analysis columns): {e}")
        
        conn.commit()
        print("İşlem tamamlandı.")

if __name__ == "__main__":
    fix_database()

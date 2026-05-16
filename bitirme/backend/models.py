from sqlalchemy import Column, Integer, String, Float, ForeignKey, TIMESTAMP, Text, Boolean
from database import Base
from datetime import datetime

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    first_name = Column(String(100))
    last_name = Column(String(100))
    email = Column(String(255), unique=True, nullable=False)
    password_hash = Column(Text, nullable=False)
    role = Column(String(50), default="user") # Yeni admin/user ayrımı için
    created_at = Column(TIMESTAMP, default=datetime.utcnow)


class Analysis(Base):
    __tablename__ = "analysis"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    file_path = Column(Text)
    result = Column(String(20))
    confidence_score = Column(Float)
    heatmap_path = Column(Text)
    created_at = Column(TIMESTAMP, default=datetime.utcnow)
    
    # --- YENİ EKLENEN SÜTUNLAR ---
    processing_time = Column(Float)            # İşlem süresi (sn)
    faces_detected = Column(Integer)           # Tespit edilen yüz sayısı
    model_version = Column(String(50))         # Kullanılan modelin versiyonu
    is_deleted = Column(Boolean, default=False) # Silindi mi?
    deleted_at = Column(TIMESTAMP, nullable=True) # Ne zaman silindi?
    is_favorite = Column(Boolean, default=False) # Favorilere eklendi mi?

class InternalEmail(Base):
    __tablename__ = "internal_emails"

    id = Column(Integer, primary_key=True, index=True)
    receiver_email = Column(String(255), nullable=False)
    subject = Column(String(255))
    body = Column(Text)
    is_read = Column(Boolean, default=False)
    is_important = Column(Boolean, default=False)
    is_spam = Column(Boolean, default=False)
    is_deleted = Column(Boolean, default=False)
    created_at = Column(TIMESTAMP, default=datetime.utcnow)

class DeepmailUser(Base):
    __tablename__ = "deepmail_users"

    id = Column(Integer, primary_key=True, index=True)
    first_name = Column(String(100))
    last_name = Column(String(100))
    email = Column(String(255), unique=True, nullable=False)
    password_hash = Column(Text, nullable=False)
    role = Column(String(50), default="user")
    created_at = Column(TIMESTAMP, default=datetime.utcnow)

class InternalMessage(Base):
    __tablename__ = "internal_messages"

    id = Column(Integer, primary_key=True, index=True)
    sender_id = Column(Integer, ForeignKey("users.id"))
    receiver_email = Column(String(255), nullable=False)
    subject = Column(String(255))
    body = Column(Text)
    is_read = Column(Boolean, default=False)
    is_important = Column(Boolean, default=False)
    is_spam = Column(Boolean, default=False)
    is_deleted = Column(Boolean, default=False)
    created_at = Column(TIMESTAMP, default=datetime.utcnow)
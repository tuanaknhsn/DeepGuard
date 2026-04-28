from fastapi import APIRouter, HTTPException, Depends, Header
from pydantic import BaseModel, EmailStr
from email_validator import validate_email, EmailNotValidError
from passlib.context import CryptContext
import jwt
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from database import SessionLocal
from models import User

router = APIRouter()

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

SECRET_KEY = "supersecretkey" 
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

# --- UTILS (Yardımcı Fonksiyonlar) ---

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# JWT TOKEN ÇÖZÜCÜ (Üst sıraya aldık ki aşağıdaki fonksiyonlarda kullanılabilsin)
def get_current_user_id(authorization: str = Header(...)):
    try:
        # "Bearer <token>" formatından token'ı ayırıyoruz
        token = authorization.split(" ")[1]
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Geçersiz token")
        return int(user_id)
    except Exception as e:
        print(f"Auth Hatası: {e}")
        raise HTTPException(status_code=401, detail="Yetkilendirme hatası")

# --- SCHEMAS (Veri Modelleri) ---

class UserCreate(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr # str yerine EmailStr yaptık. Yanlış formatta istek bile atamazlar.
    password: str

class UserLogin(BaseModel):
    email: str
    password: str

class PasswordReset(BaseModel):
    email: EmailStr
    new_password: str

class PasswordChange(BaseModel):
    current_password: str
    new_password: str

# --- ROUTES (Uç Noktalar) ---

# --- SIGNUP ---
@router.post("/signup")
def signup(user: UserCreate, db: Session = Depends(get_db)):
    # 1. GERÇEK ALAN ADI VE FORMAT KONTROLÜ (DNS Kontrolü)
    try:
        # Alan adının (gmail.com, outlook.com vb.) gerçekten var olduğunu kontrol eder
        v = validate_email(user.email, check_deliverability=True)
        valid_email = v.normalized # Hatalı büyük-küçük harfleri düzeltir (A@GmaİL.com -> a@gmail.com)
    except EmailNotValidError as e:
        # Eğer e-posta formatı doğru olsa bile alan adı dünyada yoksa hata verir
        raise HTTPException(status_code=400, detail="Geçersiz e-posta uzantısı veya formatı.")

    # 2. Veritabanında daha önce kayıt edilmiş mi kontrolü
    existing_user = db.query(User).filter(User.email == valid_email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Bu e-posta zaten kayıtlı")

    hashed_password = pwd_context.hash(user.password)

    new_user = User(
        first_name=user.first_name,
        last_name=user.last_name,
        email=valid_email,
        password_hash=hashed_password
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return {"message": "Kayıt başarılı", "user_id": new_user.id}

# --- LOGIN ---
@router.post("/login")
def login(user: UserLogin, db: Session = Depends(get_db)):
    db_user = db.query(User).filter(User.email == user.email).first()

    if not db_user or not pwd_context.verify(user.password, db_user.password_hash):
        raise HTTPException(status_code=401, detail="E-posta veya şifre hatalı")

    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    token = jwt.encode(
        {"sub": str(db_user.id), "role": db_user.role, "exp": expire},
        SECRET_KEY,
        algorithm=ALGORITHM
    )

    return {
        "access_token": token,
        "token_type": "bearer",
        "user_id": db_user.id,
        "full_name": f"{db_user.first_name} {db_user.last_name}",
<<<<<<< HEAD
        "email": db_user.email 
    }

# --- ŞİFRE SIFIRLAMA (Giriş yapmadan, E-posta ile) ---
@router.post("/reset-password")
def reset_password(data: PasswordReset, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email).first()
    
    if not user:
        raise HTTPException(status_code=404, detail="Bu e-posta adresine ait kullanıcı bulunamadı.")

    user.password_hash = pwd_context.hash(data.new_password)
    db.commit()

    return {"message": "Şifreniz başarıyla güncellendi."}

# --- ŞİFRE DEĞİŞTİRME (Giriş yapmış kullanıcılar için) ---
@router.post("/change-password")
def change_password(
    data: PasswordChange, 
    db: Session = Depends(get_db), 
    user_id: int = Depends(get_current_user_id) 
):
    user = db.query(User).filter(User.id == user_id).first()
    
    if not user:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı.")

    if not pwd_context.verify(data.current_password, user.password_hash):
        raise HTTPException(status_code=400, detail="Mevcut şifreniz hatalı.")

    user.password_hash = pwd_context.hash(data.new_password)
    db.commit()

    return {"message": "Şifreniz başarıyla değiştirildi."}
=======
        "role": db_user.role
    }

# --- JWT TOKEN ÇÖZÜCÜ ---
def get_current_user_id(authorization: str = Header(...)):
    try:
        token = authorization.split(" ")[1]
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Geçersiz token")
        return int(user_id)
    except Exception as e:
        print(f"Auth Hatası: {e}")
        raise HTTPException(status_code=401, detail="Yetkilendirme hatası")

# --- ADMIN KONTROLÜ (DEPENDENCY) ---
def admin_required(authorization: str = Header(...)):
    try:
        token = authorization.split(" ")[1]
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        role = payload.get("role")

        if role != "admin":
            raise HTTPException(status_code=403, detail="Bu işlem için yetkiniz yok. Admin olmanız gerekiyor.")
        
        return payload
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(status_code=401, detail="Yetkilendirme hatası")
>>>>>>> f6f91125155331b7305a3cfabb0004abef477c3a

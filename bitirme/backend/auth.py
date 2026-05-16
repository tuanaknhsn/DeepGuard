from fastapi import APIRouter, HTTPException, Depends, Header
from pydantic import BaseModel, EmailStr
from email_validator import validate_email, EmailNotValidError
from passlib.context import CryptContext
import jwt
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
import re
import random
from typing import Optional
from database import SessionLocal
from models import User, DeepmailUser

router = APIRouter()

# --- NOT: Sistem UTF-8 desteklemektedir (Türkçe karakterler dahil: ğ, ü, ş, ı, ö, ç) ---
pwd_context = CryptContext(schemes=["pbkdf2_sha256", "bcrypt"], deprecated="auto")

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
    email: str 
    password: str
    code: Optional[str] = None # Kayıt için opsiyonel, ancak signup fonksiyonunda kontrol edilecek

class SignupCodeRequest(BaseModel):
    email: str

class UserLogin(BaseModel):
    email: str
    password: str

class PasswordReset(BaseModel):
    email: str
    code: str
    new_password: str

class PasswordChange(BaseModel):
    current_password: str
    new_password: str

# --- ROUTES (Uç Noktalar) ---

# --- KAYIT İÇİN KOD İSTE ---
@router.post("/request-signup-code")
def request_signup_code(data: SignupCodeRequest, db: Session = Depends(get_db)):
    # 1. E-posta kontrolü
    try:
        v = validate_email(data.email, check_deliverability=False, allow_smtputf8=True)
        valid_email = v.normalized
    except EmailNotValidError:
        raise HTTPException(status_code=400, detail="Geçersiz e-posta formatı")

    # 2. Veritabanı kontrolü
    existing_user = db.query(User).filter(User.email == valid_email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Bu e-posta adresi ile zaten bir hesap oluşturulmuş")

    # 3. Kod oluştur (6 haneli)
    code = str(random.randint(100000, 999999))

    # 4. "Mail" gönder (InternalEmail tablosuna kaydet)
    import models
    new_email = models.InternalEmail(
        receiver_email=valid_email,
        subject="DeepGuard Kayıt Doğrulama Kodu",
        body=f"DeepGuard sistemine kayıt olmak için doğrulama kodunuz: {code}"
    )
    db.add(new_email)
    db.commit()

    return {"message": "Doğrulama kodu gönderildi"}

# --- SIGNUP ---
@router.post("/signup")
def signup(user: UserCreate, db: Session = Depends(get_db)):
    print(f"Yeni Kayıt İsteği: {user.first_name} {user.last_name} ({user.email})")
    
    # 1. GERÇEK ALAN ADI VE FORMAT KONTROLÜ (DNS Kontrolü)
    try:
        # allow_smtputf8=True: Yerel kısımda Türkçe karakterlere (ü, ö vb.) izin verir.
        v = validate_email(user.email, check_deliverability=False, allow_smtputf8=True)
        valid_email = v.normalized
    except EmailNotValidError as e:
        # Eğer e-posta formatı doğru olsa bile alan adı dünyada yoksa hata verir
        raise HTTPException(status_code=400, detail=f"Geçersiz e-posta formatı: {str(e)}")

    # 1.5 ŞİFRE KARMAŞIKLIĞI KONTROLÜ (En az 8 karakter, 1 büyük harf (Türkçe dahil), 1 sembol)
    pass_regex = r"^(?=.*[A-ZĞÜŞİÖÇ])(?=.*[.,!@#$%^&*()_+|~=`{}[:\";'<>?]).{8,}$"
    if not re.match(pass_regex, user.password):
        raise HTTPException(
            status_code=400, 
            detail="Şifreniz en az 8 karakter, bir büyük harf ve bir sembol içermelidir!"
        )

    # 2. Veritabanında daha önce kayıt edilmiş mi kontrolü
    existing_user = db.query(User).filter(User.email == valid_email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Bu e-posta adresi ile zaten bir hesap oluşturulmuş")

    # 2.5 Kod doğrulaması (Eğer kod gönderilmişse)
    if user.code:
        import models
        last_email = db.query(models.InternalEmail).filter(
            models.InternalEmail.receiver_email == valid_email,
            models.InternalEmail.subject == "DeepGuard Kayıt Doğrulama Kodu"
        ).order_by(models.InternalEmail.created_at.desc()).first()

        if not last_email:
            raise HTTPException(status_code=400, detail="Doğrulama kodu bulunamadı. Lütfen tekrar kod isteyin.")

        match = re.search(r"doğrulama kodunuz: (\d{6})", last_email.body)
        if not match or match.group(1) != user.code:
            raise HTTPException(status_code=400, detail="Geçersiz doğrulama kodu.")

    try:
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

        # OTOMATİK GİRİŞ İÇİN TOKEN OLUŞTURMA
        expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        token = jwt.encode(
            {"sub": str(new_user.id), "role": new_user.role, "exp": expire},
            SECRET_KEY,
            algorithm=ALGORITHM
        )

        return {
            "message": "Kayıt başarılı",
            "access_token": token,
            "token_type": "bearer",
            "user_id": new_user.id,
            "full_name": f"{new_user.first_name} {new_user.last_name}",
            "email": new_user.email,
            "role": new_user.role
        }
    except Exception as e:
        db.rollback()
        print(f"Veritabanı Kayıt Hatası: {e}")
        raise HTTPException(status_code=500, detail=f"Sistem hatası: {str(e)}")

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
        "email": db_user.email,
        "role": db_user.role
    }

# --- ŞİFRE SIFIRLAMA (Dahili Mail Kodu İle) ---
@router.post("/reset-password")
def reset_password(data: PasswordReset, db: Session = Depends(get_db)):
    # 1. Kullanıcıyı bul
    user = db.query(User).filter(User.email == data.email).first()
    if not user:
        raise HTTPException(status_code=404, detail="Bu e-posta adresine ait kullanıcı bulunamadı.")

    # 2. Son gönderilen kodu kontrol et (InternalEmail tablosundan)
    import models # main.py'den farklı olarak auth.py içinde import
    last_email = db.query(models.InternalEmail).filter(
        models.InternalEmail.receiver_email == data.email,
        models.InternalEmail.subject == "DeepGuard Doğrulama Kodu"
    ).order_by(models.InternalEmail.created_at.desc()).first()

    if not last_email:
        raise HTTPException(status_code=400, detail="Doğrulama kodu bulunamadı. Lütfen tekrar kod isteyin.")

    # Kodu body içerisinden ayıkla (Örn: "...doğrulama kodunuz: 123456")
    import re
    match = re.search(r"doğrulama kodunuz: (\d{6})", last_email.body)
    if not match or match.group(1) != data.code:
        raise HTTPException(status_code=400, detail="Geçersiz doğrulama kodu.")

    # 3. Şifreyi güncelle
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

    return {"message": "Şifreniz başarıyla güncellendi."}

class VerifyCodeRequest(BaseModel):
    email: str
    code: str

@router.post("/verify-reset-code")
def verify_reset_code(data: VerifyCodeRequest, db: Session = Depends(get_db)):
    import models
    import re
    
    last_email = db.query(models.InternalEmail).filter(
        models.InternalEmail.receiver_email == data.email,
        models.InternalEmail.subject == "DeepGuard Doğrulama Kodu"
    ).order_by(models.InternalEmail.created_at.desc()).first()

    if not last_email:
        raise HTTPException(status_code=400, detail="Doğrulama kodu bulunamadı.")

    match = re.search(r"doğrulama kodunuz: (\d{6})", last_email.body)
    if not match or match.group(1) != data.code:
        raise HTTPException(status_code=400, detail="Geçersiz doğrulama kodu.")

    return {"message": "Kod doğrulandı."}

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

# --- DEEPMAIL SIGNUP ---
@router.post("/deepmail/signup")
def deepmail_signup(user: UserCreate, db: Session = Depends(get_db)):
    # Sorguyu DeepmailUser tablosunda yapıyoruz
    existing_user = db.query(DeepmailUser).filter(DeepmailUser.email == user.email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="DeepMail: Bu e-posta zaten kayıtlı")

    hashed_password = pwd_context.hash(user.password)
    new_user = DeepmailUser(
        first_name=user.first_name,
        last_name=user.last_name,
        email=user.email,
        password_hash=hashed_password
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    # Kayıt sonrası otomatik token üretimi (Otomatik giriş için)
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    token = jwt.encode(
        {"sub": str(new_user.id), "role": new_user.role, "type": "deepmail", "exp": expire},
        SECRET_KEY,
        algorithm=ALGORITHM
    )
    return {
        "access_token": token, 
        "token_type": "bearer", 
        "email": new_user.email,
        "message": "DeepMail hesabı başarıyla oluşturuldu"
    }

# --- DEEPMAIL LOGIN ---
@router.post("/deepmail/login")
def deepmail_login(user: UserLogin, db: Session = Depends(get_db)):
    # Aramayı DeepmailUser tablosunda yapıyoruz
    db_user = db.query(DeepmailUser).filter(DeepmailUser.email == user.email).first()

    if not db_user or not pwd_context.verify(user.password, db_user.password_hash):
        raise HTTPException(status_code=401, detail="E-posta veya şifre hatalı")

    # Token üretimi aynı kalabilir
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    token = jwt.encode(
        {"sub": str(db_user.id), "role": db_user.role, "type": "deepmail", "exp": expire},
        SECRET_KEY,
        algorithm=ALGORITHM
    )
    return {"access_token": token, "token_type": "bearer", "email": db_user.email}

import os
import uuid
import aiofiles
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File as FastAPIFile
from sqlalchemy.orm import Session
from datetime import datetime

from database import get_db
from models import User, File as DBFile
from auth import get_current_user

router = APIRouter(prefix="/files", tags=["Files"])

UPLOAD_DIR = "uploads"
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB

ALLOWED_TYPES = {
    "image/jpeg", "image/png", "image/gif", "image/webp", "image/svg+xml",
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "text/plain",
    "audio/mpeg", "audio/mp4", "audio/ogg", "audio/wav", "audio/webm",
    "video/mp4", "video/webm", "video/ogg",
}


@router.post("/upload")
async def upload_file(
    file: UploadFile = FastAPIFile(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=400, detail=f"File type '{file.content_type}' not allowed.")

    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File exceeds 10 MB limit.")

    ext = os.path.splitext(file.filename or "file")[1]
    unique_name = f"{uuid.uuid4().hex}{ext}"
    file_path = os.path.join(UPLOAD_DIR, unique_name)

    os.makedirs(UPLOAD_DIR, exist_ok=True)
    async with aiofiles.open(file_path, "wb") as f:
        await f.write(contents)

    file_url = f"/uploads/{unique_name}"

    record = DBFile(
        uploader_id=current_user.user_id,
        original_name=file.filename,
        file_url=file_url,
        file_type=file.content_type,
        file_size=len(contents),
        created_at=datetime.utcnow(),
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return {
        "file_id": record.file_id,
        "original_name": record.original_name,
        "file_url": file_url,
        "file_type": record.file_type,
        "file_size": record.file_size,
        "created_at": record.created_at.isoformat(),
    }


@router.get("/{file_id}")
def get_file_metadata(
    file_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    record = db.query(DBFile).filter(DBFile.file_id == file_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="File not found")
    return {
        "file_id": record.file_id,
        "original_name": record.original_name,
        "file_url": record.file_url,
        "file_type": record.file_type,
        "file_size": record.file_size,
        "uploader_id": record.uploader_id,
        "created_at": record.created_at.isoformat(),
    }
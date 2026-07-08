"""Document text extraction service"""
import os
import uuid
from pathlib import Path
from typing import Optional

import PyPDF2
from docx import Document as DocxDocument

from app.config import settings


ALLOWED_TYPES = {
    "application/pdf": "pdf",
    "application/msword": "doc",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
    "text/plain": "txt",
}


def extract_text_from_pdf(file_path: str) -> str:
    """Extract text content from a PDF file."""
    text_parts = []
    with open(file_path, "rb") as f:
        reader = PyPDF2.PdfReader(f)
        for page in reader.pages:
            page_text = page.extract_text()
            if page_text:
                text_parts.append(page_text)
    return "\n\n".join(text_parts)


def extract_text_from_docx(file_path: str) -> str:
    """Extract text content from a DOCX file."""
    doc = DocxDocument(file_path)
    return "\n\n".join(para.text for para in doc.paragraphs if para.text.strip())


def extract_text_from_txt(file_path: str) -> str:
    """Read text content from a TXT file."""
    with open(file_path, "r", encoding="utf-8") as f:
        return f.read()


def process_uploaded_file(file_path: str, file_type: str) -> str:
    """Extract text from an uploaded document based on file type."""
    if file_type == "pdf":
        return extract_text_from_pdf(file_path)
    elif file_type == "docx":
        return extract_text_from_docx(file_path)
    elif file_type == "txt":
        return extract_text_from_txt(file_path)
    else:
        raise ValueError(f"Unsupported file type: {file_type}")


def save_uploaded_file(file_bytes: bytes, original_name: str, file_type: str) -> tuple[str, str]:
    """Save uploaded file to disk and return (storage_path, file_id)."""
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    file_id = str(uuid.uuid4())
    ext_map = {"pdf": ".pdf", "docx": ".docx", "txt": ".txt"}
    extension = ext_map.get(file_type, ".txt")
    filename = f"{file_id}{extension}"
    storage_path = os.path.join(settings.UPLOAD_DIR, filename)

    with open(storage_path, "wb") as f:
        f.write(file_bytes)

    return storage_path, file_id

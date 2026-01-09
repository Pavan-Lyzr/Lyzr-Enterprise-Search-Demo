"""
Document parsing utilities - matches the working prototype
"""
import io
import base64
from typing import Optional

# PDF parsing - try multiple libraries
PDF_PARSER = None
try:
    import PyPDF2
    PDF_PARSER = 'pypdf2'
except ImportError:
    try:
        from pypdf import PdfReader
        PDF_PARSER = 'pypdf'
    except ImportError:
        try:
            import pdfplumber
            PDF_PARSER = 'pdfplumber'
        except ImportError:
            try:
                import fitz  # PyMuPDF
                PDF_PARSER = 'pymupdf'
            except ImportError:
                pass

# DOCX parsing
DOCX_PARSER = None
try:
    from docx import Document
    DOCX_PARSER = 'python-docx'
except ImportError:
    pass

MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024  # 5MB guard


def is_readable_text(text: str) -> bool:
    """Check if text is actually readable (not binary garbage)."""
    if not text or not isinstance(text, str):
        return False
    
    # Check first 500 chars for readability
    sample = text[:500]
    if len(sample) == 0:
        return False
    
    # Count printable characters (letters, numbers, punctuation, whitespace)
    printable = sum(1 for c in sample if c.isprintable() or c in '\n\r\t')
    ratio = printable / len(sample)
    
    # If more than 80% is printable, it's probably readable text
    return ratio > 0.80


def parse_pdf_bytes(pdf_bytes: bytes) -> Optional[str]:
    """Parse PDF from bytes using available library."""
    if not PDF_PARSER or not pdf_bytes:
        return None
    
    try:
        if PDF_PARSER == 'pypdf2':
            pdf_reader = PyPDF2.PdfReader(io.BytesIO(pdf_bytes))
            if pdf_reader.is_encrypted:
                try:
                    pdf_reader.decrypt("")
                except:
                    return None
            
            pages = []
            for i, page in enumerate(pdf_reader.pages):
                text = page.extract_text()
                if text and text.strip():
                    pages.append(f"--- Page {i+1} ---\n{text}")
            
            result = "\n\n".join(pages) if pages else None
            if result and is_readable_text(result):
                return result
            return None
        
        elif PDF_PARSER == 'pypdf':
            pdf_reader = PdfReader(io.BytesIO(pdf_bytes))
            if pdf_reader.is_encrypted:
                try:
                    pdf_reader.decrypt("")
                except:
                    return None
            
            pages = []
            for i, page in enumerate(pdf_reader.pages):
                text = page.extract_text()
                if text and text.strip():
                    pages.append(f"--- Page {i+1} ---\n{text}")
            
            result = "\n\n".join(pages) if pages else None
            if result and is_readable_text(result):
                return result
            return None
        
        elif PDF_PARSER == 'pdfplumber':
            with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
                pages = []
                for i, page in enumerate(pdf.pages):
                    text = page.extract_text()
                    if text and text.strip():
                        pages.append(f"--- Page {i+1} ---\n{text}")
                
                result = "\n\n".join(pages) if pages else None
                if result and is_readable_text(result):
                    return result
                return None
        
        elif PDF_PARSER == 'pymupdf':
            import fitz
            doc = fitz.open(stream=pdf_bytes, filetype="pdf")
            pages = []
            for page_num in range(len(doc)):
                page = doc[page_num]
                text = page.get_text()
                if text and text.strip():
                    pages.append(f"--- Page {page_num + 1} ---\n{text}")
            doc.close()
            
            result = "\n\n".join(pages) if pages else None
            if result and is_readable_text(result):
                return result
            return None
    
    except Exception as e:
        print(f"PDF parsing failed: {e}")
        return None


def parse_docx_bytes(docx_bytes: bytes) -> Optional[str]:
    """Parse DOCX from bytes."""
    if not DOCX_PARSER or not docx_bytes:
        return None
    
    try:
        doc = Document(io.BytesIO(docx_bytes))
        text_content = []
        
        # Extract paragraphs
        for para in doc.paragraphs:
            if para.text.strip():
                text_content.append(para.text)
        
        # Extract tables
        for table in doc.tables:
            table_text = []
            for row in table.rows:
                row_text = " | ".join(cell.text.strip() for cell in row.cells)
                if row_text.strip():
                    table_text.append(row_text)
            if table_text:
                text_content.append("\n".join(table_text))
        
        result = "\n\n".join(text_content) if text_content else None
        if result and is_readable_text(result):
            return result
        return None
    
    except Exception as e:
        print(f"DOCX parsing failed: {e}")
        return None


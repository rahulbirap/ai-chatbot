from io import BytesIO
from pypdf import PdfReader


class PDFProcessingError(Exception):
    """Raised wehen a PDF cannot be Processed."""
    pass


def extract_text_from_pdf(
        file_content: bytes,
        filename: str
) -> list[dict]:
    
    try:
        
        pdf_stream = BytesIO(file_content)

        reader = PdfReader(pdf_stream, strict=True)

        if reader.is_encrypted:
            raise PDFProcessingError(
                "Encrypted PDFs are not supported."
            )

        extracted_pages = []

        for page_number, page in enumerate(reader.pages, start=1):

            text = page.extract_text()

            if text and text.strip():

                extracted_pages.append({
                    "text": text.strip(),
                    "metadata":{
                        "source":filename,
                        "page":page_number
                    }
                })

        if not extracted_pages:
            raise PDFProcessingError(
                "No extractable text found in this PDF."
            )

        return extracted_pages

    except PDFProcessingError:
        raise

    except Exception as error:
        raise PDFProcessingError(
            f"Unable to process PDF: {str(error)}"
        ) from error



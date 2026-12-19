from io import BytesIO

import pytest
from fastapi.testclient import TestClient
from pypdf import PdfWriter
from pypdf.generic import DecodedStreamObject, DictionaryObject, NameObject
import main

client = TestClient(main.app)
sample = "Developed billing APIs in Python."


def test_docx_table():
    buf = BytesIO()
    doc = main.Document()
    doc.add_table(1, 1).cell(0, 0).text = sample
    doc.save(buf)
    assert main.extract("test.docx", buf.getvalue()) == sample


def test_pdf():
    pdf = PdfWriter()
    page = pdf.add_blank_page(width=400, height=200)
    font = DictionaryObject({NameObject("/Type"): NameObject("/Font"),
                             NameObject("/Subtype"): NameObject("/Type1"),
                             NameObject("/BaseFont"): NameObject("/Helvetica")})
    page[NameObject("/Resources")] = DictionaryObject({
        NameObject("/Font"): DictionaryObject({NameObject("/F1"): font})})
    stream = DecodedStreamObject()
    stream.set_data(f"BT /F1 12 Tf 20 80 Td ({sample}) Tj ET".encode())
    page[NameObject("/Contents")] = stream
    buf = BytesIO()
    pdf.write(buf)
    assert main.extract("test.pdf", buf.getvalue()) == sample


@pytest.mark.parametrize("quote,status", [(sample, "demonstrated"), ("Invented", "unverified")])
def test_quotes(monkeypatch, quote, status):
    result = main.Review(evidence=[dict(id=0, status="demonstrated", quote=quote, reason="Usage")],
                         question="How?")
    monkeypatch.setattr(main, "ask", lambda *args: result)
    response = client.post("/review", data={"criteria": "Python"}, files={"file": ("a.txt", sample)})
    assert response.json()["evidence"][0]["status"] == status


def test_missing_criteria(monkeypatch):
    monkeypatch.setattr(main, "ask", lambda *args: main.Review(evidence=[], question="Why?"))
    assert client.post("/review", data={"criteria": "Python"},
                       files={"file": ("a.txt", sample)}).status_code == 502


def test_invalid_file():
    assert client.post("/review", data={"criteria": "Python"},
                       files={"file": ("broken.pdf", b"bad")}).status_code == 422

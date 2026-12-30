"""Read the A4 output produced by Chrome in the browser matrix."""
from pathlib import Path
import json
from pypdf import PdfReader

root = Path("artifacts/p3-4/chrome")
report = []
for lang in ("es", "en"):
    for case, count in (("draft", 0), ("p2-4", 6), ("complete", 7)):
        pdf = root/f"{case}-{lang}.pdf"
        pages = [page.extract_text() for page in PdfReader(pdf).pages]
        assert all(page.strip() for page in pages)
        body = " ".join(" ".join(pages).split())
        for phrase in (["Ficha de montaje", "No acredita resistencia", "Borrador" if not count else "Material aparte"]
                       if lang == "es" else ["Assembly sheet", "Strength and compatibility", "Draft" if not count else "Separate supplies"]):
            assert phrase in body, (pdf, phrase)
        for word in ("Imprimir", "Print", "Cerrar", "Nuevo", "Biblioteca", "Library"):
            assert word not in body.split(), (pdf, word)
        assert not any(line.strip() == "Close" for page in pages for line in page.splitlines())
        for ext in (".stl", ".step"):
            assert body.count(ext) == count, (pdf, ext)
        if case == "p2-4":
            assert "picatinny_hook_lid_mm.step" in body and "15 mm" in body
        if case == "complete":
            assert "GN 927-44-M4-A-B" in body and "32 mm" in body
        report.append(dict(file=pdf.name, pages=len(pages), chars=len(body), pieces=count))

(root/"print.json").write_text(json.dumps(report, indent=2)+"\n")
print(len(report), "PDFs,", sum(r["pages"] for r in report), "pages")

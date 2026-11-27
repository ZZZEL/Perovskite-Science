const { execFileSync } = require('node:child_process');
const path = require('node:path');
const python = process.env.PVK_PYTHON || path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe');
module.exports = (file, name) => execFileSync(python, ['-c', `
import sys, csv, io
from pathlib import Path
file, name = sys.argv[1:]
if name.lower().endswith('.xlsx'):
    from openpyxl import load_workbook
    with open(file, 'rb') as source:
        sheet = load_workbook(source, data_only=True).active
        out = io.StringIO()
        csv.writer(out, lineterminator='\\n').writerows(sheet.values)
        text = out.getvalue()
elif name.lower().endswith('.docx'):
    from docx import Document
    text = '\\n'.join(p.text for p in Document(file).paragraphs)
elif name.lower().endswith('.pdf'):
    from pypdf import PdfReader
    text = '\\n'.join(p.extract_text() for p in PdfReader(file).pages)
else:
    text = Path(file).read_text(encoding='utf-8')
sys.stdout.buffer.write(text.encode('utf-8'))
`, file, name], { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });

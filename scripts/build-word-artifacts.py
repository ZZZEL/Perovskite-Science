import sys, json, re
from pathlib import Path
from docx import Document
from docx.shared import Pt, Inches, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

records = json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'))
root = Path(sys.argv[2])
count = 0
for file in records:
    if not file['name'].endswith('.docx'):
        continue
    doc = Document()
    section = doc.sections[0]
    section.top_margin = section.bottom_margin = Inches(.75)
    for style_name in ['Normal', 'Title', 'Heading 1', 'Heading 2', 'Heading 3']:
        style = doc.styles[style_name]
        style.font.name = 'Microsoft YaHei'
        style.font.color.rgb = RGBColor(0, 0, 0)
        style._element.get_or_add_rPr().rFonts.set(qn('w:eastAsia'), 'Microsoft YaHei')
    doc.styles['Normal'].font.size = Pt(10.5)
    doc.styles['Normal'].paragraph_format.space_after = Pt(7)
    doc.styles['Normal'].paragraph_format.line_spacing = 1.35
    text = file.get('text', '')
    doc.add_heading(file['name'].removesuffix('.docx'), 0)
    if text.lstrip().startswith('{'):
        data = json.loads(text)
        def add_values(value, prefix=''):
            for key, item in value.items():
                label = (prefix + ' / ' if prefix else '') + key
                if isinstance(item, dict):
                    add_values(item, label)
                else:
                    rendered = json.dumps(item, ensure_ascii=False) if isinstance(item, (list, bool)) else '未提供' if item is None else str(item)
                    doc.add_paragraph(label + '：' + rendered)
        add_values(data)
    else:
        for block in text.split('\n\n'):
            match = re.match(r'^(#{1,3}) (.+)$', block)
            if match:
                if len(match[1]) > 1:
                    doc.add_heading(match[2], min(len(match[1]) - 1, 3))
            elif block.strip():
                doc.add_paragraph(block.replace('**', ''))
    dest = root / file['path']
    dest.parent.mkdir(parents=True, exist_ok=True)
    doc.save(dest)
    count += 1
print(f'Built {count} Word documents.')

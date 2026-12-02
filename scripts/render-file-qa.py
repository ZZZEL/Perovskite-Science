from pathlib import Path
import pypdfium2 as pdfium
from PIL import Image, ImageDraw
root = Path(__file__).resolve().parents[1]
destination = root / 'tmp/file-formats'
pages = []
for folder in ['device-demo', 'research-demo']:
    for file in (root / 'assets/case-data' / folder).glob('*.pdf'):
        pdf = pdfium.PdfDocument(file)
        for index, page in enumerate(pdf):
            img = page.render(scale=.55).to_pil().convert('RGB')
            tile = Image.new('RGB', (350, 510), 'white')
            img.thumbnail((330, 470))
            tile.paste(img, (10, 25))
            ImageDraw.Draw(tile).text((10, 5), file.name + f' p{index+1}', fill='black')
            pages.append(tile)
        assert len(pdf) > 0
for offset in range(0, len(pages), 12):
    group = pages[offset:offset+12]
    sheet = Image.new('RGB', (350*4, 510*((len(group)+3)//4)), '#cccccc')
    for index, tile in enumerate(group): sheet.paste(tile, ((index%4)*350, (index//4)*510))
    sheet.save(destination / f'pdf-qa-{offset//12+1}.png')
print(f'Rendered {len(pages)} PDF pages for inspection.')

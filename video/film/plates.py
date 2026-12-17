"""Rasterize the supplied vectors, map and titles once, before rendering."""
import json
from pathlib import Path
import subprocess

from PIL import Image, ImageDraw, ImageFont
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter

out = Path('out/film')
out.mkdir(parents=True, exist_ok=True)
subprocess.run(['node', '--experimental-strip-types', '--input-type=module', '-e', """
import sharp from 'sharp';
import {SEVEN_PATH, WORDMARK_PATHS} from './src/lib/logo.ts';
const mark = '<path fill="#00bbc4" d="'+SEVEN_PATH+'"/>';
const word = '<g fill="#737374" transform="translate(0 -43.12)">'+
  WORDMARK_PATHS.map(p=>'<path d="'+p+'"/>').join('')+'</g>';
for (const [name,view,w,h,paths] of [
  ['logo','0 0 1110.5 287.96',2221,576,mark+word],
  ['mark','-69.9 -28 343 343',2048,2048,mark]]) {
  await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+view+'" width="'+w+'" height="'+h+'">'+paths+'</svg>')).png().toFile('out/film/'+name+'.png');
}
"""], check=True)


def sdf(mask):
    return (distance_transform_edt(~mask) - distance_transform_edt(mask) + np.where(mask, .5, -.5)) / 1024


outline = json.loads(Path('../public/v2/globe.json').read_text())['outlines']['1'][0]
country = Image.new('L', (2048, 2048))
ImageDraw.Draw(country).polygon([(1024+(lon-67)*45, 1024-(lat-48)*65)
                                for lat, lon in zip(outline[::2], outline[1::2])], fill=255)
mark = Image.open(out/'mark.png').getchannel('A')
np.stack([gaussian_filter(sdf(np.asarray(im) > 127), 2.8) for im in (country, mark)], axis=-1).astype('float16').tofile(out/'art.bin')

ink, accent, sub = '#0b2226', '#007b83', '#29484d'
# Main line, point size, descriptor and two lines of copy.
copy = {
    1: ('Seven Hills', 154, 'С 2005 ГОДА', 'Системный интегратор', 'из Казахстана'),
    3: ('Сети и ЦОД', 136, 'ИНФРАСТРУКТУРА', 'Строим дата-центры на базе', 'серверов Seven Hills серии SH'),
    5: ('ERP.Бюджет', 132, 'АВТОМАТИЗАЦИЯ', 'Сводим данные из 1С и SAP', 'на одном экране'),
    6: ('OSIRIS', 172, 'ИСКУССТВЕННЫЙ ИНТЕЛЛЕКТ', 'Распознаём лица и проверяем', 'подлинность подписей'),
    7: ('Smart Batyr', 139, 'КИБЕРБЕЗОПАСНОСТЬ', 'Защищаем компьютеры', 'и серверы от кибератак'),
    8: ('250+', 224, 'ПО ВСЕМУ КАЗАХСТАНУ', 'государственных и частных', 'организаций каждый год'),
}
for vertical in [False, True]:
    w, h = (1080, 1920) if vertical else (1920, 1080)
    for scene in range(11):
        plate = Image.new('RGBA', (w, h))
        draw = ImageDraw.Draw(plate)

        def line(text, x, baseline, size, weight, color, tracking, centered=False):
            font = ImageFont.truetype(f'../public/fonts/Commissioner-{weight}.ttf', size)
            widths = [font.getlength(c) + size*(.038 if c==" " else tracking) for c in text]
            if centered:
                x -= (sum(widths)-size*tracking)/2
            assert x > 0 and x + sum(widths) < w, text
            for ch, advance in zip(text, widths):
                draw.text((x, baseline), ch, font=font, fill=color, anchor='ls')
                x += advance

        if scene in copy:
            title, size, tag, a, b = copy[scene]
            x, y = (83, 406) if vertical else (1008 if scene in (5, 7) else 142, 526)
            top = y - size*.76 - 62
            draw.rounded_rectangle((x, top-14, x+66, top-7), radius=3, fill='#00bbc4')
            line(tag, x+91, top, 32 if vertical else 26, 'SemiBold', accent, .11)
            line(title, x-7, y, size, 'SemiBold', accent if scene == 8 else ink, -.037)
            for j, s in enumerate((a, b)):
                line(s, x, y+108+j*(74 if vertical else 64), 57 if vertical else 49, 'Regular', sub, -.023)
        elif scene == 9:
            line('24/7', w/2, h/2+68, 346 if vertical else 315, 'SemiBold', ink, -.034, True)
            line('Техническая поддержка', w/2, h/2+187, 67 if vertical else 57, 'Regular', sub, -.035, True)
        elif scene == 10:
            lw = 835 if vertical else 978
            logo = Image.open(out/'logo.png').resize((lw, round(lw*287.96/1110.5)), Image.Resampling.LANCZOS)
            plate.alpha_composite(logo, ((w-lw)//2, h//2-logo.height//2-50))
            line('sevenhills.kz', w/2, h/2+208, 66 if vertical else 54, 'SemiBold', ink, -.035, True)
        # Interpolation during line reveals requires premultiplied alpha.
        (out/f'{"v" if vertical else "h"}{scene}.bin').write_bytes(plate.convert('RGBa').tobytes())

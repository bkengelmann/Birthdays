import math, random
from PIL import Image, ImageDraw
def star(cx, cy, R, r):
    return [(cx + (r if i % 2 else R) * math.cos(math.radians(-90 + i * 36)), cy + (r if i % 2 else R) * math.sin(math.radians(-90 + i * 36))) for i in range(10)]
def icon(size, pad):
    S = size * 4
    im = Image.new('RGB', (S, S), '#1f1d22'); d = ImageDraw.Draw(im); rnd = random.Random(7)
    for _ in range(S * S // 900):
        x, y = rnd.randrange(S), rnd.randrange(S); rr = rnd.choice([2, 3, 4]) * S // 512
        d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=rnd.choice(['#3a363d', '#4a4436', '#2c2a30']))
    c = S / 2; R = S * (0.44 - pad); r = R * 0.41; cy = c + S * 0.02
    d.polygon(star(c + S * .012, cy + S * .018, R, r), fill='#141215')
    d.polygon(star(c, cy, R, r), fill='#d2ad62')
    d.polygon(star(c, cy, R * .9, r * .9), fill='#e3a19c')
    for _ in range(140):
        a = rnd.random() * 2 * math.pi; rad = math.sqrt(rnd.random()) * r * 1.05; x, y = c + rad * math.cos(a), cy + rad * math.sin(a); rr = S // 256
        d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=rnd.choice(['#f4c7c1', '#b56f6a', '#f2d6cf']))
    return im.resize((size, size), Image.LANCZOS)
icon(192, 0).save('site/icon-192.png'); icon(512, 0).save('site/icon-512.png'); icon(512, 0.1).save('site/icon-maskable-512.png'); icon(180, 0.02).save('site/apple-touch-icon.png')

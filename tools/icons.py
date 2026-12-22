"""Regenerate icons with Python and Pillow from the repo root."""
from PIL import Image, ImageDraw

size = 1024
icon = Image.new("RGB", (size, size), "#6245de")
draw = ImageDraw.Draw(icon)
draw.ellipse((148,148,876,876), outline="#a998ff", width=40)
draw.arc((148,148,876,876), -90, 105, fill="#d7ff80", width=40)
bar = Image.new("RGBA", icon.size)
pen = ImageDraw.Draw(bar)
pen.rounded_rectangle((156,470,868,554),42,"white")
for x in (234,670):
    pen.rounded_rectangle((x,302,x+120,722),50,"white")
icon.paste(bar.rotate(35), mask=bar.rotate(35))
for pixels in (180,192,512):
    icon.resize((pixels,pixels),Image.Resampling.LANCZOS).save(f"icons/{pixels}.png")

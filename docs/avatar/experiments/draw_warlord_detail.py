import os
from PIL import Image, ImageDraw
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]
assets = Path(os.environ.get('LPC_ASSETS', '/tmp/kilo/lpc-repo/spritesheets'))
S = 64


def frame(rel):
    im = Image.open(assets / rel).convert('RGBA')
    return im.crop((0, 128, 64, 192))


img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)

OUT = (27, 20, 28, 255)
RED_D = (94, 24, 30, 255)
RED_M = (150, 38, 36, 255)
RED_L = (190, 66, 50, 255)
RED_XL = (219, 99, 61, 255)
GOLD_D = (90, 51, 17, 255)
GOLD_M = (162, 97, 24, 255)
GOLD_L = (209, 149, 41, 255)
GOLD_XL = (244, 215, 160, 255)
STEEL_D = (45, 49, 61, 255)
STEEL_M = (83, 90, 104, 255)
STEEL_L = (128, 138, 150, 255)
STEEL_XL = (188, 198, 207, 255)
LEATHER = (74, 44, 30, 255)
LEATHER_L = (116, 75, 48, 255)


def poly(points, fill, outline=OUT, width=1):
    d.polygon(points, fill=fill)
    if outline:
        d.line(points + [points[0]], fill=outline, width=width)


def line(points, fill, width=1):
    d.line(points, fill=fill, width=width)


# 1. Cape behind the body
cape = [(20,27),(44,27),(55,50),(53,60),(45,57),(41,61),(36,58),(32,61),(28,58),(23,61),(19,57),(11,60),(9,50)]
poly(cape, RED_M, OUT, 1)
line([(17,32),(12,56)], RED_D, 1)
line([(24,34),(20,58)], RED_D, 1)
line([(40,34),(44,58)], RED_D, 1)
line([(47,32),(52,56)], RED_D, 1)
line([(20,33),(16,55)], RED_L, 1)
line([(44,33),(48,55)], RED_L, 1)
line([(11,58),(19,56),(23,59),(28,57),(32,59),(36,57),(41,59),(45,56),(53,58)], GOLD_M, 1)
line([(12,59),(19,57)], GOLD_L, 1)
line([(45,57),(52,59)], GOLD_L, 1)

# 2. Body only; head and hair go on top after the armor
img.alpha_composite(frame('body/bodies/male/walk.png'))

# 3. Greaves and boots
poly([(24,46),(30,46),(30,53),(28,57),(23,58),(22,54),(24,50)], STEEL_D, OUT, 1)
poly([(34,46),(40,46),(40,50),(42,54),(41,58),(36,57),(34,53)], STEEL_D, OUT, 1)
poly([(25,47),(29,47),(29,53),(27,56),(24,56),(23,53)], STEEL_M, None)
poly([(35,47),(39,47),(39,53),(40,56),(37,56),(35,53)], STEEL_M, None)
poly([(23,46),(31,46),(29,50),(25,50)], GOLD_M, OUT, 1)
poly([(33,46),(41,46),(39,50),(35,50)], GOLD_M, OUT, 1)
line([(25,47),(29,47)], GOLD_XL, 1)
line([(35,47),(39,47)], GOLD_XL, 1)
line([(25,49),(25,54)], STEEL_L, 1)
line([(39,49),(39,54)], STEEL_L, 1)
poly([(21,56),(28,56),(28,60),(20,61)], STEEL_M, OUT, 1)
poly([(36,56),(43,56),(43,61),(35,60)], STEEL_M, OUT, 1)
line([(22,57),(27,57)], STEEL_L, 1)
line([(37,57),(42,57)], STEEL_L, 1)
line([(21,60),(28,60)], GOLD_M, 1)
line([(36,60),(43,60)], GOLD_M, 1)

# 4. Cuirass
cuirass = [(23,31),(41,31),(42,45),(36,47),(28,47),(22,45)]
poly(cuirass, STEEL_M, OUT, 1)
poly([(23,32),(26,32),(26,45),(23,45)], STEEL_D, None)
poly([(38,32),(41,32),(41,45),(38,45)], STEEL_D, None)
poly([(27,32),(37,32),(38,44),(32,46),(26,44)], STEEL_L, None)
poly([(29,33),(35,33),(36,42),(32,44),(28,42)], STEEL_XL, None)
line([(23,31),(41,31)], GOLD_XL, 1)
line([(22,45),(23,31)], GOLD_M, 1)
line([(42,45),(41,31)], GOLD_M, 1)
line([(22,45),(28,47),(36,47),(42,45)], GOLD_M, 1)
poly([(30,35),(34,35),(35,38),(32,41),(29,38)], GOLD_M, OUT, 1)
poly([(31,36),(33,36),(33,38),(32,39),(31,38)], GOLD_XL, None)
for x,y in [(25,33),(39,33),(24,44),(40,44),(28,46),(36,46)]:
    d.rectangle([x,y,x+1,y+1], fill=GOLD_XL)
line([(28,33),(28,45)], GOLD_M, 1)
line([(36,33),(36,45)], GOLD_M, 1)
line([(28,40),(36,40)], GOLD_M, 1)
for x,y in [(24,38),(25,39),(24,40),(39,38),(40,39),(39,40)]:
    d.rectangle([x,y,x,y], fill=STEEL_L)

# 5. Belt and tassets
poly([(23,44),(41,44),(41,47),(23,47)], GOLD_M, OUT, 1)
line([(24,45),(40,45)], GOLD_XL, 1)
d.rectangle([30,44,34,47], fill=RED_M, outline=OUT)
d.rectangle([31,45,33,46], fill=RED_XL)
poly([(23,47),(29,47),(28,53),(24,55),(21,51)], STEEL_M, OUT, 1)
poly([(35,47),(41,47),(43,51),(40,55),(36,53)], STEEL_M, OUT, 1)
line([(23,48),(28,48)], GOLD_M, 1)
line([(36,48),(41,48)], GOLD_M, 1)
line([(24,49),(24,53)], STEEL_L, 1)
line([(40,49),(40,53)], STEEL_L, 1)

# 6. Gorget
poly([(28,33),(36,33),(37,37),(27,37)], STEEL_D, OUT, 1)
poly([(29,34),(35,34),(36,36),(28,36)], STEEL_M, None)
line([(29,34),(35,34)], GOLD_M, 1)
line([(28,36),(36,36)], GOLD_M, 1)
d.rectangle([31,34,33,37], fill=RED_M, outline=OUT)
d.rectangle([32,35,32,36], fill=RED_XL)

# 7. Pauldrons
poly([(14,29),(24,27),(26,35),(21,39),(14,36)], STEEL_M, OUT, 1)
poly([(40,27),(50,29),(50,36),(43,39),(38,35)], STEEL_M, OUT, 1)
line([(15,29),(24,27),(26,35)], GOLD_L, 1)
line([(40,27),(49,29),(49,36)], GOLD_L, 1)
line([(14,36),(21,39),(26,35)], GOLD_M, 1)
line([(38,35),(43,39),(50,36)], GOLD_M, 1)
line([(17,30),(23,28)], STEEL_XL, 1)
line([(41,28),(47,30)], STEEL_XL, 1)
line([(16,35),(20,37)], STEEL_L, 1)
line([(44,37),(48,35)], STEEL_L, 1)

# 8. Gauntlets
poly([(15,35),(22,37),(21,43),(15,42)], GOLD_M, OUT, 1)
poly([(42,37),(49,35),(49,42),(43,43)], GOLD_M, OUT, 1)
line([(16,36),(21,37)], GOLD_XL, 1)
line([(43,37),(48,36)], GOLD_XL, 1)
line([(15,41),(21,42)], STEEL_L, 1)
line([(43,42),(49,41)], STEEL_L, 1)

# 9. Tabard and belt overlay
tabard = [(28,31),(36,31),(37,52),(32,55),(27,52)]
poly(tabard, RED_M, OUT, 1)
line([(28,31),(36,31)], GOLD_XL, 1)
line([(27,52),(32,55),(37,52)], GOLD_M, 1)
line([(28,31),(27,52)], GOLD_M, 1)
line([(36,31),(37,52)], GOLD_M, 1)
line([(32,32),(32,53)], GOLD_M, 1)
poly([(30,35),(34,35),(35,38),(32,41),(29,38)], GOLD_M, OUT, 1)
poly([(31,36),(33,36),(33,38),(32,39),(31,38)], GOLD_XL, None)
line([(29,33),(29,51)], RED_D, 1)
line([(35,33),(35,51)], RED_D, 1)
poly([(27,44),(37,44),(37,47),(27,47)], GOLD_M, OUT, 1)
line([(28,45),(36,45)], GOLD_XL, 1)
d.rectangle([31,44,33,47], fill=RED_D, outline=OUT)

# 10. Shoulder mantle
mantle = [(20,28),(44,28),(46,34),(40,32),(32,35),(24,32),(18,34)]
poly(mantle, RED_M, OUT, 1)
line([(20,28),(44,28)], GOLD_L, 1)
line([(18,34),(24,32),(32,35),(40,32),(46,34)], GOLD_M, 1)
line([(26,29),(24,33)], RED_L, 1)
line([(38,29),(40,33)], RED_L, 1)
line([(32,29),(32,33)], RED_D, 1)

# 11. Head on top of the armor and mantle
img.alpha_composite(frame('head/heads/human/male/walk.png'))

# 12. Heater shield on the left
shield = [(8,33),(20,33),(20,43),(14,51),(8,43)]
poly(shield, GOLD_M, OUT, 1)
inner = [(10,35),(18,35),(18,42),(14,48),(10,42)]
poly(inner, RED_M, OUT, 1)
d.rectangle([13,35,15,46], fill=GOLD_L, outline=GOLD_D)
d.rectangle([10,39,18,41], fill=GOLD_L, outline=GOLD_D)
d.rectangle([14,36,14,45], fill=GOLD_XL)
d.rectangle([11,40,17,40], fill=GOLD_XL)
line([(9,34),(19,34)], GOLD_XL, 1)
line([(9,34),(9,42)], GOLD_L, 1)
line([(19,34),(19,42)], GOLD_D, 1)
for x,y in [(10,36),(18,36),(10,42),(18,42),(10,45),(18,45)]:
    d.rectangle([x,y,x+1,y+1], fill=GOLD_XL)
d.rectangle([13,40,15,42], fill=GOLD_XL, outline=OUT)
d.rectangle([14,41,14,41], fill=RED_XL)

# 13. Hair on top of the shield and mantle
img.alpha_composite(frame('hair/long/adult/walk.png'))

# 14. Sword in the right hand, pointing up-right
line([(45,45),(54,24)], OUT, 4)
line([(45,44),(53,25)], STEEL_XL, 3)
line([(46,44),(52,26)], STEEL_L, 1)
line([(45,44),(52,27)], STEEL_M, 1)
line([(41,43),(49,46)], GOLD_XL, 2)
line([(41,44),(49,47)], GOLD_M, 1)
line([(43,46),(45,50)], LEATHER, 2)
line([(44,47),(45,49)], LEATHER_L, 1)
d.rectangle([43,50,45,52], fill=GOLD_M, outline=OUT)
d.rectangle([44,51,44,51], fill=RED_XL)
d.rectangle([43,50,43,50], fill=GOLD_XL)
line([(41,43),(49,46)], GOLD_XL, 1)
poly([(42,43),(47,44),(47,48),(42,47)], GOLD_M, OUT, 1)
line([(43,44),(46,45)], GOLD_XL, 1)

out = REPO / 'docs/avatar/assets/lpc/tiers'
out.mkdir(parents=True, exist_ok=True)
img.save(out / 'warlord-detail-draft-64.png')
img.resize((512, 512), Image.NEAREST).save(out / 'warlord-detail-draft.png')
print('saved warlord detail draft')

from PIL import Image, ImageDraw

NAVY = (31, 42, 68, 255)
BLUE = (62, 107, 224, 255)
PINK = (228, 101, 139, 255)
WHITE = (255, 255, 255, 255)
SS = 4  # supersample


def rounded(draw, box, r, fill):
    draw.rounded_rectangle(box, radius=r, fill=fill)


def glyph(size, scale=1.0, full_bleed=False, corner_ratio=0.225):
    """Return RGBA image of the icon."""
    W = size * SS
    img = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    if full_bleed:
        d.rectangle([0, 0, W, W], fill=NAVY)
    else:
        rounded(d, [0, 0, W - 1, W - 1], int(W * corner_ratio), NAVY)

    # glyph area centered, scaled
    g = W * scale
    ox = (W - g) / 2
    oy = (W - g) / 2

    def P(x, y):
        return (ox + x * g, oy + y * g)

    # calendar body (white rounded card)
    body = [P(0.16, 0.25)[0], P(0.16, 0.25)[1], P(0.84, 0.80)[0], P(0.84, 0.80)[1]]
    rounded(d, body, int(g * 0.085), WHITE)

    # two rings on top
    ring_w = g * 0.075
    for cx in (0.33, 0.67):
        x0 = ox + cx * g - ring_w / 2
        d.rounded_rectangle([x0, oy + 0.15 * g, x0 + ring_w, oy + 0.31 * g],
                            radius=ring_w / 2, fill=WHITE)

    # header band (navy) inside card
    d.rounded_rectangle([body[0], body[1], body[2], body[1] + g * 0.115],
                        radius=int(g * 0.05), fill=WHITE)
    # thin divider
    d.rectangle([body[0] + g * 0.05, body[1] + g * 0.185,
                 body[2] - g * 0.05, body[1] + g * 0.20], fill=(226, 231, 242, 255))

    # date dots: 4 columns x 2 rows, colored
    colors = [
        [BLUE, (206, 216, 238, 255), (206, 216, 238, 255), PINK],
        [(206, 216, 238, 255), BLUE, PINK, (206, 216, 238, 255)],
    ]
    r = g * 0.048
    xs = [0.285, 0.43, 0.575, 0.72]
    ys = [0.475, 0.625]
    for ri, row in enumerate(colors):
        for ci, col in enumerate(row):
            cx, cy = P(xs[ci], ys[ri])
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)

    return img.resize((size, size), Image.LANCZOS)


def save(img, path):
    img.save(path, "PNG", optimize=True)
    print("saved", path, img.size)


save(glyph(192, scale=0.94), "my-calendar/icons/icon-192.png")
save(glyph(512, scale=0.94), "my-calendar/icons/icon-512.png")
save(glyph(512, scale=0.66, full_bleed=True), "my-calendar/icons/icon-maskable-512.png")
save(glyph(180, scale=0.90, full_bleed=True), "my-calendar/icons/apple-touch-icon.png")
save(glyph(32, scale=0.96), "my-calendar/icons/favicon-32.png")

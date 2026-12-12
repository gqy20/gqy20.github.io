extends Node2D

# The models share one isometric basis. Each fits on the same 100 x 100 plinth.
const NIGHT := Color("0b1829")
const EDGE := Color("38556e")
const DEEP := Color("13273d")
const INK := Color("182946")
const ICE := Color("b7d6e5")
const PAPER := Color("fff1ca")
const GOLD := Color("ffb45c")
const CORAL := Color("ff805a")
const MINT := Color("69e4ce")
const SKY := Color("79bdfb")
const LILAC := Color("afa0ff")
const ORIGIN := Vector2.ZERO

func iso(x: float, y: float, z: float = 0) -> Vector2:
	return Vector2((x - y) * 0.87, (x + y) * 0.43 - z)

func face(points: PackedVector2Array, color: Color) -> void:
	draw_colored_polygon(points, color)
	points.push_back(points[0])
	draw_polyline(points, Color(color.lightened(0.18), 0.56), 0.8, true)

func box(x: float, y: float, z: float, w: float, d: float, h: float, color: Color) -> void:
	var a := iso(x, y, z + h)
	var b := iso(x + w, y, z + h)
	var c := iso(x + w, y + d, z + h)
	var e := iso(x, y + d, z + h)
	var down := Vector2(0, h)
	if h > 0:
		face([e, c, c + down, e + down], color.darkened(0.22))
		face([b, c, c + down, b + down], color.darkened(0.44))
	face([a, b, c, e], color)

func stroke(a: Vector2, b: Vector2, color: Color, width := 2.0) -> void:
	draw_line(a, b, color, width, true)

func shine(point: Vector2, color: Color, radius: float) -> void:
	for i in range(5, 0, -1):
		draw_circle(point, radius * i / 5.0, Color(color, 0.046))

func tick(point: Vector2, color: Color, radius: float) -> void:
	draw_polyline([point + Vector2(-radius, 0), point + Vector2(-0.25, 0.7) * radius, point + Vector2(1, -0.7) * radius], color, radius * 0.34, true)

func platform(color: Color, light: float) -> void:
	face([Vector2(-94, 16), Vector2(0, -29), Vector2(94, 16), Vector2(0, 64)], Color("071421"))
	box(-50, -50, -11, 100, 100, 9, Color("28435e"))
	box(-50, -50, -6, 100, 100, 2, EDGE.lerp(color, light))
	box(-50, -50, -4, 100, 100, 4, DEEP.lightened(light * 0.07))
	for i in range(3):
		draw_circle(iso(32 + i * 5, 51, -2.5), 1.15, Color(color, 0.35 + 0.65 * light))
	for sign_x in [-1, 1]:
		for sign_y in [-1, 1]:
			draw_circle(iso(43 * sign_x, 43 * sign_y, 1), 1.55, Color(ICE, 0.58))

func sheet(p: Vector2, color: Color, accents: Color, blank := false) -> void:
	# A standing sheet with a turned corner.
	var side := Vector2(1, 0.40)
	var up := Vector2.UP
	var a := p + up * 73
	var b := a + side * 55
	face([p, a, b - side * 13, b - up * 13, p + side * 55], color)
	face([b - side * 13, b - up * 13, b - side * 13 - up * 13], color.darkened(0.32))
	stroke(a + side * 8 - up * 13, a + side * 28 - up * 13, accents, 5)
	for i in range(4):
		var start := a + side * 8 - up * (26 + i * 9)
		if blank and i > 0:
			draw_dashed_line(start, start + side * 27, CORAL.darkened(0.15), 1.6, 4)
		else:
			stroke(start, start + side * (38 if i % 2 == 0 else 25), Color(INK, 0.62))

func magnifier(p: Vector2, color: Color) -> void:
	stroke(p + Vector2(13, 13), p + Vector2(34, 34), INK, 12)
	stroke(p + Vector2(14, 14), p + Vector2(33, 33), color, 7)
	draw_circle(p, 23, INK)
	draw_circle(p, 20, color)
	draw_circle(p, 15, Color("225476"))
	draw_arc(p, 11, PI * 1.04, PI * 1.48, 12, PAPER, 3, true)

func archive(x: float, y: float, levels: int, color: Color) -> void:
	for i in range(levels):
		var z := float(i * 15)
		box(x, y, z, 51, 39, 13, color.lerp(ICE, i * 0.12))
		stroke(iso(x + 8, y + 39, z + 7), iso(x + 21, y + 39, z + 7), INK, 3)
		draw_circle(iso(x + 43, y + 39, z + 7), 2.3, PAPER)
	for i in range(3):
		stroke(iso(x + 7, y + 8 + i * 6, levels * 15), iso(x + 38, y + 8 + i * 6, levels * 15), Color(INK, 0.6))

func robot(x: float, y: float, color: Color, height: float) -> void:
	box(x - 9, y - 8, 0, 18, 16, 18 + height, color)
	box(x - 13, y - 11, 19 + height, 26, 22, 19, color.lightened(0.19))
	var p := iso(x - 10, y + 11, 30 + height)
	stroke(p, p + Vector2(17, 8.5), INK, 10)
	for i in range(2):
		draw_circle(p + Vector2(5 + i * 7, 2.5 + i * 3.5), 1.8, PAPER)
	stroke(iso(x,y,38 + height), iso(x,y,45 + height), ICE)
	draw_circle(iso(x,y,46 + height), 3, color)

func town_house(x: float, y: float, floors: int, color: Color, lit: bool) -> void:
	var h := 16.0 * floors
	box(x, y, 0, 30, 27, h, color)
	box(x - 1, y - 1, h, 32, 29, 3, color.darkened(0.18))
	box(x + 6, y + 5, h + 3, 16, 10, 5, color.lightened(0.24))
	for i in range(floors):
		for j in range(3):
			var z := i * 16.0 + 8
			var light := PAPER if lit and (i + j) % 3 != 0 else INK
			stroke(iso(x + 6 + j * 9, y + 27, z), iso(x + 6 + j * 9, y + 27, z + 7), light, 4)
			stroke(iso(x + 30,y + 6 + j * 8,z), iso(x + 30,y + 6 + j * 8,z + 7), light.darkened(0.2), 3.5)

func mast(p: Vector2, color: Color, beat: float) -> void:
	stroke(p, p + Vector2.UP * 53, ICE, 3)
	var tip := p + Vector2.UP * 53
	draw_circle(tip, 5, color)
	shine(tip, color, 20)
	for i in [1, -1]:
		for radius in [12, 21]:
			draw_arc(tip, radius + beat * 3, PI * (0.5 + i * 0.5) - 0.65, PI * (0.5 + i * 0.5) + 0.65, 15, Color(color, 1 - beat * 0.7), 2.5, true)

func town(index: int, beat: float, time: float) -> void:
	match index:
		0:
			town_house(-24, -22, 2, CORAL, true)
			mast(iso(-10, -10, 41), GOLD, beat)
		1:
			town_house(-38, -35, 3, SKY, true)
			robot(-12, 20, MINT, beat * 4)
			robot(26, -8, GOLD, 2)
		2:
			town_house(-36, -36, 5, LILAC, true)
			town_house(9, -26, 3, SKY, time > 0.23)
			town_house(-24, 10, 2, CORAL, time > 0.51)
			box(13, 15, 0, 15, 15, 9, MINT)
			for i in range(2):
				var route := smoothstep(i * 0.28, i * 0.28 + 0.23, time)
				var source := Vector2(0, -106)
				var destination := Vector2(34, -57) if i == 0 else Vector2(-30, -31)
				if route > 0.0 and route < 1.0:
					var packet := source.lerp(destination, route)
					stroke(source, packet, GOLD)
					shine(packet, GOLD, 18)
					draw_circle(packet, 4, PAPER)
		3:
			archive(-25, -20, 4, MINT)
			var p := Vector2(0, -88)
			stroke(p + Vector2(-23, 4), p + Vector2(23, 4), MINT)
			for i in range(4):
				draw_circle(p + Vector2(-23 + i * 15, 4), 4, GOLD if i == 3 else MINT)

func review(index: int, beat: float, time: float) -> void:
	match index:
		0:
			sheet(Vector2(-9, -21), ICE, SKY.darkened(0.4))
			sheet(Vector2(-42, -5) + Vector2(18,-12) * (1 - smoothstep(0.0,0.38,time)), PAPER, CORAL)
			draw_circle(Vector2(18, -24), 14, INK)
			draw_circle(Vector2(18, -24), 11, GOLD)
			stroke(Vector2(12, -24), Vector2(24, -24), INK, 3)
			stroke(Vector2(18, -30), Vector2(18, -18), INK, 3)
		1:
			sheet(Vector2(-21, -16), PAPER, CORAL, true)
			robot(-10, 22, SKY, beat * 4)
			var p := Vector2(44, -59 + beat * 4)
			face([p + Vector2.UP * 19, p + Vector2(18, 12), p + Vector2(-18,12)], GOLD)
			stroke(p + Vector2.UP * 6, p + Vector2.DOWN * 3, INK, 3)
			draw_circle(p + Vector2.DOWN * 7, 1.7, INK)
		2:
			archive(-38, -33, 4, LILAC)
			sheet(Vector2(-39, -3), PAPER, MINT.darkened(0.4))
			var scan := Vector2(14, -32).lerp(Vector2(-14, -41), beat)
			magnifier(scan, GOLD)
			for i in range(3):
				stroke(scan + Vector2(-6, i * 5 - 4), scan + Vector2(7 - i * 2, i * 5 - 4), PAPER, 1.5)
		3:
			sheet(Vector2(-8, -20), ICE, SKY.darkened(0.3))
			sheet(Vector2(-45, -4), PAPER, MINT.darkened(0.3))
			var p := Vector2(9, -21 - 24 * (1 - smoothstep(0.0,0.19,time)))
			draw_circle(p, 19, INK)
			draw_circle(p, 16, MINT)
			tick(p, INK, 9)
			var q := Vector2(44, -58 - 21 * (1 - smoothstep(0.21,0.4,time)))
			draw_circle(q, 12, CORAL)
			stroke(q - Vector2(5,5), q + Vector2(5,5), INK, 3)
			stroke(q - Vector2(5,-5), q + Vector2(5,-5), INK, 3)

func library(index: int, beat: float, time: float) -> void:
	match index:
		0:
			box(-31, -22, 0, 64, 44, 10, SKY)
			box(-30, -16, 10, 60, 6, 48, ICE)
			box(-26, -11, 14, 52, 2, 38, INK)
			magnifier(Vector2(7, -51 + beat * 3), GOLD)
		1:
			for i in range(3):
				var x := i * 27 - 39
				box(x, -20, 0, 21, 42, 72 - i * 8, [SKY, MINT, LILAC][i])
				for j in range(2):
					stroke(iso(x + 4,22,53 - i * 8 + j * 5), iso(x + 17,22,53 - i * 8 + j * 5), PAPER)
				draw_circle(iso(x + 10,22,12), 3, INK)
		2:
			for i in range(3):
				box(-31, -24, i * 19, 62, 48, 5, [SKY, LILAC, MINT][i])
			for i in range(9):
				var drop := smoothstep(i * 0.05, 0.46 + i * 0.05, time)
				if i % 2 and drop > 0.6:
					continue
				var p := iso(i % 3 * 18 - 18, floori(i / 3.0) * 14 - 14, 92 - drop * 46)
				draw_circle(p, 4, GOLD if i % 2 == 0 else ICE)
		3:
			for i in range(3):
				sheet(Vector2(-3 - i * 19, -25 + i * 11), [SKY, ICE, PAPER][i], MINT.darkened(0.4))
			tick(Vector2(24,-23), MINT, 14)

func model(project: String, index: int, beat: float, time: float) -> void:
	match project:
		"trumanworld": town(index, beat, time)
		"issuelab": review(index, beat, time)
		"article-mcp": library(index, beat, time)
		_:
			match index:
				0: review(0, beat, time)
				1: archive(-25, -20, 4, SKY)
				2: robot(0, 0, LILAC, 20 + beat * 4)
				3: review(3, beat, time)

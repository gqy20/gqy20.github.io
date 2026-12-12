extends "res://scripts/desk_art.gd"

const PROJECTS := ["intro", "trumanworld", "issuelab", "article-mcp"]
const COLORS := [GOLD, SKY, LILAC, MINT]
const SECONDS := 3.4

var project := "intro"
var step := 0
var progress := 0.0
var playing := false
var reduced := false
var showing := true
var revision := 0
var last_tick := -1
var pointer := Vector2(-1000, -1000)
var hover := -1
var lifts := [0.0, 0.0, 0.0, 0.0]
var points := PackedVector2Array()
var unit := 1.0
var reveal := 0.0
var callback
var trial := false
var branches := [false, false]
var pulse := 0.0
var outcome := 0

func _ready() -> void:
	get_viewport().size_changed.connect(queue_redraw)
	get_viewport().mouse_exited.connect(_clear_pointer)
	if OS.has_feature("web"):
		callback = JavaScriptBridge.create_callback(_on_web_message)
		var browser := JavaScriptBridge.get_interface("window")
		browser.addEventListener("message", callback)
	await get_tree().process_frame
	_send({"type":"gqy:run:ready"})

func _process(delta: float) -> void:
	if not showing:
		return
	var dirty := false
	if trial and pulse < 1.0:
		pulse = 1.0 if reduced else minf(1.0, pulse + delta * 0.85)
		dirty = true
	if playing:
		progress += delta / SECONDS
		var prior_step := step
		if progress >= 1.0:
			if step == 3:
				progress = 1.0
				playing = false
			else:
				step += 1
				progress -= 1.0
		var tick_id := int(progress * 40.0)
		if tick_id != last_tick or step != prior_step:
			last_tick = tick_id
			_send({"type":"gqy:run:progress", "revision":revision, "step":step, "progress":progress, "playing":playing})
		dirty = not reduced or step != prior_step or not playing
	if reveal < 1.0:
		reveal = minf(1.0, reveal + delta * 2.7)
		dirty = true
	for i in range(4):
		var target := 1.0 if i == hover else (0.55 if i == step else 0.0)
		if lifts[i] != target:
			lifts[i] = target if reduced else move_toward(lifts[i], target, delta * 6.0)
			dirty = true
	if dirty:
		queue_redraw()

func _layout(size: Vector2) -> void:
	var ratio := size.aspect()
	var center := size * 0.5
	points.clear()
	if ratio < 1.48:
		unit = minf(size.x / 448.0, size.y / 590.0)
		var dx := minf(size.x * 0.235, unit * 170.0)
		var dy := minf(size.y * 0.213, unit * 188.0)
		var stagger := minf(size.y * 0.078, unit * 77.0)
		for i in range(4):
			var sign_x := -1 if i % 2 == 0 else 1
			points.append(center + Vector2(dx * sign_x, (-dy if i < 2 else dy) + stagger * sign_x + 22 * unit))
	else:
		unit = minf(size.x / 930.0, size.y / 350.0)
		var gap := minf(size.x * 0.242, unit * 342.0)
		var stagger := minf(size.y * 0.14, unit * 95.0)
		for i in range(4):
			points.append(center + Vector2(gap * (i - 1.5), (stagger if i % 2 == 0 else -stagger) + 21 * unit))

func _draw() -> void:
	var size := get_viewport_rect().size
	if size.x < 2 or size.y < 2:
		return
	_layout(size)
	draw_rect(Rect2(ORIGIN, size), NIGHT)
	var grid := maxf(unit * 46, size.x / 34)
	for i in range(-40, 41):
		for direction in [-1, 1]:
			var start := Vector2(0, size.y * 0.5 + grid * i)
			stroke(start, start + Vector2(size.x, size.x * 0.495 * direction), Color(ICE, 0.044), 1.0)
	if not reduced and pointer.x >= 0:
		shine(pointer, SKY, unit * 93)
	if trial:
		_draw_trial(size)
		return
	# Routes run behind each object. Moving dots emerge between plinths.
	for i in range(3):
		var a := points[i]
		var b := points[i + 1]
		var color: Color = COLORS[i + 1]
		stroke(a, b, Color(ICE, 0.28), 1.4 * unit)
		draw_dashed_line(a, b, Color(color, 0.5), 2.1 * unit, 6 * unit)
		if i < step:
			stroke(a, b, color, 2.4 * unit)
		elif i == step and not reduced:
			var t := smoothstep(0.24, 0.98, progress)
			var dot := a.lerp(b, t)
			stroke(a, dot, color, 2.7 * unit)
			shine(dot, color, unit * 19)
			draw_circle(dot, unit * 4, PAPER)
	var beat := 0.5 if reduced else sin(progress * TAU * 2) * 0.5 + 0.5
	for i in range(4):
		var light := float(lifts[i])
		var enter := 1.0 if reduced else smoothstep(0.0, 0.7, reveal - i * 0.1)
		var lift := 0.0 if reduced else 12 * light - (1 - enter) * 16
		draw_set_transform(points[i] - Vector2(0, unit * lift), 0.0, Vector2.ONE * unit)
		var color: Color = COLORS[i]
		if i == step or hover == i:
			shine(ORIGIN, color, 112)
			var d := 99.0 + (beat * 5 if i == step else 0.0)
			draw_polyline([Vector2(-d,0), Vector2(0,-d/2), Vector2(d,0), Vector2(0,d/2), Vector2(-d,0)], Color(color,0.73), 1.6, true)
		platform(color, light)
		var local_time := progress if i == step and not reduced else 1.0
		model(project, i, beat if i == step else 0.0, local_time)
		var badge := Vector2(0, 77)
		var complete := i < step or (i == 3 and progress >= 1.0)
		var active := i == step or i == hover
		draw_circle(badge, 15, color if active else DEEP, true, -1, true)
		draw_arc(badge, 15, 0, TAU, 36, color if complete or active else EDGE, 1.4, true)
		if complete:
			tick(badge, INK if active else color, 6)
		else:
			draw_string(ThemeDB.fallback_font, badge + Vector2(-14,5), "0" + str(i + 1), HORIZONTAL_ALIGNMENT_CENTER, 28, 13, INK if active else ICE)
	draw_set_transform(ORIGIN)

func _draw_trial(size: Vector2) -> void:
	var wide := size.aspect() > 1.2
	unit = minf(size.x / 720.0, size.y / 458.0) if wide else minf(size.x / 450.0, size.y / 688.0)
	var center := size * 0.5 + Vector2.DOWN * unit * 16
	var main := Vector2.RIGHT * size.x * 0.33 if wide else Vector2.DOWN * size.y * 0.33
	var side := Vector2.DOWN * size.y * 0.25 if wide else Vector2.RIGHT * size.x * 0.25
	points = PackedVector2Array([center - main, center - side, center + side, center + main])
	for i in [1, 2]:
		var active: bool = branches[i - 1]
		var color: Color = COLORS[i]
		for edge in [0, 1]:
			var start := points[0] if edge == 0 else points[i]
			var end := points[i] if edge == 0 else points[3]
			draw_dashed_line(start, end, Color(ICE, 0.25), 1.5 * unit, 7 * unit)
			if active:
				var t := clampf(pulse * 2.0 - edge, 0, 1)
				var pos := start.lerp(end, t)
				stroke(start, pos, color, 3 * unit)
				if t > 0.0 and t < 1.0:
					shine(pos, color, 20 * unit)
					draw_circle(pos, 5 * unit, PAPER)
	for i in range(4):
		var enabled: bool = i == 0 or (i == 3 and outcome > 0) or (i in [1,2] and branches[i - 1])
		var col: Color = COLORS[i] if enabled else EDGE
		var lifted := float(lifts[i]) if not reduced else 0.0
		draw_set_transform(points[i] - Vector2.DOWN * 12 * unit * lifted, 0.0, Vector2.ONE * unit)
		if enabled or hover == i:
			shine(ORIGIN, COLORS[i], 105)
		platform(col, 1.0 if enabled else lifted)
		if i == 3:
			# Only show items that actually made it through this run.
			if project == "issuelab":
				for j in range(2):
					if branches[j]:
						var p := Vector2(-23 + 46 * j, -27)
						draw_circle(p, 19, MINT if j == 0 else CORAL)
						if j == 0:
							tick(p, INK, 9)
						else:
							stroke(p - Vector2(7,7), p + Vector2(7,7), INK, 3)
							stroke(p - Vector2(7,-7), p + Vector2(7,-7), INK, 3)
			elif project == "trumanworld":
				for j in range(outcome):
					robot((j % 3 - 1) * 30, -20 if j < 3 else 14, MINT if j < 3 else GOLD, 0)
			else:
				for j in range(outcome):
					box(-30, -22, 10 * j, 60, 44, 6, ICE if j % 2 else MINT)
		elif i > 0 and not enabled:
			draw_arc(Vector2(0,-20), 24, 0, TAU, 48, COLORS[i], 2, true)
			stroke(Vector2(-10,-20), Vector2(10,-20), COLORS[i], 3)
			stroke(Vector2(0,-30), Vector2(0,-10), COLORS[i], 3)
		else:
			model(project, i, 0.45, 1.0)
		if i in [1,2]:
			draw_string(ThemeDB.fallback_font, Vector2(-25,74), "A" if i == 1 else "B", HORIZONTAL_ALIGNMENT_CENTER, 50, 18, COLORS[i])
	draw_set_transform(ORIGIN)

func _hit(p: Vector2) -> int:
	for i in range(points.size()):
		if trial and i not in [1,2]:
			continue
		var offset := (p - points[i]) / unit
		if Rect2(-90, -118, 180, 181).has_point(offset) or offset.distance_to(Vector2(0,76)) < 26:
			return i
	return -1

func _clear_pointer() -> void:
	hover = -1
	pointer = Vector2(-1000, -1000)
	Input.set_default_cursor_shape(Input.CURSOR_ARROW)
	queue_redraw()

func _unhandled_input(event: InputEvent) -> void:
	if not showing:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		var keys := {KEY_ESCAPE:"Escape", KEY_SPACE:" ", KEY_LEFT:"ArrowLeft", KEY_RIGHT:"ArrowRight"}
		if keys.has(event.keycode):
			_send({"type":"gqy:run:key", "key":keys[event.keycode]})
			get_viewport().set_input_as_handled()
	if event is InputEventMouseMotion:
		pointer = event.position
		hover = _hit(pointer)
		Input.set_default_cursor_shape(Input.CURSOR_POINTING_HAND if hover >= 0 else Input.CURSOR_ARROW)
		queue_redraw()
	var pressed: bool = (event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT) or (event is InputEventScreenTouch and event.pressed)
	if pressed:
		var index := _hit(event.position)
		if index >= 0:
			if trial:
				_send({"type":"gqy:run:switch", "branch":index - 1, "project":project})
			else:
				_send({"type":"gqy:run:jump", "step":index, "revision":revision})
			get_viewport().set_input_as_handled()

func _on_web_message(arguments: Array) -> void:
	if arguments.is_empty():
		return
	var event = arguments[0]
	var browser := JavaScriptBridge.get_interface("window")
	if str(event.origin) != str(browser.location.origin):
		return
	var data = JSON.parse_string(str(event.data))
	if typeof(data) != TYPE_DICTIONARY:
		return
	match data.get("type", ""):
		"gqy:run:trial":
			if data.get("project") != project:
				return
			trial = data.get("active") == true
			if trial:
				branches = [data.get("left") == true, data.get("right") == true]
				outcome = clampi(int(data.get("count", 0)), 0, 6)
				playing = false
				pulse = 1.0 if reduced else 0.0
			_clear_pointer()
		"gqy:run:show":
			if data.get("project") not in PROJECTS:
				return
			if project != data.project:
				reveal = 0
				_clear_pointer()
			trial = false
			project = data.project
			step = clampi(int(data.step), 0, 3)
			progress = clampf(float(data.progress), 0.0, 1.0)
			playing = data.playing
			revision = int(data.revision)
			last_tick = -1
		"gqy:run:visibility":
			showing = data.visible
			set_process(showing)
		"gqy:run:preferences":
			reduced = data.reducedMotion
	queue_redraw()

func _send(data: Dictionary) -> void:
	if OS.has_feature("web"):
		var browser := JavaScriptBridge.get_interface("window")
		browser.parent.postMessage(JSON.stringify(data), browser.location.origin)

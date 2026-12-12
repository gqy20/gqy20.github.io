# Run from the repo root after changing the desk models:
# godot --path godot/home-runtime --script "$PWD/scripts/render-study-models.gd"
extends SceneTree

class Sheet extends "res://scripts/desk_art.gd":
	const COLORS := [GOLD, SKY, LILAC, MINT]
	const PROJECTS := ["trumanworld", "issuelab", "article-mcp"]

	func _draw() -> void:
		for row in range(PROJECTS.size()):
			for column in range(4):
				draw_set_transform(Vector2(192 + 384 * column, 250 + 384 * row), 0, Vector2(1.93, 1.93))
				platform(COLORS[column], 0.7)
				model(PROJECTS[row], column, 0.4, 1.0)

func _initialize() -> void:
	var canvas := SubViewport.new()
	canvas.size = Vector2i(1536, 1152)
	canvas.transparent_bg = true
	canvas.render_target_update_mode = SubViewport.UPDATE_ONCE
	root.add_child(canvas)
	canvas.add_child(Sheet.new())
	await RenderingServer.frame_post_draw
	var path := ProjectSettings.globalize_path("res://../../public/study/steps.webp")
	var result := canvas.get_texture().get_image().save_webp(path)
	if result != OK:
		push_error(error_string(result))
	quit(result)

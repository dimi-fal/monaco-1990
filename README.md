# Monaco 1990

[**Play the lap**](https://dimi-fal.github.io/monaco-1990/) · [Driver’s eye at the hairpin](https://dimi-fal.github.io/monaco-1990/#cam=1&t=33) · [All six views](https://dimi-fal.github.io/monaco-1990/#cam=2&t=8&grid=1)

[![Onboard view](https://dimi-fal.github.io/monaco-1990/media/cover.jpg)](https://dimi-fal.github.io/monaco-1990/)

An independent reconstruction of [Ayrton Senna’s 1990 Monaco onboard](https://www.youtube.com/watch?v=auXfAHHNSFo), made with GPT-Ada, fal MCP and Blender. The driver is an anonymous figure. The car, circuit, driver movements and traffic are estimates. This is a fixed lap replay with six synchronized camera views.

## Using the replay

Press **Start lap** to play in full screen. Select a camera at any time, or choose **Multiview**. Use **Corners** to jump to the hairpin, tunnel or any other section. **Copy moment** creates a link with the camera, time and layout.

| Key | Action |
|---|---|
| 1–6 | Select camera |
| M | Switch multiview on or off |
| Space | Play or pause |
| ← / → | Step one frame |

## What is reconstructed

The broadcast angle follows the original edit, with camera changes at 46.80, 51.84 and 55.88 s. The other cameras follow the same car continuously. Each hand has a rig for all five fingers. Speed, steering and lateral acceleration are modeled. RPM is inferred from engine pitch. No authenticated Monaco telemetry was available. The edit alone does not establish that this was the pole lap.

The main masters were rendered in 4K. In the browser the driver’s-eye and broadcast videos are 1080p. The four additional angles are 720p. All run at 25 fps. The public replay uses an independently synthesized V10 soundtrack derived from estimated RPM and speed. It contains no Formula 1 recording.

## Running locally

Serve the docs directory as a static site with support for HTTP byte ranges. There are no build steps, external media servers or API keys. Only the selected camera loads initially. Multiview loads all six. GitHub Pages serves the main branch from /docs.

## License and credits

The MIT license covers the player code in docs/index.html, docs/replay.js and docs/style.css. The session data, media, brand marks and third-party materials are outside that license. See [credits](docs/credits.html) and the [circuit data license](docs/MAP-LICENSE.txt). The project is unaffiliated with Formula 1 or the teams.

[Formula 0 · browser racing sim](https://playformula0.com)

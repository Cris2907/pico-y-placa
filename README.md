# Pico y Placa

A private-car mobility calendar for Medellín and Bogotá. React runs in the browser. Django exports checked municipal rotations to a static JSON file, so production only needs a static web server.

## Run and build

Use Node 22.12+ and npm. Run `npm ci`, then `npm run dev`. Run `npm test` and `npm run build` before releasing. Serve the contents of `dist/` over HTTPS. The generated rotation file is committed so a normal frontend build requires no Python installation.

## Update the rules

Edit `calendar_data/rules.json` after verifying the municipal notice. Set the coverage dates, restricted plate endings, source and verification date. Install `requirements.txt` into a Python virtual environment, run `python manage.py export_calendar`, commit both JSON files, and rebuild. The Bogotá dates describe the ordinary citywide rule only. Regional entry measures need separate confirmation. Dates outside the loaded coverage show an unverified status.

The browser fetches annual Colombian holidays from [Calendario con Festivos](https://calendarioconfestivos.co/api/) (CC BY 4.0). The fallback covers Easter-relative and Monday-observed dates and includes the new July holiday from 2026. City selection uses browser geolocation once per unsaved selection. Coordinates stay on-device. Only the chosen city is saved. Location denial or an unsupported area opens the city chooser.

The intended production hostname is picoyplaca.ownbrand.dev.

## License

The application code is available under the [MIT License](LICENSE). The holiday feed retains its [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) attribution.

# Map location data

Copyright OpenStreetMap contributors. OpenStreetMap-derived location data in `map-candidates.json`, `map-address-results.json`, `map-location-selections.json` and `map-points.json` is made available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

- [OpenStreetMap copyright and attribution](https://www.openstreetmap.org/copyright)
- [Standard tile usage policy](https://operations.osmfoundation.org/policies/tiles/)
- [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/)

The source files retain the public OSM feature references. Curated point selections and geometry centres are for travel planning. Area/track/street/address references are labelled in the interface; they do not assert a verified entrance or current business operation. The original travel descriptions and independently licensed photographs retain their own rights and attributions.

The one-time address confirmation process uses a single thread on one machine, delays requests by at least 1.25 seconds, and caches each fixed query. It is not exposed as a generic geocoding or autocomplete service. No private addresses or visitor-entered data are submitted.

Only standard GitHub-hosted Ubuntu runners in this public repository are used for optional preparation tasks. No paid runner, artifact store, API credential, or paid map service is configured. Leaflet is vendored separately under its included BSD-2-Clause license.

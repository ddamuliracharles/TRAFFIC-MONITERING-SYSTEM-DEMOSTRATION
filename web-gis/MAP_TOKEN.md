# Map token (optional)

The map **works without any token** using MapLibre and free tiles.

If you want to use **Mapbox** basemaps (e.g. Mapbox Streets or Dark) instead:

1. Go to **https://account.mapbox.com/**
2. Sign up (free) or log in
3. Open **Access tokens**
4. Copy your **Default public token** (starts with `pk.`)
5. In the project root, create or edit `web-gis/.env`:
   ```
   VITE_MAPBOX_TOKEN=pk.your_copied_token_here
   ```
6. Restart the dev server (`npm run dev`)

Right now the app uses a free style and does not need this token.

# Uganda Administrative Boundaries (Government of Uganda)

UGIS uses administrative boundaries from **Region** down to **Village** as defined by the Government of Uganda. Below are official and open sources and how to load them.

---

## Official sources (Government of Uganda)

1. **UBOS (Uganda Bureau of Statistics)**  
   - **Website:** https://www.ubos.org/  
   - **Product:** Administrative boundary shapefiles (regions, districts, counties, sub-counties, parishes, villages).  
   - **How to get:** Request from UBOS or check their publications / GIS section.  
   - **Use:** Place shapefiles in a folder (e.g. `ubos_data/`) and run:
     ```bash
     python load_ubos_boundaries.py ubos_data
     ```
   - Expected files: `regions.shp`, `districts.shp`, `counties.shp`, `sub_counties.shp`, `parishes.shp`, `villages.shp` (each with a **name** or **NAME** column and geometry).

2. **Ministry of Lands / NIMA**  
   - National mapping agency; may provide official administrative boundaries. Contact for formal/cartographic use.

---

## Open / humanitarian sources (aligned with GoU boundaries)

3. **HDX (Humanitarian Data Exchange)**  
   - **Dataset:** [Uganda - Subnational Administrative Boundaries](https://data.humdata.org/dataset/geoboundaries-admin-boundaries-for-uganda)  
   - **Format:** GeoJSON (and sometimes shapefiles).  
   - **Levels:** ADM0 (country), ADM1 (e.g. regions), ADM2, ADM3 (e.g. districts), ADM4 (e.g. sub-counties).  
   - **Steps:**
     - Download the GeoJSON (or shapefile) for the levels you need.
     - If GeoJSON: place in a folder and run (see below) the loader that supports GeoJSON.
     - If shapefile: use `load_ubos_boundaries.py <folder_with_shp>`.

4. **geoBoundaries**  
   - **Website:** https://www.geoboundaries.org/  
   - **Uganda:** ADM1 (regions), ADM2, ADM3 (districts), ADM4 (sub-counties).  
   - **License:** Open (e.g. CC-BY 4.0).  
   - **Steps:**
     - Run the automated script (tries to download and load regions + districts):
       ```bash
       DATABASE_URL=postgresql://postgres:yourpassword@127.0.0.1:5432/ugis python load_uganda_boundaries_geoboundaries.py
       ```
     - If the script cannot download (e.g. LFS), download the GeoJSON from HDX (same data) and run:
       ```bash
       python load_uganda_boundaries_geoboundaries.py --data-dir ./downloaded_geojson
       ```
       Put files such as `geoBoundaries-UGA-ADM1_simplified.geojson` and `geoBoundaries-UGA-ADM3_simplified.geojson` in `downloaded_geojson`.

5. **GADM**  
   - **Website:** https://gadm.org/download_country.html  
   - **Uganda:** Levels 0–4 (country, regions, districts, etc.).  
   - **Format:** Shapefile or GeoJSON.  
   - **Use:** Export to shapefiles with a **name** column, then use `load_ubos_boundaries.py <folder>`.

---

## Loading into UGIS

- **Regions and districts only (quick):**  
  `python load_uganda_boundaries_geoboundaries.py`  
  (Updates geometry for existing seeded regions/districts by name.)

- **Full hierarchy (regions → villages) with correct boundaries:**  
  1. Obtain UBOS (or HDX/geoBoundaries) shapefiles (or GeoJSON, if supported by the loader).  
  2. Run `python load_ubos_boundaries.py <path_to_directory>`.  
  3. Ensure each file has a **name** (or **NAME**) attribute and geometry.

- **Spatial join (roads to admin units):**  
  After boundaries are loaded, run:
  ```bash
  psql -U postgres -d ugis -f spatial_join_roads_to_admin.sql
  ```

---

## Hierarchy in UGIS

| Level       | Table         | Typical source level |
|------------|----------------|----------------------|
| Region     | `regions`      | ADM1                 |
| District   | `districts`    | ADM2/ADM3            |
| County     | `counties`     | ADM2/ADM3 (or UBOS)  |
| Sub-county | `sub_counties` | ADM4 (or UBOS)       |
| Parish     | `parishes`     | UBOS / lower         |
| Village    | `villages`     | UBOS / lowest        |

Naming in external files (e.g. “ADM2” vs “District”) may differ; the loaders match by **name** to existing seeded rows or insert new rows where the script supports it.

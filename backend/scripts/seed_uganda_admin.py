"""
Seed real Uganda administrative data: counties, sub-counties, parishes, and villages.

Uses public data from: https://github.com/emugabi/ug-district-data (districts, constituencies/counties, subcounties, parishes).
Villages: one placeholder per parish (dataset has no village names; add real village data later if needed).

Run after alembic upgrade head. Requires existing regions and districts in DB.
  python scripts/seed_uganda_admin.py
"""
import asyncio
import json
import os
import sys
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import text
from app.db.session import async_session_maker

DATA_URL = "https://raw.githubusercontent.com/emugabi/ug-district-data/master/data.json"
DATA_DIR = Path(__file__).resolve().parent.parent / "data"
DATA_FILE = DATA_DIR / "uganda_admin_data.json"


def title_case(s: str) -> str:
    """Normalize to Title Case for display."""
    if not s or not s.strip():
        return s
    return " ".join(w.capitalize() for w in s.strip().split())


def load_data() -> list[dict]:
    """Load JSON from cache or fetch from GitHub."""
    if DATA_FILE.exists():
        with open(DATA_FILE, encoding="utf-8") as f:
            out = json.load(f)
        return out.get("data", out) if isinstance(out, dict) else out
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    try:
        import urllib.request
        with urllib.request.urlopen(DATA_URL, timeout=30) as resp:
            out = json.loads(resp.read().decode("utf-8"))
        data = out.get("data", out) if isinstance(out, dict) else out
        with open(DATA_FILE, "w", encoding="utf-8") as f:
            json.dump({"data": data} if isinstance(data, list) else out, f, indent=1)
        return data if isinstance(data, list) else []
    except Exception as e:
        print(f"Failed to fetch {DATA_URL}: {e}")
        print("Place uganda_admin_data.json (with 'data' array of DISTRICT, CONSTITUENCY, SUBCOUNTY, PARISH) in backend/data/")
        raise


async def run():
    raw = load_data()
    if not raw:
        print("No data entries found.")
        return

    # Normalize keys (allow different casings)
    def row(r):
        return {
            "district": (r.get("DISTRICT") or r.get("district") or "").strip(),
            "constituency": (r.get("CONSTITUENCY") or r.get("constituency") or "").strip(),
            "subcounty": (r.get("SUBCOUNTY") or r.get("subcounty") or "").strip(),
            "parish": (r.get("PARISH") or r.get("parish") or "").strip(),
        }

    rows = [row(r) for r in raw if row(r)["district"] and row(r)["constituency"] and row(r)["subcounty"] and row(r)["parish"]]
    print(f"Loaded {len(rows)} rows from Uganda admin data.")

    async with async_session_maker() as session:
        # Skip if already loaded (idempotent)
        r = await session.execute(text("SELECT COUNT(*) AS n FROM counties"))
        if (r.scalar() or 0) > 100:
            print("Counties already populated (>100). Skip seed or truncate counties/sub_counties/parishes/villages first.")
            return

        # District name (upper) -> id
        r = await session.execute(text("SELECT id, name FROM districts"))
        district_by_name = {d["name"].upper(): str(d["id"]) for d in r.mappings().all()}
        print(f"Found {len(district_by_name)} districts in DB.")

        # Unique (district_key, constituency) -> county_id
        seen_county = set()
        county_key_to_id = {}
        # Unique (district_key, constituency, subcounty) -> sub_county_id
        seen_sub = set()
        sub_key_to_id = {}
        # Unique (district_key, constituency, subcounty, parish) -> parish_id
        seen_parish = set()
        parish_key_to_id = {}

        for r in rows:
            dkey = r["district"].upper()
            if dkey not in district_by_name:
                continue
            district_id = district_by_name[dkey]
            const = r["constituency"]
            sub = r["subcounty"]
            par = r["parish"]

            # County (constituency) under district
            ckey = (district_id, const.upper())
            if ckey not in seen_county:
                seen_county.add(ckey)
                cid = (await session.execute(
                    text("""
                        INSERT INTO counties (name, district_id) VALUES (:name, :district_id)
                        RETURNING id
                    """),
                    {"name": title_case(const), "district_id": district_id},
                )).scalar()
                await session.flush()
                county_key_to_id[ckey] = str(cid)

            county_id = county_key_to_id[ckey]
            # Sub-county
            skey = (county_id, sub.upper())
            if skey not in seen_sub:
                seen_sub.add(skey)
                sid = (await session.execute(
                    text("""
                        INSERT INTO sub_counties (name, county_id) VALUES (:name, :county_id)
                        RETURNING id
                    """),
                    {"name": title_case(sub), "county_id": county_id},
                )).scalar()
                await session.flush()
                sub_key_to_id[skey] = str(sid)

            sub_id = sub_key_to_id[skey]
            # Parish
            pkey = (sub_id, par.upper())
            if pkey not in seen_parish:
                seen_parish.add(pkey)
                pid = (await session.execute(
                    text("""
                        INSERT INTO parishes (name, sub_county_id) VALUES (:name, :sub_county_id)
                        RETURNING id
                    """),
                    {"name": title_case(par), "sub_county_id": sub_id},
                )).scalar()
                await session.flush()
                parish_key_to_id[pkey] = str(pid)

        # One village per parish (dataset has no village names; use "Central" as placeholder)
        for parish_id in parish_key_to_id.values():
            await session.execute(
                text("INSERT INTO villages (name, parish_id) VALUES (:name, :parish_id)"),
                {"name": "Central", "parish_id": parish_id},
            )

        await session.commit()
        print(f"Inserted {len(county_key_to_id)} counties, {len(sub_key_to_id)} sub-counties, {len(parish_key_to_id)} parishes, {len(parish_key_to_id)} villages.")


if __name__ == "__main__":
    asyncio.run(run())

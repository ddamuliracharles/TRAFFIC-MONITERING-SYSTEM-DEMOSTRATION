#!/usr/bin/env python3
"""Generate 02_seed_admin_boundaries.sql with all Uganda regions and districts per spec."""

# Regions per Uganda_Infrastructure_GIS_Project.md §3 (Central, Northern, Eastern, Western, Kampala)
REGIONS = [
    ("a0000000-0000-0000-0000-000000000001", "Central"),
    ("a0000000-0000-0000-0000-000000000002", "Eastern"),
    ("a0000000-0000-0000-0000-000000000003", "Northern"),
    ("a0000000-0000-0000-0000-000000000004", "Western"),
    ("a0000000-0000-0000-0000-000000000005", "Kampala"),
]

# Districts by region (Wikipedia: Districts of Uganda). Code = first 3 letters.
CENTRAL = [
    "Buikwe", "Bukomansimbi", "Butambala", "Buvuma", "Gomba", "Kalangala", "Kalungu",
    "Kasanda", "Kayunga", "Kiboga", "Kyankwanzi", "Kyotera", "Luweero",
    "Lwengo", "Lyantonde", "Masaka", "Mityana", "Mpigi", "Mubende", "Mukono",
    "Nakaseke", "Nakasongola", "Rakai", "Sembabule", "Wakiso",
]
EASTERN = [
    "Amuria", "Budaka", "Bududa", "Bugiri", "Bugweri", "Bukedea", "Bukwo", "Bulambuli",
    "Busia", "Butaleja", "Butebo", "Buyende", "Iganga", "Jinja", "Kaberamaido", "Kalaki",
    "Kaliro", "Kamuli", "Kapchorwa", "Kapelebyong", "Katakwi", "Kibuku", "Kumi", "Kween",
    "Luuka", "Manafwa", "Mayuge", "Mbale", "Namayingo", "Namisindwa", "Namutumba",
    "Ngora", "Pallisa", "Serere", "Sironko", "Soroti", "Tororo",
]
NORTHERN = [
    "Abim", "Adjumani", "Agago", "Alebtong", "Amolatar", "Amudat", "Amuru", "Apac",
    "Arua", "Dokolo", "Gulu", "Kaabong", "Karenga", "Kitgum", "Koboko", "Kole", "Kotido",
    "Kwania", "Lamwo", "Lira", "Madi-Okollo", "Maracha", "Moroto", "Moyo", "Nabilatuk",
    "Nakapiripirit", "Napak", "Nebbi", "Nwoya", "Obongi", "Omoro", "Otuke", "Oyam",
    "Pader", "Pakwach", "Terego", "Yumbe", "Zombo",
]
WESTERN = [
    "Buhweju", "Buliisa", "Bundibugyo", "Bunyangabu", "Bushenyi", "Hoima", "Ibanda",
    "Isingiro", "Kabale", "Kabarole", "Kagadi", "Kakumiro", "Kamwenge", "Kanungu",
    "Kasese", "Kazo", "Kibaale", "Kikuube", "Kiruhura", "Kiryandongo", "Kisoro",
    "Kitagwenda", "Kyegegwa", "Kyenjojo", "Masindi", "Mbarara", "Mitooma", "Ntoroko",
    "Ntungamo", "Rubanda", "Rubirizi", "Rukiga", "Rukungiri", "Rwampara", "Sheema",
]

def code(name: str) -> str:
    return name[:3].upper() if len(name) >= 3 else name.upper().ljust(3)

def uuid_b(seq: int) -> str:
    return f"b0000000-0000-0000-0000-0000000000{seq:02x}"

def main():
    lines = [
        "-- Seed administrative hierarchy (run after migrations)",
        "-- All Uganda regions and districts per Uganda_Infrastructure_GIS_Project.md Section 3",
        "",
    ]
    # Regions
    lines.append("INSERT INTO regions (id, name) VALUES")
    lines.append("  " + ",\n  ".join(f"('{r[0]}', '{r[1]}')" for r in REGIONS))
    lines.append("ON CONFLICT (id) DO NOTHING;")
    lines.append("")
    # Districts
    idx = 1
    districts_rows = []
    # Kampala district first so id b...001 (county references it)
    for rid, rname in [("a0000000-0000-0000-0000-000000000005", "Kampala")]:
        for name in ["Kampala"]:
            did = uuid_b(idx)
            districts_rows.append(f"  ('{did}', '{name}', '{rid}', 'KLA')")
            idx += 1
    for rid, rname in REGIONS:
        if rname == "Kampala":
            continue
        if rname == "Central":
            names = CENTRAL
        elif rname == "Eastern":
            names = EASTERN
        elif rname == "Northern":
            names = NORTHERN
        else:  # Western
            names = WESTERN
        for name in names:
            did = uuid_b(idx)
            districts_rows.append(f"  ('{did}', '{name.replace(chr(39), chr(39)+chr(39))}', '{rid}', '{code(name)}')")
            idx += 1
    lines.append("INSERT INTO districts (id, name, region_id, district_code) VALUES")
    lines.append(",\n".join(districts_rows))
    lines.append("ON CONFLICT (id) DO NOTHING;")
    lines.append("")
    # Keep sample county/sub_county/parish/village for Kampala
    lines.extend([
        "INSERT INTO counties (id, name, district_id) VALUES",
        "  ('c0000000-0000-0000-0000-000000000001', 'Kampala Capital City', 'b0000000-0000-0000-0000-000000000001')",
        "ON CONFLICT (id) DO NOTHING;",
        "",
        "INSERT INTO sub_counties (id, name, county_id, sub_county_type) VALUES",
        "  ('d0000000-0000-0000-0000-000000000001', 'Central Division', 'c0000000-0000-0000-0000-000000000001', 'division')",
        "ON CONFLICT (id) DO NOTHING;",
        "",
        "INSERT INTO parishes (id, name, sub_county_id) VALUES",
        "  ('e0000000-0000-0000-0000-000000000001', 'Central Parish', 'd0000000-0000-0000-0000-000000000001')",
        "ON CONFLICT (id) DO NOTHING;",
        "",
        "INSERT INTO villages (id, name, parish_id, coordinates) VALUES",
        "  ('f0000000-0000-0000-0000-000000000001', 'Downtown', 'e0000000-0000-0000-0000-000000000001', ST_SetSRID(ST_MakePoint(32.5825, 0.3476), 4326))",
        "ON CONFLICT (id) DO NOTHING;",
    ])
    out = "\n".join(lines)
    # Fix Kampala district: it appears in Central and as own region. Use first occurrence (Central) for Kampala district id b...001
    # We have Kampala in CENTRAL and again in "Kampala" region. So Kampala district id = b000...01 (first district). Kampala region has 1 district "Kampala" - but that would duplicate. So: put Kampala district under Kampala region only; remove from Central. Then Central has 25, Kampala 1, Eastern 32, Northern 30, Western 26 = 114.
    # Regenerating: Central without Kampala = 25. Kampala region: Kampala = 1. Eastern 32, Northern 30, Western 26. Total 114.
    # So in the script remove Kampala from CENTRAL and keep Kampala region with just Kampala.
    print(out)

if __name__ == "__main__":
    main()

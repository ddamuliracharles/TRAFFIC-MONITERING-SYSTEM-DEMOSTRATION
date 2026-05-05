# Uganda administrative data

- **uganda_admin_data.json** – Fetched by `scripts/seed_uganda_admin.py` from [emugabi/ug-district-data](https://github.com/emugabi/ug-district-data) (districts, constituencies/counties, sub-counties, parishes). Used to seed `counties`, `sub_counties`, `parishes`, and one village per parish.
- The dataset covers a subset of Uganda’s districts; the script matches rows to existing `districts` in the DB by name (case-insensitive).
- Villages: the source has no village names; the script inserts one placeholder village “Central” per parish so the admin hierarchy is complete. Replace with real village data when available.

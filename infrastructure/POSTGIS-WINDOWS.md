# Install PostGIS on Windows (for existing PostgreSQL)

PostGIS is required for the UGIS database. You only need to do this once.

## Option 1: Run the helper script (easiest)

In PowerShell, from the project root:

```powershell
cd "C:\Users\MUMBERE COMPUTERS\Desktop\mowt"
.\infrastructure\install-postgis-windows.ps1
```

The script opens **Stack Builder**. Then:

1. Select your **PostgreSQL** server → **Next**
2. Under **Spatial Extensions**, check **PostGIS 3.x for PostgreSQL 15** (or the version shown) → **Next**
3. Accept the default install location → **Next**
4. When asked, enter your **postgres** user password → **Install**
5. Wait for it to finish → **Finish**

Then in **pgAdmin** (or psql), connect to your **ugis** database and run:

```sql
CREATE EXTENSION IF NOT EXISTS postgis;
```

---

## Option 2: Open Stack Builder yourself

1. Start Menu → **PostgreSQL 15** (or your version) → **Stack Builder**
2. Follow the same steps as in Option 1 (select server → Spatial Extensions → PostGIS → Next → password → Install).

---

## Option 3: Reinstall PostgreSQL with PostGIS included

If Stack Builder doesn’t list PostGIS or something fails:

1. Uninstall PostgreSQL from Windows Settings → Apps (optional; you can also keep it and try Option 1 first).
2. Download the **EDB** installer: https://www.enterprisedb.com/downloads/postgres-postgresql-downloads  
   Choose **PostgreSQL 15**, **Windows**, **x86-64**.
3. During setup, on **Select Components**, enable **PostGIS**.
4. Complete the installation, then create the **ugis** database and run:

   ```sql
   CREATE EXTENSION IF NOT EXISTS postgis;
   ```

---

After PostGIS is installed and the extension is created in **ugis**, run migrations and seed data from the main README.

# Uganda Infrastructure GIS Platform
## Full Project Specification — Roads & Railways Asset Management System

> **Project Name:** Uganda Infrastructure GIS (UGIS)
> **Version:** 1.0 Specification
> **Prepared For:** UNRA / Ministry of Works & Transport / District Engineers
> **Classification:** Government Planning & Maintenance Budgeting Tool

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Vision & Objectives](#2-vision--objectives)
3. [Administrative Hierarchy & Scope](#3-administrative-hierarchy--scope)
4. [System Architecture](#4-system-architecture)
5. [Data Models](#5-data-models)
   - 5.1 [Road Segment Data Model](#51-road-segment-data-model)
   - 5.2 [Railway Segment Data Model](#52-railway-segment-data-model)
   - 5.3 [Structures Data Model](#53-structures-data-model)
6. [Core Modules](#6-core-modules)
   - 6.1 [GIS Map Module](#61-gis-map-module)
   - 6.2 [Maintenance Management Module](#62-maintenance-management-module)
   - 6.3 [Budget & Financial Tracking Module](#63-budget--financial-tracking-module)
   - 6.4 [Traffic & Usage Module](#64-traffic--usage-module)
   - 6.5 [Reporting Module](#65-reporting-module)
   - 6.6 [Mobile Field Survey App](#66-mobile-field-survey-app)
7. [User Roles & Access Control](#7-user-roles--access-control)
8. [Integrations](#8-integrations)
9. [Technology Stack](#9-technology-stack)
10. [Database Schema](#10-database-schema)
11. [API Specification](#11-api-specification)
12. [Phased Development Plan](#12-phased-development-plan)
13. [Data Sources](#13-data-sources)
14. [Standards & Compliance](#14-standards--compliance)
15. [Appendices](#15-appendices)

---

## 1. Project Overview

The **Uganda Infrastructure GIS (UGIS)** is a national-scale, government-grade Geographic Information System that maps, classifies, tracks, and enables full lifecycle management of every road and railway in Uganda — from national highways down to village-level footpaths and tracks.

Unlike general-purpose mapping tools such as OpenStreetMap, UGIS is purpose-built for infrastructure asset management. Every road and railway segment is a **living asset record** carrying a complete data profile: physical characteristics, condition scores, maintenance history, budget expenditure, traffic data, environmental risk, and legal status. This record follows the asset from construction through rehabilitation and eventual reconstruction.

UGIS serves as the single authoritative national infrastructure inventory for:

- Uganda National Roads Authority (UNRA)
- Ministry of Works and Transport (MoWT)
- District Local Governments and District Engineers
- Ministry of Finance, Planning and Economic Development (MoFPED)
- Development partners and project financiers

---

## 2. Vision & Objectives

### Vision

A unified, always-current digital inventory of Uganda's entire road and railway network, enabling evidence-based infrastructure planning, transparent budget allocation, and measurable maintenance outcomes from the national to the village level.

### Strategic Objectives

| # | Objective | Outcome |
|---|---|---|
| 1 | Map 100% of Uganda's road and rail network with GPS accuracy | Complete national inventory |
| 2 | Tag every segment to its administrative unit down to parish level | Hierarchical planning capability |
| 3 | Record and track physical condition of all roads on a rolling cycle | Evidence-based maintenance prioritization |
| 4 | Link maintenance interventions to expenditure records | Financial accountability and VfM assessment |
| 5 | Identify and quantify infrastructure access gaps | Equity planning for underserved communities |
| 6 | Generate automated planning reports for all government levels | Reduced manual reporting burden |
| 7 | Integrate with national financial and land management systems | Single source of truth across GoU systems |

---

## 3. Administrative Hierarchy & Scope

### Uganda Administrative Structure (Drill-Down Order)

```
COUNTRY (Uganda)
  └── REGION (e.g., Central, Northern, Eastern, Western, Kampala)
        └── DISTRICT (e.g., Gulu, Mbarara, Jinja) [136 districts]
              └── COUNTY
                    └── SUB-COUNTY / TOWN COUNCIL / MUNICIPAL DIVISION
                          └── PARISH / WARD
                                └── VILLAGE / CELL / ZONE
```

Every road and railway segment in the system is tagged to its **lowest applicable administrative unit** (parish or village), enabling filtering, statistics, and reporting at any level of the hierarchy.

### Road Classification Scope

| Class | Description | Ownership | Est. Network km |
|---|---|---|---|
| Class A | National Highways (paved trunk roads) | UNRA | ~5,000 km |
| Class B | National Roads (paved/unpaved regional) | UNRA | ~5,000 km |
| Class C | District Roads (unpaved connectors) | District LG | ~20,000 km |
| Class D | Community Access Roads | Sub-county / Community | ~30,000 km |
| Urban Streets | Streets within gazetted urban areas | Municipal / City | ~8,000 km |
| Village Tracks | Earth tracks and footpaths (motorable) | Community | ~50,000 km+ |

### Railway Scope

| Line | Description | Status |
|---|---|---|
| Legacy Metre-Gauge | Kampala–Malaba, Kampala–Kasese branches | Partially operational / degraded |
| Standard Gauge Railway (SGR) | Mombasa–Kampala corridor | Under development |
| Proposed Lines | Various corridor studies | Planning stage |

---

## 4. System Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        UGIS PLATFORM                            │
├─────────────────┬───────────────────┬───────────────────────────┤
│   WEB GIS APP   │  ADMIN DASHBOARD  │     MOBILE FIELD APP      │
│  (Public + Gov) │  (Government Use) │  (Offline-Capable PWA)    │
├─────────────────┴───────────────────┴───────────────────────────┤
│                         REST API LAYER                          │
│              (FastAPI / Django REST Framework)                  │
├──────────────┬──────────────────┬───────────────────────────────┤
│  PostGIS DB  │   File Storage   │     Task Queue / Workers      │
│ (Spatial DB) │  (Photos/Docs)   │   (Celery + Redis)            │
├──────────────┴──────────────────┴───────────────────────────────┤
│                    INTEGRATION LAYER                            │
│     IFMS  |  URA  |  UBOS  |  UMet  |  MoL  |  NPA            │
└─────────────────────────────────────────────────────────────────┘
```

### Component Summary

| Component | Technology | Purpose |
|---|---|---|
| Web GIS Frontend | React + Mapbox GL JS | Interactive map and data views |
| Admin Dashboard | React + Recharts | Planning, reports, work orders |
| Mobile App | React Native / PWA | Offline field surveys |
| API Layer | FastAPI (Python) | All data operations |
| Spatial Database | PostgreSQL + PostGIS | Road/rail geometry + attributes |
| Routing Engine | pgRouting + OSRM | Path analysis and routing |
| File Storage | MinIO / S3-compatible | Survey photos, documents |
| Task Queue | Celery + Redis | Report generation, sync jobs |
| Tile Server | Martin / pg_tileserv | Vector map tiles |
| Authentication | Keycloak / JWT | Role-based access control |

---

## 5. Data Models

### 5.1 Road Segment Data Model

Each road is divided into **segments** at junctions or at 1km intervals. Every segment carries the following complete data profile:

---

#### 5.1.1 Identity & Classification

| Field | Type | Description | Example |
|---|---|---|---|
| `segment_id` | UUID | Unique system identifier | `a3f2-...` |
| `road_id` | VARCHAR(20) | Human-readable road code | `UG-A104` |
| `segment_code` | VARCHAR(30) | Segment-level code | `UG-A104-KLA-0023` |
| `road_name` | VARCHAR(200) | Official road name | `Kampala–Gulu Highway` |
| `road_number` | VARCHAR(20) | Official road number | `A104` |
| `road_class` | ENUM | Class A/B/C/D/Urban/Village | `A` |
| `ownership` | ENUM | UNRA / District / Municipal / Community | `UNRA` |
| `region` | FK → regions | Administrative region | `Northern` |
| `district` | FK → districts | District | `Gulu` |
| `county` | FK → counties | County | `Omoro` |
| `sub_county` | FK → sub_counties | Sub-county | `Lalogi` |
| `parish` | FK → parishes | Parish | `Palaro` |
| `village_start` | FK → villages | Village at start of segment | `Bolo` |
| `village_end` | FK → villages | Village at end of segment | `Lalogi` |
| `geometry` | LINESTRING (EPSG:4326) | GPS-accurate segment geometry | PostGIS geometry |
| `length_m` | DECIMAL | Surveyed length in metres | `1023.4` |
| `year_constructed` | INTEGER | Year of original construction | `1987` |
| `year_last_upgraded` | INTEGER | Year of most recent major upgrade | `2015` |
| `gazette_status` | BOOLEAN | Officially gazetted road | `true` |
| `gazette_reference` | VARCHAR(100) | Legal gazette reference number | `GoU Gazette Vol 12 No 4` |

---

#### 5.1.2 Physical Characteristics

| Field | Type | Description | Example |
|---|---|---|---|
| `surface_type` | ENUM | Tarmac / Concrete / Gravel / Murram / Earth / Unimproved | `Murram` |
| `carriageway_width_m` | DECIMAL | Width of travelled way in metres | `6.5` |
| `number_of_lanes` | INTEGER | Total number of lanes | `2` |
| `shoulder_type` | ENUM | Paved / Gravel / Earth / None | `Earth` |
| `shoulder_width_m` | DECIMAL | Shoulder width in metres | `1.0` |
| `drainage_type` | ENUM | Open Channel / Lined Channel / Piped / None | `Open Channel` |
| `terrain_class` | ENUM | Flat / Rolling / Hilly / Mountainous | `Rolling` |
| `altitude_min_m` | INTEGER | Minimum altitude along segment (metres ASL) | `1140` |
| `altitude_max_m` | INTEGER | Maximum altitude along segment (metres ASL) | `1280` |
| `design_speed_kmh` | INTEGER | Design speed in km/h | `80` |
| `max_axle_load_tonnes` | DECIMAL | Maximum permissible axle load | `8.2` |

---

#### 5.1.3 Condition Data

| Field | Type | Description | Example |
|---|---|---|---|
| `pci_score` | INTEGER | Pavement Condition Index (0–100) | `42` |
| `pci_rating` | ENUM | Very Good / Good / Fair / Poor / Very Poor / Failed | `Poor` |
| `iri_value` | DECIMAL | International Roughness Index (m/km) | `8.4` |
| `pothole_count` | INTEGER | Number of potholes in segment | `34` |
| `pothole_severity` | ENUM | Low / Medium / High | `High` |
| `rutting_depth_mm` | DECIMAL | Maximum rut depth in millimetres | `45.0` |
| `cracking_percent` | DECIMAL | % of surface area with cracking | `22.5` |
| `edge_failure_percent` | DECIMAL | % of edge with failure | `15.0` |
| `surface_erosion` | ENUM | None / Slight / Moderate / Severe | `Moderate` |
| `last_survey_date` | DATE | Date of most recent condition survey | `2024-03-15` |
| `surveyor_name` | VARCHAR(100) | Name of surveyor | `Eng. Okello James` |
| `surveyor_org` | VARCHAR(100) | Organization of surveyor | `UNRA Eastern Region` |
| `survey_method` | ENUM | Visual / Vehicle Sensor / Drone / Manual | `Visual` |
| `survey_photos` | ARRAY[UUID] | References to geotagged photo files | `[uuid1, uuid2...]` |
| `condition_notes` | TEXT | Free-text surveyor observations | `Severe potholes after Lalogi junction` |

---

#### 5.1.4 Environmental & Risk Factors

| Field | Type | Description | Example |
|---|---|---|---|
| `flood_risk` | ENUM | None / Seasonal / High / Very High | `Seasonal` |
| `months_impassable` | ARRAY[VARCHAR] | Months typically impassable | `["April", "May", "October"]` |
| `proximity_to_wetland` | BOOLEAN | Within 500m of a gazetted wetland | `true` |
| `proximity_to_river_m` | INTEGER | Distance to nearest river in metres | `120` |
| `soil_type` | ENUM | Laterite / Clay / Sandy / Rocky / Black Cotton | `Black Cotton` |
| `rainfall_zone` | ENUM | Low / Moderate / High / Very High | `High` |
| `landslide_risk` | ENUM | None / Low / Medium / High | `Low` |
| `erosion_risk` | ENUM | None / Low / Medium / High | `Medium` |

---

#### 5.1.5 Traffic Data

| Field | Type | Description | Example |
|---|---|---|---|
| `aadt` | INTEGER | Annual Average Daily Traffic (vehicles/day) | `3400` |
| `aadt_year` | INTEGER | Year of AADT measurement | `2023` |
| `pct_motorcycles` | DECIMAL | % of traffic that are motorcycles | `45.0` |
| `pct_light_vehicles` | DECIMAL | % light vehicles (cars, pickups) | `35.0` |
| `pct_medium_trucks` | DECIMAL | % medium trucks | `12.0` |
| `pct_heavy_trucks` | DECIMAL | % heavy trucks / articulated | `8.0` |
| `traffic_growth_rate` | DECIMAL | Annual traffic growth rate (%) | `4.5` |
| `overloading_incidents` | INTEGER | Overloading incidents recorded (annual) | `12` |

---

### 5.2 Railway Segment Data Model

| Field | Type | Description | Example |
|---|---|---|---|
| `segment_id` | UUID | Unique identifier | — |
| `line_name` | VARCHAR(200) | Official line name | `Uganda Railway Kampala–Malaba` |
| `segment_code` | VARCHAR(30) | Segment code | `UR-KLA-JJA-001` |
| `gauge_mm` | INTEGER | Track gauge in millimetres | `1000` (metre) or `1435` (standard) |
| `track_type` | ENUM | Single / Double / Proposed | `Single` |
| `operational_status` | ENUM | Operational / Degraded / Suspended / Abandoned / Under Construction | `Degraded` |
| `ownership` | VARCHAR(100) | Owning entity | `Uganda Railways Corporation` |
| `concessionaire` | VARCHAR(100) | Operating concessionaire if applicable | `Rift Valley Railways` |
| `max_speed_kmh` | INTEGER | Maximum permitted speed | `60` |
| `max_axle_load_tonnes` | DECIMAL | Maximum axle load | `18.0` |
| `track_condition` | ENUM | Good / Fair / Poor / Critical | `Poor` |
| `last_maintenance_date` | DATE | Date of last maintenance work | `2022-08-10` |
| `electrification` | BOOLEAN | Electrified line | `false` |
| `geometry` | LINESTRING | GPS geometry of track segment | PostGIS geometry |
| `district` | FK → districts | District | `Iganga` |
| `sub_county` | FK → sub_counties | Sub-county | — |
| `survey_photos` | ARRAY[UUID] | Track condition photos | — |
| `notes` | TEXT | Engineer notes | — |

#### Railway Stations Sub-Model

| Field | Type | Description |
|---|---|---|
| `station_id` | UUID | Unique identifier |
| `station_name` | VARCHAR(200) | Official station name |
| `line_id` | FK → railway_segments | Associated line |
| `district` | FK → districts | District |
| `sub_county` | FK → sub_counties | Sub-county |
| `coordinates` | POINT | GPS location |
| `platform_length_m` | INTEGER | Platform length |
| `platform_count` | INTEGER | Number of platforms |
| `facilities` | JSONB | Waiting area, toilets, ticketing, parking |
| `operational_status` | ENUM | Active / Closed / Proposed |
| `last_rehabilitation_year` | INTEGER | Year of last major works |

---

### 5.3 Structures Data Model

Every bridge, culvert, drift, and retaining wall is a child record linked to a road or railway segment.

#### Bridges

| Field | Type | Description |
|---|---|---|
| `structure_id` | UUID | Unique identifier |
| `parent_segment_id` | FK → road_segments or railway_segments | Parent road or rail |
| `structure_type` | ENUM | Bridge / Culvert / Drift / Retaining Wall / Guardrail |
| `name` | VARCHAR(200) | Bridge name if named |
| `coordinates` | POINT | GPS location |
| `span_m` | DECIMAL | Total span in metres |
| `width_m` | DECIMAL | Deck width in metres |
| `material` | ENUM | Concrete / Steel / Timber / Masonry / Composite |
| `load_limit_tonnes` | DECIMAL | Permitted load limit |
| `year_built` | INTEGER | Construction year |
| `condition_score` | INTEGER | 0–100 condition score |
| `last_inspection_date` | DATE | Last inspection date |
| `inspector_name` | VARCHAR(100) | Name of inspector |
| `inspection_photos` | ARRAY[UUID] | Photo records |
| `notes` | TEXT | Structural notes |

---

## 6. Core Modules

### 6.1 GIS Map Module

The primary interface for all users. An interactive web map with the following capabilities:

#### Map Layers (toggleable)

- Road network (colour-coded by class)
- Road condition overlay (green=Good, yellow=Fair, orange=Poor, red=Very Poor/Failed)
- Railway network (active / degraded / abandoned / proposed)
- Administrative boundaries (Region / District / Sub-county / Parish)
- Road reserves (legal right-of-way boundaries)
- Structures (bridges, culverts)
- Traffic count stations
- Flood risk overlay
- Satellite/aerial imagery basemap

#### Interaction Features

- Click any road segment → full attribute popup
- Click any bridge → structure record popup
- Administrative hierarchy filter panel (drill from country to village)
- Multi-criteria search: road name, road number, village name, district, condition score range
- Measurement tools (distance, area)
- Print map to PDF at defined scale
- Coordinate display and GPS go-to

#### Condition Heatmap

Visual colour gradient across the entire network showing current PCI scores, updatable by year to show deterioration trends over time.

---

### 6.2 Maintenance Management Module

#### Maintenance History

Every intervention recorded against a segment:

| Field | Description |
|---|---|
| `intervention_id` | Unique ID |
| `segment_id` | Road segment |
| `intervention_type` | Routine / Periodic / Rehabilitation / Reconstruction / Emergency |
| `intervention_subtype` | e.g., Pothole Patching, Resealing, Regravelling, Full Reconstruction |
| `start_date` | Works start date |
| `completion_date` | Works completion date |
| `contractor_name` | Contractor or force account |
| `contract_value_ugx` | Contract value in Uganda Shillings |
| `actual_cost_ugx` | Actual cost incurred |
| `funding_source` | GoU / World Bank / AfDB / JICA / EU / China EXIM / District Local Revenue |
| `works_description` | Detailed description of works |
| `pre_works_pci` | PCI score before works |
| `post_works_pci` | PCI score after works (from post-inspection) |
| `supervising_engineer` | Name of supervising engineer |
| `photos` | Before and after geotagged photos |
| `status` | Planned / Tendered / In Progress / Completed / Inspected / Defects Liability |

#### Maintenance Planning Tools

**Backlog Calculator**
Automatically flags segments requiring intervention based on:
- PCI threshold breach (configurable per road class)
- Number of years since last maintenance
- Traffic loading
- Flood risk multiplier

**Priority Ranking Engine**

Segments are ranked by a composite score:

```
Priority Score = (100 - PCI) × Traffic Weight × Strategic Importance × Flood Risk Factor
```

Produces a ranked list of segments by district and nationally, sortable by score, cost, or road class.

**Cost Estimation Engine**

Unit cost rates per intervention type and surface type, configurable by region:

| Intervention | Surface | Unit Cost (UGX/km) |
|---|---|---|
| Routine Grading | Murram/Earth | 8,000,000 |
| Pothole Patching | Tarmac | 25,000,000 |
| Regravelling | Murram | 180,000,000 |
| Resealing | Tarmac | 450,000,000 |
| Rehabilitation | Tarmac | 1,200,000,000 |
| Reconstruction | Tarmac | 3,500,000,000 |

Estimated cost = Unit cost × Segment length × Width adjustment factor

**Multi-Year Maintenance Plan**

- Input: Available budget by year (1, 3, or 5-year horizon)
- Output: Optimised maintenance schedule across the network fitting the budget
- Shows: Roads treated per year, forecast condition improvement, budget allocation by district
- Exportable as Excel or PDF for submission to MoFPED

**Budget Gap Analysis**

Compares:
- Total estimated backlog cost (all segments below PCI threshold)
- Available budget per district / nationally
- Gap in UGX and as percentage
- Visualised as bar chart per district

#### Work Orders

```
Work Order Lifecycle:
Identified → Planned → Approved → Tendered → Contract Awarded
→ Mobilisation → In Progress → Substantial Completion
→ Final Inspection → Defects Liability Period → Closed
```

Each work order links to: segment ID, contract, contractor, supervising engineer, budget line, and post-works condition survey.

---

### 6.3 Budget & Financial Tracking Module

| Feature | Description |
|---|---|
| Funding Source Tagging | Every expenditure record tagged to funding source |
| Expenditure by Segment | Full spend history per road segment |
| Expenditure by District | Aggregated spend per district per financial year |
| Cost Benchmarking | Cost per km by road class and intervention type, compared to national averages |
| Value for Money Assessment | Compare pre- and post-works PCI improvement per UGX spent |
| Procurement Tracker | Status of all ongoing contracts on a map |
| Budget Utilisation | Planned vs actual spend per programme |

---

### 6.4 Traffic & Usage Module

- AADT records per segment with year-on-year trend graph
- Vehicle classification charts (motorcycle, car, truck splits)
- Freight tonnage estimates on key corridors
- Overloading records (linked to weighbridge locations)
- Traffic growth projections (3, 5, 10-year forecasts)
- Pavement Life Prediction: using AADT + surface type + condition → estimates remaining service life and optimal intervention timing

---

### 6.5 Reporting Module

#### Automated Report Types

| Report | Target User | Frequency | Format |
|---|---|---|---|
| National Road Inventory Summary | Parliament / Ministry | Annual | PDF |
| District Road Condition Report | District Engineer | Quarterly | PDF + Excel |
| Maintenance Expenditure Report | Auditor General / MoFPED | Annual | PDF + Excel |
| Roads in Poor/Failed Condition Alert | UNRA Board | Monthly | PDF |
| Contractor Performance Report | UNRA Contracts Unit | Per Project | PDF |
| Flood Risk Roads Report | OPM / Disaster Risk | Seasonal (pre-rains) | PDF + Map |
| Budget Planning Spreadsheet | MoWT Budget Desk | Annual | Excel |
| Infrastructure Access Gap Report | NPA / Development Partners | Annual | PDF + GIS |
| Railway Condition Summary | Uganda Railways / MoWT | Semi-annual | PDF |
| Road Reserve Encroachment Report | MoWT Legal / Districts | Quarterly | PDF + Map |

All reports are generated directly from the live database — no manual compilation. Reports are downloadable and can be scheduled for automatic email delivery.

---

### 6.6 Mobile Field Survey App

A Progressive Web App (PWA) or React Native application for use by District Engineers, UNRA regional staff, and trained field surveyors.

#### Key Capabilities

| Feature | Description |
|---|---|
| Offline Mode | Full functionality without internet; syncs when back online |
| GPS Guidance | Navigate to assigned unsurveyed segments |
| Segment Survey Form | Structured dropdown and numeric fields per the data model |
| Photo Capture | Camera integration with automatic GPS metadata tagging |
| Photo minimum | 3 photos per segment: start, mid, end; plus defect close-ups |
| Voice Notes | Record verbal observations attached to a segment |
| Survey Queue | Shows list of segments assigned to this surveyor |
| Sync Status | Shows which records are pending upload |
| Survey History | View previously submitted surveys |
| Supervisor Review | Supervisors can approve or return surveys for correction |

#### Survey Workflow

```
1. Login → Assigned survey zone loaded
2. Navigate to first unvisited segment (GPS guided)
3. Confirm segment identity (segment code displayed)
4. Fill condition form (PCI indicators, surface distress checkboxes)
5. Photograph segment (min 3 photos, auto-tagged)
6. Add notes if needed
7. Submit → stored locally if offline
8. Move to next segment
9. On reconnection → all pending surveys upload automatically
```

---

## 7. User Roles & Access Control

| Role | View | Edit | Delete | Reports | Admin |
|---|---|---|---|---|---|
| System Administrator | All | All | All | All | Yes |
| UNRA National Engineer | National | National | No | National | No |
| UNRA Regional Engineer | Region | Region | No | Region | No |
| District Engineer | District | District | No | District | No |
| Municipal Engineer | Municipality | Municipality | No | Municipality | No |
| Ministry of Works (MoWT) | National | No | No | National | No |
| MoFPED Officer | Budget views | No | No | Financial | No |
| Contractor | Assigned segments | Works records only | No | No | No |
| Field Surveyor | Assigned zone | Survey forms only | No | No | No |
| Development Partner | National | No | No | Selected | No |
| Public User | Basic map only | No | No | No | No |

All authentication through Keycloak with JWT tokens. Two-factor authentication required for all government accounts.

---

## 8. Integrations

| System | Ministry/Agency | Integration Type | Data Exchanged |
|---|---|---|---|
| IFMS (Integrated Financial Management System) | MoFPED | API | Budget allocations, expenditure records |
| Uganda Revenue Authority (URA) | URA | API | Vehicle registration, weighbridge data |
| Uganda Bureau of Statistics (UBOS) | UBOS | Bulk import / API | Administrative boundary shapefiles, census data |
| Uganda Meteorological Authority (UMet) | UMet | API | Rainfall forecasts, flood warnings |
| Ministry of Lands (MoL) | MoL | API | Road reserve boundary data, land titles |
| National Planning Authority (NPA) | NPA | API | Development plan alignment, project registry |
| Uganda Police Force | UPF | Read API | Accident data on road segments |
| NWSC / REA | NWSC / REA | Read API | Utility asset locations along roads |

---

## 9. Technology Stack

### Backend

| Component | Technology | Rationale |
|---|---|---|
| API Framework | FastAPI (Python 3.11+) | High performance, async, OpenAPI auto-docs |
| Spatial Database | PostgreSQL 15 + PostGIS 3.4 | Industry standard spatial DB |
| Routing Engine | pgRouting + OSRM | Network analysis and shortest path |
| Task Queue | Celery + Redis | Async report generation, sync jobs |
| File Storage | MinIO (S3-compatible) | Survey photos, documents, exports |
| Tile Server | Martin (Rust-based pg_tileserv) | Vector tile serving from PostGIS |
| Authentication | Keycloak | Enterprise SSO, role management |
| Search | PostGIS full-text + ElasticSearch | Road/place name search |

### Frontend

| Component | Technology | Rationale |
|---|---|---|
| Web Map | React + Mapbox GL JS | High-performance WebGL map rendering |
| Dashboard | React + Recharts + shadcn/ui | Charts and data panels |
| Data Grid | AG Grid | Large tabular data handling |
| Mobile App | React Native / PWA | Cross-platform, offline-capable |
| State Management | Zustand | Lightweight global state |
| API Client | React Query (TanStack) | Caching and sync |

### DevOps & Infrastructure

| Component | Technology |
|---|---|
| Containerisation | Docker + Docker Compose |
| Orchestration | Kubernetes (production) |
| CI/CD | GitHub Actions |
| Hosting | Cloud VPS (AWS / Azure) or GoU Data Centre |
| Monitoring | Grafana + Prometheus |
| Backups | Automated daily PostGIS dumps to object storage |
| SSL | Let's Encrypt / GoU certificate |

---

## 10. Database Schema

### Core Tables

```sql
-- Administrative Boundaries
CREATE TABLE regions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    geometry GEOMETRY(MULTIPOLYGON, 4326)
);

CREATE TABLE districts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    region_id UUID REFERENCES regions(id),
    district_code VARCHAR(10),
    geometry GEOMETRY(MULTIPOLYGON, 4326)
);

CREATE TABLE counties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    district_id UUID REFERENCES districts(id),
    geometry GEOMETRY(MULTIPOLYGON, 4326)
);

CREATE TABLE sub_counties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    county_id UUID REFERENCES counties(id),
    sub_county_type VARCHAR(50), -- sub_county, town_council, division
    geometry GEOMETRY(MULTIPOLYGON, 4326)
);

CREATE TABLE parishes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    sub_county_id UUID REFERENCES sub_counties(id),
    geometry GEOMETRY(MULTIPOLYGON, 4326)
);

CREATE TABLE villages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    parish_id UUID REFERENCES parishes(id),
    coordinates GEOMETRY(POINT, 4326)
);

-- Road Segments
CREATE TABLE road_segments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    road_id VARCHAR(20) NOT NULL,
    segment_code VARCHAR(30) UNIQUE NOT NULL,
    road_name VARCHAR(200),
    road_number VARCHAR(20),
    road_class VARCHAR(20) CHECK (road_class IN ('A','B','C','D','Urban','Village')),
    ownership VARCHAR(50),
    region_id UUID REFERENCES regions(id),
    district_id UUID REFERENCES districts(id),
    county_id UUID REFERENCES counties(id),
    sub_county_id UUID REFERENCES sub_counties(id),
    parish_id UUID REFERENCES parishes(id),
    village_start_id UUID REFERENCES villages(id),
    village_end_id UUID REFERENCES villages(id),
    geometry GEOMETRY(LINESTRING, 4326) NOT NULL,
    length_m DECIMAL(10,2),
    year_constructed INTEGER,
    year_last_upgraded INTEGER,
    surface_type VARCHAR(30),
    carriageway_width_m DECIMAL(5,2),
    number_of_lanes INTEGER DEFAULT 2,
    shoulder_type VARCHAR(30),
    shoulder_width_m DECIMAL(5,2),
    terrain_class VARCHAR(20),
    altitude_min_m INTEGER,
    altitude_max_m INTEGER,
    design_speed_kmh INTEGER,
    max_axle_load_tonnes DECIMAL(5,2),
    flood_risk VARCHAR(20),
    months_impassable VARCHAR[] DEFAULT '{}',
    soil_type VARCHAR(50),
    rainfall_zone VARCHAR(20),
    gazette_status BOOLEAN DEFAULT false,
    gazette_reference VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Spatial Index
CREATE INDEX road_segments_geometry_idx ON road_segments USING GIST (geometry);
CREATE INDEX road_segments_district_idx ON road_segments (district_id);

-- Condition Surveys
CREATE TABLE condition_surveys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    segment_id UUID REFERENCES road_segments(id),
    survey_date DATE NOT NULL,
    pci_score INTEGER CHECK (pci_score BETWEEN 0 AND 100),
    iri_value DECIMAL(6,2),
    pothole_count INTEGER,
    pothole_severity VARCHAR(10),
    rutting_depth_mm DECIMAL(6,2),
    cracking_percent DECIMAL(5,2),
    edge_failure_percent DECIMAL(5,2),
    surface_erosion VARCHAR(20),
    surveyor_name VARCHAR(100),
    surveyor_org VARCHAR(100),
    survey_method VARCHAR(30),
    survey_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Maintenance Interventions
CREATE TABLE maintenance_interventions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    segment_id UUID REFERENCES road_segments(id),
    intervention_type VARCHAR(30),
    intervention_subtype VARCHAR(50),
    start_date DATE,
    completion_date DATE,
    contractor_name VARCHAR(200),
    contract_value_ugx BIGINT,
    actual_cost_ugx BIGINT,
    funding_source VARCHAR(100),
    works_description TEXT,
    pre_works_pci INTEGER,
    post_works_pci INTEGER,
    supervising_engineer VARCHAR(100),
    status VARCHAR(30),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Railway Segments
CREATE TABLE railway_segments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    line_name VARCHAR(200),
    segment_code VARCHAR(30) UNIQUE NOT NULL,
    gauge_mm INTEGER,
    track_type VARCHAR(20),
    operational_status VARCHAR(30),
    ownership VARCHAR(100),
    concessionaire VARCHAR(100),
    max_speed_kmh INTEGER,
    max_axle_load_tonnes DECIMAL(5,2),
    track_condition VARCHAR(20),
    last_maintenance_date DATE,
    electrification BOOLEAN DEFAULT false,
    district_id UUID REFERENCES districts(id),
    sub_county_id UUID REFERENCES sub_counties(id),
    geometry GEOMETRY(LINESTRING, 4326) NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Structures (Bridges, Culverts etc.)
CREATE TABLE structures (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    road_segment_id UUID REFERENCES road_segments(id),
    rail_segment_id UUID REFERENCES railway_segments(id),
    structure_type VARCHAR(30),
    name VARCHAR(200),
    coordinates GEOMETRY(POINT, 4326),
    span_m DECIMAL(8,2),
    width_m DECIMAL(6,2),
    material VARCHAR(30),
    load_limit_tonnes DECIMAL(6,2),
    year_built INTEGER,
    condition_score INTEGER,
    last_inspection_date DATE,
    inspector_name VARCHAR(100),
    notes TEXT
);

-- Survey Photos
CREATE TABLE survey_photos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    survey_id UUID REFERENCES condition_surveys(id),
    intervention_id UUID REFERENCES maintenance_interventions(id),
    structure_id UUID REFERENCES structures(id),
    file_path VARCHAR(500),
    coordinates GEOMETRY(POINT, 4326),
    captured_at TIMESTAMPTZ,
    photo_type VARCHAR(30) -- start / mid / end / defect / before / after
);

-- Traffic Counts
CREATE TABLE traffic_counts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    segment_id UUID REFERENCES road_segments(id),
    count_year INTEGER,
    aadt INTEGER,
    pct_motorcycles DECIMAL(5,2),
    pct_light_vehicles DECIMAL(5,2),
    pct_medium_trucks DECIMAL(5,2),
    pct_heavy_trucks DECIMAL(5,2),
    count_method VARCHAR(50),
    count_duration_days INTEGER
);
```

---

## 11. API Specification

### Base URL
```
https://api.ugis.go.ug/v1/
```

### Key Endpoints

#### Road Segments
```
GET    /roads                          List/filter road segments
GET    /roads/{segment_id}             Get single segment with full attributes
POST   /roads                          Create new segment (UNRA only)
PATCH  /roads/{segment_id}             Update segment attributes
GET    /roads/{segment_id}/condition   Get latest condition survey
GET    /roads/{segment_id}/history     Get full maintenance history
GET    /roads/{segment_id}/photos      Get all photos for segment
```

#### Administrative Filtering
```
GET    /districts/{district_id}/roads         All roads in a district
GET    /sub-counties/{id}/roads               All roads in sub-county
GET    /parishes/{id}/roads                   All roads in parish
GET    /villages/{id}/nearest-road            Nearest road to village
GET    /districts/{id}/statistics             Road stats summary for district
```

#### Condition Surveys
```
POST   /surveys                        Submit new condition survey
GET    /surveys?segment={id}           Get surveys for a segment
GET    /surveys/pending                Get segments not surveyed recently
```

#### Maintenance
```
GET    /maintenance                    List interventions (filterable)
POST   /maintenance                    Record new intervention
GET    /maintenance/backlog            Get prioritised maintenance backlog
POST   /maintenance/plan               Generate multi-year maintenance plan
GET    /maintenance/work-orders        List work orders
PATCH  /maintenance/work-orders/{id}   Update work order status
```

#### Reports
```
GET    /reports/district-condition/{district_id}    Generate district condition report
GET    /reports/national-inventory                  National road inventory
GET    /reports/budget-gap/{district_id}            Budget gap analysis
GET    /reports/flood-risk                          Flood risk roads report
```

#### Vector Tiles
```
GET    /tiles/roads/{z}/{x}/{y}.pbf               Road network tiles
GET    /tiles/railways/{z}/{x}/{y}.pbf             Railway network tiles
GET    /tiles/condition/{z}/{x}/{y}.pbf            Condition heatmap tiles
GET    /tiles/districts/{z}/{x}/{y}.pbf            Administrative boundary tiles
```

---

## 12. Phased Development Plan

### Phase 1 — Foundation (Months 1–6)
**Goal: Working map with Uganda's full road and rail network loaded**

- [ ] Set up PostGIS database and server infrastructure
- [ ] Import OSM Uganda road and railway data (GeoFabrik extract)
- [ ] Import UBOS administrative boundary shapefiles (all levels)
- [ ] Spatially join all roads to their administrative units
- [ ] Build basic web map (React + Mapbox GL JS) with layer controls
- [ ] Implement road classification colour-coding
- [ ] Deploy vector tile server
- [ ] User authentication system (Keycloak)
- [ ] Basic public-facing map live

**Deliverable:** Public-facing map showing full Uganda road and rail network, filterable by district.

---

### Phase 2 — Data Enrichment & Classification (Months 7–10)
**Goal: Full attribute data and administrative hierarchy drill-down**

- [ ] Data cleaning and UNRA road classification reconciliation
- [ ] Full administrative hierarchy filter panel (country → village)
- [ ] Road segment attribute editing interface (admin users)
- [ ] Physical characteristics data entry for Class A and B roads
- [ ] Road condition survey form (web + mobile)
- [ ] First national condition survey campaign (UNRA staff)
- [ ] Photo upload and storage system
- [ ] Structures (bridges/culverts) data model and entry forms
- [ ] Road reserve boundary layer (from UNRA/MoL data)

**Deliverable:** Complete attribute profiles for national and regional roads; condition data for Class A roads.

---

### Phase 3 — Maintenance & Budget Modules (Months 11–16)
**Goal: Full maintenance lifecycle management**

- [ ] Maintenance history data entry and import
- [ ] Backlog calculator and priority ranking engine
- [ ] Cost estimation engine with configurable unit rates
- [ ] Multi-year maintenance plan generator
- [ ] Budget gap analysis tool
- [ ] Work order management system
- [ ] Automated report generation (all report types)
- [ ] District Engineer dashboard
- [ ] UNRA national planning dashboard
- [ ] Export to Excel and PDF for all views

**Deliverable:** Operational maintenance planning tool for UNRA and all 136 districts.

---

### Phase 4 — Analysis, Traffic & Integrations (Months 17–22)
**Goal: Advanced analytics and system integrations**

- [ ] Traffic data module and AADT entry
- [ ] Pavement life prediction model
- [ ] pgRouting integration (shortest path, access analysis)
- [ ] Infrastructure access gap analysis (villages beyond X km from road)
- [ ] IFMS integration (budget and expenditure sync)
- [ ] UMet rainfall/flood data overlay
- [ ] MoL road reserve boundary verification workflow
- [ ] Public API for development partners

**Deliverable:** Full analytical capability; integration with GoU financial systems.

---

### Phase 5 — Mobile App & Crowdsourcing (Months 23–28)
**Goal: Real-time data collection and stakeholder engagement**

- [ ] Offline-capable mobile field survey app (React Native)
- [ ] GPS-guided survey workflow
- [ ] Supervisor approval workflow for field surveys
- [ ] Public road condition reporting (verified crowdsource)
- [ ] Rolling condition survey programme management
- [ ] Mobile work order management for site supervisors
- [ ] Training programme for District Engineers and surveyors

**Deliverable:** Nationwide field data collection system; live condition updates.

---

### Phase 6 — Scale, Optimise & Sustain (Months 29+)
**Goal: Full national rollout and institutional embedding**

- [ ] Condition survey coverage of all Class C and D roads
- [ ] Village track mapping campaigns (participatory GIS)
- [ ] Performance monitoring dashboards for MoWT
- [ ] Integration with NPA development planning cycle
- [ ] Annual data refresh automation
- [ ] Capacity building: UNRA and district staff trained
- [ ] Open data portal (selected datasets publicly downloadable)
- [ ] System handed to GoU for long-term operation and maintenance

---

## 13. Data Sources

| Dataset | Source | Format | Access |
|---|---|---|---|
| Uganda Road Network | OpenStreetMap (GeoFabrik) | Shapefile / GeoJSON | Free download |
| Uganda Railway Network | OpenStreetMap | Shapefile / GeoJSON | Free download |
| Administrative Boundaries (all levels) | Uganda Bureau of Statistics (UBOS) | Shapefile | Request from UBOS |
| Official Road Classification | Uganda National Roads Authority (UNRA) | GIS / Excel | MoU with UNRA |
| Road Inventory Data | UNRA Road Inventory | Excel / GIS | MoU with UNRA |
| Road Condition Data | UNRA Pavement Management System | Excel / GIS | MoU with UNRA |
| District Road Data | District Local Governments | Various | District-by-district |
| Railway Data | Uganda Railways Corporation | Various | MoU with URC |
| SGR Corridor Data | Ministry of Works / SGR Project | GIS | MoU with MoWT |
| Rainfall / Flood Data | Uganda Meteorological Authority | API | API access |
| Land Titles / Road Reserves | Ministry of Lands | GIS | MoU with MoL |
| Vehicle & Traffic Data | Uganda Revenue Authority | API | MoU with URA |
| Financial Data | MoFPED / IFMS | API | Integration agreement |
| Satellite Imagery | Maxar / Planet / Sentinel-2 | Raster | Commercial / Free |

---

## 14. Standards & Compliance

| Standard | Application |
|---|---|
| EPSG:4326 (WGS84) | All coordinate storage |
| EPSG:32636 (UTM Zone 36N) | Distance and area calculations |
| ISO 19115 | Geographic metadata standard |
| OGC WMS / WFS | Map service standards |
| UNRA Road Classification Guidelines | Road class definitions |
| Kenya/EAC Road Geometric Design Manual | Design standards reference |
| World Bank Pavement Condition Index (ASTM D6433) | PCI methodology |
| IRI (International Roughness Index) — World Bank TRL | Roughness measurement |
| Uganda Public Procurement and Disposal of Public Assets Act | Procurement compliance |
| National Information Technology Authority Uganda (NITA-U) | GoU ICT standards |
| Data Protection and Privacy Act 2019 (Uganda) | Personal data handling |

---

## 15. Appendices

### Appendix A — Road Class Definitions

| Class | Criteria |
|---|---|
| A | National Highways; connect international borders and major cities; paved |
| B | National Roads; connect district headquarters to Class A; mostly paved |
| C | District Roads; connect sub-county HQs; mostly gravel/murram |
| D | Community Access Roads; connect villages to higher network; earth/murram |
| Urban | Streets within gazetted urban areas and municipalities |
| Village | Earth tracks and unimproved paths in rural villages |

### Appendix B — PCI Rating Scale

| Score | Rating | Recommended Action |
|---|---|---|
| 86–100 | Very Good | Preventive maintenance only |
| 71–85 | Good | Routine maintenance |
| 56–70 | Fair | Minor periodic maintenance |
| 41–55 | Poor | Periodic maintenance required |
| 26–40 | Very Poor | Rehabilitation required |
| 11–25 | Serious | Major rehabilitation |
| 0–10 | Failed | Reconstruction required |

### Appendix C — IRI Rating Scale

| IRI (m/km) | Road Condition | Typical User Experience |
|---|---|---|
| < 2.0 | Very Good | Smooth highway |
| 2.0 – 4.0 | Good | Minor discomfort |
| 4.0 – 6.0 | Fair | Noticeable roughness |
| 6.0 – 8.0 | Poor | Significant discomfort |
| 8.0 – 12.0 | Very Poor | Slow speeds required |
| > 12.0 | Impassable | Vehicle damage risk |

### Appendix D — Glossary

| Term | Definition |
|---|---|
| AADT | Annual Average Daily Traffic — average number of vehicles per day over a full year |
| IRI | International Roughness Index — standardised measure of road roughness in m/km |
| PCI | Pavement Condition Index — 0–100 score of pavement structural condition |
| RAMS | Road Asset Management System |
| Right-of-Way | The legal land corridor reserved for a road or railway |
| Segment | A section of road between two junctions or at 1km intervals |
| VfM | Value for Money — ratio of benefit achieved to cost incurred |
| UNRA | Uganda National Roads Authority |
| MoWT | Ministry of Works and Transport |
| UBOS | Uganda Bureau of Statistics |
| GoU | Government of Uganda |
| IFMS | Integrated Financial Management System |
| MoFPED | Ministry of Finance, Planning and Economic Development |
| NPA | National Planning Authority |

---

*Document prepared for Uganda Infrastructure GIS (UGIS) Project*
*Version 1.0 — For stakeholder review and project initiation*
*All cost estimates in Uganda Shillings (UGX) at 2024 rates*

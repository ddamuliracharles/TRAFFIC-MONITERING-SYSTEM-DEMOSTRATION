# UGANDA INFRASTRUCTURE GIS PLATFORM (UGIS)
## National Road and Railway Asset Management System
### **PROJECT PROPOSAL DOCUMENT**

---

**PREPARED BY:**
Technology Implementation Unit
Ministry of Works and Transport (MoWT)
Republic of Uganda

**PREPARED FOR:**
The Honourable Minister of Works and Transport
The Executive Director, Uganda National Roads Authority (UNRA)
Ministry of Finance, Planning and Economic Development (MoFPED)

**DOCUMENT REFERENCE:** MoWT/UGIS/PROP/2025/001

**VERSION:** 1.0 — For Ministerial Review and Project Initiation Approval

**DATE:** March 2025

**CLASSIFICATION:** OFFICIAL — GOVERNMENT OF UGANDA PLANNING DOCUMENT

---

> *"An efficient transport infrastructure is the backbone of economic transformation. Without reliable data, we cannot plan, we cannot budget, and we cannot deliver."*
> — Uganda Vision 2040, Transport Sector Chapter

---

## DOCUMENT CONTROL

| Version | Date | Author | Description |
|---|---|---|---|
| 0.1 | Jan 2025 | MoWT GIS Unit | Initial draft |
| 0.2 | Feb 2025 | UNRA Planning | Technical review incorporated |
| 1.0 | Mar 2025 | MoWT/UNRA Joint | Final proposal for ministerial approval |

**Distribution List:**
- Office of the Minister, Ministry of Works and Transport
- Executive Director, Uganda National Roads Authority
- Director, Infrastructure, Ministry of Finance, Planning and Economic Development
- Director, National Planning Authority
- Commissioner, Urban Development, Ministry of Lands

---

## TABLE OF CONTENTS

1. [Executive Summary](#1-executive-summary)
2. [Problem Statement](#2-problem-statement)
3. [Proposed Solution](#3-proposed-solution)
4. [System Features and Capabilities](#4-system-features-and-capabilities)
5. [Technical Architecture](#5-technical-architecture)
6. [Data Coverage](#6-data-coverage)
7. [Implementation Plan](#7-implementation-plan)
8. [Budget and Cost Estimate](#8-budget-and-cost-estimate)
9. [Expected Benefits](#9-expected-benefits)
10. [Team and Roles](#10-team-and-roles)
11. [Risks and Mitigation](#11-risks-and-mitigation)
12. [Policy and Regulatory Alignment](#12-policy-and-regulatory-alignment)
13. [Appendices](#13-appendices)

---

## 1. EXECUTIVE SUMMARY

Uganda's road and railway network is the foundation of the national economy, enabling agricultural exports, connecting communities to markets and services, and supporting regional integration through the Northern and Central Corridors. Yet the institutions responsible for managing this network — the Uganda National Roads Authority (UNRA), the Ministry of Works and Transport (MoWT), and 136 District Local Governments — currently operate without a unified, real-time digital inventory of the assets they are mandated to maintain.

**The Problem:** Infrastructure data is fragmented across paper registers, disconnected spreadsheets, and outdated GIS files held by different organisations. Road condition surveys are infrequent, manual, and inconsistently recorded. Budget decisions worth hundreds of billions of Uganda Shillings (UGX) are made without reliable information on which roads are in what condition, where the maintenance backlog is most acute, or which interventions deliver the best value for money. The result is avoidable road deterioration, inefficient expenditure, and communities cut off from services for months each year due to impassable roads.

**The Solution:** The Uganda Infrastructure GIS Platform (UGIS) is a national-scale, government-owned Geographic Information System that maps, classifies, tracks, and enables full lifecycle management of every road and railway in Uganda — from national highways to village-level earth tracks. UGIS is a purpose-built asset management system accessible via web browser and mobile device, covering all 136 districts down to parish and village level.

**Key Capabilities:**
- Interactive national map of the complete road and railway network, colour-coded by condition
- Real-time condition monitoring using a rolling survey programme linked to a mobile field app
- Automated maintenance planning and budget optimisation tools
- Automated reports for Parliament, MoFPED, development partners, and district engineers
- Integration with the Integrated Financial Management System (IFMS) for financial accountability
- Role-based access for all levels of government from district engineer to cabinet minister

**Investment Required:** The total investment for UGIS over a 30-month development and rollout period is estimated at **UGX 14.85 billion**, comprising development, infrastructure, training, and the first two years of operation. This represents less than 0.5% of the annual national roads budget and will directly enable better allocation of the billions spent annually on road maintenance.

**Expected Impact:** UGIS will reduce the time required to produce national road condition reports from 6 months to 24 hours, save an estimated UGX 85 billion annually through better maintenance prioritisation, and reduce the number of communities cut off during rainy seasons by enabling pre-emptive maintenance of high-risk road segments.

This proposal seeks Ministerial approval to proceed to project initiation, procurement of the development team, and establishment of the UGIS Programme Management Unit.

---

## 2. PROBLEM STATEMENT

### 2.1 The National Infrastructure Data Crisis

Uganda's road network is one of the largest public assets owned by the Government of Uganda, with a replacement value estimated in excess of UGX 50 trillion. The network comprises an estimated 118,000 kilometres of roads of all classes, from international trunk highways to rural village tracks, as well as over 1,400 kilometres of railway. Managing this asset base requires accurate, current, and accessible data — yet Uganda currently lacks a unified system to provide it.

The absence of a national infrastructure information system is not a minor administrative gap. It is a fundamental governance failure that results in:

- **Uninformed budget decisions:** Annual road maintenance budgets of approximately UGX 1.5–2 trillion are allocated without reliable data on which roads most urgently need intervention, which districts have the largest maintenance backlogs, or which interventions provide the best return.
- **Undetected deterioration:** Roads deteriorate progressively. A road that costs UGX 180 million per kilometre to regravell when it has a Pavement Condition Index (PCI) of 45 (Poor) will cost UGX 1.2 billion per kilometre to rehabilitate if allowed to fall to PCI 25 (Very Poor) and UGX 3.5 billion per kilometre to reconstruct if it reaches failure. Without condition monitoring, deterioration goes undetected until it is catastrophically expensive to address.
- **Accountability gaps:** There is no reliable system to verify whether maintenance expenditure against contracted roads has actually improved road condition. Pre-works and post-works condition data are not systematically collected or linked to financial records.
- **Poor planning for development:** District development plans, investment decisions by the private sector, and project design by development partners cannot be properly informed without spatial data on road access.

### 2.2 Current State of Data Management

#### 2.2.1 Road Inventory Data

UNRA maintains a Road Inventory covering national (Class A and B) roads, primarily in Excel spreadsheets and isolated GIS files. However:

- The inventory is not updated in real time; data is often 2–5 years out of date.
- Coverage of district (Class C), community access (Class D), urban, and village roads is incomplete or non-existent.
- Administrative linkages — knowing which roads serve which sub-counties, parishes, and villages — are absent.
- Structural records (bridges, culverts) are held in separate systems by different departments with no spatial linkage to road segments.

#### 2.2.2 Road Condition Data

The UNRA Pavement Management System holds condition survey data for national roads, but:

- Surveys of Class A and B roads occur at 3–5 year intervals rather than the recommended annual cycle.
- Condition data for Class C and D roads — which form over 85% of the network by length — is virtually non-existent in any structured digital form.
- Survey data is stored in non-spatial formats that cannot be mapped or analysed geographically.
- Field surveyors use paper forms; data entry into systems is slow and prone to transcription error.
- The 136 District Local Governments each maintain their own records in formats that cannot be aggregated nationally.

#### 2.2.3 Maintenance and Financial Records

- Maintenance expenditure records are held in the Integrated Financial Management System (IFMS) by vote code, not by road segment — making it impossible to calculate expenditure per kilometre or assess value for money.
- Work orders, contractor records, and supervision reports are paper-based or held in individual engineers' files.
- There is no system to link financial expenditure to condition outcomes: the system cannot answer the question "Did this road improve after the UGX 800 million spent on it last year?"

#### 2.2.4 Railway Data

Uganda Railways Corporation (URC) data on the condition and operational status of the existing metre-gauge network is fragmented and largely paper-based. The Standard Gauge Railway (SGR) corridor is at planning stage, with data held separately by the SGR project unit. There is no unified spatial inventory of railway infrastructure.

### 2.3 Consequences of the Data Gap

The consequences of this data gap are measurable and serious:

| Consequence | Estimated Impact |
|---|---|
| Emergency road repairs due to deferred preventive maintenance | UGX 200–400 billion annually in avoidable costs |
| Communities cut off during rainy seasons | Over 2 million people annually affected in high-flood-risk areas |
| Parliament reporting delays | National Road Condition Report takes 4–6 months to compile |
| Misspent maintenance budgets | Estimated 15–25% of maintenance expenditure on lower-priority roads |
| Inability to attract infrastructure financing | Development partners require spatial data for project design |
| Procurement fraud risk | No system to verify works quality against expenditure |

### 2.4 Evidence from Similar Countries

Regional and international experience confirms that national road asset management systems deliver substantial returns. The Kenya Roads Board implemented a GIS-linked Road Asset Management System that reduced the maintenance backlog assessment time from 12 months to 3 weeks and improved budget utilisation efficiency by an estimated 18%. Tanzania's TANROADS Road Database System enabled the identification of a 35% over-estimation in rehabilitation costs through cost benchmarking — saving an estimated USD 45 million over five years. Rwanda's Roads Management and Financing Authority used its national road database to attract an additional USD 200 million in development partner financing by demonstrating evidence-based planning.

Uganda's own Third Northern Uganda Social Action Fund (NUSAF3) noted in its 2022 completion report that the absence of reliable road condition data in northern Uganda districts was the primary cause of sub-optimal targeting of community access road investments.

### 2.5 Policy Mandate

The development of a national infrastructure GIS is not merely desirable — it is mandated by existing government policy:

- **Uganda Vision 2040** commits to a "modern, safe, and efficient transport system" as a prerequisite for the planned transformation to a middle-income country. This is impossible without evidence-based infrastructure management.
- **The Third National Development Plan (NDP III) 2020/21 – 2024/25** includes infrastructure data management as a cross-cutting enabler for the transport sector, noting the need for "a comprehensive national infrastructure inventory."
- **The Uganda National Roads Authority Act, Cap 208** requires UNRA to "maintain an inventory of the national road network" — a legal obligation currently being met only partially.
- **The National Information Technology Policy (2019)** mandates government agencies to develop digital systems to improve service delivery and public resource management.
- **The Public Finance Management Act 2015** requires evidence-based budget justification — a standard that cannot be met for road maintenance without reliable condition and cost data.

---

## 3. PROPOSED SOLUTION

### 3.1 What is UGIS?

The **Uganda Infrastructure GIS Platform (UGIS)** is a national-scale, government-grade Geographic Information System purpose-built for infrastructure asset management. It is not a general-purpose mapping tool but a complete operational system for managing the full lifecycle of every road and railway in Uganda.

UGIS treats every road segment and railway section as a **living asset record** — a digital twin of the physical infrastructure that carries its complete data profile through time: identity, physical characteristics, condition scores, maintenance history, financial expenditure, traffic data, environmental risk, and legal status.

The system is accessible via standard web browser (no specialist GIS software required), operates at national scale across all 136 districts, and includes a mobile application for offline field data collection.

### 3.2 Who UGIS Serves

| Stakeholder | How UGIS Serves Them |
|---|---|
| **MoWT Minister / Cabinet** | Dashboard with national network condition, budget utilisation, and key performance indicators |
| **UNRA Executive** | National planning tools, maintenance backlog, contractor performance |
| **UNRA Regional Engineers** | Regional road inventory, work order management, field survey coordination |
| **District Engineers (136)** | District road map, condition surveys, maintenance planning, budget allocation |
| **MoFPED Budget Directorate** | Evidence-based budget submissions with condition data and maintenance costs |
| **National Planning Authority** | Infrastructure access gap analysis for development planning |
| **Parliament / PAC** | Automated annual road condition and expenditure reports |
| **Development Partners** | Open spatial data for project design; progress monitoring dashboards |
| **Uganda Railways Corporation** | Railway condition inventory and maintenance records |
| **Field Surveyors** | Mobile app for offline condition surveys with GPS guidance |
| **General Public** | Basic map viewer showing road network and condition |

### 3.3 Core Design Principles

**1. Government Ownership:** UGIS is designed from the outset to be owned, operated, and maintained by GoU institutions — primarily MoWT and UNRA. The system uses open-source components where possible to avoid vendor lock-in and reduce long-term licensing costs.

**2. Spatial First:** Every data record — roads, surveys, interventions, expenditure, structures — is spatially located. This enables map-based analysis, geographic filtering, and spatial reporting that text-based systems cannot provide.

**3. Hierarchical Administration:** The system reflects Uganda's administrative structure down to village level, enabling data entry, filtering, and reporting at any level from the village to the national.

**4. Evidence for Accountability:** The system is designed to close the loop between expenditure and outcomes — every shilling spent on road maintenance must be linked to a road segment, and the condition of that segment before and after the works must be recorded.

**5. Accessibility:** The web interface requires only a browser and internet connection. The mobile app works offline in areas with poor connectivity, syncing data when connectivity is restored. No specialist GIS knowledge is required for operational use.

**6. Scalability:** The architecture is designed to handle the full Uganda road network (118,000+ km) with thousands of concurrent users and to be extended to additional infrastructure sectors in the future.

---

## 4. SYSTEM FEATURES AND CAPABILITIES

### 4.1 Module Overview

UGIS comprises six integrated operational modules, a user management system, and a public-facing map portal.

```
┌─────────────────────────────────────────────────────────────────┐
│                      UGIS MODULE OVERVIEW                        │
├──────────────┬───────────────┬──────────────┬───────────────────┤
│  GIS MAP     │  MAINTENANCE  │   BUDGET &   │   CONDITION       │
│  VIEWER      │  PLANNING     │  FINANCIAL   │   SURVEYS         │
├──────────────┼───────────────┼──────────────┼───────────────────┤
│  REPORTS     │  USER         │  MOBILE      │   INTEGRATIONS    │
│  GENERATION  │  MANAGEMENT   │  FIELD APP   │   LAYER           │
└──────────────┴───────────────┴──────────────┴───────────────────┘
```

### 4.2 Module 1 — GIS Map Viewer

The interactive national map is the primary interface for all users. It provides:

**Map Layers (all toggleable):**
- Road network colour-coded by classification (Class A/B/C/D/Urban/Village)
- Road condition overlay: Green (Very Good/Good), Yellow (Fair), Orange (Poor), Red (Very Poor/Failed)
- Railway network: Active / Degraded / Abandoned / Proposed / Under Construction
- Administrative boundaries at all levels (Region, District, County, Sub-county, Parish)
- Road legal reserves (right-of-way boundaries)
- Structures: Bridges, culverts, drifts (colour-coded by condition score)
- Traffic count stations with AADT values
- Flood risk overlay (seasonal / high / very high risk areas)
- Satellite and aerial imagery basemap

**Interaction Features:**
- Click any road segment → full attribute popup with condition score, traffic data, maintenance history, and photographs
- Click any bridge → full structure record with last inspection date and load limit
- Administrative hierarchy filter panel — drill from national level down to individual village
- Multi-criteria search: road name, road number, district, sub-county, village, condition score range, road class
- Measurement tools (distance, area)
- Print-to-PDF at defined scale for field use and reporting
- Export selected area as GeoJSON or Shapefile

**Condition Heatmap:** A visual colour gradient showing PCI scores across the entire national network, with a time slider to display deterioration trends year by year.

### 4.3 Module 2 — Maintenance Planning

**Maintenance History Recording:** Every maintenance intervention is recorded against its road segment, including works type, contractor, contract value, actual cost, funding source, supervising engineer, and before/after condition scores.

**Backlog Calculator:** Automatically identifies all segments requiring intervention based on:
- PCI score below the threshold for the road class (configurable)
- Number of years since last maintenance exceeds the standard cycle
- Flood risk multiplier (high-risk segments prioritised)
- Strategic importance weighting (trunk roads, hospital/school access roads)

**Priority Ranking Engine:** Segments ranked by composite score:
```
Priority Score = (100 − PCI) × Traffic Weight × Strategic Importance × Flood Risk Factor
```

**Cost Estimation Engine:** Unit cost rates per intervention type, configurable by region, applied automatically to generate total estimated cost for any programme of works.

| Intervention Type | Surface Type | Unit Cost (UGX/km) |
|---|---|---|
| Routine Grading | Murram / Earth | 8,000,000 |
| Routine Patching | Tarmac | 25,000,000 |
| Regravelling | Murram | 180,000,000 |
| Resealing | Tarmac | 450,000,000 |
| Rehabilitation | Tarmac | 1,200,000,000 |
| Full Reconstruction | Tarmac | 3,500,000,000 |

**Multi-Year Maintenance Plan Generator:**
- Input: Available budget by year (1, 3, or 5-year horizon)
- Output: Optimised works schedule fitting the budget, maximising total PCI improvement
- Exportable as Excel for MoFPED budget submission or PDF for Board approval

**Budget Gap Analysis:** Compares the total estimated backlog cost against available budget, showing the gap per district and nationally as a bar chart and table, suitable for direct use in Parliamentary budget presentations.

**Work Order Management:** Full work order lifecycle tracking:
```
Identified → Planned → Approved → Tendered → Contract Awarded
→ Mobilisation → In Progress → Substantial Completion
→ Final Inspection → Defects Liability Period → Closed
```

### 4.4 Module 3 — Budget and Financial Tracking

| Feature | Description |
|---|---|
| Funding Source Tagging | Every expenditure tagged to GoU, World Bank, AfDB, JICA, EU, China EXIM, or District Local Revenue |
| Expenditure per Segment | Full spend history per road segment linked to condition data |
| Expenditure per District | Aggregated spend per district per financial year |
| Cost Benchmarking | Cost per km versus national averages by road class and intervention type |
| Value for Money Assessment | PCI improvement per UGX billion spent — comparable across districts and contractors |
| Procurement Status Map | Live map of all contracts showing on-time / delayed / completed status |
| Budget Utilisation Dashboard | Planned vs actual spend per programme and district |

### 4.5 Module 4 — Condition Surveys

**Survey Form:** Structured digital forms capturing the full condition data profile per segment:
- Pavement Condition Index (PCI) indicators (ASTM D6433 methodology)
- International Roughness Index (IRI) measurement (World Bank TRL standard)
- Pothole count, severity, and distribution
- Rutting depth (mm), cracking percentage, edge failure percentage
- Surface erosion classification
- Drainage condition assessment
- GPS-tagged photographs (minimum 3 per segment: start, mid-point, end; additional for specific defects)

**Survey Schedule Management:** Shows all segments by district with date of last survey; flags segments overdue for re-survey based on road class (national roads: annual; district roads: 2-yearly; community roads: 3-yearly).

**Quality Assurance:** Supervisors review submitted surveys before they update the live database, with ability to return surveys for correction or supplementary photos.

### 4.6 Module 5 — Reports Generation

All reports are generated directly from the live database — no manual compilation required. Reports include:

| Report Title | Target Recipient | Frequency | Format |
|---|---|---|---|
| National Road Inventory Summary | Parliament, MoWT | Annual | PDF |
| District Road Condition Report | District Engineers (136) | Quarterly | PDF + Excel |
| Maintenance Expenditure Report | Auditor General, MoFPED | Annual | PDF + Excel |
| Roads in Poor/Failed Condition Alert | UNRA Board | Monthly | PDF |
| Contractor Performance Report | UNRA Contracts Unit | Per project | PDF |
| Flood Risk Roads Report | OPM / Disaster Risk Unit | Pre-rainy season | PDF + Map |
| Budget Planning Spreadsheet | MoWT Budget Desk | Annual | Excel |
| Infrastructure Access Gap Report | NPA, Development Partners | Annual | PDF + GIS |
| Railway Condition Summary | URC, MoWT | Semi-annual | PDF |
| Road Reserve Encroachment Report | MoWT Legal, Districts | Quarterly | PDF + Map |

Reports are downloadable on demand and can be scheduled for automatic email delivery to defined recipients.

### 4.7 Module 6 — Mobile Field Survey Application

An offline-capable Progressive Web App (PWA) for use by field surveyors, district engineers, and UNRA regional staff in areas with limited or no connectivity.

**Key Features:**

| Feature | Description |
|---|---|
| Offline Operation | Full functionality without internet; all data stored locally and synced on reconnection |
| GPS Navigation | Navigate to next assigned unsurveyed segment with turn-by-turn guidance |
| Structured Survey Form | Dropdowns, numeric fields, and condition checklists matching the full data model |
| Photo Capture | Automatic GPS and timestamp tagging of all photographs |
| Voice Notes | Audio recording attached to segment record |
| Survey Queue | List of segments assigned to the surveyor by supervisor |
| Sync Status | Clear indicator of which records are pending upload |
| Supervisor Approval | Remote review and approval of submitted surveys |

### 4.8 User Management

Role-based access control ensuring data security and appropriate permissions at every level of government, from the System Administrator to the Field Surveyor and Contractor. All government accounts require two-factor authentication. All user actions are logged with timestamps for audit purposes.

---

## 5. TECHNICAL ARCHITECTURE

### 5.1 Architecture Overview

UGIS is built on a modern, open-standards web architecture that separates concerns between the database, API, and user-facing applications. All components are containerised for portability and can be hosted on cloud infrastructure or the GoU Data Centre.

```
┌─────────────────────────────────────────────────────────────────┐
│                         UGIS PLATFORM                            │
├─────────────────┬───────────────────┬───────────────────────────┤
│   WEB GIS APP   │  ADMIN DASHBOARD  │    MOBILE FIELD APP       │
│  (React/Mapbox) │  (React/Recharts) │  (React Native / PWA)     │
├─────────────────┴───────────────────┴───────────────────────────┤
│                        REST API LAYER                            │
│                      FastAPI (Python)                            │
│               OpenAPI 3.0 Auto-documented Endpoints             │
├──────────────┬──────────────────┬───────────────────────────────┤
│  PostGIS DB  │   File Storage   │    Task Queue / Workers       │
│ (PostgreSQL  │  (MinIO / S3)    │    (Celery + Redis)           │
│  + PostGIS)  │  Survey Photos   │    Report Generation          │
├──────────────┴──────────────────┴───────────────────────────────┤
│                       INTEGRATION LAYER                          │
│      IFMS  |  URA  |  UBOS  |  UMet  |  MoL  |  NPA           │
├─────────────────────────────────────────────────────────────────┤
│                  INFRASTRUCTURE LAYER                            │
│        Docker + Kubernetes | Grafana + Prometheus Monitoring     │
│     Cloud VPS (AWS / Azure) or GoU Data Centre (NITA-U)        │
└─────────────────────────────────────────────────────────────────┘
```

### 5.2 Component Technology Selection

#### Database Layer

| Component | Technology | Justification |
|---|---|---|
| Relational Database | **PostgreSQL 15** | Industry standard open-source RDBMS; no licensing cost; robust for government data |
| Spatial Extension | **PostGIS 3.4** | De facto standard for spatial databases; supports OGC geometry types; used by UBOS, NEMA, and most GoU GIS systems |
| Routing Engine | **pgRouting 3.4** | Network analysis for road connectivity and access gap calculations |
| Tile Server | **Martin (Rust)** | High-performance vector tile generation directly from PostGIS |

All coordinate data is stored in **EPSG:4326 (WGS84)** for interchange compatibility, with calculations performed in **EPSG:32636 (UTM Zone 36N)** for metric accuracy, consistent with the standards mandated by the **Uganda National Bureau of Standards (UNBS)** and the **Survey Act Cap 232**.

#### Backend Layer

| Component | Technology | Justification |
|---|---|---|
| API Framework | **FastAPI (Python 3.11+)** | High performance async API; automatic OpenAPI documentation; widely supported |
| Task Queue | **Celery + Redis** | Asynchronous report generation and data sync jobs |
| File Storage | **MinIO (S3-compatible)** | Self-hosted object storage for survey photos and documents; compatible with AWS S3 for cloud deployment |
| Authentication | **Keycloak** | Enterprise identity management with SAML/OIDC support; compatible with GoU single sign-on initiatives |
| Search | **PostGIS full-text search** | Road and place name search without additional licensing |

#### Frontend Layer

| Component | Technology | Justification |
|---|---|---|
| Web Map | **React + Mapbox GL JS** | Industry-leading WebGL map rendering capable of rendering 100,000+ road segments at interactive frame rates |
| Dashboard | **React + Recharts + shadcn/ui** | Modern, accessible component library; charts for condition trends and budget analysis |
| Data Grid | **AG Grid (Community)** | High-performance tabular data display for large road inventories |
| Mobile App | **React Native / PWA** | Cross-platform (iOS and Android); offline capability with service worker; GPS access |
| State Management | **Zustand** | Lightweight and performant for complex map state |
| API Client | **TanStack Query** | Caching, synchronisation, and optimistic updates |

#### Infrastructure and DevOps

| Component | Technology |
|---|---|
| Containerisation | Docker + Docker Compose |
| Orchestration | Kubernetes (production environment) |
| CI/CD Pipeline | GitHub Actions |
| Monitoring | Grafana + Prometheus |
| Backup | Automated daily PostGIS dumps to object storage with 30-day retention |
| SSL/TLS | Let's Encrypt (development) / GoU PKI Certificate (production) |
| Hosting | Cloud VPS (AWS / Azure) or NITA-U Government Data Centre |

### 5.3 Hosting Requirements

**Minimum Production Server Specification:**

| Resource | Specification |
|---|---|
| CPU | 16 vCPUs (expandable) |
| RAM | 64 GB |
| Storage (Database) | 2 TB SSD NVMe |
| Storage (Files/Photos) | 10 TB object storage (expandable) |
| Network | 1 Gbps uplink |
| Backup | Replicated to secondary location |
| Availability | 99.5% uptime SLA |
| Locations | Primary: Kampala (NITA-U or cloud) + DR: Secondary data centre |

**Internet Connectivity:** The web application requires broadband connectivity for best performance. A lightweight mobile-optimised interface and offline-capable mobile app ensure usability in areas with limited bandwidth. Minimum recommended bandwidth for field tablet use: 1 Mbps.

### 5.4 System Integrations

| External System | Agency | Integration Method | Data Exchanged |
|---|---|---|---|
| Integrated Financial Management System (IFMS) | MoFPED | REST API | Budget allocations, expenditure records linked to road segments |
| Uganda Revenue Authority | URA | REST API | Vehicle registration data, weighbridge overloading records |
| Uganda Bureau of Statistics | UBOS | Bulk import / API | Administrative boundary shapefiles; census population data |
| Uganda Meteorological Authority | UMet | REST API | Rainfall forecasts; flood warnings overlaid on road network |
| Ministry of Lands | MoL | REST API | Road reserve legal boundaries; land title data along corridors |
| National Planning Authority | NPA | REST API | Development plan project registry; alignment with NDP investments |
| Uganda Police Force | UPF | Read API | Accident records per road segment for safety analysis |
| National Water and Sewerage Corporation / REA | NWSC / REA | Read API | Utility asset locations along road corridors |

### 5.5 Security Architecture

- All data in transit encrypted via TLS 1.3
- All data at rest encrypted using AES-256
- Role-based access control (RBAC) enforced at API level — not only at the UI
- Two-factor authentication (2FA) mandatory for all government user accounts
- Full audit log of all create, update, and delete operations with user identity and timestamp
- Penetration testing required before production launch; annual security audits thereafter
- Compliance with the **Uganda Data Protection and Privacy Act 2019** and **NITA-U Government of Uganda Information Security Policy 2014**

---

## 6. DATA COVERAGE

### 6.1 Road Network Coverage

UGIS covers Uganda's complete road network across all six road classifications:

| Road Class | Description | Ownership | Estimated Network Length |
|---|---|---|---|
| **Class A** | National Highways — paved trunk roads connecting international borders and major cities | Uganda National Roads Authority (UNRA) | ~5,000 km |
| **Class B** | National Roads — paved or unpaved regional connectors between district headquarters | Uganda National Roads Authority (UNRA) | ~5,000 km |
| **Class C** | District Roads — unpaved connectors between sub-county headquarters | District Local Governments | ~20,000 km |
| **Class D** | Community Access Roads — earth or murram tracks connecting villages to the higher network | Sub-county / Community | ~30,000 km |
| **Urban Streets** | Streets within gazetted urban areas, municipalities, and city divisions | Municipal / City Authorities | ~8,000 km |
| **Village Tracks** | Earth tracks and motorable footpaths in rural villages | Community / Informal | ~50,000 km+ |
| **TOTAL** | | | **~118,000 km** |

Data for Class A and B roads will be sourced from the UNRA Road Inventory under a data sharing MoU. Data for Class C and D roads will be sourced from a combination of OpenStreetMap (OSM) Uganda extract (via GeoFabrik), UBOS administrative datasets, and field verification campaigns. Village track data will be progressively captured through participatory GIS mapping in Phase 6.

### 6.2 Railway Network Coverage

| Line | Description | Current Status | Length |
|---|---|---|---|
| Legacy Metre-Gauge — Central Line | Kampala–Malaba branch | Partially operational / severely degraded | ~320 km |
| Legacy Metre-Gauge — Western Line | Kampala–Kasese branch | Largely suspended | ~350 km |
| Legacy Metre-Gauge — Eastern Extension | Tororo–Pakwach branch | Suspended / abandoned sections | ~400 km |
| Standard Gauge Railway (SGR) | Mombasa–Kampala corridor (Uganda section) | Under development / planning | ~270 km |
| Proposed Lines | Kampala–Kigali, Kampala–Juba, and other corridor studies | Planning stage | TBD |

Railway segment data will be collected in partnership with Uganda Railways Corporation (URC) and the SGR Project Unit under MoWT, with GPS field verification of line geometry and condition.

### 6.3 Administrative Boundary Coverage

UGIS covers Uganda's complete administrative hierarchy:

```
COUNTRY (Uganda — 1)
  └── REGIONS (Central, Eastern, Northern, Western, Kampala — 5)
        └── DISTRICTS (136 districts)
              └── COUNTIES (~190)
                    └── SUB-COUNTIES / TOWN COUNCILS / DIVISIONS (~2,000)
                          └── PARISHES / WARDS (~10,000)
                                └── VILLAGES / CELLS / ZONES (~60,000)
```

Administrative boundary shapefiles will be sourced from UBOS under a data sharing agreement. Every road segment in UGIS is spatially joined to its lowest applicable administrative unit (parish or village level), enabling filtering, statistics, and automated report generation at any level of the hierarchy.

### 6.4 Structures Coverage

All road and railway structures are recorded in UGIS as child records of their parent segment:

- **Bridges:** All bridges on Class A and B roads; progressive coverage of lower classes
- **Culverts:** Major culverts (diameter > 900mm) on national and district roads
- **Drifts and causeways:** All identified crossings on road network
- **Retaining walls:** On surveyed segments with known structural issues
- **Railway stations and sidings:** All stations on the URC network

### 6.5 Data Quality Standards

All spatial data in UGIS must meet minimum quality standards:

| Quality Dimension | Standard |
|---|---|
| Positional accuracy | ±10 metres for road centrelines (GPS survey); ±50 metres for digitised village tracks |
| Completeness | 100% of Class A and B roads; progressive completion for lower classes |
| Temporal currency | National roads: maximum 12-month lag; District roads: maximum 24-month lag |
| Metadata | ISO 19115 geographic metadata standard for all datasets |
| Coordinate reference system | EPSG:4326 (WGS84) for storage; EPSG:32636 (UTM 36N) for calculation |

---

## 7. IMPLEMENTATION PLAN

### 7.1 Implementation Approach

UGIS will be implemented in six phases over 29+ months, following an iterative delivery model that puts a working system in the hands of users as early as Month 6 and progressively adds capability. Each phase concludes with a defined deliverable that can be demonstrated to stakeholders before the next phase is approved.

### 7.2 Phase Summary Timeline

```
MONTH:  1    6    10   16   22   28   29+
        |    |    |    |    |    |    |
Phase 1:█████|    |    |    |    |    |
Phase 2:     |████|    |    |    |    |
Phase 3:          |████████|    |    |
Phase 4:               |████████|   |
Phase 5:                    |███████|
Phase 6:                         |████→ ongoing
```

### 7.3 Phase 1 — Foundation and Network Map (Months 1–6)

**Goal:** Working national road and railway map, accessible to all government users.

**Activities:**
- Establish Programme Management Unit (PMU) at MoWT
- Procure development team (software developers, GIS specialists, database architect)
- Set up server infrastructure (cloud or NITA-U data centre)
- Import and clean OpenStreetMap Uganda road and railway data (via GeoFabrik)
- Import UBOS administrative boundary shapefiles for all hierarchy levels
- Spatially join all roads to their administrative units (country → village)
- Build and deploy React + Mapbox web map with layer controls and condition colour-coding
- Deploy PostGIS database with full road and railway schema
- Implement Keycloak user authentication and role management
- Deploy vector tile server (Martin)
- Launch basic public-facing map at ugis.go.ug

**Key Milestones:**
- Week 4: Server infrastructure live; database schema implemented
- Week 8: OSM Uganda data imported and cleaned; administrative hierarchy populated
- Week 16: Web map live with full road and railway network displayed
- Week 24: Authenticated access for UNRA and MoWT users; Phase 1 acceptance testing

**Deliverable:** Public-facing national map of Uganda's complete road and railway network, filterable by district, with user authentication for government staff.

### 7.4 Phase 2 — Data Enrichment and Condition Surveys (Months 7–10)

**Goal:** Full attribute data for national roads and first condition survey campaign.

**Activities:**
- Data cleaning and reconciliation against UNRA official road classification
- Full administrative hierarchy drill-down filter panel in web interface
- Road segment attribute editing interface for authorised users (UNRA staff)
- Physical characteristics data entry for Class A and B roads (UNRA inventory import)
- Road condition survey form (web and mobile)
- First national condition survey campaign: all Class A roads
- Photo upload, storage (MinIO), and GPS tagging system
- Structures (bridges and culverts) data entry forms and map layer
- Road reserve boundary layer import (from UNRA/MoL data)

**Key Milestones:**
- Month 7: Attribute editing interface deployed; UNRA inventory import completed
- Month 8: Mobile condition survey form available; first field surveys conducted
- Month 9: Photo storage and tagging live; bridge data entry forms deployed
- Month 10: Class A road condition survey complete; Phase 2 acceptance testing

**Deliverable:** Complete attribute profiles for national and regional roads; condition data for all Class A roads loaded into the live system.

### 7.5 Phase 3 — Maintenance and Budget Modules (Months 11–16)

**Goal:** Full maintenance lifecycle management and budget planning tools.

**Activities:**
- Maintenance history data entry forms and bulk import from UNRA records
- Backlog calculator and priority ranking engine (PCI thresholds by road class)
- Configurable unit cost rates by intervention type and region
- Cost estimation engine applying unit rates to segment lengths
- Multi-year maintenance plan generator
- Budget gap analysis tool with district-level charts
- Work order lifecycle management system
- Automated report generation for all 10 report types
- District Engineer dashboard (district-specific view)
- UNRA national planning dashboard
- Excel and PDF export for all views and reports

**Key Milestones:**
- Month 12: Maintenance history forms live; backlog calculator operational
- Month 13: Cost estimation engine live; multi-year plan generator available
- Month 14: Work order management operational; report generation for 5 report types
- Month 16: All reports automated; district dashboards live; Phase 3 acceptance testing

**Deliverable:** Operational maintenance planning tool for UNRA and all 136 district engineers, with automated report generation.

### 7.6 Phase 4 — Analytics, Traffic, and Integrations (Months 17–22)

**Goal:** Advanced analytics and integration with government financial systems.

**Activities:**
- Traffic data module (AADT entry, vehicle classification, traffic count stations on map)
- Pavement life prediction model using AADT + surface type + condition
- pgRouting integration for network analysis and infrastructure access gap calculations
- Infrastructure access gap analysis (villages more than 5 km from any motorable road)
- IFMS integration (budget allocation and expenditure record sync)
- UMet rainfall and flood data overlay on road network
- Ministry of Lands road reserve boundary verification workflow
- Public API for development partners (read-only, authenticated)
- Overloading records linked to URA weighbridge data

**Key Milestones:**
- Month 18: Traffic module live; AADT data entry forms available
- Month 19: IFMS integration operational; expenditure data syncing to road segments
- Month 20: Access gap analysis tool live; flood overlay integrated
- Month 22: Public API launched; Phase 4 acceptance testing

**Deliverable:** Full analytical capability with traffic, pavement life prediction, and infrastructure access gap analysis; IFMS integration providing financial accountability at segment level.

### 7.7 Phase 5 — Mobile App and Field Survey Programme (Months 23–28)

**Goal:** Nationwide real-time data collection through trained field surveyors.

**Activities:**
- React Native offline-capable mobile field survey app (iOS and Android)
- GPS-guided survey workflow (navigate to next assigned segment)
- Supervisor approval workflow for field survey quality control
- Public road condition reporting portal (verified crowdsource channel)
- Rolling condition survey programme management (survey scheduling by district)
- Mobile work order management for site supervisors
- Training programme: UNRA regional engineers, all 136 district engineers, field surveyors
- Training materials: Video tutorials, user manuals, quick reference cards (English + Luganda + Swahili)

**Key Milestones:**
- Month 24: Mobile app available on iOS and Android
- Month 25: GPS-guided survey workflow live; supervisor approval operational
- Month 26: Training programme launched; first 30 districts trained
- Month 27: All 136 districts trained; rolling survey programme active
- Month 28: Phase 5 acceptance testing; system handover preparation

**Deliverable:** Nationwide offline-capable field data collection system with 136 district engineers and UNRA regional staff trained and actively submitting condition surveys.

### 7.8 Phase 6 — Scale, Optimise, and Sustain (Months 29+)

**Goal:** Full national rollout, institutional embedding, and sustainable operation.

**Activities:**
- Condition survey coverage extended to all Class C and D roads
- Village track mapping campaigns using participatory GIS methods
- Performance monitoring dashboards for MoWT and UNRA board-level reporting
- Integration with NPA development planning cycle (annual data provision)
- Annual data refresh automation
- Open data portal launch (selected datasets publicly downloadable under GoU open data licence)
- UGIS officially declared the authoritative national infrastructure inventory under legal authority
- Long-term system operation transferred to GoU UGIS Operations Unit
- Annual system enhancement cycle established with user feedback mechanism

**Deliverable:** UGIS operating as the permanent authoritative national infrastructure inventory, embedded in GoU planning, budgeting, and reporting cycles.

---

## 8. BUDGET AND COST ESTIMATE

### 8.1 Budget Summary

All figures are in Uganda Shillings (UGX) at March 2025 rates.

| Cost Category | Year 1 (UGX) | Year 2 (UGX) | Year 3 (UGX) | Total (UGX) |
|---|---|---|---|---|
| Development — Software | 2,400,000,000 | 1,800,000,000 | 600,000,000 | 4,800,000,000 |
| Development — GIS & Data | 800,000,000 | 600,000,000 | 300,000,000 | 1,700,000,000 |
| Server & Hosting Infrastructure | 480,000,000 | 480,000,000 | 480,000,000 | 1,440,000,000 |
| Field Survey Equipment | 650,000,000 | 200,000,000 | 100,000,000 | 950,000,000 |
| Training and Capacity Building | 300,000,000 | 500,000,000 | 200,000,000 | 1,000,000,000 |
| Programme Management | 600,000,000 | 600,000,000 | 400,000,000 | 1,600,000,000 |
| Data Collection Campaigns | 500,000,000 | 800,000,000 | 500,000,000 | 1,800,000,000 |
| Contingency (10%) | 573,000,000 | 498,000,000 | 258,000,000 | 1,329,000,000 |
| **ANNUAL TOTAL** | **6,303,000,000** | **5,478,000,000** | **2,838,000,000** | **14,619,000,000** |

**Grand Total: UGX 14,619,000,000 (approximately UGX 14.6 billion over 3 years)**

### 8.2 Development Cost Breakdown

#### 8.2.1 Software Development

| Component | Year 1 | Year 2 | Year 3 |
|---|---|---|---|
| Senior Software Engineer (2 FTE × 12 months) | 480,000,000 | 480,000,000 | 480,000,000 |
| Mid-level Software Engineers (3 FTE × 12 months) | 540,000,000 | 540,000,000 | — |
| Frontend/GIS Developer (2 FTE × 12 months) | 360,000,000 | 360,000,000 | — |
| Mobile App Developer (1 FTE × 12 months) | 200,000,000 | 200,000,000 | — |
| DevOps / Infrastructure Engineer (1 FTE × 12 months) | 200,000,000 | 200,000,000 | 120,000,000 |
| Database Architect (1 FTE × 6 months) | 120,000,000 | — | — |
| Quality Assurance Engineer (1 FTE × 12 months) | 160,000,000 | 160,000,000 | — |
| Software Licences and APIs | 200,000,000 | 100,000,000 | 100,000,000 |
| **Subtotal** | **2,260,000,000** | **2,040,000,000** | **700,000,000** |

*Note: Salary costs assume market rates for Ugandan software engineers; higher rates reflect specialist GIS and backend expertise. International advisory input budgeted separately under Programme Management.*

#### 8.2.2 GIS and Data Costs

| Activity | Year 1 | Year 2 | Year 3 |
|---|---|---|---|
| GIS Specialist (2 FTE × 12 months) | 240,000,000 | 240,000,000 | 120,000,000 |
| Data Technicians (4 FTE × 12 months) | 240,000,000 | 240,000,000 | 120,000,000 |
| OSM data cleaning and enrichment | 120,000,000 | 60,000,000 | 30,000,000 |
| Satellite imagery acquisition | 100,000,000 | 80,000,000 | 80,000,000 |
| Data licence agreements and MoU costs | 50,000,000 | 30,000,000 | 30,000,000 |
| **Subtotal** | **750,000,000** | **650,000,000** | **380,000,000** |

#### 8.2.3 Server and Hosting Infrastructure

| Item | Annual Cost |
|---|---|
| Cloud VPS hosting (16 vCPU, 64 GB RAM, 2 TB SSD) | 180,000,000 |
| Object storage for photos and documents (10 TB) | 60,000,000 |
| CDN and bandwidth costs | 48,000,000 |
| Domain, SSL certificates, DNS | 12,000,000 |
| Disaster recovery / secondary hosting | 120,000,000 |
| Security monitoring tools | 60,000,000 |
| **Annual Subtotal** | **480,000,000** |

*Infrastructure costs are recurring annually. From Year 4 onwards the system requires approximately UGX 600 million per year for operations, maintenance, and data refresh.*

#### 8.2.4 Field Survey Equipment

| Item | Quantity | Unit Cost | Total |
|---|---|---|---|
| Rugged Android tablets (field surveyors) | 200 | 1,500,000 | 300,000,000 |
| GPS handhelds (Garmin eTrex or equivalent) | 100 | 800,000 | 80,000,000 |
| Camera accessories and protective cases | 200 | 250,000 | 50,000,000 |
| Vehicle mounts and power banks | 100 | 200,000 | 20,000,000 |
| Data SIM cards (2-year initial supply) | 200 | 1,000,000 | 200,000,000 |
| **Subtotal** | | | **650,000,000** |

*Subsequent years: replacement/additional tablets as coverage expands.*

#### 8.2.5 Training and Capacity Building

| Activity | Year 1 | Year 2 | Year 3 |
|---|---|---|---|
| Training curriculum development | 50,000,000 | — | — |
| UNRA regional engineer training (5 regions × 2 sessions) | 50,000,000 | 50,000,000 | — |
| District engineer training (136 districts × 2 days) | 100,000,000 | 150,000,000 | 50,000,000 |
| Field surveyor training (200 persons) | 80,000,000 | 80,000,000 | — |
| MoWT/UNRA admin and management training | 20,000,000 | 20,000,000 | — |
| Training materials production | 30,000,000 | 30,000,000 | 15,000,000 |
| Ongoing refresher training and support | — | 170,000,000 | 135,000,000 |
| **Subtotal** | **330,000,000** | **500,000,000** | **200,000,000** |

#### 8.2.6 Programme Management

| Item | Annual Cost |
|---|---|
| Programme Director (1 FTE) | 120,000,000 |
| Project Coordinator (1 FTE) | 80,000,000 |
| Monitoring and Evaluation Officer (1 FTE) | 60,000,000 |
| International Technical Advisor (50 days/year) | 150,000,000 |
| Stakeholder engagement and workshops | 60,000,000 |
| Audit and quality assurance | 50,000,000 |
| Travel and allowances | 80,000,000 |
| **Annual Subtotal** | **600,000,000** |

### 8.3 Procurement Approach

All procurement will comply with the **Public Procurement and Disposal of Public Assets Act 2003 (PPDA Act)** and PPDA regulations. The following procurement packages are proposed:

| Package | Method | Estimated Value |
|---|---|---|
| Software Development and GIS Team | Request for Proposals (RFP) — firm or consortium | UGX 6.5 billion (3-year contract) |
| Server / Cloud Hosting | Framework contract with NITA-U or competitive quotation | UGX 1.44 billion (3-year) |
| Field Survey Tablets and Equipment | National competitive bidding | UGX 650 million |
| Training Services | Request for Quotations | UGX 1.0 billion |

### 8.4 Funding Strategy

It is recommended that UGIS funding be sought from a combination of:

1. **GoU Budget:** Core infrastructure and Programme Management Unit costs — approximately UGX 3 billion over 3 years, to be included in the MoWT Development Budget from FY 2025/26.
2. **World Bank / IDA:** The Uganda Transport Sector Development Project (UTSDP) and successor operations are suitable vehicles; UGIS aligns directly with the World Bank's Roads Maintenance Initiative in Uganda.
3. **African Development Bank (AfDB):** The AfDB's ongoing programme in Uganda's transport sector includes a digital infrastructure component under which UGIS could be financed.
4. **European Union:** The EU's financing of the Northern Corridor and infrastructure resilience programmes includes a strong data management component.
5. **JICA:** Japan has financed road development in Uganda and has expressed interest in digital asset management systems as part of its regional transport programme.

---

## 9. EXPECTED BENEFITS

### 9.1 Quantified Operational Benefits

#### 9.1.1 Reduction in Emergency Repair Costs

The most significant financial benefit of UGIS is the shift from reactive to preventive maintenance. Evidence from comparable systems in Kenya (KRB), Tanzania (TANROADS), and Rwanda (RMFA) consistently shows that systematic condition monitoring reduces emergency repair costs by 20–35% annually.

Applying a conservative 15% reduction to Uganda's estimated annual emergency road repair expenditure of UGX 300 billion yields an annual saving of:
**UGX 45 billion per year from Year 3 onwards.**

#### 9.1.2 Improved Maintenance Budget Allocation

Current maintenance budget allocation without condition data results in an estimated 15–20% of funds directed to lower-priority segments. UGIS's priority ranking engine will redirect this expenditure to segments with the greatest need and highest traffic, maximising the total PCI improvement per UGX spent.

Applying a conservative 10% improvement in budget efficiency to the annual maintenance budget of UGX 1.5 trillion:
**UGX 150 billion in improved value for money per year from Year 2 onwards.**

#### 9.1.3 Reduced Reporting Burden

Currently, the compilation of the National Road Condition Report takes approximately 5–6 months and involves manual data collection from all districts and UNRA regions. With UGIS, this report is generated in under 24 hours at the click of a button.

Estimated staff time saved across UNRA, MoWT, and 136 districts:
- UNRA planning staff: 4 professionals × 4 months = 16 person-months per year
- District engineers: 136 × 3 days = 408 person-days per year for district reports
- MoWT: 3 professionals × 2 months = 6 person-months per year for consolidated reports

**Estimated value of time saved: UGX 2.4 billion per year in staff productivity.**

#### 9.1.4 Improved Development Partner Financing

Development partners consistently report that the absence of reliable road condition data in Uganda increases project preparation costs and reduces confidence in programme design. UGIS provides the spatial data foundation required for project design, monitoring, and evaluation.

Based on the Rwanda experience (USD 200 million additional financing attributed in part to the national road database), a conservative estimate of additional financing attributable to UGIS:
**USD 50–100 million (UGX 185–370 billion) additional development partner financing over the programme period.**

#### 9.1.5 Community Access Improvements

UGIS's infrastructure access gap analysis will for the first time identify communities that are more than 5 km from any motorable road — enabling targeted investments to eliminate access gaps. The system will also identify the highest-risk impassable roads during rainy seasons, enabling pre-emptive maintenance.

An estimated 2 million Ugandans are affected by seasonal road impassability in flood-prone areas. Targeted pre-rainy-season maintenance of the highest-risk segments — identified by UGIS's flood risk overlay — could reduce the duration and frequency of community cutoffs.

### 9.2 Summary of Expected Benefits

| Benefit | Metric | Baseline | Target (Year 3) |
|---|---|---|---|
| Emergency repair cost reduction | UGX billion/year | ~300 | ~255 (−15%) |
| Road condition report turnaround | Days | 120–180 | <1 |
| District condition surveys per year | Number | ~20 districts per year | All 136 districts annually |
| Budget allocation efficiency | % to highest-priority segments | ~65% | ~85% |
| Parliament reporting — road condition | Months to compile | 5–6 | 0 (automated) |
| Communities with road access gap identified | Number | Unknown | 100% mapped |
| Contractors with post-works PCI validation | % of contracts | <10% | 100% |
| Class A roads with current condition data | % with data <12 months old | ~40% | 100% |
| Class C and D roads with any condition data | % with recorded data | <5% | >80% |

### 9.3 Socio-Economic Benefits

Beyond the directly quantifiable financial benefits, UGIS will deliver broader socio-economic impacts:

- **Agricultural market access:** Reliable district and community road data will enable farmers to identify viable market routes and enable MoWT to prioritise roads serving productive agricultural zones.
- **Health facility access:** The access gap analysis will map communities' proximity to health centres along motorable roads, enabling targeted road investments to reduce maternal and child mortality from inaccessibility.
- **Education access:** Schools in remote areas can be identified as having poor road access, enabling prioritisation of school access roads in the District Road Fund allocation.
- **Private sector investment:** Reliable infrastructure data increases investor confidence in Uganda and enables the private sector to make informed location decisions for agro-processing, logistics, and manufacturing.
- **Transparency and anti-corruption:** The system makes it possible to verify whether a road that was supposedly maintained actually shows improved condition — a powerful tool against ghost contracts and inflated claims.

---

## 10. TEAM AND ROLES

### 10.1 Programme Governance Structure

```
┌──────────────────────────────────────────────────────────┐
│          UGIS PROGRAMME STEERING COMMITTEE               │
│  Minister MoWT (Chair) | ED UNRA | PS MoFPED | DG NPA  │
└──────────────────────────────────┬───────────────────────┘
                                   │
              ┌────────────────────▼───────────────────┐
              │       PROGRAMME MANAGEMENT UNIT (PMU)   │
              │       MoWT — Programme Director          │
              └──────────┬──────────────────────────────┘
                         │
          ┌──────────────┼─────────────────┐
          │              │                 │
   ┌──────▼──────┐ ┌─────▼─────┐  ┌──────▼────────┐
   │  TECHNICAL  │ │   DATA &  │  │  DISTRICT     │
   │    TEAM     │ │    GIS    │  │  ENGAGEMENT   │
   │(Development)│ │   TEAM    │  │    TEAM       │
   └─────────────┘ └───────────┘  └───────────────┘
```

### 10.2 Programme Management Unit (PMU)

The PMU will be established within MoWT and will be responsible for overall programme governance, coordination, and reporting.

| Role | Responsibility | FTE | Location |
|---|---|---|---|
| **Programme Director** | Overall accountability; chairs Technical Working Group; reports to Steering Committee; manages development partners | 1.0 | MoWT Headquarters |
| **Project Coordinator** | Day-to-day implementation management; schedule, risk, and issue tracking; stakeholder communications | 1.0 | MoWT Headquarters |
| **Finance and Procurement Officer** | Manages all procurement processes (PPDA compliance); financial reporting to MoFPED and donors | 1.0 | MoWT Headquarters |
| **Monitoring and Evaluation Officer** | Tracks KPIs; manages user acceptance testing; prepares progress reports | 1.0 | MoWT Headquarters |
| **International Technical Advisor** | Expert guidance on Road Asset Management Systems; quality review of technical deliverables | 0.25 (50 days/year) | Remote + in-country |

### 10.3 Technical Development Team

The software and GIS development team will be procured as a firm or consortium through a competitive RFP process.

| Role | Responsibility | FTE |
|---|---|---|
| **Technical Lead / Architect** | System architecture; technology decisions; API design; code review | 1.0 |
| **Senior Backend Engineer** | FastAPI development; database design; integrations with IFMS, URA, UMet | 1.0 |
| **Mid-Level Backend Engineers** | Feature development across all modules; unit testing | 2.0 |
| **GIS / Mapping Engineer** | Mapbox GL JS frontend; vector tile server; spatial analysis functions | 1.0 |
| **Frontend Engineer** | React dashboard; admin interfaces; condition survey forms | 1.0 |
| **Mobile App Developer** | React Native offline-capable survey app; GPS integration; sync engine | 1.0 |
| **DevOps / Infrastructure Engineer** | Docker/Kubernetes; CI/CD pipeline; monitoring; security; backups | 1.0 |
| **QA / Test Engineer** | Test planning; automated testing; user acceptance testing support | 1.0 |

### 10.4 Data and GIS Team

| Role | Responsibility | FTE |
|---|---|---|
| **GIS Lead Specialist** | Data model; coordinate systems; spatial data quality; UBOS and UNRA data integration | 1.0 |
| **GIS Technician (Senior)** | OSM data cleaning; administrative boundary processing; spatial joins | 1.0 |
| **GIS Technicians (Junior)** | Data entry; digitisation; photo processing; metadata creation | 2.0 |
| **Data Manager** | Database population; data quality checks; data sharing agreements management | 1.0 |

### 10.5 UNRA Roles

| Role | Responsibility |
|---|---|
| **UNRA UGIS Focal Point** | Single point of contact within UNRA; data sharing coordination; internal UNRA user management |
| **UNRA Planning Officer (assigned)** | Maintenance planning tool power user; multi-year plan generation; budget submissions |
| **UNRA Regional Engineers (5)** | Regional administrator roles; survey programme oversight; data validation for national roads |
| **UNRA Contracts Unit Officer** | Work order management; contractor performance tracking |

### 10.6 District Local Government Roles

Each of the 136 District Local Governments will designate:

| Role | Responsibility |
|---|---|
| **District Engineer (Primary User)** | District-level administrator; condition survey oversight; maintenance planning; report generation for the district |
| **District Data Entry Officer** | Data entry for district and community roads; maintenance history records; survey coordination |
| **District Surveyor(s)** | Field condition surveys using the mobile app; photographic documentation |

Training for all district-level roles will be provided under Phase 5 of the implementation plan.

### 10.7 Long-Term Operations (Post Phase 6)

After system handover, the following permanent GoU positions are required for sustainable operation:

| Role | Host Institution | Responsibility |
|---|---|---|
| UGIS System Administrator | MoWT / NITA-U | Server operations, user management, security, backups |
| UGIS Data Manager | MoWT | Data quality, annual refresh, new data integration |
| GIS Developer (Part-time / Retained) | MoWT | Annual enhancements, bug fixes, new report types |
| UNRA Data Coordinator | UNRA | UNRA data updates, survey programme management |

Estimated annual operations staffing cost (from Year 4): **UGX 420 million/year.**

---

## 11. RISKS AND MITIGATION

### 11.1 Risk Register

| # | Risk | Category | Likelihood | Impact | Risk Level | Mitigation |
|---|---|---|---|---|---|---|
| R1 | Internet connectivity in rural districts insufficient for web app use | Technical | High | Medium | **High** | Offline-capable mobile app for field use; lightweight mode for low-bandwidth connections; results can be synced when connectivity is available |
| R2 | Inadequate staff adoption — district engineers do not use the system | Institutional | Medium | High | **High** | Mandatory use linked to annual budget submission process; ongoing training and helpdesk support; champion district programme with peer-to-peer knowledge sharing |
| R3 | Budget not released in full or on schedule, delaying implementation | Financial | Medium | High | **High** | Multi-donor funding strategy to reduce dependence on single source; phased implementation allows partial delivery even with budget constraints |
| R4 | Data accuracy — field survey data of variable quality | Technical | High | Medium | **High** | Supervisor approval workflow for all field surveys; automated validation rules (PCI within range, photos required); spot-check audits by UNRA regional engineers |
| R5 | Key technical staff turnover during development | Institutional | Medium | High | **High** | Knowledge management requirements in contract; documentation standards; pair programming to spread knowledge; competitive salaries |
| R6 | Data sharing MoUs not completed on time (UBOS, UNRA, MoL, URA) | Institutional | Medium | Medium | **Medium** | Early engagement at Permanent Secretary level; include MoU drafting in PMU workplan from Month 1; use OSM data as fallback for boundary data |
| R7 | IFMS integration technically complex or delayed | Technical | Medium | Medium | **Medium** | Phase 4 integration; design system to function fully without IFMS integration; engage MoFPED and IFMS technical team early |
| R8 | Security incident or data breach | Technical | Low | Very High | **High** | Security-by-design architecture; penetration testing before launch; annual security audits; compliance with NITA-U security standards; incident response plan |
| R9 | Political changes in government affecting project continuity | Political | Low | High | **Medium** | Embed UGIS in legislative mandate (UNRA Act amendment); secure multi-year budget commitments; donor co-financing creates continuity pressure |
| R10 | Overloading of district servers or network with large datasets | Technical | Medium | Low | **Low** | All processing on central server; thin client architecture (browser-based); vector tiles reduce data transmission to minimum |
| R11 | Resistance from UNRA or districts to sharing data with national system | Institutional | Low | High | **Medium** | National mandate through MoWT; frame as enabling (they get better tools) not extractive; district engineers become data owners for their area |
| R12 | Mobile field app GPS accuracy insufficient in dense vegetation or urban canyons | Technical | Medium | Low | **Low** | Minimum 10-metre accuracy acceptable for road centrelines; surveyors trained to record segment code visually and confirm GPS position |

### 11.2 Internet Connectivity — Detailed Mitigation Plan

Given the critical importance of the connectivity risk (R1), additional detail is provided:

**Assessment:** UBOS' 2021 National Household Survey found that only 38% of Uganda's population had mobile internet access. In the districts most in need of road maintenance data (Karamoja, West Nile, remote areas of Northern Uganda), 3G/4G coverage is sparse.

**Mitigation Strategy:**
1. **Mobile app offline mode:** The React Native field survey app stores all forms, road segment data, and maps locally on the device. Surveyors can conduct a full day's work without any connectivity, then sync when they return to district headquarters or access WiFi.
2. **Lightweight web interface:** A reduced-data mode of the web application loads only essential data, enabling use on 2G/EDGE connections at minimum 50 kbps.
3. **SMS fallback:** Critical alerts (e.g., road failure notifications) can be sent via SMS to district engineers as a fallback.
4. **District office connectivity:** MoWT/UNRA to engage with UCC and telecom providers to ensure district headquarters offices have broadband connectivity as a prerequisite for UGIS deployment.
5. **Data bundles:** Budget includes provision for data SIM cards for all field survey tablets (see Section 8.2.4).

### 11.3 Staff Adoption — Detailed Mitigation Plan

**Assessment:** Government technology implementations in Uganda have historically struggled with low adoption rates due to inadequate training, lack of perceived benefit, and absence of enforcement. Successful examples (IFMS, IPPS, eCitie) required sustained executive sponsorship and mandatory linkage to core business processes.

**Mitigation Strategy:**
1. **Mandatory linkage:** UGIS annual district road condition reports will be required as a supporting document for the District Road Fund budget submission from FY 2026/27. Districts that have not submitted UGIS data cannot access the national maintenance fund transfer.
2. **Champion programme:** Identify 10 early-adopter district engineers in Phase 1 to serve as peer champions and demonstrate the system's value at District Engineers' annual conference.
3. **Training quality:** Training is hands-on and district-specific — each district engineer leaves training with their own district's data already in the system.
4. **Ongoing helpdesk:** A dedicated UGIS helpdesk (WhatsApp group + phone line) staffed during business hours provides immediate support to district engineers encountering problems.
5. **Executive sponsorship:** UNRA Executive Director and MoWT Permanent Secretary to formally communicate the requirement to use UGIS to all UNRA regional engineers and district engineers at the start of the programme.

---

## 12. POLICY AND REGULATORY ALIGNMENT

### 12.1 National Policy Framework

UGIS is designed to directly implement the data management requirements of the following national policies and strategies:

| Policy / Strategy | Relevant Requirement | UGIS Response |
|---|---|---|
| **Uganda Vision 2040** | "A modern, efficient transport infrastructure as a foundation for economic transformation" | UGIS provides the data foundation for evidence-based transport investment and maintenance |
| **Third National Development Plan (NDP III) 2020/21–2024/25** | "Comprehensive national infrastructure inventory" as enabler for transport sector | UGIS is the infrastructure inventory called for in NDP III |
| **National Transport Master Plan 2008–2023** | Evidence-based road maintenance programming | UGIS implements the road asset management system recommended in the NTMP |
| **Uganda National Roads Authority Act, Cap 208** | UNRA shall maintain an inventory of the national road network | UGIS fulfils UNRA's statutory inventory obligation |
| **Local Government Act, Cap 243** | District Engineers responsible for district road network maintenance | UGIS provides district engineers with the tools to fulfil this mandate |
| **Public Finance Management Act 2015** | Budget submissions must be evidence-based | UGIS generates the evidence base for road maintenance budget submissions |
| **National Information Technology Policy 2019** | Government agencies to develop digital systems for public resource management | UGIS implements the digital infrastructure mandated by the ICT Policy |
| **Data Protection and Privacy Act 2019** | Protection of personal data processed by government | UGIS data model and privacy design comply with this Act; personal data minimised |

### 12.2 Standards and Technical Compliance

| Standard | Application in UGIS |
|---|---|
| **EPSG:4326 (WGS84)** | All coordinate storage; interchange format |
| **EPSG:32636 (UTM Zone 36N)** | Distance, area, and length calculations |
| **ISO 19115:2003 (Geographic Information — Metadata)** | Metadata standard for all datasets |
| **OGC WMS / WFS / WMTS** | Map service standards for interoperability |
| **OGC GeoPackage** | Data export format for offline use |
| **ASTM D6433 — Standard Practice for Roads and Parking Lots Pavement Condition Index Surveys** | PCI methodology and rating scale |
| **World Bank / TRL International Roughness Index (IRI)** | IRI measurement methodology and rating scale |
| **UNRA Road Classification Guidelines** | Road class definitions applied throughout the system |
| **East Africa Community Road Design Manual** | Design standards reference for physical characteristics data |
| **NITA-U Government of Uganda ICT Infrastructure Standards** | Hosting and infrastructure requirements |
| **NITA-U Government of Uganda Information Security Policy 2014** | Security architecture requirements |
| **Uganda Public Procurement and Disposal of Public Assets Act 2003** | All procurement processes |
| **ISO/IEC 27001:2013 (Information Security Management)** | Security management framework target standard |

### 12.3 International Benchmarks

UGIS is aligned with international best practice in national road asset management systems, as documented in:

- **World Bank (2018):** *Road Asset Management: A Framework for Low and Middle Income Countries* — recommends spatial road inventory with condition data linked to maintenance expenditure.
- **PIARC (World Road Association) (2020):** *Road Management Practices in Developing Countries* — identifies GIS-based asset management as best practice for national road agencies.
- **African Development Bank (2019):** *Guidelines for Road Asset Management in Sub-Saharan Africa* — recommends national road databases covering all road classes with condition monitoring.
- **EAC (2012):** *East Africa Community Road Management Standards* — encourages member states to establish national road databases compatible with regional data exchange.

---

## 13. APPENDICES

### Appendix A — Road Class Definitions

Road classification in UGIS follows the UNRA Road Classification Guidelines and the Uganda Roads Act.

| Class | Official Criteria | Physical Standard | Typical Width | Ownership |
|---|---|---|---|---|
| **A — National Highway** | Connect international border crossings, major cities, and national economic centres; form the primary trunk network | Paved (bituminous); dual carriageway on high-traffic sections | 7.0–12.0 m carriageway | UNRA |
| **B — National Road** | Connect district headquarters to Class A roads; form the secondary national network | Mostly paved; some unpaved sections | 6.0–7.0 m | UNRA |
| **C — District Road** | Connect sub-county headquarters to Class A/B roads; form the district network | Mostly gravel/murram; some paved | 5.0–6.0 m | District Local Government |
| **D — Community Access Road** | Connect villages and communities to Class C or higher roads | Earth/murram; basic formation | 4.0–5.0 m | Sub-county / Community |
| **Urban Street** | Streets within gazetted urban areas, municipalities, and cities | Variable — paved to unpaved | Variable | Municipal / City Authority |
| **Village Track** | Earth tracks in rural villages; motorable by 4WD vehicles in dry conditions | Earth track; unimproved | 3.0–4.0 m | Community / Informal |

### Appendix B — Pavement Condition Index (PCI) Rating Scale

PCI is measured using the ASTM D6433 Standard Practice for Roads and Parking Lots Pavement Condition Index Surveys. The scale runs from 0 (completely failed pavement) to 100 (perfect condition).

| PCI Score | Condition Rating | Typical Pavement Description | Recommended Treatment |
|---|---|---|---|
| 86 – 100 | **Very Good** | New or recently rehabilitated; no visible distress | Preventive maintenance (crack sealing, fog seal) |
| 71 – 85 | **Good** | Minor surface distress only; structurally sound | Routine maintenance (patching isolated defects) |
| 56 – 70 | **Fair** | Moderate surface distress; some structural weakening | Minor periodic maintenance (resealing, regravelling) |
| 41 – 55 | **Poor** | Significant surface and structural distress | Periodic maintenance (major resealing, rehabilitation) |
| 26 – 40 | **Very Poor** | Severe distress; structural failure beginning | Rehabilitation (full structural treatment) |
| 11 – 25 | **Serious** | Extensive structural failure; road largely unusable | Major rehabilitation or reconstruction |
| 0 – 10 | **Failed** | Complete structural failure; road impassable | Full reconstruction |

**Recommended Maintenance Cycle by Road Class:**

| Road Class | Routine Maintenance | Periodic Maintenance | Rehabilitation / Reconstruction |
|---|---|---|---|
| Class A (Tarmac) | Annual | PCI triggers (<71) | PCI triggers (<41) |
| Class B (Tarmac) | Annual | PCI triggers (<65) | PCI triggers (<40) |
| Class B/C (Gravel) | Annual grading | 3–4 year regravelling | PCI triggers (<35) |
| Class C/D (Murram/Earth) | Bi-annual grading | 4–5 year regravelling | As assessed |

### Appendix C — International Roughness Index (IRI) Rating Scale

IRI is the internationally standardised measure of road roughness, expressed in metres per kilometre (m/km). Lower IRI indicates a smoother road. The standard is defined by the World Bank and measured using calibrated instruments or profilometers.

| IRI (m/km) | Condition | Typical User Experience | Vehicle Operating Cost Impact |
|---|---|---|---|
| < 2.0 | **Very Good** | Smooth; high-speed travel without discomfort | Baseline VOC |
| 2.0 – 4.0 | **Good** | Minor vibration; comfortable at design speed | +5–10% VOC |
| 4.0 – 6.0 | **Fair** | Noticeable roughness; reduce speed recommended | +15–25% VOC |
| 6.0 – 8.0 | **Poor** | Significant discomfort; speed reduction required | +30–50% VOC |
| 8.0 – 12.0 | **Very Poor** | Very rough; slow speeds only; increased accident risk | +60–100% VOC |
| > 12.0 | **Impassable** | Vehicle damage likely; route effectively closed | N/A — road closed |

*VOC = Vehicle Operating Cost. High IRI significantly increases tyre wear, fuel consumption, and vehicle maintenance costs for all road users.*

### Appendix D — Glossary of Terms

| Term | Definition |
|---|---|
| **AADT** | Annual Average Daily Traffic — the average number of vehicles passing a point on a road per day, averaged over a full calendar year |
| **AfDB** | African Development Bank |
| **ASTM** | American Society for Testing and Materials — international standards organisation |
| **CI/CD** | Continuous Integration / Continuous Deployment — automated software development pipeline |
| **EPSG** | European Petroleum Survey Group — coordinate reference system registry |
| **EPSG:4326** | The WGS84 geographic coordinate system used in GPS and global mapping |
| **EPSG:32636** | UTM Zone 36N projected coordinate system; used for accurate distance and area calculations in Uganda |
| **GIS** | Geographic Information System — computer system for storing, managing, analysing, and displaying spatial data |
| **GoU** | Government of Uganda |
| **IFMS** | Integrated Financial Management System — GoU's centralised public financial management system managed by MoFPED |
| **IRI** | International Roughness Index — standardised measure of road surface roughness in metres per kilometre (m/km) |
| **ISO 19115** | International standard for geographic information metadata |
| **JICA** | Japan International Cooperation Agency |
| **JWT** | JSON Web Token — secure method for transmitting user identity between systems |
| **Keycloak** | Open-source enterprise identity and access management system |
| **MoFPED** | Ministry of Finance, Planning and Economic Development |
| **MoL** | Ministry of Lands, Housing and Urban Development |
| **MoWT** | Ministry of Works and Transport |
| **NDP III** | Third National Development Plan 2020/21–2024/25 |
| **NITA-U** | National Information Technology Authority Uganda |
| **NPA** | National Planning Authority |
| **OGC** | Open Geospatial Consortium — international standards body for geospatial systems |
| **OSM** | OpenStreetMap — free, open-source collaborative global map |
| **PAC** | Public Accounts Committee of Parliament |
| **PCI** | Pavement Condition Index — 0–100 score of pavement structural condition (ASTM D6433) |
| **PIARC** | Permanent International Association of Road Congresses (World Road Association) |
| **PMU** | Programme Management Unit |
| **PostGIS** | Spatial database extension for PostgreSQL |
| **PPDA** | Public Procurement and Disposal of Public Assets Authority |
| **PWA** | Progressive Web App — web application with native app capabilities including offline use |
| **RAMS** | Road Asset Management System |
| **RBAC** | Role-Based Access Control — security model restricting system access by user role |
| **REST API** | Representational State Transfer Application Programming Interface — standard web service method |
| **Right-of-Way** | The legal land corridor reserved for a road or railway; includes carriageway, shoulders, drains, and verge |
| **Segment** | A section of road defined between two junctions or at 1 km intervals; the fundamental unit of the UGIS data model |
| **SGR** | Standard Gauge Railway — the planned 1,435 mm gauge railway replacing Uganda's legacy metre-gauge network |
| **UBOS** | Uganda Bureau of Statistics |
| **UGIS** | Uganda Infrastructure GIS Platform — the system described in this proposal |
| **UMet** | Uganda Meteorological Authority |
| **UNRA** | Uganda National Roads Authority |
| **URA** | Uganda Revenue Authority |
| **URC** | Uganda Railways Corporation |
| **UTM** | Universal Transverse Mercator — metric map projection system |
| **VfM** | Value for Money — the ratio of benefit achieved to cost incurred |
| **VOC** | Vehicle Operating Cost — the cost per kilometre of operating a vehicle, including fuel, tyres, and maintenance |
| **WGS84** | World Geodetic System 1984 — the global GPS coordinate reference system |
| **WMS / WFS** | Web Map Service / Web Feature Service — OGC standard protocols for map and data services |

### Appendix E — System Data Flow Diagram

```
FIELD SURVEY                    DATA MANAGEMENT              OUTPUTS
─────────────                   ───────────────              ───────
Field Surveyor                      │
  │ (Mobile App                     │
  │  Offline)          ┌────────────▼────────────┐
  │                    │                         │         Web Map
  ├─ GPS Location  ───►│   PostGIS Database      │────────► (All Users)
  ├─ PCI Score         │   Road Segments         │
  ├─ Photos            │   Condition Surveys      │         Maintenance
  └─ Notes             │   Maintenance Records   │────────► Plan (UNRA/District)
                        │   Financial Records     │
District Engineer       │   Administrative BDY   │         Budget Reports
  │ (Web App)      ───►│   Traffic Data          │────────► (MoFPED)
  ├─ Review surveys     │   Structures           │
  ├─ Update records     └────────────────────────┘         Parliament
  └─ Generate reports            ▲ ▲ ▲                ────► Reports (MoWT)
                                 │ │ │
INTEGRATIONS                     │ │ │                      District
  IFMS ───────────────────────────┘ │ │               ────► Dashboards
  UBOS ──────────────────────────── │ │                     (136 DLGs)
  UMet / URA / MoL ─────────────────┘ │
  UNRA Inventory ───────────────────── ┘              ────► Development
                                                           Partner API
```

### Appendix F — References and Bibliography

1. **Uganda Vision 2040.** National Planning Authority, Republic of Uganda, 2013.

2. **Third National Development Plan (NDP III) 2020/21–2024/25.** National Planning Authority, Republic of Uganda, 2020.

3. **Uganda National Roads Authority Act, Cap 208.** Laws of Uganda, as amended.

4. **Local Government Act, Cap 243.** Laws of Uganda, as amended.

5. **Public Finance Management Act 2015.** Republic of Uganda.

6. **Data Protection and Privacy Act 2019.** Republic of Uganda.

7. **National Information Technology Policy 2019.** Ministry of Information and Communications Technology and National Guidance, Republic of Uganda.

8. **Public Procurement and Disposal of Public Assets Act 2003.** Republic of Uganda.

9. **UNRA Road Classification Guidelines.** Uganda National Roads Authority, 2018.

10. **ASTM D6433-20: Standard Practice for Roads and Parking Lots Pavement Condition Index Surveys.** ASTM International, West Conshohocken, PA, 2020.

11. **Sayers, M.W., Gillespie, T.D., and Queiroz, C.A.V.** *The International Road Roughness Experiment: Establishing Correlation and a Calibration Standard for Measurements.* World Bank Technical Paper No. 45, World Bank, Washington DC, 1986.

12. **World Bank.** *Road Asset Management: A Framework for Low and Middle Income Countries.* Transport & ICT Global Practice, World Bank Group, Washington DC, 2018.

13. **PIARC (World Road Association).** *Road Management Practices in Developing Countries.* PIARC Technical Committee on Road Management, 2020.

14. **African Development Bank.** *Guidelines for Road Asset Management in Sub-Saharan Africa.* AfDB Infrastructure and Urban Development Division, Abidjan, 2019.

15. **East African Community.** *EAC Road Management Standards and Guidelines.* EAC Secretariat, Arusha, 2012.

16. **Kenya Roads Board.** *Kenya Road Asset Management System (KRABS) Implementation Report.* Kenya Roads Board, Nairobi, 2019.

17. **Rwanda Roads Management and Financing Authority.** *National Road Database and Asset Management System Annual Report.* RMFA, Kigali, 2022.

18. **Tanzania National Roads Agency (TANROADS).** *Road Database and Management System: Five-Year Review.* TANROADS, Dar es Salaam, 2020.

19. **NITA-U.** *Government of Uganda Information Security Policy.* National Information Technology Authority Uganda, Kampala, 2014.

20. **ISO 19115:2003 — Geographic Information — Metadata.** International Organization for Standardization, Geneva, 2003.

21. **Open Geospatial Consortium (OGC).** *OGC Web Map Service Interface Standard, Version 1.3.0.* OGC, Wayland MA, 2006.

22. **GeoFabrik GmbH.** *OpenStreetMap Uganda Extract.* Available at: https://download.geofabrik.de/africa/uganda.html [Accessed March 2025].

23. **Uganda Bureau of Statistics (UBOS).** *Statistical Abstract 2023.* UBOS, Kampala, 2023.

24. **Uganda Bureau of Statistics (UBOS).** *National Household Survey 2019/20.* UBOS, Kampala, 2021.

25. **World Bank Third Northern Uganda Social Action Fund (NUSAF3).** *Project Completion Report.* World Bank, Washington DC, 2022.

---

## APPROVAL AND SIGN-OFF

This proposal has been prepared by the Ministry of Works and Transport and reviewed by Uganda National Roads Authority technical staff. It is submitted for Ministerial approval to proceed to project initiation.

---

**Prepared by:**

___________________________________
**Director, Transport Infrastructure**
Ministry of Works and Transport
Date: _______________

___________________________________
**Director of Planning**
Uganda National Roads Authority
Date: _______________

---

**Reviewed and Approved by:**

___________________________________
**Permanent Secretary**
Ministry of Works and Transport
Date: _______________

---

**Approved for Funding Allocation:**

___________________________________
**Director, Budget**
Ministry of Finance, Planning and Economic Development
Date: _______________

---

*Document Reference: MoWT/UGIS/PROP/2025/001*
*Version 1.0 — Final for Ministerial Approval*
*Classification: Official — Government of Uganda Planning Document*
*All financial estimates in Uganda Shillings (UGX) at March 2025 rates.*
*This document should be read in conjunction with the UGIS Technical Specification Document (MoWT/UGIS/SPEC/2025/001).*

---
*End of Document*

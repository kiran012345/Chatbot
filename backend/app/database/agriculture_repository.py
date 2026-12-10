"""SQLite repository and curated official agricultural seed data."""

from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.database.connection import Base, SessionLocal, engine
from app.models.agriculture_models import (
    AgriculturalKnowledgeRecord,
    AgriculturalQueryRecord,
    CropAdvisoryRecord,
)

CURATED_CROP_ADVISORIES: list[dict] = [
    {
        "crop_name": "Rice",
        "season": "Kharif",
        "soil_type": "Alluvial / Clay Loam",
        "advisory_title": "Rice (Paddy) — General Cultivation & Water Management Reference",
        "advisory_content": {
            "growing_conditions": "Warm humid climate with assured water availability or well-distributed monsoon rainfall; fertile clay to clay-loam soils with water-retention capacity.",
            "cultivation_stages": ["Nursery & Seed Treatment", "Main Field Puddling & Transplanting / Direct Seeding", "Tillering & Panicle Initiation", "Flowering & Grain Filling", "Harvesting & Drying"],
            "land_preparation": "Plough cleanly, level the field well for uniform standing water management, and incorporate well-decomposed organic manure / green manure prior to transplanting.",
            "sowing_considerations": "Select state-university / ICAR-recommended regional varieties resistant to local diseases and matching monsoon onset.",
            "irrigation_considerations": "Maintain shallow submergence where appropriate and avoid water stress during active tillering, panicle initiation, and flowering. Consider Alternate Wetting and Drying (AWD) where supported.",
            "nutrient_management": "Base nitrogen, phosphorus, and potassium applications strictly on regional Soil Health Card test results and split nitrogen during critical growth stages.",
            "common_problems": "Blast, Bacterial Leaf Blight, Brown Planthopper, and Stem Borer — monitor regularly using pheromone traps and field scouting.",
            "harvesting_considerations": "Harvest when roughly 80–85% of panicles turn golden straw color; dry grain safely before cooperative warehouse storage.",
        },
        "source_id": "https://icar.org.in/ | ICAR & State Agricultural Universities",
        "verification_status": "Verified Reference",
        "last_verified_at": "2026-01-15",
    },
    {
        "crop_name": "Wheat",
        "season": "Rabi",
        "soil_type": "Alluvial / Loam",
        "advisory_title": "Wheat — General Rabi Cultivation Reference",
        "advisory_content": {
            "growing_conditions": "Cool winter growing season with sunny grain-filling period; well-drained fertile loam to clay-loam soils.",
            "cultivation_stages": ["Pre-Sowing Moisture Prep", "Timely Sowing", "Crown Root Initiation (CRI)", "Tillering & Booting", "Flowering & Ripening", "Harvest"],
            "land_preparation": "Ensure fine tilth and residue management (e.g., Zero Tillage / Happy Seeder where applicable to preserve soil moisture and reduce stubble burning).",
            "sowing_considerations": "Follow state-recommended timely sowing window to prevent terminal heat stress during grain filling.",
            "irrigation_considerations": "Crown Root Initiation (~20–25 days after sowing), tillering, and flowering/milking are moisture-sensitive stages.",
            "nutrient_management": "Apply balanced basal nutrition and split nitrogen guided by Soil Health Card recommendations.",
            "common_problems": "Yellow/Stripe Rust, Loose Smut, Aphids, and Phalaris minor weed competition.",
            "harvesting_considerations": "Harvest promptly at physiological maturity and store clean dry grain safely.",
        },
        "source_id": "https://www.iiwbr.org.in/ | ICAR-IIWBR",
        "verification_status": "Verified Reference",
        "last_verified_at": "2026-01-15",
    },
    {
        "crop_name": "Cotton",
        "season": "Kharif",
        "soil_type": "Black Cotton (Regur)",
        "advisory_title": "Cotton — General Kharif Management Reference",
        "advisory_content": {
            "growing_conditions": "Warm growing season with frost-free maturity window; deep well-drained black cotton or deep loamy soils.",
            "cultivation_stages": ["Field Prep & Spacing", "Emergence & Seedling Care", "Square & Flower Formation", "Boll Development", "Clean Picking"],
            "land_preparation": "Deep summer ploughing helps expose soil-borne pupae to sunlight; maintain drainage channels to prevent waterlogging.",
            "sowing_considerations": "Use certified regionally approved hybrids/varieties with appropriate spacing for air circulation.",
            "irrigation_considerations": "Avoid waterlogging at seedling stage; prevent moisture stress at flowering and boll development.",
            "nutrient_management": "Incorporate organic compost and apply nutrients guided by Soil Health Card values.",
            "common_problems": "Pink Bollworm, Whitefly, Jassids, Wilt, and Boll Rot — deploy pheromone traps and IPM scouting.",
            "harvesting_considerations": "Pick dry open bolls cleanly without trash contamination and store separately by picking grade.",
        },
        "source_id": "https://cicr.org.in/ | ICAR-CICR",
        "verification_status": "Verified Reference",
        "last_verified_at": "2026-01-15",
    },
    {
        "crop_name": "Maize",
        "season": "Kharif",
        "soil_type": "Red Loamy / Alluvial",
        "advisory_title": "Maize — General Cultivation Reference",
        "advisory_content": {
            "growing_conditions": "Well-drained loamy soils; sensitive to both prolonged waterlogging and severe drought.",
            "cultivation_stages": ["Ridge/Furrow Prep", "Emergence", "Knee-High Stage", "Tasseling & Silking", "Grain Maturity"],
            "land_preparation": "Ridge-and-furrow planting improves drainage in heavy rain areas and conserves moisture in dry spells.",
            "sowing_considerations": "Choose recommended hybrids matched to Kharif or Rabi conditions.",
            "irrigation_considerations": "Ensure timely drainage during heavy rains; avoid moisture stress during tasseling and silking.",
            "nutrient_management": "Follow Soil Health Card guidance with zinc check where deficient soils occur.",
            "common_problems": "Fall Armyworm, Stem Borer, and Turcicum Leaf Blight — scout whorls early.",
            "harvesting_considerations": "Harvest when husks dry and kernels harden; dry cobs well to prevent storage mold.",
        },
        "source_id": "https://iimr.icar.gov.in/ | ICAR-IIMR",
        "verification_status": "Verified Reference",
        "last_verified_at": "2026-01-15",
    },
    {
        "crop_name": "Groundnut",
        "season": "Kharif",
        "soil_type": "Sandy Loam / Red Loamy",
        "advisory_title": "Groundnut — General Cultivation Reference",
        "advisory_content": {
            "growing_conditions": "Light, friable, well-drained sandy loam soils allowing easy peg penetration and pod growth.",
            "cultivation_stages": ["Soil Conditioning", "Sowing", "Flowering & Pegging", "Pod Filling", "Lifting & Curing"],
            "land_preparation": "Avoid heavy crusting soils; incorporate FYM/organic matter and maintain friable tilth.",
            "sowing_considerations": "Use healthy pods/kernels treated per state university seed-treatment advisories.",
            "irrigation_considerations": "Flowering, pegging, and pod development stages are sensitive to moisture stress.",
            "nutrient_management": "Calcium and sulphur availability alongside balanced NPK per Soil Health Card is important for pod filling.",
            "common_problems": "Tikka Leaf Spot, Collar Rot, Root Grubs, and Aflatoxin risk if poorly cured.",
            "harvesting_considerations": "Harvest at mature pod stage and dry thoroughly to safe moisture before storage.",
        },
        "source_id": "https://nrcg.icar.gov.in/ | ICAR-DGR",
        "verification_status": "Verified Reference",
        "last_verified_at": "2026-01-15",
    },
    {
        "crop_name": "Chilli",
        "season": "Kharif",
        "soil_type": "Black Cotton / Red Loamy",
        "advisory_title": "Chilli — General Nursery & Field Management Reference",
        "advisory_content": {
            "growing_conditions": "Warm humid to semi-arid zones with well-drained loamy soils free from stagnant water.",
            "cultivation_stages": ["Raised-Bed Nursery", "Transplanting", "Vegetative & Branching", "Flowering & Fruit Set", "Picking & Drying"],
            "land_preparation": "Raise nursery seedlings on well-drained solarized beds to minimize damping-off; avoid continuous Solanaceous cropping.",
            "sowing_considerations": "Use healthy virus-free seedlings and follow recommended plant spacing.",
            "irrigation_considerations": "Avoid flooding/waterlogging to prevent root rot; drip irrigation helps optimize moisture.",
            "nutrient_management": "Balanced nutrition with organic compost guided by Soil Health Card recommendations.",
            "common_problems": "Thrips, Mites (leaf curl symptoms), Anthracnose/Die-back, and Wilt.",
            "harvesting_considerations": "Harvest mature red or green chillies per market channel and dry hygienically.",
        },
        "source_id": "https://iihr.res.in/ | ICAR-IIHR",
        "verification_status": "Verified Reference",
        "last_verified_at": "2026-01-15",
    },
    {
        "crop_name": "Tomato",
        "season": "Rabi",
        "soil_type": "Sandy Loam / Red Loamy",
        "advisory_title": "Tomato — General Cultivation Reference",
        "advisory_content": {
            "growing_conditions": "Moderate temperatures; extreme heat or frost disrupts fruit set; fertile well-drained soils.",
            "cultivation_stages": ["Protected Nursery", "Transplanting & Staking", "Flowering", "Fruit Sizing", "Harvesting"],
            "land_preparation": "Practice crop rotation away from potato/brinjal/chilli; prepare raised beds with organic compost.",
            "sowing_considerations": "Use insect-proof net nurseries to reduce early viral vector transmission.",
            "irrigation_considerations": "Consistent soil moisture prevents blossom-end stress and fruit cracking.",
            "nutrient_management": "Balanced NPK and calcium availability guided by local Soil Health Card results.",
            "common_problems": "Early/Late Blight, Leaf Curl Virus (Whitefly vector), and Fruit Borer.",
            "harvesting_considerations": "Harvest at breaker or mature red stage per distance to cooperative/mandi market.",
        },
        "source_id": "https://iivr.icar.gov.in/ | ICAR-IIVR",
        "verification_status": "Verified Reference",
        "last_verified_at": "2026-01-15",
    },
    {
        "crop_name": "Sugarcane",
        "season": "Perennial / Year-Round",
        "soil_type": "Alluvial / Clay Loam",
        "advisory_title": "Sugarcane — General Cultivation Reference",
        "advisory_content": {
            "growing_conditions": "Long warm growing period with assured water and well-drained deep fertile soils.",
            "cultivation_stages": ["Sett Selection", "Germination", "Tillering", "Grand Growth", "Ripening & Harvest"],
            "land_preparation": "Deep tillage and organic trash/compost incorporation improve water infiltration and ratoon health.",
            "sowing_considerations": "Use disease-free seed setts from certified nurseries; avoid Red Rot affected seed cane.",
            "irrigation_considerations": "Micro-irrigation / furrow conservation reduces water loss during tillering and grand growth.",
            "nutrient_management": "Follow regional Soil Health Card guidance and split nutrient applications.",
            "common_problems": "Red Rot, Smut, Early Shoot Borer, and Top Borer.",
            "harvesting_considerations": "Coordinate timely harvesting with local cooperative sugar factory schedules.",
        },
        "source_id": "https://iisr.icar.gov.in/ | ICAR-IISR",
        "verification_status": "Verified Reference",
        "last_verified_at": "2026-01-15",
    },
]

CURATED_KNOWLEDGE_ITEMS: list[dict] = [
    # --- Crop Diseases ---
    {
        "topic": "Rice Blast (Magnaporthe oryzae)",
        "crop_name": "Rice",
        "category": "crop_disease",
        "content": {
            "disease_name": "Rice Blast",
            "symptoms": "Spindle-shaped spots with grey/white centers and dark brown margins on leaves; neck/node rotting leading to chaffy panicles.",
            "possible_causes": "Fungal pathogen favored by high humidity, cloudy weather, prolonged leaf wetness, and excessive nitrogen fertilization.",
            "prevention": "Grow regionally resistant varieties, avoid excessive nitrogen application, and remove infected crop debris.",
            "management_guidance": "Consult your District Agriculture Officer / KVK for regionally approved management protocols if neck blast threshold is reached. Do not apply unverified chemical mixes.",
        },
        "source_url": "https://www.icar-iirr.org/",
        "source_authority": "ICAR - Indian Institute of Rice Research",
        "last_verified_at": "2026-01-15",
    },
    {
        "topic": "Wheat Yellow / Stripe Rust",
        "crop_name": "Wheat",
        "category": "crop_disease",
        "content": {
            "disease_name": "Yellow / Stripe Rust",
            "symptoms": "Bright yellow pustules arranged in linear stripes along leaf blades; yellow dust rubs off on fingers.",
            "possible_causes": "Airborne fungal spores thriving under cool, moist winter conditions.",
            "prevention": "Adopt diverse rust-resistant wheat varieties recommended for your agro-climatic zone and monitor early patches.",
            "management_guidance": "Report early yellowing patches promptly to the nearest KVK or Agriculture Extension Officer for verified localized action.",
        },
        "source_url": "https://www.iiwbr.org.in/",
        "source_authority": "ICAR - Indian Institute of Wheat and Barley Research",
        "last_verified_at": "2026-01-15",
    },
    {
        "topic": "Cotton Wilt & Boll Rot Awareness",
        "crop_name": "Cotton",
        "category": "crop_disease",
        "content": {
            "disease_name": "Cotton Wilt / Boll Rot",
            "symptoms": "Gradual yellowing and drooping of leaves; internal vascular browning in stems or water-soaked boll discoloration in wet spells.",
            "possible_causes": "Soil-borne pathogens aggravated by waterlogging, poor field drainage, or continuous monocropping.",
            "prevention": "Ensure drainage channels, follow crop rotation with non-host legumes/cereals, and remove infected residues.",
            "management_guidance": "Avoid standing water and consult KVK soil/pathology specialists for field-level soil biological management.",
        },
        "source_url": "https://cicr.org.in/",
        "source_authority": "ICAR - Central Institute for Cotton Research",
        "last_verified_at": "2026-01-15",
    },
    {
        "topic": "Groundnut Tikka Leaf Spot",
        "crop_name": "Groundnut",
        "category": "crop_disease",
        "content": {
            "disease_name": "Tikka (Early & Late Leaf Spot)",
            "symptoms": "Circular dark brown to black spots surrounded by yellow halos on older leaves, leading to premature defoliation.",
            "possible_causes": "Cercospora fungal infections thriving under warm, humid monsoon conditions.",
            "prevention": "Crop rotation, destruction of volunteer groundnut plants, and resistant cultivars.",
            "management_guidance": "Consult local agriculture extension personnel for timely preventive field guidance.",
        },
        "source_url": "https://nrcg.icar.gov.in/",
        "source_authority": "ICAR - Directorate of Groundnut Research",
        "last_verified_at": "2026-01-15",
    },
    {
        "topic": "Chilli Anthracnose & Leaf Curl",
        "crop_name": "Chilli",
        "category": "crop_disease",
        "content": {
            "disease_name": "Anthracnose (Fruit Rot) & Leaf Curl",
            "symptoms": "Sunken dark circular lesions on ripening fruits; upward/downward leaf curling and stunted shoots when viral vectors are active.",
            "possible_causes": "Fungal infection in high-humidity rains or viral transmission via sucking vectors (thrips/whitefly).",
            "prevention": "Use healthy net-house seedlings, maintain spacing, remove early symptomatic plants, and maintain field sanitation.",
            "management_guidance": "Seek KVK advisory before intervention and avoid repeated broad-spectrum sprays that worsen mite/whitefly resurgence.",
        },
        "source_url": "https://iihr.res.in/",
        "source_authority": "ICAR - Indian Institute of Horticultural Research",
        "last_verified_at": "2026-01-15",
    },
    {
        "topic": "Tomato Early & Late Blight",
        "crop_name": "Tomato",
        "category": "crop_disease",
        "content": {
            "disease_name": "Early Blight & Late Blight",
            "symptoms": "Concentric dark target-board rings on lower leaves (Early Blight) or rapid water-soaked dark blotches under cool damp weather (Late Blight).",
            "possible_causes": "Fungal/oomycete pathogens spread by splash irrigation and prolonged leaf wetness.",
            "prevention": "Crop rotation, staking plants off the soil, drip irrigation instead of overhead watering, and clean pruning.",
            "management_guidance": "Remove severely infected lower leaves carefully and consult State Horticulture / KVK advisory for approved intervention.",
        },
        "source_url": "https://iivr.icar.gov.in/",
        "source_authority": "ICAR - Indian Institute of Vegetable Research",
        "last_verified_at": "2026-01-15",
    },
    {
        "topic": "Sugarcane Red Rot",
        "crop_name": "Sugarcane",
        "category": "crop_disease",
        "content": {
            "disease_name": "Red Rot of Sugarcane",
            "symptoms": "Drying of upper third/fourth leaves, alcoholic odor and dull red internal stalk tissue interrupted by white patches when split.",
            "possible_causes": "Seed-sett and soil-borne fungal spread, worsened by infected seed material and waterlogging.",
            "prevention": "Use strictly disease-free seed nurseries, avoid ratooning infected fields, and rotate crops.",
            "management_guidance": "Uproot and destroy affected clumps safely and contact cooperative mill agronomy / KVK officers.",
        },
        "source_url": "https://iisr.icar.gov.in/",
        "source_authority": "ICAR - Indian Institute of Sugarcane Research",
        "last_verified_at": "2026-01-15",
    },
    {
        "topic": "Maize Turcicum Leaf Blight",
        "crop_name": "Maize",
        "category": "crop_disease",
        "content": {
            "disease_name": "Turcicum Leaf Blight",
            "symptoms": "Long cigar-shaped greyish-green to tan necrotic lesions along leaves reducing photosynthetic area.",
            "possible_causes": "Fungal infection favored by moderate temperatures and high dew/humidity.",
            "prevention": "Grow tolerant hybrids and practice clean residue management and crop rotation.",
            "management_guidance": "Monitor fields from knee-high to silking stage and consult KVK if lesions spread above ear leaves.",
        },
        "source_url": "https://iimr.icar.gov.in/",
        "source_authority": "ICAR - Indian Institute of Maize Research",
        "last_verified_at": "2026-01-15",
    },
    # --- Pest Management (IPM Priority) ---
    {
        "topic": "Rice Brown Planthopper (BPH) & Stem Borer IPM",
        "crop_name": "Rice",
        "category": "pest_management",
        "content": {
            "pest_name": "Brown Planthopper & Yellow Stem Borer",
            "symptoms": "Dead-hearts in vegetative stage or white-ears at panicle stage (Stem Borer); circular drying 'hopper burn' patches near stem base (BPH).",
            "prevention": "Avoid excessive nitrogen, keep bunds clean, and maintain narrow alleyways (skip-row) for sunlight and air circulation.",
            "cultural_practices": "Flush excess standing water periodically for BPH, clip seedling tips before transplanting, and synchronize community planting.",
            "biological_control": "Conserve natural spiders, mirid bugs, and Trichogramma egg parasitoids; avoid unnecessary early sprays that kill beneficial predators.",
            "ipm_guidance": "Install pheromone traps for stem borer monitoring and act only at Economic Threshold Levels (ETL) guided by KVK / NIPHM.",
        },
        "source_url": "https://ppqs.gov.in/",
        "source_authority": "Directorate of Plant Protection, Quarantine & Storage (DPPQS)",
        "last_verified_at": "2026-01-15",
    },
    {
        "topic": "Cotton Pink Bollworm & Whitefly IPM",
        "crop_name": "Cotton",
        "category": "pest_management",
        "content": {
            "pest_name": "Pink Bollworm & Sucking Pests (Whitefly)",
            "symptoms": "Rosette flowers, stained lint, and exit holes in green bolls (PBW); sticky honeydew and sooty mold on leaves (Whitefly).",
            "prevention": "Timely crop termination (avoid extending crop season), destroy leftover stalks/unopened bolls, and use recommended refuge practices.",
            "cultural_practices": "Deep summer ploughing, crop rotation with pulses/cereals, and removal of alternate weed hosts around bunds.",
            "biological_control": "Use yellow sticky traps for whitefly monitoring, Trichogramma/Bracon parasitoids, and neem-based botanicals where locally recommended.",
            "ipm_guidance": "Install PBW pheromone traps from squaring onward; consult KVK / State Agriculture Department if trap catches exceed ETL.",
        },
        "source_url": "https://cicr.org.in/",
        "source_authority": "ICAR - CICR & NIPHM",
        "last_verified_at": "2026-01-15",
    },
    {
        "topic": "Maize Fall Armyworm (FAW) IPM",
        "crop_name": "Maize",
        "category": "pest_management",
        "content": {
            "pest_name": "Fall Armyworm (Spodoptera frugiperda)",
            "symptoms": "Window-pane feeding on young leaves, ragged whorl damage, and moist sawdust-like frass inside the leaf whorl.",
            "prevention": "Early uniform sowing in a cluster, intercropping with pulses (e.g., cowpea/pigeonpea), and clean field borders.",
            "cultural_practices": "Scout twice weekly; hand-pick/crush egg masses and early larvae in small plots; apply dry sand/soil+lime mix safely where advised by KVK.",
            "biological_control": "Install pheromone traps, place bird perches in field, and encourage natural predators and biopesticides per ICAR-IIMR / NIPHM IPM.",
            "ipm_guidance": "Consult local agriculture officer before any foliar intervention and follow label/safety guidance strictly.",
        },
        "source_url": "https://iimr.icar.gov.in/",
        "source_authority": "ICAR - IIMR & PPQS",
        "last_verified_at": "2026-01-15",
    },
    {
        "topic": "Tomato & Chilli Fruit Borer / Thrips IPM",
        "crop_name": "Tomato",
        "category": "pest_management",
        "content": {
            "pest_name": "Fruit Borer & Sucking Vectors",
            "symptoms": "Circular bore holes in green/ripe fruits; upward curling leaves and flower drop.",
            "prevention": "Raise seedlings under insect-proof net houses and use trap crops like African marigold along field borders.",
            "cultural_practices": "Collect and bury bored fruits away from the field; maintain weed-free bunds.",
            "biological_control": "Deploy pheromone traps, yellow/blue sticky traps, and bird perches; preserve ladybird beetles and lacewings.",
            "ipm_guidance": "Prioritize non-chemical controls first and seek KVK guidance for severe infestations.",
        },
        "source_url": "https://ppqs.gov.in/",
        "source_authority": "NIPHM / DPPQS India",
        "last_verified_at": "2026-01-15",
    },
    # --- Soil Health ---
    {
        "topic": "Soil Health Card, Soil Testing & Balanced Nutrients",
        "crop_name": "General / All Crops",
        "category": "soil_health",
        "content": {
            "summary": "Periodic soil testing through Soil Health Card laboratories prevents excessive urea use, reduces input cost, and protects long-term fertility.",
            "key_practices": [
                "Collect representative soil samples after harvest and before sowing from multiple spots in a zig-zag pattern.",
                "Maintain soil organic matter using Farm Yard Manure (FYM), vermicompost, and green manuring (dhaincha/sunhemp).",
                "Rotate deep-rooted and shallow-rooted crops and include nitrogen-fixing legumes.",
            ],
        },
        "source_url": "https://soilhealth.dac.gov.in/",
        "source_authority": "Soil Health Card Portal, Ministry of Agriculture & Farmers Welfare",
        "last_verified_at": "2026-01-15",
    },
]


def init_agriculture_tables_and_seed() -> None:
    """Create agricultural SQLite tables safely and seed curated verified guidance once."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(CropAdvisoryRecord).count() == 0:
            for item in CURATED_CROP_ADVISORIES:
                db.add(CropAdvisoryRecord(**item))
            db.commit()

        if db.query(AgriculturalKnowledgeRecord).count() == 0:
            for item in CURATED_KNOWLEDGE_ITEMS:
                db.add(AgriculturalKnowledgeRecord(**item))
            db.commit()
    finally:
        db.close()


class AgricultureRepository:
    """Repository for per-user queries, crop advisories, and curated agricultural knowledge."""

    def log_user_query(
        self,
        db: Session,
        user_id: str,
        query: str,
        response_summary: str,
        language: str,
        rag_used: bool,
        crop_name: str | None = None,
        state: str | None = None,
        district: str | None = None,
    ) -> AgriculturalQueryRecord:
        rec = AgriculturalQueryRecord(
            user_id=user_id,
            crop_name=crop_name,
            location_state=state,
            location_district=district,
            query=query,
            response_summary=response_summary[:500],
            language=language,
            rag_used=rag_used,
        )
        db.add(rec)
        db.commit()
        db.refresh(rec)
        return rec

    def list_user_history(
        self,
        db: Session,
        user_id: str,
        page: int = 1,
        page_size: int = 15,
    ) -> tuple[list[AgriculturalQueryRecord], int]:
        q = db.query(AgriculturalQueryRecord).filter(
            AgriculturalQueryRecord.user_id == user_id
        )
        total = q.count()
        items = (
            q.order_by(
                AgriculturalQueryRecord.created_at.desc(),
                AgriculturalQueryRecord.id.desc(),
            )
            .offset((page - 1) * page_size)
            .limit(page_size)
            .all()
        )
        return items, total

    def list_advisories(
        self,
        db: Session,
        crop_name: str | None = None,
        season: str | None = None,
        page: int = 1,
        page_size: int = 12,
    ) -> tuple[list[CropAdvisoryRecord], int]:
        q = db.query(CropAdvisoryRecord)
        if crop_name:
            q = q.filter(CropAdvisoryRecord.crop_name.ilike(f"%{crop_name.strip()}%"))
        if season:
            q = q.filter(CropAdvisoryRecord.season.ilike(f"%{season.strip()}%"))
        total = q.count()
        items = (
            q.order_by(CropAdvisoryRecord.crop_name.asc(), CropAdvisoryRecord.id.asc())
            .offset((page - 1) * page_size)
            .limit(page_size)
            .all()
        )
        return items, total

    def find_advisory_for_crop(
        self,
        db: Session,
        crop_name: str,
        season: str | None = None,
    ) -> CropAdvisoryRecord | None:
        q = db.query(CropAdvisoryRecord).filter(
            CropAdvisoryRecord.crop_name.ilike(crop_name.strip())
        )
        if season:
            matched = q.filter(CropAdvisoryRecord.season.ilike(f"%{season.strip()}%")).first()
            if matched:
                return matched
        return q.first()

    def search_knowledge(
        self,
        db: Session,
        category: str,
        q_text: str | None = None,
        crop_name: str | None = None,
        page: int = 1,
        page_size: int = 12,
    ) -> tuple[list[AgriculturalKnowledgeRecord], int]:
        q = db.query(AgriculturalKnowledgeRecord).filter(
            AgriculturalKnowledgeRecord.category == category
        )
        if crop_name:
            q = q.filter(
                AgriculturalKnowledgeRecord.crop_name.ilike(f"%{crop_name.strip()}%")
            )
        if q_text and q_text.strip():
            like = f"%{q_text.strip()}%"
            q = q.filter(
                or_(
                    AgriculturalKnowledgeRecord.topic.ilike(like),
                    AgriculturalKnowledgeRecord.crop_name.ilike(like),
                )
            )
        total = q.count()
        items = (
            q.order_by(
                AgriculturalKnowledgeRecord.crop_name.asc(),
                AgriculturalKnowledgeRecord.id.asc(),
            )
            .offset((page - 1) * page_size)
            .limit(page_size)
            .all()
        )
        return items, total

    def get_knowledge_by_id(
        self, db: Session, item_id: int, category: str | None = None
    ) -> AgriculturalKnowledgeRecord | None:
        q = db.query(AgriculturalKnowledgeRecord).filter(
            AgriculturalKnowledgeRecord.id == item_id
        )
        if category:
            q = q.filter(AgriculturalKnowledgeRecord.category == category)
        return q.first()


agriculture_repository = AgricultureRepository()

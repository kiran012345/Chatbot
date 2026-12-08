"""SQLite repository and initial verified seed data for Government Schemes & Official Sources."""

from sqlalchemy.orm import Session

from app.database.connection import Base, SessionLocal, engine
from app.models.scheme_models import (
    OfficialSourceOut,
    OfficialSourceRecord,
    SchemeRecord,
)

SCHEME_CATEGORIES: tuple[str, ...] = (
    "Farmer Welfare",
    "Crop Insurance",
    "Agricultural Infrastructure",
    "Irrigation and Water Management",
    "Soil Health and Sustainable Agriculture",
    "Farmer Producer Organisations",
    "Cooperative Development",
    "Financial Assistance",
)


def _seed_schemes() -> list[dict]:
    return [
        {
            "scheme_id": "pm-kisan",
            "name": "Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)",
            "short_name": "PM-KISAN",
            "category": "Farmer Welfare",
            "level": "Central",
            "state_applicability": ["All India"],
            "department": "Department of Agriculture & Farmers Welfare, Ministry of Agriculture & Farmers Welfare",
            "status": "Active",
            "short_description": (
                "Central sector income support scheme providing financial assistance to eligible "
                "landholding farmer families across India, subject to statutory exclusion criteria."
            ),
            "about": (
                "PM-KISAN is a 100% centrally funded Central Sector Scheme launched to supplement "
                "the financial needs of landholding farmer families in procuring agricultural inputs "
                "and meeting domestic needs. Funds are transferred directly to verified Aadhaar-linked bank accounts."
            ),
            "objectives": [
                "Provide predictable income support to eligible landholding farmer families.",
                "Help farmers meet seasonal agricultural input expenses and avoid informal high-interest credit.",
            ],
            "eligibility_criteria": [
                "Applicant must belong to a landholding farmer family with cultivable landholding recorded in state/UT land records.",
                "Subject to exclusion categories: institutional landholders, constitutional post holders, serving/retired government officers (except Group D/MTS), higher-income taxpayers, and registered professionals (doctors, engineers, lawyers, CAs, architects) are excluded.",
                "e-KYC and Aadhaar seeding with the bank account are required for benefit release.",
            ],
            "benefits": [
                "Financial benefit of Rs. 6,000 per year per eligible farmer family, payable in three equal four-monthly installments of Rs. 2,000 each via Direct Benefit Transfer (DBT).",
            ],
            "required_documents": [
                "Land ownership / RoR (Record of Rights) document as maintained by the State/UT revenue department",
                "Aadhaar card for identity verification and e-KYC",
                "Active bank account details linked with Aadhaar",
            ],
            "application_procedure": [
                "Check eligibility against exclusion criteria and ensure land records are updated with the State Revenue Department.",
                "Register online via the 'New Farmer Registration' option on the official PM-KISAN portal or through a Common Service Centre (CSC) / State nodal officer.",
                "Complete mandatory e-KYC (OTP-based or biometric at CSC) and verify DBT status on the portal.",
            ],
            "official_portal_url": "https://pmkisan.gov.in",
            "applicable_beneficiaries": ["Individual Farmers (Landholding Families)"],
            "disambiguation_note": None,
            "faqs": [
                {
                    "question": "Does every farmer automatically qualify for PM-KISAN?",
                    "answer": "No. Only landholding farmer families not falling under the scheme's exclusion criteria (such as income-tax payers or institutional landholders) are eligible, subject to State/UT verification.",
                },
                {
                    "question": "Is e-KYC mandatory?",
                    "answer": "Yes. Official guidelines require e-KYC completion for registered PM-KISAN beneficiaries.",
                },
            ],
            "last_verified_date": "2026-12-08",
            "verification_status": "verified",
        },
        {
            "scheme_id": "pmfby",
            "name": "Pradhan Mantri Fasal Bima Yojana (PMFBY)",
            "short_name": "PMFBY",
            "category": "Crop Insurance",
            "level": "Central",
            "state_applicability": ["All India (Subject to State Notification)"],
            "department": "Department of Agriculture & Farmers Welfare, Ministry of Agriculture & Farmers Welfare",
            "status": "Active",
            "short_description": (
                "Flagship crop insurance scheme protecting farmers against yield loss due to natural "
                "calamities, pests, diseases, and localized post-harvest risks."
            ),
            "about": (
                "PMFBY provides affordable comprehensive risk coverage from pre-sowing to post-harvest "
                "for notified crops in notified areas. Participation is voluntary for all farmers, "
                "including loanee farmers who may opt out within notified timelines."
            ),
            "objectives": [
                "Stabilize farmer income after natural calamities, pests, or crop failure.",
                "Encourage adoption of modern agricultural practices and ensure credit flow to agriculture.",
            ],
            "eligibility_criteria": [
                "All farmers (including sharecroppers and tenant farmers) growing notified crops in a notified area of a participating State/UT.",
                "Coverage applies only to crops and insurance units notified by the respective State Government for the season.",
                "Enrollment must be completed within the season cut-off notified by the State Government.",
            ],
            "benefits": [
                "Maximum farmer premium share capped at 2.0% of sum insured for Kharif crops, 1.5% for Rabi crops, and 5.0% for annual commercial/horticultural crops (or actuarial rate, whichever is lower).",
                "Remaining actuarial premium subsidy is shared between Central and State Governments.",
                "Covers prevented sowing, standing crop yield loss, localized calamities, and post-harvest losses up to 14 days for cut-and-spread crops.",
            ],
            "required_documents": [
                "Land possession / cultivation record (RoR, LPC, or tenant agreement where permitted by State)",
                "Aadhaar card and bank passbook",
                "Sowing declaration / crop details",
            ],
            "application_procedure": [
                "Confirm whether your State/UT has notified your crop and taluka/gram panchayat for the current season.",
                "Enroll via your cooperative bank / PACS / commercial bank (for loanee farmers), CSC, or the National Crop Insurance Portal.",
                "Keep your application receipt / policy ID for claim tracking and crop loss intimation within 72 hours of localized damage.",
            ],
            "official_portal_url": "https://pmfby.gov.in",
            "applicable_beneficiaries": ["Individual Farmers", "Tenant Farmers", "Sharecroppers", "PACS Loanee Members"],
            "disambiguation_note": None,
            "faqs": [
                {
                    "question": "Is PMFBY compulsory for farmers taking KCC loans?",
                    "answer": "Under revised operational guidelines, PMFBY is voluntary for all farmers, including loanee farmers (subject to opting out before the notified deadline).",
                },
                {
                    "question": "Does PMFBY cover every crop everywhere?",
                    "answer": "No. Coverage applies only to crops and areas specifically notified by the concerned State Government for that season.",
                },
            ],
            "last_verified_date": "2026-12-08",
            "verification_status": "verified",
        },
        {
            "scheme_id": "pmksy-irrigation",
            "name": "Pradhan Mantri Krishi Sinchayee Yojana (PMKSY)",
            "short_name": "PMKSY (Irrigation)",
            "category": "Irrigation and Water Management",
            "level": "Central",
            "state_applicability": ["All India (Implemented via State Nodal Departments)"],
            "department": "Ministry of Agriculture & Farmers Welfare / Ministry of Jal Shakti / Ministry of Rural Development",
            "status": "Active",
            "short_description": (
                "Umbrella irrigation and water-use efficiency programme focusing on Har Khet Ko Pani, "
                "Per Drop More Crop (micro-irrigation), and watershed development."
            ),
            "about": (
                "PMKSY aims to expand cultivable area under assured irrigation, improve on-farm water "
                "use efficiency through drip and sprinkler micro-irrigation, and promote sustainable "
                "watershed and groundwater conservation."
            ),
            "objectives": [
                "Converge investments in irrigation at the field level and expand assured irrigation coverage.",
                "Enhance water-use efficiency through precision micro-irrigation ('Per Drop More Crop').",
            ],
            "eligibility_criteria": [
                "Farmers, cooperative societies, FPOs, and Water Users Associations located in areas covered under State Irrigation / Agriculture Department implementation plans.",
                "Micro-irrigation subsidy eligibility and assistance percentages depend on State guidelines and farmer category (Small/Marginal vs. Others).",
            ],
            "benefits": [
                "Financial assistance for drip and sprinkler irrigation systems under the Per Drop More Crop component as per applicable Central/State norms.",
                "Support for watershed conservation, farm ponds, and minor irrigation source creation through State implementing agencies.",
            ],
            "required_documents": [
                "Land ownership / cultivation proof and Aadhaar ID",
                "Bank account details",
                "Quotation/layout plan through State Horticulture/Agriculture micro-irrigation portal (where applicable)",
            ],
            "application_procedure": [
                "Check your State Agriculture / Horticulture / Micro-Irrigation portal for active PMKSY Per Drop More Crop notifications.",
                "Submit an application with land and water-source details via the State portal or District Agriculture Office.",
                "Undergo field verification by State officials prior to installation and subsidy release.",
            ],
            "official_portal_url": "https://pmksy.gov.in",
            "applicable_beneficiaries": ["Individual Farmers", "Cooperative Members", "FPOs", "Water Users Associations"],
            "disambiguation_note": (
                "Important Distinction: PMKSY here refers to Pradhan Mantri Krishi Sinchayee Yojana "
                "(Irrigation & Water Management). Do NOT confuse it with Pradhan Mantri Kisan SAMPADA Yojana "
                "(also abbreviated PMKSY), which is a separate Ministry of Food Processing Industries scheme "
                "for food processing, cold chain, and agro-processing clusters."
            ),
            "faqs": [
                {
                    "question": "What is the difference between PMKSY (Sinchayee) and PMKSY (SAMPADA)?",
                    "answer": "Pradhan Mantri Krishi Sinchayee Yojana focuses on farm irrigation, micro-irrigation, and watershed management, whereas Pradhan Mantri Kisan SAMPADA Yojana (Ministry of Food Processing Industries) supports food processing parks, cold chains, and value addition.",
                },
            ],
            "last_verified_date": "2026-12-08",
            "verification_status": "verified",
        },
        {
            "scheme_id": "aif",
            "name": "Agriculture Infrastructure Fund (AIF)",
            "short_name": "AIF",
            "category": "Agricultural Infrastructure",
            "level": "Central",
            "state_applicability": ["All India"],
            "department": "Department of Agriculture & Farmers Welfare, Ministry of Agriculture & Farmers Welfare",
            "status": "Active",
            "short_description": (
                "Medium-to-long-term debt financing facility with interest subvention and credit guarantee "
                "for post-harvest management infrastructure and community farming assets."
            ),
            "about": (
                "AIF supports creation of farm-gate and aggregation infrastructure such as warehouses, "
                "cold storages, sorting/grading units, silos, primary processing centers, and custom hiring "
                "centers by cooperatives, FPOs, PACS, and agri-entrepreneurs."
            ),
            "objectives": [
                "Reduce post-harvest losses and improve farm-gate storage and grading infrastructure.",
                "Strengthen PACS, FPOs, and cooperative societies with viable credit support.",
            ],
            "eligibility_criteria": [
                "Eligible entities include Primary Agricultural Credit Societies (PACS), Marketing Cooperative Societies, FPOs, SHGs, Farmers, Joint Liability Groups (JLGs), Multipurpose Cooperative Societies, and Agri-entrepreneurs.",
                "Project must involve eligible post-harvest management or viable community farming assets.",
            ],
            "benefits": [
                "Interest subvention of 3% per annum on loans up to Rs. 2 crore for a maximum period of 7 years.",
                "Credit guarantee coverage available under CGTMSE for eligible borrowers for loans up to Rs. 2 crore (fee borne by Government).",
            ],
            "required_documents": [
                "Detailed Project Report (DPR) and cost estimates",
                "Entity registration certificate / society bye-laws / FPO incorporation proof (for organizations)",
                "Land ownership or lease agreement and KYC documents for bank loan appraisal",
            ],
            "application_procedure": [
                "Register on the official Agriculture Infrastructure Fund portal (agriinfra.dac.gov.in).",
                "Submit project proposal and DPR online, selecting your preferred lending bank / cooperative bank.",
                "Complete bank appraisal and Central Project Monitoring Unit (CPMU) verification for sanction and interest subvention.",
            ],
            "official_portal_url": "https://agriinfra.dac.gov.in",
            "applicable_beneficiaries": ["PACS", "Cooperative Societies", "FPOs", "SHGs", "Agri-Entrepreneurs", "Farmers"],
            "disambiguation_note": None,
            "faqs": [
                {
                    "question": "Can a PACS or cooperative society apply for multiple projects under AIF?",
                    "answer": "Eligible entities can seek financing for eligible infrastructure projects across locations subject to official AIF guidelines and lending bank appraisal.",
                },
            ],
            "last_verified_date": "2026-12-08",
            "verification_status": "verified",
        },
        {
            "scheme_id": "soil-health-card",
            "name": "Soil Health Card (SHC) Scheme",
            "short_name": "Soil Health Card",
            "category": "Soil Health and Sustainable Agriculture",
            "level": "Central",
            "state_applicability": ["All India"],
            "department": "Department of Agriculture & Farmers Welfare, Ministry of Agriculture & Farmers Welfare",
            "status": "Active",
            "short_description": (
                "Provides farmers with soil nutrient status reports and crop-wise fertilizer "
                "recommendations to promote balanced nutrient management and soil fertility."
            ),
            "about": (
                "The Soil Health Card Scheme assists State Governments in collecting and testing soil "
                "samples across macro- and micro-nutrients and issuing Soil Health Cards with tailored "
                "dosage advice for fertilizers and soil amendments."
            ),
            "objectives": [
                "Assess soil nutrient status periodically across agricultural holdings.",
                "Promote balanced fertilizer use, reduce input costs, and sustain long-term soil health.",
            ],
            "eligibility_criteria": [
                "All farmers with agricultural landholdings are eligible to get soil samples tested through State soil testing laboratories / village-level labs.",
            ],
            "benefits": [
                "Soil testing across 12 key parameters (macro-nutrients N, P, K; secondary nutrient S; micro-nutrients Zn, Fe, Cu, Mn, Bo; and pH, EC, OC).",
                "Crop-wise nutrient and organic amendment recommendations tailored to soil test results.",
            ],
            "required_documents": [
                "Farmer identity and mobile number",
                "Agricultural land / survey number details for geo-tagged soil sample collection",
            ],
            "application_procedure": [
                "Contact your local Agriculture Extension Officer, Krishi Vigyan Kendra (KVK), PACS, or State Soil Testing Laboratory for sample collection.",
                "Access and download your Soil Health Card online via the official portal (soilhealth.dac.gov.in) using your registered details.",
            ],
            "official_portal_url": "https://soilhealth.dac.gov.in",
            "applicable_beneficiaries": ["Individual Farmers", "Cooperative Farming Members", "FPOs"],
            "disambiguation_note": None,
            "faqs": [
                {
                    "question": "What parameters are covered in a Soil Health Card?",
                    "answer": "It evaluates 12 soil parameters including N, P, K, Sulphur, Zinc, Iron, Copper, Manganese, Boron, pH, Electrical Conductivity (EC), and Organic Carbon (OC).",
                },
            ],
            "last_verified_date": "2026-12-08",
            "verification_status": "verified",
        },
        {
            "scheme_id": "fpo-10000",
            "name": "Formation and Promotion of 10,000 Farmer Producer Organisations (FPOs)",
            "short_name": "10,000 FPOs",
            "category": "Farmer Producer Organisations",
            "level": "Central",
            "state_applicability": ["All India"],
            "department": "Department of Agriculture & Farmers Welfare (via SFAC, NCDC, NABARD & Implementing Agencies)",
            "status": "Active",
            "short_description": (
                "Central Sector Scheme supporting formation, handholding, equity grants, and credit "
                "guarantee for new Farmer Producer Organisations including cooperative FPOs."
            ),
            "about": (
                "The scheme promotes collectivization of small and marginal farmers into economically "
                "viable FPOs registered either under the Companies Act or State Cooperative Societies Acts "
                "with Cluster-Based Business Organisation (CBBO) handholding."
            ),
            "objectives": [
                "Enhance farmers' bargaining power for inputs and market access through collective aggregation.",
                "Provide professional handholding, equity strengthening, and institutional credit access.",
            ],
            "eligibility_criteria": [
                "Collectives of farmers organized via recognized Implementing Agencies (SFAC, NCDC, NABARD, etc.) and CBBOs.",
                "Minimum farmer-member norms apply (generally 300 members in plain areas and 100 members in North-Eastern/hilly areas as per operational guidelines).",
            ],
            "benefits": [
                "Financial support for FPO management cost, matching equity grant (up to prescribed limits per farmer member and FPO), and Credit Guarantee Fund facility through NABARD/NCDC.",
                "Handholding support through Cluster-Based Business Organisations (CBBOs) for business planning and market linkage.",
            ],
            "required_documents": [
                "Certificate of Incorporation (Producer Company) or Cooperative Society Registration Certificate",
                "List of farmer-members with shareholding details and bye-laws / AoA",
                "Bank account details and audited financial / business plan documents for equity grant",
            ],
            "application_procedure": [
                "Connect with a designated Implementing Agency (NCDC for cooperative FPOs, SFAC, or NABARD) or district CBBO.",
                "Form and register the FPO under applicable Cooperative Societies Act or Companies Act.",
                "Apply for equity grant and credit guarantee through the Implementing Agency per scheme guidelines.",
            ],
            "official_portal_url": "https://www.sfacindia.com",
            "applicable_beneficiaries": ["Farmer Collectives", "Cooperative Societies", "Producer Companies"],
            "disambiguation_note": None,
            "faqs": [
                {
                    "question": "Can a cooperative society be promoted as an FPO under this scheme?",
                    "answer": "Yes. FPOs can be registered either under Part IXA of the Companies Act or under the respective State Cooperative Societies Act (with NCDC as a key implementing agency for cooperative FPOs).",
                },
            ],
            "last_verified_date": "2026-12-08",
            "verification_status": "verified",
        },
        {
            "scheme_id": "cooperative-pacs-dev",
            "name": "PACS Computerization & Cooperative Development Initiatives",
            "short_name": "PACS Modernization",
            "category": "Cooperative Development",
            "level": "Central",
            "state_applicability": ["All India (Through State Cooperative Departments & NABARD)"],
            "department": "Ministry of Cooperation, Government of India",
            "status": "Active",
            "short_description": (
                "Ministry of Cooperation initiatives to computerize Primary Agricultural Credit Societies (PACS), "
                "adopt model bye-laws, and enable PACS as multi-service rural centres."
            ),
            "about": (
                "Led by the Ministry of Cooperation, this initiative brings PACS onto a common national ERP "
                "software platform, standardizes accounting and transparency, and enables PACS to offer "
                "CSC services, FPO activities, fertilizer retail, and storage facilities."
            ),
            "objectives": [
                "Digitize PACS operations onto a unified ERP platform linked with DCCBs, StCBs, and NABARD.",
                "Expand PACS revenue streams through multi-service delivery under model bye-laws.",
            ],
            "eligibility_criteria": [
                "Functional Primary Agricultural Credit Societies (PACS) / LAMPS / FSS recommended by the State Cooperative Department and State Level Implementation & Monitoring Committee (SLIMC).",
            ],
            "benefits": [
                "Support for hardware, ERP software onboarding, digitization of historical member/loan records, and training.",
                "Model bye-laws enabling PACS to operate 25+ business activities subject to State adoption.",
            ],
            "required_documents": [
                "PACS registration certificate and updated audit status",
                "Resolution of the PACS Managing Committee / General Body (and adoption of amended bye-laws as per State Registrar directives)",
            ],
            "application_procedure": [
                "Contact your District Central Cooperative Bank (DCCB) or District Registrar of Cooperative Societies for state-wise onboarding batches.",
                "Submit society resolution and audit/operational records through SLIMC/DCCB channels.",
            ],
            "official_portal_url": "https://www.cooperation.gov.in",
            "applicable_beneficiaries": ["PACS", "LAMPS", "Multipurpose Cooperative Societies"],
            "disambiguation_note": None,
            "faqs": [
                {
                    "question": "Are Ministry of Cooperation model bye-laws automatically binding on every state PACS?",
                    "answer": "No. Cooperative societies are primarily a State subject unless multi-state; model bye-laws take effect in a State as adopted and notified by the respective State Government / Registrar of Cooperative Societies.",
                },
            ],
            "last_verified_date": "2026-12-08",
            "verification_status": "verified",
        },
        {
            "scheme_id": "kcc-interest-subvention",
            "name": "Modified Interest Subvention Scheme (MISS) for Kisan Credit Card (KCC)",
            "short_name": "KCC Interest Subvention",
            "category": "Financial Assistance",
            "level": "Central",
            "state_applicability": ["All India"],
            "department": "Ministry of Agriculture & Farmers Welfare / RBI / NABARD",
            "status": "Active",
            "short_description": (
                "Provides concessional short-term agricultural and allied-activity credit via Kisan Credit "
                "Cards issued through cooperative banks, RRBs, and commercial banks."
            ),
            "about": (
                "Under the Modified Interest Subvention Scheme, farmers accessing short-term crop loans "
                "and allied-sector working capital loans via KCC receive interest subvention and an "
                "additional Prompt Repayment Incentive (PRI) on timely repayment."
            ),
            "objectives": [
                "Ensure affordable institutional working capital credit for crop cultivation, animal husbandry, and fisheries.",
                "Reward timely loan repayment through an additional interest incentive.",
            ],
            "eligibility_criteria": [
                "Individual farmers, joint borrowers, tenant farmers, oral lessees, SHGs, or JLGs eligible for a Kisan Credit Card through PACS, Cooperative Banks, RRBs, or Commercial Banks.",
                "Short-term loan limits and subvention apply up to prescribed institutional thresholds.",
            ],
            "benefits": [
                "Concessional short-term crop loan interest rate (with 1.5% government interest subvention to lending institutions and 3% Prompt Repayment Incentive for timely repayment, reducing effective interest to 4% per annum up to Rs. 3 lakh under standard KCC terms).",
            ],
            "required_documents": [
                "KCC application form and KYC documents (Aadhaar, PAN/Voter ID)",
                "Land cultivation / allied activity proof as required by the issuing bank or PACS",
                "Passport-size photographs",
            ],
            "application_procedure": [
                "Apply for a Kisan Credit Card at your nearest PACS, District Central Cooperative Bank, RRB, or Commercial Bank branch (or via CSC/PM-KISAN KCC saturation camps).",
                "Complete credit appraisal and repay within the due date to qualify for Prompt Repayment Incentive.",
            ],
            "official_portal_url": "https://www.nabard.org",
            "applicable_beneficiaries": ["Individual Farmers", "PACS Members", "Tenant Farmers", "Animal Husbandry & Fisheries Farmers"],
            "disambiguation_note": None,
            "faqs": [
                {
                    "question": "Can PACS members obtain KCC credit through cooperative banks?",
                    "answer": "Yes. Primary Agricultural Credit Societies (PACS) and District Central Cooperative Banks (DCCBs) are primary channels for issuing and servicing KCC crop loans.",
                },
            ],
            "last_verified_date": "2026-12-08",
            "verification_status": "verified",
        },
    ]


def _seed_scheme_sources() -> list[dict]:
    return [
        {
            "source_id": "SRC-PMKISAN-01",
            "entity_type": "scheme",
            "entity_id": "pm-kisan",
            "document_name": "PM-KISAN Operational Guidelines & Exclusion Criteria",
            "issuing_authority": "Department of Agriculture & Farmers Welfare, Government of India",
            "official_url": "https://pmkisan.gov.in",
            "publication_date": "2019-02-01",
            "effective_date": "2018-12-01",
            "last_verified_date": "2026-12-08",
            "applicable_jurisdiction": "Central (All India)",
            "document_version": "Official Portal Guidelines",
            "verification_status": "verified",
            "is_outdated": False,
        },
        {
            "source_id": "SRC-PMFBY-01",
            "entity_type": "scheme",
            "entity_id": "pmfby",
            "document_name": "Revamped PMFBY Operational Guidelines",
            "issuing_authority": "Ministry of Agriculture & Farmers Welfare, Government of India",
            "official_url": "https://pmfby.gov.in",
            "publication_date": "2020-02-01",
            "effective_date": "2020-04-01",
            "last_verified_date": "2026-12-08",
            "applicable_jurisdiction": "Central (Participating States)",
            "document_version": "Revamped Guidelines",
            "verification_status": "verified",
            "is_outdated": False,
        },
        {
            "source_id": "SRC-PMKSY-01",
            "entity_type": "scheme",
            "entity_id": "pmksy-irrigation",
            "document_name": "Pradhan Mantri Krishi Sinchayee Yojana (PMKSY) Guidelines",
            "issuing_authority": "Ministry of Agriculture & Farmers Welfare / Ministry of Jal Shakti",
            "official_url": "https://pmksy.gov.in",
            "publication_date": "2015-07-01",
            "effective_date": "2015-07-01",
            "last_verified_date": "2026-12-08",
            "applicable_jurisdiction": "Central (State Implemented)",
            "document_version": "Official Portal Documentation",
            "verification_status": "verified",
            "is_outdated": False,
        },
        {
            "source_id": "SRC-AIF-01",
            "entity_type": "scheme",
            "entity_id": "aif",
            "document_name": "Central Sector Scheme of Financing Facility under Agriculture Infrastructure Fund",
            "issuing_authority": "Department of Agriculture & Farmers Welfare, Government of India",
            "official_url": "https://agriinfra.dac.gov.in",
            "publication_date": "2020-08-01",
            "effective_date": "2020-08-01",
            "last_verified_date": "2026-12-08",
            "applicable_jurisdiction": "Central (All India)",
            "document_version": "Revised Scheme Framework",
            "verification_status": "verified",
            "is_outdated": False,
        },
        {
            "source_id": "SRC-SHC-01",
            "entity_type": "scheme",
            "entity_id": "soil-health-card",
            "document_name": "Soil Health Card Scheme Operational Guidelines",
            "issuing_authority": "Ministry of Agriculture & Farmers Welfare, Government of India",
            "official_url": "https://soilhealth.dac.gov.in",
            "publication_date": "2015-02-19",
            "effective_date": "2015-02-19",
            "last_verified_date": "2026-12-08",
            "applicable_jurisdiction": "Central (All India)",
            "document_version": "Official Guidelines",
            "verification_status": "verified",
            "is_outdated": False,
        },
        {
            "source_id": "SRC-FPO-01",
            "entity_type": "scheme",
            "entity_id": "fpo-10000",
            "document_name": "Formation and Promotion of 10,000 FPOs Operational Guidelines",
            "issuing_authority": "Department of Agriculture & Farmers Welfare / SFAC / NCDC",
            "official_url": "https://www.sfacindia.com",
            "publication_date": "2020-07-01",
            "effective_date": "2020-07-01",
            "last_verified_date": "2026-12-08",
            "applicable_jurisdiction": "Central (All India)",
            "document_version": "Operational Guidelines",
            "verification_status": "verified",
            "is_outdated": False,
        },
        {
            "source_id": "SRC-PACS-01",
            "entity_type": "scheme",
            "entity_id": "cooperative-pacs-dev",
            "document_name": "Computerization of PACS & Model Bye-Laws Initiatives",
            "issuing_authority": "Ministry of Cooperation, Government of India",
            "official_url": "https://www.cooperation.gov.in",
            "publication_date": "2023-01-05",
            "effective_date": "2023-01-05",
            "last_verified_date": "2026-12-08",
            "applicable_jurisdiction": "Central (Subject to State Adoption)",
            "document_version": "Ministry Circulars & Model Bye-Laws",
            "verification_status": "verified",
            "is_outdated": False,
        },
        {
            "source_id": "SRC-KCC-01",
            "entity_type": "scheme",
            "entity_id": "kcc-interest-subvention",
            "document_name": "Modified Interest Subvention Scheme (MISS) & KCC Master Circular",
            "issuing_authority": "Reserve Bank of India / NABARD / Ministry of Agriculture",
            "official_url": "https://www.nabard.org",
            "publication_date": "2022-08-01",
            "effective_date": "2022-08-01",
            "last_verified_date": "2026-12-08",
            "applicable_jurisdiction": "Central (All India)",
            "document_version": "Master Guidelines",
            "verification_status": "verified",
            "is_outdated": False,
        },
    ]


def init_scheme_tables_and_seed() -> None:
    """Create scheme/source tables and insert baseline verified records if absent."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        for item in _seed_schemes():
            if not db.query(SchemeRecord).filter(SchemeRecord.scheme_id == item["scheme_id"]).first():
                db.add(SchemeRecord(**item))
        for src in _seed_scheme_sources():
            if not db.query(OfficialSourceRecord).filter(OfficialSourceRecord.source_id == src["source_id"]).first():
                db.add(OfficialSourceRecord(**src))
        db.commit()
    finally:
        db.close()


class SchemeRepository:
    """SQLite repository for government schemes and official sources."""

    @staticmethod
    def source_to_out(src: OfficialSourceRecord) -> OfficialSourceOut:
        return OfficialSourceOut(
            source_id=src.source_id,
            entity_type=src.entity_type,
            entity_id=src.entity_id,
            document_name=src.document_name,
            issuing_authority=src.issuing_authority,
            official_url=src.official_url,
            publication_date=src.publication_date,
            effective_date=src.effective_date,
            last_verified_date=src.last_verified_date,
            applicable_jurisdiction=src.applicable_jurisdiction,
            document_version=src.document_version,
            verification_status=src.verification_status,
            is_outdated=src.is_outdated,
            rag_document_id=src.rag_document_id,
        )

    def list_schemes(
        self,
        db: Session,
        search: str | None = None,
        category: str | None = None,
        state: str | None = None,
        level: str | None = None,
    ) -> list[SchemeRecord]:
        items = db.query(SchemeRecord).order_by(SchemeRecord.name.asc()).all()
        filtered: list[SchemeRecord] = []

        q = (search or "").strip().lower()
        cat = (category or "").strip()
        st = (state or "").strip()
        lvl = (level or "").strip()

        for scheme in items:
            if cat and cat.lower() != "all" and scheme.category.lower() != cat.lower():
                continue
            if lvl and lvl.lower() != "all" and scheme.level.lower() != lvl.lower():
                continue
            if st and st.lower() != "all":
                # All-India Central schemes apply across states, or explicit state match
                states_lower = [s.lower() for s in (scheme.state_applicability or [])]
                matches_all_india = any("all india" in s for s in states_lower)
                matches_state = any(st.lower() in s for s in states_lower)
                if not (matches_all_india or matches_state):
                    continue
            if q:
                haystack = " ".join(
                    [
                        scheme.name,
                        scheme.short_name,
                        scheme.category,
                        scheme.department,
                        scheme.short_description,
                    ]
                ).lower()
                if q not in haystack:
                    continue
            filtered.append(scheme)

        return filtered

    def get_scheme(self, db: Session, scheme_id: str) -> SchemeRecord | None:
        return (
            db.query(SchemeRecord)
            .filter(SchemeRecord.scheme_id == scheme_id)
            .first()
        )

    def get_sources_for_entity(
        self, db: Session, entity_type: str, entity_id: str
    ) -> list[OfficialSourceRecord]:
        return (
            db.query(OfficialSourceRecord)
            .filter(
                OfficialSourceRecord.entity_type == entity_type,
                OfficialSourceRecord.entity_id == entity_id,
            )
            .order_by(OfficialSourceRecord.is_outdated.asc(), OfficialSourceRecord.source_id.asc())
            .all()
        )


scheme_repository = SchemeRepository()

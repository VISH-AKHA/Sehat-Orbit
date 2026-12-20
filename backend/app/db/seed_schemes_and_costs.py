import json
from app.db.database import get_connection, init_db

VERIFIED_SCHEMES = [
    {
        "id": "scheme-pmjay",
        "short_code": "AB-PMJAY",
        "name": "Ayushman Bharat Pradhan Mantri Jan Arogya Yojana (PM-JAY)",
        "name_hi": "आयुष्मान भारत प्रधानमंत्री जन आरोग्य योजना (पीएम-जेएवाई)",
        "level": "central",
        "state_applicability": ["All India"],
        "description": (
            "National flagship health assurance scheme providing cashless secondary "
            "and tertiary hospitalization cover to eligible economically vulnerable families."
        ),
        "description_hi": (
            "पात्र आर्थिक रूप से कमजोर परिवारों को माध्यमिक और तृतीयक अस्पताल में "
            "भर्ती के लिए कैशलेस स्वास्थ्य सुरक्षा प्रदान करने वाली राष्ट्रीय योजना।"
        ),
        "benefits_summary": "Up to ₹5,00,000 per family per year for cashless hospitalization at empanelled public and private hospitals.",
        "benefits_summary_hi": "सूचीबद्ध सरकारी और निजी अस्पतालों में प्रति परिवार प्रति वर्ष ₹5,00,000 तक का कैशलेस इलाज।",
        "coverage_amount_inr": 500000,
        "eligibility_criteria": [
            "Listed in SECC 2011 rural/urban deprivation categories or eligible Ration Card / state database",
            "No cap on family size or age; includes senior citizens 70+ under expanded PM-JAY norms",
            "Must verify beneficiary status on the official NHA portal before admission",
        ],
        "eligibility_rules": {
            "universal": False,
            "income_max_inr": 250000,
            "senior_citizen_age": 70,
            "area_types": ["rural", "urban"],
            "maternal_only": False,
        },
        "required_documents": [
            "Aadhaar Card",
            "Ration Card / Family ID (e.g. Samagra ID in MP)",
            "Ayushman Card (generated after e-KYC)",
        ],
        "source_url": "https://pmjay.gov.in/",
        "application_url": "https://beneficiary.nha.gov.in/",
        "helpline": "14555 / 1800-111-565",
        "last_verified_date": "2026-12-20",
        "is_active": True,
    },
    {
        "id": "scheme-aam",
        "short_code": "AB-AAM",
        "name": "Ayushman Arogya Mandir (Health & Wellness Centres)",
        "name_hi": "आयुष्मान आरोग्य मंदिर (स्वास्थ्य एवं कल्याण केंद्र)",
        "level": "central",
        "state_applicability": ["All India"],
        "description": (
            "Comprehensive primary healthcare centres upgraded from Sub-Centres and PHCs "
            "to provide free essential care, screenings, and teleconsultation close to home."
        ),
        "description_hi": (
            "घर के पास निःशुल्क प्राथमिक स्वास्थ्य सेवाएं, जांच और टेलीकंसल्टेशन प्रदान "
            "करने वाले उन्नत उप-केंद्र और प्राथमिक स्वास्थ्य केंद्र।"
        ),
        "benefits_summary": "Free primary consultation, maternal & child care, NCD screening (BP/diabetes), essential medicines, and basic diagnostics.",
        "benefits_summary_hi": "निःशुल्क प्राथमिक परामर्श, मातृ एवं शिशु देखभाल, बीपी/शुगर जांच, आवश्यक दवाइयां और बुनियादी लैब जांच।",
        "coverage_amount_inr": 0,
        "eligibility_criteria": [
            "Open to all residents (rural and urban) without income restrictions",
            "Walk-in access at nearest Ayushman Arogya Mandir / PHC",
        ],
        "eligibility_rules": {
            "universal": True,
            "area_types": ["rural", "urban"],
            "maternal_only": False,
        },
        "required_documents": [
            "No mandatory card required for basic OPD; Aadhaar/ABHA ID helpful for digital records",
        ],
        "source_url": "https://ab-hwc.nhp.gov.in/",
        "application_url": "https://ab-hwc.nhp.gov.in/",
        "helpline": "104 / 14555",
        "last_verified_date": "2026-12-20",
        "is_active": True,
    },
    {
        "id": "scheme-mp-niramayam",
        "short_code": "MP-NIRAMAYAM",
        "name": "Ayushman Bharat Niramayam (Madhya Pradesh)",
        "name_hi": "आयुष्मान भारत निरामयम (मध्य प्रदेश)",
        "level": "state",
        "state_applicability": ["Madhya Pradesh"],
        "description": (
            "Madhya Pradesh state implementation of AB-PMJAY integrated with Samagra ID, "
            "extending cashless hospitalization coverage to eligible MP families."
        ),
        "description_hi": (
            "समग्र आईडी से एकीकृत मध्य प्रदेश की आयुष्मान भारत निरामयम योजना, जो पात्र "
            "परिवारों को कैशलेस अस्पताल उपचार प्रदान करती है।"
        ),
        "benefits_summary": "Cashless treatment up to ₹5,00,000 per family per year at empanelled hospitals in MP and across India.",
        "benefits_summary_hi": "मध्य प्रदेश और पूरे भारत के सूचीबद्ध अस्पतालों में प्रति परिवार प्रति वर्ष ₹5,00,000 तक का कैशलेस इलाज।",
        "coverage_amount_inr": 500000,
        "eligibility_criteria": [
            "Resident of Madhya Pradesh with eligible Samagra ID / NFSA Ration Card / SECC record / Sambal registration",
            "Verify family eligibility using Samagra ID or Aadhaar on the NHA beneficiary portal",
        ],
        "eligibility_rules": {
            "universal": False,
            "income_max_inr": 250000,
            "senior_citizen_age": 70,
            "area_types": ["rural", "urban"],
            "maternal_only": False,
        },
        "required_documents": [
            "Samagra ID (Madhya Pradesh)",
            "Aadhaar Card",
            "Ration Card / Sambal Card (if applicable)",
        ],
        "source_url": "https://pmjay.gov.in/",
        "application_url": "https://beneficiary.nha.gov.in/",
        "helpline": "1800-233-2085 / 14555",
        "last_verified_date": "2026-12-20",
        "is_active": True,
    },
    {
        "id": "scheme-jsy-mp",
        "short_code": "NHM-JSY",
        "name": "Janani Suraksha Yojana (JSY) — Maternal Care",
        "name_hi": "जननी सुरक्षा योजना (जेएसवाई) — मातृ देखभाल",
        "level": "central",
        "state_applicability": ["All India", "Madhya Pradesh", "Uttar Pradesh"],
        "description": (
            "Safe motherhood intervention under National Health Mission promoting institutional "
            "delivery among pregnant women, with higher rural cash assistance in low-performing states like MP and UP."
        ),
        "description_hi": (
            "राष्ट्रीय स्वास्थ्य मिशन के अंतर्गत संस्थागत प्रसव को बढ़ावा देने वाली योजना, "
            "जिसमें मध्य प्रदेश और उत्तर प्रदेश जैसे राज्यों में ग्रामीण महिलाओं को विशेष आर्थिक सहायता मिलती है।"
        ),
        "benefits_summary": "Cash assistance for institutional delivery at government or accredited facilities (higher support for rural deliveries).",
        "benefits_summary_hi": "सरकारी या मान्यता प्राप्त अस्पताल में प्रसव कराने पर आर्थिक सहायता (ग्रामीण क्षेत्रों में अधिक सहायता)।",
        "coverage_amount_inr": 1400,
        "eligibility_criteria": [
            "Pregnant women delivering in government health centres (PHC/CHC/District Hospital) or accredited private facilities",
            "In Low Performing States (including Madhya Pradesh & Uttar Pradesh), all pregnant women in rural/urban govt centres qualify",
        ],
        "eligibility_rules": {
            "universal": False,
            "maternal_only": True,
            "area_types": ["rural", "urban"],
        },
        "required_documents": [
            "MCP (Mother & Child Protection) Card",
            "Aadhaar Card",
            "Bank Passbook / Jan Dhan Account details for DBT",
            "BPL / Samagra ID (where applicable)",
        ],
        "source_url": "https://janani.mohfw.gov.in/",
        "application_url": "https://loksewa.mp.gov.in/",
        "helpline": "104",
        "last_verified_date": "2026-12-20",
        "is_active": True,
    },
    {
        "id": "scheme-jssk-mp",
        "short_code": "NHM-JSSK",
        "name": "Janani Shishu Suraksha Karyakram (JSSK)",
        "name_hi": "जननी शिशु सुरक्षा कार्यक्रम (जेएसएसके)",
        "level": "central",
        "state_applicability": ["All India", "Madhya Pradesh", "Uttar Pradesh"],
        "description": (
            "Entitles all pregnant women delivering in public health institutions and sick newborns "
            "to completely free and cashless services."
        ),
        "description_hi": (
            "सरकारी स्वास्थ्य संस्थानों में प्रसव कराने वाली सभी गर्भवती महिलाओं और बीमार नवजात "
            "शिशुओं को पूरी तरह निःशुल्क उपचार, दवाइयां, जांच और परिवहन की सुविधा।"
        ),
        "benefits_summary": "Free normal & C-section delivery, free drugs, free diagnostics, free diet during stay, and free home-to-facility transport.",
        "benefits_summary_hi": "निःशुल्क सामान्य और सिजेरियन प्रसव, मुफ्त दवाइयां, जांच, भोजन और मुफ्त एम्बुलेंस परिवहन।",
        "coverage_amount_inr": 0,
        "eligibility_criteria": [
            "All pregnant women accessing public health institutions (PHC, CHC, District Hospital)",
            "Sick infants up to 1 year of age accessing public health institutions",
        ],
        "eligibility_rules": {
            "universal": True,
            "maternal_only": True,
            "area_types": ["rural", "urban"],
        },
        "required_documents": [
            "MCP (Mother & Child Protection) Card",
            "Hospital registration / OPD slip",
        ],
        "source_url": "https://cmhelpline.mp.gov.in/",
        "application_url": "https://cmhelpline.mp.gov.in/",
        "helpline": "104 / 108",
        "last_verified_date": "2026-12-20",
        "is_active": True,
    },
]

DEMO_PROCEDURE_COSTS = [
    # Normal Delivery
    ("cost-nd-vns-gov", "Normal Delivery", "Gynecology & Obstetrics", "government", "Varanasi", "Uttar Pradesh", 0, 1500, 1),
    ("cost-nd-vns-pvt", "Normal Delivery", "Gynecology & Obstetrics", "private", "Varanasi", "Uttar Pradesh", 12000, 28000, 1),
    ("cost-nd-lko-gov", "Normal Delivery", "Gynecology & Obstetrics", "government", "Lucknow", "Uttar Pradesh", 0, 2000, 1),
    ("cost-nd-lko-pvt", "Normal Delivery", "Gynecology & Obstetrics", "private", "Lucknow", "Uttar Pradesh", 18000, 42000, 1),
    ("cost-nd-del-gov", "Normal Delivery", "Gynecology & Obstetrics", "government", "Delhi", "Delhi", 0, 2500, 1),
    ("cost-nd-del-pvt", "Normal Delivery", "Gynecology & Obstetrics", "private", "Delhi", "Delhi", 28000, 65000, 1),

    # C-Section Delivery
    ("cost-cs-vns-gov", "C-Section Delivery", "Gynecology & Obstetrics", "government", "Varanasi", "Uttar Pradesh", 0, 3500, 1),
    ("cost-cs-vns-pvt", "C-Section Delivery", "Gynecology & Obstetrics", "private", "Varanasi", "Uttar Pradesh", 25000, 55000, 1),
    ("cost-cs-lko-gov", "C-Section Delivery", "Gynecology & Obstetrics", "government", "Lucknow", "Uttar Pradesh", 0, 4500, 1),
    ("cost-cs-lko-pvt", "C-Section Delivery", "Gynecology & Obstetrics", "private", "Lucknow", "Uttar Pradesh", 35000, 75000, 1),
    ("cost-cs-del-gov", "C-Section Delivery", "Gynecology & Obstetrics", "government", "Delhi", "Delhi", 0, 5000, 1),
    ("cost-cs-del-pvt", "C-Section Delivery", "Gynecology & Obstetrics", "private", "Delhi", "Delhi", 50000, 115000, 1),

    # Cataract Surgery
    ("cost-cat-vns-gov", "Cataract Surgery", "Ophthalmology", "government", "Varanasi", "Uttar Pradesh", 0, 2000, 1),
    ("cost-cat-vns-pvt", "Cataract Surgery", "Ophthalmology", "private", "Varanasi", "Uttar Pradesh", 12000, 30000, 1),
    ("cost-cat-lko-gov", "Cataract Surgery", "Ophthalmology", "government", "Lucknow", "Uttar Pradesh", 0, 2500, 1),
    ("cost-cat-lko-pvt", "Cataract Surgery", "Ophthalmology", "private", "Lucknow", "Uttar Pradesh", 15000, 38000, 1),
    ("cost-cat-del-gov", "Cataract Surgery", "Ophthalmology", "government", "Delhi", "Delhi", 0, 3000, 1),
    ("cost-cat-del-pvt", "Cataract Surgery", "Ophthalmology", "private", "Delhi", "Delhi", 20000, 52000, 1),

    # Appendectomy
    ("cost-app-vns-gov", "Appendectomy", "General Surgery", "government", "Varanasi", "Uttar Pradesh", 0, 4000, 1),
    ("cost-app-vns-pvt", "Appendectomy", "General Surgery", "private", "Varanasi", "Uttar Pradesh", 22000, 48000, 1),
    ("cost-app-lko-gov", "Appendectomy", "General Surgery", "government", "Lucknow", "Uttar Pradesh", 0, 5000, 1),
    ("cost-app-lko-pvt", "Appendectomy", "General Surgery", "private", "Lucknow", "Uttar Pradesh", 28000, 62000, 1),
    ("cost-app-del-gov", "Appendectomy", "General Surgery", "government", "Delhi", "Delhi", 0, 6000, 1),
    ("cost-app-del-pvt", "Appendectomy", "General Surgery", "private", "Delhi", "Delhi", 40000, 88000, 1),

    # Angioplasty (Single Stent)
    ("cost-ang-vns-gov", "Angioplasty (Single Stent)", "Cardiology", "government", "Varanasi", "Uttar Pradesh", 15000, 45000, 1),
    ("cost-ang-vns-pvt", "Angioplasty (Single Stent)", "Cardiology", "private", "Varanasi", "Uttar Pradesh", 85000, 165000, 1),
    ("cost-ang-lko-gov", "Angioplasty (Single Stent)", "Cardiology", "government", "Lucknow", "Uttar Pradesh", 18000, 50000, 1),
    ("cost-ang-lko-pvt", "Angioplasty (Single Stent)", "Cardiology", "private", "Lucknow", "Uttar Pradesh", 105000, 195000, 1),
    ("cost-ang-del-gov", "Angioplasty (Single Stent)", "Cardiology", "government", "Delhi", "Delhi", 20000, 55000, 1),
    ("cost-ang-del-pvt", "Angioplasty (Single Stent)", "Cardiology", "private", "Delhi", "Delhi", 125000, 240000, 1),

    # MRI Brain
    ("cost-mri-vns-gov", "MRI Brain", "Diagnostics & Radiology", "government", "Varanasi", "Uttar Pradesh", 1500, 3000, 0),
    ("cost-mri-vns-pvt", "MRI Brain", "Diagnostics & Radiology", "private", "Varanasi", "Uttar Pradesh", 4500, 8500, 0),
    ("cost-mri-lko-gov", "MRI Brain", "Diagnostics & Radiology", "government", "Lucknow", "Uttar Pradesh", 1800, 3500, 0),
    ("cost-mri-lko-pvt", "MRI Brain", "Diagnostics & Radiology", "private", "Lucknow", "Uttar Pradesh", 5500, 9500, 0),
    ("cost-mri-del-gov", "MRI Brain", "Diagnostics & Radiology", "government", "Delhi", "Delhi", 2000, 4000, 0),
    ("cost-mri-del-pvt", "MRI Brain", "Diagnostics & Radiology", "private", "Delhi", "Delhi", 6000, 12000, 0),

    # Complete Blood Count (CBC)
    ("cost-cbc-vns-gov", "Complete Blood Count (CBC)", "Diagnostics & Pathology", "government", "Varanasi", "Uttar Pradesh", 0, 50, 0),
    ("cost-cbc-vns-pvt", "Complete Blood Count (CBC)", "Diagnostics & Pathology", "private", "Varanasi", "Uttar Pradesh", 200, 450, 0),
    ("cost-cbc-lko-gov", "Complete Blood Count (CBC)", "Diagnostics & Pathology", "government", "Lucknow", "Uttar Pradesh", 0, 80, 0),
    ("cost-cbc-lko-pvt", "Complete Blood Count (CBC)", "Diagnostics & Pathology", "private", "Lucknow", "Uttar Pradesh", 250, 550, 0),
    ("cost-cbc-del-gov", "Complete Blood Count (CBC)", "Diagnostics & Pathology", "government", "Delhi", "Delhi", 0, 100, 0),
    ("cost-cbc-del-pvt", "Complete Blood Count (CBC)", "Diagnostics & Pathology", "private", "Delhi", "Delhi", 300, 650, 0),

    # Bhopal (Madhya Pradesh) - Illustrative DEMO DATA
    ("cost-nd-bpl-gov", "Normal Delivery", "Gynecology & Obstetrics", "government", "Bhopal", "Madhya Pradesh", 0, 1500, 1),
    ("cost-nd-bpl-pvt", "Normal Delivery", "Gynecology & Obstetrics", "private", "Bhopal", "Madhya Pradesh", 15000, 35000, 1),
    ("cost-cs-bpl-gov", "C-Section Delivery", "Gynecology & Obstetrics", "government", "Bhopal", "Madhya Pradesh", 0, 4000, 1),
    ("cost-cs-bpl-pvt", "C-Section Delivery", "Gynecology & Obstetrics", "private", "Bhopal", "Madhya Pradesh", 30000, 68000, 1),
    ("cost-cat-bpl-gov", "Cataract Surgery", "Ophthalmology", "government", "Bhopal", "Madhya Pradesh", 0, 2000, 1),
    ("cost-cat-bpl-pvt", "Cataract Surgery", "Ophthalmology", "private", "Bhopal", "Madhya Pradesh", 14000, 35000, 1),
    ("cost-app-bpl-gov", "Appendectomy", "General Surgery", "government", "Bhopal", "Madhya Pradesh", 0, 4500, 1),
    ("cost-app-bpl-pvt", "Appendectomy", "General Surgery", "private", "Bhopal", "Madhya Pradesh", 25000, 58000, 1),
    ("cost-ang-bpl-gov", "Angioplasty (Single Stent)", "Cardiology", "government", "Bhopal", "Madhya Pradesh", 16000, 48000, 1),
    ("cost-ang-bpl-pvt", "Angioplasty (Single Stent)", "Cardiology", "private", "Bhopal", "Madhya Pradesh", 95000, 185000, 1),
    ("cost-mri-bpl-gov", "MRI Brain", "Diagnostics & Radiology", "government", "Bhopal", "Madhya Pradesh", 1800, 3200, 0),
    ("cost-mri-bpl-pvt", "MRI Brain", "Diagnostics & Radiology", "private", "Bhopal", "Madhya Pradesh", 5000, 9000, 0),
    ("cost-cbc-bpl-gov", "Complete Blood Count (CBC)", "Diagnostics & Pathology", "government", "Bhopal", "Madhya Pradesh", 0, 60, 0),
    ("cost-cbc-bpl-pvt", "Complete Blood Count (CBC)", "Diagnostics & Pathology", "private", "Bhopal", "Madhya Pradesh", 220, 500, 0),
]


def seed_schemes_and_costs_if_empty() -> None:
    """Seed verified government schemes and illustrative demo procedure costs."""
    init_db()
    conn = get_connection()
    try:
        for s in VERIFIED_SCHEMES:
            conn.execute(
                """
                INSERT OR IGNORE INTO government_schemes (
                    id, short_code, name, name_hi, level, state_applicability,
                    description, description_hi, benefits_summary, benefits_summary_hi,
                    coverage_amount_inr, eligibility_criteria, eligibility_rules,
                    required_documents, source_url, application_url, helpline,
                    last_verified_date, is_active
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    s["id"],
                    s["short_code"],
                    s["name"],
                    s["name_hi"],
                    s["level"],
                    json.dumps(s["state_applicability"]),
                    s["description"],
                    s["description_hi"],
                    s["benefits_summary"],
                    s["benefits_summary_hi"],
                    s["coverage_amount_inr"],
                    json.dumps(s["eligibility_criteria"]),
                    json.dumps(s["eligibility_rules"]),
                    json.dumps(s["required_documents"]),
                    s["source_url"],
                    s["application_url"],
                    s["helpline"],
                    s["last_verified_date"],
                    int(s["is_active"]),
                ),
            )

        for row in DEMO_PROCEDURE_COSTS:
            (
                cid,
                proc,
                spec,
                cat,
                city,
                state,
                min_c,
                max_c,
                ayushman,
            ) = row
            conn.execute(
                """
                INSERT OR IGNORE INTO procedure_costs (
                    id, procedure_name, specialty, facility_category,
                    city, state, min_cost_inr, max_cost_inr,
                    ayushman_covered, source, last_verified_date, is_demo
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    cid,
                    proc,
                    spec,
                    cat,
                    city,
                    state,
                    min_c,
                    max_c,
                    ayushman,
                    "Sehat Orbit Demo Cost Benchmark (Illustrative)",
                    "2026-12-20",
                    1,
                ),
            )
        conn.commit()
    finally:
        conn.close()

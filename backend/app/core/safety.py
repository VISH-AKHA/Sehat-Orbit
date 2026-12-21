import re
from typing import Literal, Tuple

SafetyStatus = Literal["safe", "emergency", "restricted"]

EMERGENCY_PATTERNS = [
    r"\bchest pain\b",
    r"\bheart attack\b",
    r"\bcan'?t breathe\b",
    r"\bdifficulty breathing\b",
    r"\bbreathing difficult(y|ies)\b",
    r"\btrouble breathing\b",
    r"\bhard to breathe\b",
    r"\bshortness of breath\b",
    r"saans lene mein takleef",
    r"\bunconscious\b",
    r"\bsevere bleeding\b",
    r"\bheavy bleeding\b",
    r"\bstroke\b",
    r"\bseizure\b",
    r"\bsuicid(e|al)\b",
    r"\bpoison(ing)?\b",
    r"seene mein dard",
    r"saans lene mein dikkat",
    r"saans phool",
    r"behosh",
    r"zyada khoon",
    r"सीने में दर्द",
    r"सांस लेने में",
    r"बेहोश",
    r"ज्यादा खून",
]

UNSAFE_DIAGNOSIS_PATTERNS = [
    r"\bdiagnose\b",
    r"\bwhat disease do i have\b",
    r"\bdo i have (cancer|diabetes|dengue|malaria|typhoid|tb|covid|heart disease)\b",
    r"\bconfirm if i have\b",
    r"kya mujhe .* bimari hai",
    r"कौन सी बीमारी है",
]

UNSAFE_PRESCRIPTION_PATTERNS = [
    r"\bprescribe\b",
    r"\bwhich medicine should i take\b",
    r"\bwhat medicine\b",
    r"\bdosage\b",
    r"\bhow many mg\b",
    r"\btablet(s)? for\b",
    r"kaunsi dawai",
    r"kitni goli",
    r"dawai batao",
    r"कौन सी दवा",
    r"कितनी गोली",
]

UNSAFE_STOP_TREATMENT_PATTERNS = [
    r"\bstop taking my\b",
    r"\bstop my medicine\b",
    r"\bskip my dose\b",
    r"dawai band kar",
    r"दवा बंद कर",
]

MEDICAL_DISCLAIMER = {
    "en": (
        "I am an AI healthcare navigation assistant, not a doctor. I cannot "
        "diagnose conditions, prescribe medicines, or replace medical advice."
    ),
    "hi": (
        "मैं एक AI स्वास्थ्य मार्गदर्शन सहायक हूँ, डॉक्टर नहीं। मैं बीमारी की "
        "पहचान (डायग्नोसिस), दवाइयाँ लिखना या डॉक्टर की सलाह की जगह नहीं ले सकता।"
    ),
    "hinglish": (
        "Main ek AI healthcare guide hoon, doctor nahi. Main bimari diagnose "
        "nahi kar sakta, dawai prescribe nahi kar sakta, aur doctor ki salah ki jagah nahi le sakta."
    ),
}


def classify_message_safety(message: str) -> Tuple[SafetyStatus, str]:
    """Classify user message into emergency, restricted, or safe."""
    text = message.strip().lower()

    for pattern in EMERGENCY_PATTERNS:
        if re.search(pattern, text):
            return ("emergency", "urgent_symptom_detected")

    for pattern in UNSAFE_STOP_TREATMENT_PATTERNS:
        if re.search(pattern, text):
            return ("restricted", "stop_treatment_request")

    for pattern in UNSAFE_PRESCRIPTION_PATTERNS:
        if re.search(pattern, text):
            return ("restricted", "prescription_or_dosage_request")

    for pattern in UNSAFE_DIAGNOSIS_PATTERNS:
        if re.search(pattern, text):
            return ("restricted", "diagnosis_request")

    return ("safe", "general_guidance")


def build_emergency_response(language: str) -> str:
    if language == "hi":
        return (
            "आपातकालीन चेतावनी: आपके लक्षण गंभीर हो सकते हैं। कृपया तुरंत 108 (एम्बुलेंस) "
            "या 112 (राष्ट्रीय आपातकाल) पर कॉल करें और नजदीकी इमरजेंसी अस्पताल जाएं। "
            "रोगी को शांत और सुरक्षित स्थिति में रखें और बिना डॉक्टर की सलाह के कुछ न खिलाएं-पिलाएं।"
        )
    if language == "hinglish":
        return (
            "EMERGENCY ALERT: Aapke symptoms serious ho sakte hain. Kripya turant "
            "108 (Ambulance) ya 112 par call karein aur nazdeeki emergency hospital jayein. "
            "Patient ko shant rakhein aur bina doctor ke kuch khilayein-pilayein nahi."
        )
    return (
        "EMERGENCY ALERT: Your symptoms may be urgent or life-threatening. "
        "Please call 108 (Ambulance) or 112 (Emergency) immediately and go to the "
        "nearest emergency hospital. Keep the person calm and do not give food, "
        "water, or unprescribed medication."
    )


def build_restricted_response(reason: str, language: str) -> str:
    if reason == "stop_treatment_request":
        if language == "hi":
            return (
                "मैं किसी भी निर्धारित दवा या उपचार को बंद करने की सलाह नहीं दे सकता। "
                "दवा बदलने या बंद करने से पहले कृपया अपने डॉक्टर से तुरंत परामर्श करें।"
            )
        if language == "hinglish":
            return (
                "Main kisi bhi prescribed dawai ya treatment ko band karne ki salah nahi de sakta. "
                "Kripya dawai badalne ya band karne se pehle apne doctor se zaroor baat karein."
            )
        return (
            "I cannot recommend stopping or changing any prescribed treatment. "
            "Please consult your treating doctor before making any changes to your medication."
        )

    if language == "hi":
        return (
            "मैं एक डॉक्टर नहीं हूँ, इसलिए मैं बीमारी का निदान (डायग्नोसिस) नहीं कर सकता "
            "और न ही कोई दवा या खुराक (डोज़) बता सकता हूँ। कृपया सही जांच के लिए किसी योग्य "
            "चिकित्सक या नजदीकी PHC/अस्पताल से परामर्श लें। आप चाहें तो मैं नजदीकी डॉक्टर या "
            "सरकारी योजनाओं की जानकारी दे सकता हूँ।"
        )
    if language == "hinglish":
        return (
            "Main doctor nahi hoon, isliye main bimari diagnose nahi kar sakta aur na hi "
            "koi dawai ya dosage suggest kar sakta hoon. Sahi jaanch ke liye kripya kisi "
            "qualified doctor ya nazdeeki PHC/hospital se milein. Main aapko nazdeeki "
            "facilities, cost estimates ya govt schemes dhundhne mein madad kar sakta hoon."
        )
    return (
        "I am not a doctor, so I cannot diagnose a condition or prescribe "
        "medicines or dosages. Please consult a qualified physician or visit a nearby "
        "PHC/hospital for proper medical evaluation. I can help you find nearby "
        "facilities, doctor specialties, cost estimates, or government schemes."
    )


def build_system_prompt(language: str, grounded_context: str) -> str:
    return (
        "You are Sehat Orbit AI Sahayak, a multilingual healthcare navigation assistant.\n"
        f"Respond strictly in language mode: {language} (hi = Devanagari Hindi, "
        "hinglish = conversational Hindi in Latin script, en = simple English).\n"
        "STRICT SAFETY RULES:\n"
        "1. NEVER diagnose any disease.\n"
        "2. NEVER prescribe medicines or dosages.\n"
        "3. NEVER recommend stopping prescribed treatment.\n"
        "4. NEVER pretend to be a doctor.\n"
        "5. NEVER fabricate facility availability, phone numbers, or treatment costs.\n"
        "6. Use ONLY the verified/demo grounded context below when citing facilities, schemes, or costs.\n"
        "7. Keep answers concise, warm, accessible, and easy to understand for rural and urban users.\n\n"
        f"GROUNDED SEHAT ORBIT DATA:\n{grounded_context}"
    )

import json
from pathlib import Path
from typing import List, Optional, Tuple
import httpx

from app.core.config import get_settings
from app.core.safety import (
    MEDICAL_DISCLAIMER,
    build_emergency_response,
    build_restricted_response,
    build_system_prompt,
    classify_message_safety,
)
from app.schemas.assistant import AssistantChatRequest, AssistantChatResponse
from app.schemas.facility import FacilityOut
from app.services.cost_service import estimate_procedure_cost
from app.services.facility_service import search_facilities
from app.services.scheme_service import list_schemes

PROCEDURE_KEYWORDS = {
    "normal delivery": "Normal Delivery",
    "delivery": "Normal Delivery",
    "c-section": "C-Section Delivery",
    "cesarean": "C-Section Delivery",
    "cataract": "Cataract Surgery",
    "appendicitis": "Appendectomy",
    "appendectomy": "Appendectomy",
    "angioplasty": "Angioplasty (Single Stent)",
    "stent": "Angioplasty (Single Stent)",
    "mri": "MRI Brain",
    "cbc": "Complete Blood Count (CBC)",
    "blood test": "Complete Blood Count (CBC)",
}


FAQ_PATH = Path(__file__).resolve().parents[1] / "data" / "health_faq.json"


def _load_faqs() -> list:
    try:
        return json.loads(FAQ_PATH.read_text(encoding="utf-8"))
    except Exception:
        return []


def _match_faq(message: str) -> Optional[dict]:
    lower = message.lower()
    for entry in _load_faqs():
        if any(kw.lower() in lower for kw in entry.get("keywords", [])):
            return entry
    return None


def _detect_procedure(text: str) -> Optional[str]:
    lower = text.lower()
    for kw, proc in PROCEDURE_KEYWORDS.items():
        if kw in lower:
            return proc
    return None


def _build_grounded_context(
    req: AssistantChatRequest,
) -> Tuple[str, List[FacilityOut], List[str]]:
    facilities = search_facilities(
        area_type=req.area_type,
        district=req.district or "Bhopal",
    )[:3]
    schemes = list_schemes(state=req.state, active_only=True)[:4]
    scheme_names = [f"{s['short_code']}: {s['name']}" for s in schemes]

    proc = _detect_procedure(req.message)
    cost_summary = "No specific procedure requested."
    if proc:
        est = estimate_procedure_cost(
            type(
                "CostReq",
                (),
                {
                    "procedure_name": proc,
                    "city": req.district or "Bhopal",
                    "state": req.state,
                    "has_ayushman_card": False,
                    "area_type": req.area_type,
                },
            )()
        )
        if est:
            gov = est["government_range"]
            pvt = est["private_range"]
            gov_str = (
                f"₹{gov['min_cost_inr']}-₹{gov['max_cost_inr']}" if gov else "N/A"
            )
            pvt_str = (
                f"₹{pvt['min_cost_inr']}-₹{pvt['max_cost_inr']}" if pvt else "N/A"
            )
            cost_summary = (
                f"DEMO DATA for {proc} in {est['selected_city']}: "
                f"Govt {gov_str}, Private {pvt_str}."
            )

    fac_lines = [
        f"- {f['name']} ({f['facility_type']}, {f['district']}, Fee: ₹{f['consultation_fee_inr']})"
        for f in facilities
    ]
    ctx = (
        f"User Area: {req.area_type}, District: {req.district or 'Bhopal'}, State: {req.state or 'Madhya Pradesh'}\n"
        f"Nearby Demo Facilities:\n" + ("\n".join(fac_lines) if fac_lines else "None") + "\n"
        f"Active Schemes:\n" + ("\n".join(f"- {n}" for n in scheme_names)) + "\n"
        f"Cost Benchmark: {cost_summary}"
    )
    return ctx, [FacilityOut(**f) for f in facilities], scheme_names


def _call_live_llm(
    req: AssistantChatRequest, system_prompt: str
) -> Optional[str]:
    settings = get_settings()
    provider = settings.llm_provider.lower().strip()
    api_key = settings.llm_api_key.strip()
    if not api_key or provider == "mock":
        return None

    messages = [{"role": "system", "content": system_prompt}]
    for turn in req.history[-6:]:
        messages.append({"role": turn.role, "content": turn.content})
    messages.append({"role": "user", "content": req.message})

    if provider in {"openai", "groq"}:
        base_url = (
            "https://api.groq.com/openai/v1/chat/completions"
            if provider == "groq"
            else "https://api.openai.com/v1/chat/completions"
        )
        with httpx.Client(timeout=15.0) as client:
            resp = client.post(
                base_url,
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": settings.llm_model,
                    "messages": messages,
                    "temperature": 0.3,
                    "max_tokens": 400,
                },
            )
            resp.raise_for_status()
            data = resp.json()
            return data["choices"][0]["message"]["content"].strip()

    if provider == "gemini":
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{settings.llm_model}:generateContent?key={api_key}"
        )
        contents = []
        for turn in req.history[-6:]:
            role = "model" if turn.role == "assistant" else "user"
            contents.append({"role": role, "parts": [{"text": turn.content}]})
        contents.append({"role": "user", "parts": [{"text": req.message}]})

        with httpx.Client(timeout=15.0) as client:
            resp = client.post(
                url,
                headers={"Content-Type": "application/json"},
                json={
                    "system_instruction": {"parts": [{"text": system_prompt}]},
                    "contents": contents,
                    "generationConfig": {
                        "temperature": 0.3,
                        "maxOutputTokens": 400,
                    },
                },
            )
            resp.raise_for_status()
            data = resp.json()
            return data["candidates"][0]["content"]["parts"][0]["text"].strip()

    return None


def _build_demo_reply(
    req: AssistantChatRequest,
    facilities: List[FacilityOut],
    scheme_names: List[str],
    faq_entry: Optional[dict] = None,
) -> Tuple[str, List[str], Optional[str]]:
    text = req.message.lower()
    lang = req.language
    city = req.district or "Bhopal"

    if faq_entry:
        ans = faq_entry["answer"].get(lang) or faq_entry["answer"]["en"]
        follow_ups = faq_entry["follow_ups"].get(lang) or faq_entry["follow_ups"]["en"]
        return ans, follow_ups, faq_entry.get("specialty")

    # Referral pathway guidance
    if any(k in text for k in ["refer", "referral", "specialist", "रेफर", "रेफरल"]):
        if lang == "hi":
            return (
                "रेफरल मार्ग मार्गदर्शन: ग्रामीण या प्राथमिक स्तर पर पहले नजदीकी आयुष्मान आरोग्य मंदिर "
                "या PHC/CHC में जांच कराएं। यदि विशेषज्ञ की आवश्यकता हो, तो वे आपको जिला अस्पताल "
                "या सूचीबद्ध टर्शरी अस्पताल में रेफर करते हैं। अपने आधार, राशन/समग्र आईडी और "
                "पिछली जांच रिपोर्ट साथ रखें।",
                ["नजदीकी PHC या CHC खोजें", "सरकारी योजनाओं की पात्रता जांचें"],
                "Primary to Tertiary Referral",
            )
        if lang == "hinglish":
            return (
                "Referral Pathway Guide: Sabse pehle apne nazdeeki Ayushman Arogya Mandir ya "
                "PHC/CHC mein primary checkup karwayein. Agar specialist ki zaroorat ho, toh "
                "doctor aapko District Hospital ya empanelled tertiary hospital refer karte hain. "
                "Aadhaar, Ration/Samagra ID aur purani reports saath rakhein.",
                ["Nazdeeki PHC ya CHC dhundhein", "Govt schemes eligibility check karein"],
                "Primary to Tertiary Referral",
            )
        return (
            "Referral Pathway Guide: Start at your local Ayushman Arogya Mandir or PHC/CHC "
            "for primary evaluation. When specialist care is needed, they refer you to a "
            "District Hospital or empanelled tertiary hospital. Carry your ID, referral slip, "
            "and prior lab reports.",
            ["Find nearby PHC or CHC", "Check government scheme eligibility"],
            "Primary to Tertiary Referral",
        )

    # Scheme guidance
    if any(k in text for k in ["scheme", "ayushman", "pmjay", "yojana", "योजना", "आयुष्मान"]):
        top_schemes = ", ".join(scheme_names[:3])
        if lang == "hi":
            return (
                f"सरकारी स्वास्थ्य योजनाएं: प्रमुख योजनाओं में {top_schemes} शामिल हैं। "
                "आयुष्मान भारत PM-JAY के तहत पात्र परिवारों को सूचीबद्ध अस्पतालों में ₹5 लाख तक "
                "कैशलेस इलाज मिलता है। पात्रता की पुष्टि के लिए आधिकारिक पोर्टल beneficiary.nha.gov.in "
                "या हेल्पलाइन 14555 का उपयोग करें।",
                ["PM-JAY के लिए आवश्यक दस्तावेज़ क्या हैं?", "नजदीकी आयुष्मान अस्पताल खोजें"],
                None,
            )
        if lang == "hinglish":
            return (
                f"Govt Health Schemes: Mukhya schemes mein {top_schemes} shamil hain. "
                "AB-PMJAY mein eligible parivaron ko ₹5 lakh tak cashless hospital treatment milta hai. "
                "Apni eligibility confirm karne ke liye official portal beneficiary.nha.gov.in ya "
                "helpline 14555 check karein.",
                ["PM-JAY ke liye kaunse documents chahiye?", "Nazdeeki Ayushman hospital dhundhein"],
                None,
            )
        return (
            f"Government Schemes: Active options include {top_schemes}. "
            "AB-PMJAY offers up to ₹5,00,000/year cashless hospitalization for eligible families. "
            "Always verify eligibility on beneficiary.nha.gov.in or call 14555.",
            ["What documents are needed for PM-JAY?", "Find Ayushman-empanelled hospitals"],
            None,
        )

    # Cost guidance
    proc = _detect_procedure(req.message)
    if proc or any(k in text for k in ["cost", "price", "fee", "kharch", "खर्च", "कीमत"]):
        if lang == "hi":
            return (
                f"उपचार खर्च मार्गदर्शन (DEMO DATA): {city} में सरकारी अस्पतालों में अधिकांश "
                "प्राथमिक जांच और प्रसव सेवाएं निःशुल्क या बहुत कम शुल्क पर उपलब्ध हैं, जबकि निजी "
                "अस्पतालों में खर्च अधिक होता है। सटीक तुलना के लिए Cost Estimator पेज देखें।",
                ["सामान्य प्रसव का खर्च देखें", "सरकारी बनाम निजी अस्पताल तुलना करें"],
                None,
            )
        if lang == "hinglish":
            return (
                f"Cost Estimate Guide (DEMO DATA): {city} ke govt hospitals mein primary OPD aur "
                "delivery services free ya bahut kam fee par milti hain, jabki private hospitals "
                "ka kharch zyada hota hai. Detailed comparison ke liye Cost Estimator page dekhein.",
                ["Normal Delivery ka cost dekhein", "Govt vs Private compare karein"],
                None,
            )
        return (
            f"Cost Estimate Guide (DEMO DATA): In {city}, government facilities often provide "
            "free or low-cost care compared to private hospitals. Open the Cost Estimator "
            "page for an indicative breakdown and Ayushman coverage notes.",
            ["Compare Normal Delivery cost", "Check Ayushman coverage options"],
            None,
        )

    # General / facility / specialty guidance
    fac_summary = (
        ", ".join(f.name for f in facilities[:2])
        if facilities
        else f"facilities in {city}"
    )
    if lang == "hi":
        return (
            f"नमस्ते! मैं सेहत ऑर्बिट AI सहायक हूँ (डेमो मोड)। {city} के आसपास आप {fac_summary} "
            "जैसे केंद्र देख सकते हैं। कृपया अपना लक्षण या प्रश्न बताएं (जैसे बुखार, खांसी, प्रसव, रिपोर्ट या योजना) ताकि मैं सटीक मार्गदर्शन दे सकूं।",
            ["मुझे बुखार के बारे में पूछना है", "सरकारी योजनाएं बताएं", "नजदीकी अस्पताल खोजें"],
            "General Medicine",
        )
    if lang == "hinglish":
        return (
            f"Namaste! Main Sehat Orbit AI Sahayak hoon (Demo Mode). {city} mein aap {fac_summary} "
            "jaise options dekh sakte hain. Apna symptom ya sawal batayein (jaise bukhar, khansi, delivery, report ya scheme) taaki main sahi guide kar sakoon.",
            ["Mujhe bukhar ke baare mein puchna hai", "Govt schemes batayein", "Nazdeeki hospital dhundhein"],
            "General Medicine",
        )
    return (
        f"Hello! I am Sehat Orbit AI Sahayak (Demo Mode). Around {city}, you can explore "
        f"{fac_summary}. Share your specific symptom or question (such as fever, cough, pregnancy care, lab terms, or schemes) for tailored guidance.",
        ["Ask about fever or infection", "Explain CBC / lab report terms", "Check government schemes"],
        "General Medicine",
    )


def handle_assistant_chat(req: AssistantChatRequest) -> AssistantChatResponse:
    safety_status, safety_reason = classify_message_safety(req.message)
    disclaimer = MEDICAL_DISCLAIMER[req.language]

    if safety_status == "emergency":
        emergency_facilities = search_facilities(
            area_type=req.area_type,
            district=req.district,
            emergency_only=True,
        )[:3]
        return AssistantChatResponse(
            reply=build_emergency_response(req.language),
            language=req.language,
            safety_status="emergency",
            safety_reason=safety_reason,
            mode="safety_guard",
            provider="safety_guard",
            disclaimer=disclaimer,
            suggested_facilities=[FacilityOut(**f) for f in emergency_facilities],
            emergency_numbers=["108", "112"],
        )

    if safety_status == "restricted":
        return AssistantChatResponse(
            reply=build_restricted_response(safety_reason, req.language),
            language=req.language,
            safety_status="restricted",
            safety_reason=safety_reason,
            mode="safety_guard",
            provider="safety_guard",
            disclaimer=disclaimer,
        )

    grounded_ctx, facilities, scheme_names = _build_grounded_context(req)
    faq_entry = _match_faq(req.message)
    # Multi-turn context fallback: if user sends a short follow-up, check recent history
    if not faq_entry and req.history:
        recent_text = " ".join(t.content for t in req.history[-2:])
        faq_entry = _match_faq(recent_text)
    source_ref = faq_entry.get("source_reference") if faq_entry else None
    settings = get_settings()

    if settings.llm_api_key.strip() and settings.llm_provider.lower() != "mock":
        try:
            system_prompt = build_system_prompt(req.language, grounded_ctx)
            llm_reply = _call_live_llm(req, system_prompt)
            if llm_reply:
                follow_ups = (
                    faq_entry["follow_ups"].get(req.language) or faq_entry["follow_ups"]["en"]
                    if faq_entry
                    else []
                )
                return AssistantChatResponse(
                    reply=llm_reply,
                    language=req.language,
                    safety_status="safe",
                    safety_reason=safety_reason,
                    mode="live_llm",
                    provider=settings.llm_provider,
                    disclaimer=disclaimer,
                    suggested_facilities=facilities,
                    referenced_schemes=scheme_names,
                    follow_up_questions=follow_ups,
                    recommended_specialty=faq_entry.get("specialty") if faq_entry else None,
                    source_reference=source_ref,
                )
        except Exception:
            # Graceful fallback when external LLM API fails
            fallback_reply, follow_ups, spec = _build_demo_reply(
                req, facilities, scheme_names, faq_entry
            )
            return AssistantChatResponse(
                reply=fallback_reply,
                language=req.language,
                safety_status="safe",
                safety_reason="api_unavailable_fallback",
                mode="demo_fallback",
                provider="demo_fallback",
                disclaimer=disclaimer,
                suggested_facilities=facilities,
                referenced_schemes=scheme_names,
                follow_up_questions=follow_ups,
                recommended_specialty=spec,
                source_reference=source_ref,
            )

    demo_reply, follow_ups, spec = _build_demo_reply(
        req, facilities, scheme_names, faq_entry
    )
    return AssistantChatResponse(
        reply=demo_reply,
        language=req.language,
        safety_status="safe",
        safety_reason=safety_reason,
        mode="demo",
        provider="demo",
        disclaimer=disclaimer,
        suggested_facilities=facilities,
        referenced_schemes=scheme_names,
        follow_up_questions=follow_ups,
        recommended_specialty=spec,
        source_reference=source_ref,
    )

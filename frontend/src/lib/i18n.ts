export type UiLanguage = "en" | "hi";

const DICT = {
  en: {
    // Brand & Nav
    "brand.tagline": "Better Healthcare. Smarter Decisions. For Everyone.",
    "nav.dashboard": "Dashboard",
    "nav.assistant": "AI Assistant",
    "nav.discover": "Find Healthcare",
    "nav.estimator": "Cost Estimator",
    "nav.planner": "Health Planner",
    "nav.schemes": "Government Schemes",
    "nav.reports": "Report Analyser",
    "nav.profile": "Profile",
    "nav.features": "Features",
    "nav.howItWorks": "How It Works",
    "nav.ruralUrban": "Rural & Urban Access",
    "nav.login": "Log in",
    "nav.getStarted": "Get Started",
    "nav.signIn": "Sign In",
    "nav.apiLive": "API Live",
    "nav.localMode": "Local Mode",

    // Landing
    "landing.badge": "AI-Powered Healthcare Navigation for India",
    "landing.heroTitle": "Better Healthcare. Smarter Decisions. For Everyone.",
    "landing.heroDesc":
      "Sehat Orbit helps rural and urban families find verified hospitals, PHCs, and Ayushman Arogya Mandirs, estimate treatment costs transparently, analyse medical reports, and discover government schemes in Hindi and English.",
    "landing.ctaPrimary": "Get Started Free",
    "landing.ctaSecondary": "Explore Dashboard",
    "landing.chooseLang": "Choose your preferred language:",
    "landing.featuresLabel": "Platform Capabilities",
    "landing.featuresTitle": "Everything You Need to Navigate Care",
    "landing.howTitle": "How Sehat Orbit Works",
    "landing.ruralTitle": "For Rural Patients & Caregivers",
    "landing.urbanTitle": "For Urban Patients & Families",

    // Auth
    "auth.loginTab": "Login",
    "auth.signupTab": "Sign Up",
    "auth.forgotTab": "Reset",
    "auth.welcomeBack": "Welcome back",
    "auth.createAccount": "Create your Sehat Orbit account",
    "auth.passwordRecovery": "Password recovery",
    "auth.fullName": "Full Name",
    "auth.email": "Email Address",
    "auth.password": "Password",
    "auth.confirmPassword": "Confirm Password",
    "auth.signInBtn": "Sign In",
    "auth.signUpBtn": "Create Account & Continue",
    "auth.resetBtn": "Check Reset Availability",
    "auth.errEmail": "Please enter a valid email address.",
    "auth.errName": "Please enter your full name (at least 2 characters).",
    "auth.errPassword": "Password must be at least 8 characters long.",
    "auth.errMatch": "Passwords do not match.",
    "auth.backHome": "Back to Home",

    // Dashboard
    "dash.namaste": "Namaste",
    "dash.careMode": "Care Mode",
    "dash.completeOnboarding": "Complete Onboarding",
    "dash.emergencyBtn": "Emergency Assistance",
    "dash.aiTitle": "AI Healthcare Assistant",
    "dash.aiDesc":
      "Ask health navigation questions in Hindi, English, or Hinglish with voice support.",
    "dash.aiAction": "Open AI Sahayak",
    "dash.costTitle": "Estimated Cost Shortcut",
    "dash.costDesc":
      "Compare expected procedure costs across government and private facilities.",
    "dash.costAction": "Estimate Treatment Cost",
    "dash.schemesTitle": "Government Schemes",
    "dash.schemesDesc":
      "Explore Ayushman Bharat (PM-JAY) and state health schemes you may qualify for.",
    "dash.schemesAction": "Check Eligibility",
    "dash.nearbyTitle": "Nearby Healthcare Services",
    "dash.openDiscover": "Open Find Healthcare",
    "dash.reportTitle": "Medical Report Analyser",
    "dash.reportDesc":
      "Upload PDF, JPG, or PNG lab reports for simple Hindi/English explanations and follow-up reminders.",
    "dash.reportAction": "Open Report Analyser",
    "dash.recTitle": "Recommended Healthcare Options",
    "dash.emergTitle": "Emergency Assistance",
    "dash.call108": "Call Ambulance (108)",
    "dash.viewEmerg": "View Emergency Guidance",

    // Common & Validation
    "common.loading": "Loading...",
    "common.retry": "Retry",
    "common.cancel": "Cancel",
    "common.save": "Save",
    "common.delete": "Delete",
    "common.signInRequired": "Sign In Required",
    "common.backDashboard": "Back to Patient Dashboard",
    "footer.disclaimer":
      "Medical Disclaimer: Sehat Orbit provides navigation & guidance, not medical diagnosis or prescriptions.",
  },
  hi: {
    // Brand & Nav
    "brand.tagline": "बेहतर स्वास्थ्य सेवा। समझदार निर्णय। सबके लिए।",
    "nav.dashboard": "डैशबोर्ड",
    "nav.assistant": "AI सहायक",
    "nav.discover": "अस्पताल खोजें",
    "nav.estimator": "खर्च अनुमान",
    "nav.planner": "हेल्थ प्लानर",
    "nav.schemes": "सरकारी योजनाएं",
    "nav.reports": "रिपोर्ट विश्लेषक",
    "nav.profile": "प्रोफ़ाइल",
    "nav.features": "सुविधाएं",
    "nav.howItWorks": "कैसे काम करता है",
    "nav.ruralUrban": "ग्रामीण व शहरी सेवा",
    "nav.login": "लॉग इन",
    "nav.getStarted": "शुरू करें",
    "nav.signIn": "साइन इन",
    "nav.apiLive": "API चालू",
    "nav.localMode": "लोकल मोड",

    // Landing
    "landing.badge": "भारत के लिए AI-आधारित स्वास्थ्य मार्गदर्शन मंच",
    "landing.heroTitle": "बेहतर स्वास्थ्य सेवा। समझदार निर्णय। सबके लिए।",
    "landing.heroDesc":
      "सेहत ऑर्बिट ग्रामीण और शहरी परिवारों को नजदीकी अस्पताल, PHC और आयुष्मान आरोग्य मंदिर खोजने, इलाज का खर्च समझने, मेडिकल रिपोर्ट पढ़ने और सरकारी योजनाएं जानने में मदद करता है।",
    "landing.ctaPrimary": "मुफ़्त शुरू करें",
    "landing.ctaSecondary": "डैशबोर्ड देखें",
    "landing.chooseLang": "अपनी पसंदीदा भाषा चुनें:",
    "landing.featuresLabel": "मुख्य सुविधाएं",
    "landing.featuresTitle": "स्वास्थ्य सेवा चुनने के लिए हर ज़रूरी मदद",
    "landing.howTitle": "सेहत ऑर्बिट कैसे काम करता है",
    "landing.ruralTitle": "ग्रामीण मरीज़ों और परिवारों के लिए",
    "landing.urbanTitle": "शहरी मरीज़ों और परिवारों के लिए",

    // Auth
    "auth.loginTab": "लॉग इन",
    "auth.signupTab": "साइन अप",
    "auth.forgotTab": "रीसेट",
    "auth.welcomeBack": "वापसी पर स्वागत है",
    "auth.createAccount": "अपना सेहत ऑर्बिट खाता बनाएं",
    "auth.passwordRecovery": "पासवर्ड सहायता",
    "auth.fullName": "पूरा नाम",
    "auth.email": "ईमेल पता",
    "auth.password": "पासवर्ड",
    "auth.confirmPassword": "पासवर्ड की पुष्टि करें",
    "auth.signInBtn": "साइन इन करें",
    "auth.signUpBtn": "खाता बनाएं और आगे बढ़ें",
    "auth.resetBtn": "रीसेट स्थिति जांचें",
    "auth.errEmail": "कृपया सही ईमेल पता दर्ज करें।",
    "auth.errName": "कृपया कम से कम 2 अक्षरों का पूरा नाम दर्ज करें।",
    "auth.errPassword": "पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।",
    "auth.errMatch": "दोनों पासवर्ड मेल नहीं खा रहे हैं।",
    "auth.backHome": "होम पेज पर जाएं",

    // Dashboard
    "dash.namaste": "नमस्ते",
    "dash.careMode": "सेवा मोड",
    "dash.completeOnboarding": "प्रोफ़ाइल पूरा करें",
    "dash.emergencyBtn": "आपातकालीन सहायता",
    "dash.aiTitle": "AI स्वास्थ्य सहायक",
    "dash.aiDesc":
      "हिंदी, अंग्रेज़ी या हिंग्लिश में बोलकर या लिखकर स्वास्थ्य मार्गदर्शन पाएं।",
    "dash.aiAction": "AI सहायक खोलें",
    "dash.costTitle": "उपचार खर्च अनुमान",
    "dash.costDesc":
      "सरकारी और निजी अस्पतालों के संभावित खर्च की तुलना करें।",
    "dash.costAction": "खर्च का अनुमान देखें",
    "dash.schemesTitle": "सरकारी योजनाएं",
    "dash.schemesDesc":
      "आयुष्मान भारत (PM-JAY) और राज्य की स्वास्थ्य योजनाओं की पात्रता जांचें।",
    "dash.schemesAction": "पात्रता जांचें",
    "dash.nearbyTitle": "नजदीकी स्वास्थ्य सेवाएं",
    "dash.openDiscover": "अस्पताल खोजें खोलें",
    "dash.reportTitle": "मेडिकल रिपोर्ट विश्लेषक",
    "dash.reportDesc":
      "PDF, JPG या PNG जांच रिपोर्ट अपलोड करें और सरल हिंदी/अंग्रेज़ी में सारांश व फॉलो-अप रिमाइंडर पाएं।",
    "dash.reportAction": "रिपोर्ट विश्लेषक खोलें",
    "dash.recTitle": "सुझाए गए स्वास्थ्य विकल्प",
    "dash.emergTitle": "आपातकालीन सहायता",
    "dash.call108": "एम्बुलेंस कॉल करें (108)",
    "dash.viewEmerg": "आपातकालीन निर्देश देखें",

    // Common & Validation
    "common.loading": "लोड हो रहा है...",
    "common.retry": "पुनः प्रयास करें",
    "common.cancel": "रद्द करें",
    "common.save": "सहेजें",
    "common.delete": "हटाएं",
    "common.signInRequired": "साइन इन आवश्यक है",
    "common.backDashboard": "डैशबोर्ड पर वापस जाएं",
    "footer.disclaimer":
      "चिकित्सा अस्वीकरण: सेहत ऑर्बिट केवल मार्गदर्शन प्रदान करता है, बीमारी की पहचान या दवा की सलाह नहीं।",
  },
} as const;

export type TranslationKey = keyof typeof DICT.en;

export function translate(lang: UiLanguage, key: TranslationKey): string {
  return DICT[lang][key] ?? DICT.en[key];
}

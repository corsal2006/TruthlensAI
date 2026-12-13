import type { UILanguage } from '../types/satyacheck';

export interface Translations {
  nav: {
    howItWorks: string;
    features: string;
    languages: string;
    liveDemo: string;
    safety: string;
    login: string;
    tryFree: string;
    openApp: string;
  };
  hero: {
    badge: string;
    title1: string;
    title2: string;
    subtitle: string;
    whyTitle: string;
    whyDesc: string;
    ctaPrimary: string;
    ctaSecondary: string;
  };
  app: {
    newCheck: string;
    check: string;
    history: string;
    learn: string;
    settings: string;
    workspaceLabel: string;
    guestBadge: string;
    verifyTitle: string;
    verifySubtitle: string;
    reportTitle: string;
    reportSubtitle: string;
    analyzeBtn: string;
    privacyNote: string;
    suites: {
      verifyNewsTitle: string;
      verifyNewsShort: string;
      verifyNewsSubtitle: string;
      deepfakeTitle: string;
      deepfakeShort: string;
      deepfakeSubtitle: string;
      fakeAudioTitle: string;
      fakeAudioShort: string;
      fakeAudioSubtitle: string;
    };
    tabs: {
      text: string;
      link: string;
      image: string;
      audio: string;
      video: string;
    };
    placeholders: {
      text: string;
      link: string;
      linkCaption: string;
      imageCaption: string;
    };
    result: {
      checkAnother: string;
      highlightedPhrases: string;
      matchedFactCheck: string;
      viewSource: string;
      shareCard: string;
      copySummary: string;
      copied: string;
      reportWrong: string;
      reported: string;
      disclaimer: string;
      forensicsTitle: string;
      xaiTitle: string;
      proofTitle: string;
      proofSubtitle: string;
      techDrawerTitle: string;
      techDrawerSubtitle: string;
      newsOcrTitle: string;
      evidenceTitle: string;
      evidenceSubtitle: string;
      tokenTitle: string;
      tokenSubtitle: string;
      liveDnsTitle: string;
      extractedSignalsTitle: string;
      liveNewsTitle: string;
      whisperTranscriptTitle: string;
    };
  };
}

export const TRANSLATIONS: Record<UILanguage, Translations> = {
  en: {
    nav: {
      howItWorks: 'How it works',
      features: 'Detection suite',
      languages: 'Languages',
      liveDemo: 'Live demo',
      safety: 'Safety',
      login: 'Log in',
      tryFree: 'Try free',
      openApp: 'Open workspace',
    },
    hero: {
      badge: 'Multimodal AI Misinformation Detector for India',
      title1: 'Don’t forward it.',
      title2: 'Check it first.',
      subtitle:
        'Verify forwarded messages, suspicious links, edited screenshots, voice notes, and deepfake face videos across Hindi, Marathi, English & Hinglish.',
      whyTitle: 'Why TruthLens AI works',
      whyDesc:
        'Indic EasyOCR reads screenshots, Groq Whisper transcribes Hindi/Marathi/English voice notes, AudioSpoofNet + ViT detect deepfakes, and live Google News + Groq AI verify current events.',
      ctaPrimary: 'Try TruthLens AI Free',
      ctaSecondary: 'Sign in / Demo Account',
    },
    app: {
      newCheck: 'New check',
      check: 'Check',
      history: 'History',
      learn: 'Learn',
      settings: 'Settings',
      workspaceLabel: 'Multimodal Credibility Verification Workspace',
      guestBadge: 'free checks',
      verifyTitle: 'Verify a Forwarded Message',
      verifySubtitle:
        'Submit text, a suspicious link, screenshot, voice note, or video clip in Hindi, Marathi, English, or Hinglish.',
      reportTitle: 'Credibility Risk Report',
      reportSubtitle: 'Review highlighted phrases, modality scores, forensics, and matched fact-checks.',
      analyzeBtn: 'Analyze Credibility Risk',
      privacyNote: 'Connected to FastAPI ML Engine · Privacy-safe local processing',
      suites: {
        verifyNewsTitle: 'Verify News & Claims',
        verifyNewsShort: 'Verify News',
        verifyNewsSubtitle:
          'Fact-check breaking claims, links, newspaper photos (Indic OCR), or news videos (on-screen ticker OCR + spoken audio check) against live news.',
        deepfakeTitle: 'Deepfake Detection',
        deepfakeShort: 'Deepfake',
        deepfakeSubtitle:
          'Detect AI-generated portraits, manipulated photos, and face-swapped videos with visual tampering proof.',
        fakeAudioTitle: 'Fake Audio Detection',
        fakeAudioShort: 'Fake Audio',
        fakeAudioSubtitle:
          'Upload a voice note or record live to spot AI voice cloning and speech synthesis with acoustic proof.',
      },
      tabs: {
        text: 'Text',
        link: 'Link',
        image: 'Image',
        audio: 'Audio',
        video: 'Video',
      },
      placeholders: {
        text: 'Paste forwarded text in Hindi (हिंदी), Marathi (मराठी), Hinglish, or English…',
        link: 'Paste suspicious URL or forwarded link (e.g. https://sbi-kyc-update.top)…',
        linkCaption: 'Optional message accompanying this link…',
        imageCaption: 'Optional caption accompanying this image…',
      },
      result: {
        checkAnother: 'Check another',
        highlightedPhrases: 'Highlighted suspicious phrases & signals',
        matchedFactCheck: 'Matched Fact-Check',
        viewSource: 'View source',
        shareCard: 'Share image card',
        copySummary: 'Copy summary',
        copied: 'Copied',
        reportWrong: 'Report incorrect result',
        reported: 'Feedback recorded',
        disclaimer: 'Risk estimate, not a final verdict.',
        forensicsTitle: 'Visual Proof & Forensics Heatmaps',
        xaiTitle: 'Explainable AI Breakdown',
        proofTitle: 'Why TruthLens AI Reached This Result (Evidence & Proof)',
        proofSubtitle: 'Clear, human-friendly proof explaining each signal found in your submission.',
        techDrawerTitle: 'Technical ML Diagnostics & Model Metrics',
        techDrawerSubtitle: 'Inspect neural confidence weights, token log-odds, DNS probe & DSP metrics.',
        newsOcrTitle: 'Text Read From Image / Video Screen (OCR)',
        evidenceTitle: 'Evidence Score Breakdown',
        evidenceSubtitle:
          'Each independent detector contributes a weighted evidence score toward the overall risk gauge.',
        tokenTitle: 'Feature & Token Attribution (Signed Log-Odds)',
        tokenSubtitle:
          'Exact linear weight contributions from the trained model: rose pushes toward risk, emerald anchors credibility.',
        liveDnsTitle: 'Live DNS & HTTP Inspection',
        extractedSignalsTitle: 'Extracted Media Signals',
        liveNewsTitle: 'Live Current-Events & AI Fact-Check Evidence',
        whisperTranscriptTitle: 'Groq Whisper Speech Transcript',
      },
    },
  },
  hi: {
    nav: {
      howItWorks: 'कैसे काम करता है',
      features: 'जांच मॉड्यूल',
      languages: 'भाषाएं',
      liveDemo: 'लाइव डेमो',
      safety: 'सुरक्षा',
      login: 'लॉग इन',
      tryFree: 'मुफ्त आज़माएं',
      openApp: 'वर्कस्पेस खोलें',
    },
    hero: {
      badge: 'भारत के लिए मल्टीमॉडल एआई भ्रामक सूचना पहचानकर्ता',
      title1: 'आगे भेजने से पहले,',
      title2: 'सच्चाई जांचें।',
      subtitle:
        'हिंदी, मराठी, अंग्रेज़ी और हिंग्लिश में फॉरवर्ड किए गए संदेश, संदिग्ध लिंक, स्क्रीनशॉट, वॉइस नोट और डीपफेक वीडियो की तुरंत जांच करें।',
      whyTitle: 'TruthLens AI कैसे काम करता है',
      whyDesc:
        'Indic EasyOCR स्क्रीनशॉट पढ़ता है, Groq Whisper हिंदी/मराठी वॉइस नोट लिखता है, ViT + AudioSpoofNet डीपफेक जांचते हैं, और लाइव न्यूज़ + Groq AI ताज़ा खबरों से सत्यापन करते हैं।',
      ctaPrimary: 'मुफ्त में जांच शुरू करें',
      ctaSecondary: 'साइन इन / डेमो खाता',
    },
    app: {
      newCheck: 'नई जांच',
      check: 'जांचें',
      history: 'इतिहास',
      learn: 'सीखें',
      settings: 'सेटिंग्स',
      workspaceLabel: 'मल्टीमॉडल विश्वसनीयता जांच कार्यक्षेत्र',
      guestBadge: 'मुफ्त जांच शेष',
      verifyTitle: 'फॉरवर्ड संदेश की जांच करें',
      verifySubtitle:
        'हिंदी, मराठी, अंग्रेज़ी या हिंग्लिश में टेक्स्ट, लिंक, स्क्रीनशॉट, ऑडियो या वीडियो अपलोड करें।',
      reportTitle: 'विश्वसनीयता जोखिम रिपोर्ट',
      reportSubtitle: 'संदिग्ध वाक्यांश, मॉड्यूल स्कोर और फैक्ट-चेक प्रमाण देखें।',
      analyzeBtn: 'जोखिम स्कोर जांचें',
      privacyNote: 'FastAPI ML इंजन से जुड़ा · गोपनीयता-सुरक्षित विश्लेषण',
      suites: {
        verifyNewsTitle: 'समाचार और दावों की जांच',
        verifyNewsShort: 'समाचार जांच',
        verifyNewsSubtitle:
          'टेक्स्ट, लिंक, अख़बार/स्क्रीनशॉट फोटो (Indic OCR) या न्यूज़ वीडियो (स्क्रीन टिकर OCR + बोली गई आवाज़) को ताज़ा खबरों से सत्यापित करें।',
        deepfakeTitle: 'डीपफेक पहचान (फोटो/वीडियो)',
        deepfakeShort: 'डीपफेक',
        deepfakeSubtitle:
          'एआई द्वारा बनाई गई तस्वीरों, छेड़छाड़ की गई इमेज और डीपफेक वीडियो को विजुअल प्रूफ के साथ पहचानें।',
        fakeAudioTitle: 'नकली आवाज़ / ऑडियो पहचान',
        fakeAudioShort: 'फेक ऑडियो',
        fakeAudioSubtitle:
          'एआई वॉइस क्लोन या नकली कॉल रिकॉर्डिंग की स्पष्ट ऑडियो प्रमाण के साथ तुरंत जांच करें।',
      },
      tabs: {
        text: 'टेक्स्ट',
        link: 'लिंक',
        image: 'इमेज',
        audio: 'ऑडियो',
        video: 'वीडियो',
      },
      placeholders: {
        text: 'हिंदी, मराठी, हिंग्लिश या अंग्रेज़ी में फॉरवर्ड संदेश यहाँ पेस्ट करें…',
        link: 'संदिग्ध लिंक या URL पेस्ट करें (जैसे https://sbi-kyc-update.top)…',
        linkCaption: 'इस लिंक के साथ भेजा गया संदेश (वैकल्पिक)…',
        imageCaption: 'इस इमेज के साथ लिखा कैप्शन (वैकल्पिक)…',
      },
      result: {
        checkAnother: 'नई जांच करें',
        highlightedPhrases: 'चिह्नित संदिग्ध वाक्यांश और संकेत',
        matchedFactCheck: 'मिलता-जुलता फैक्ट-चेक',
        viewSource: 'स्रोत देखें',
        shareCard: 'रिपोर्ट कार्ड डाउनलोड करें',
        copySummary: 'सारांश कॉपी करें',
        copied: 'कॉपी हो गया',
        reportWrong: 'गलत परिणाम की रिपोर्ट करें',
        reported: 'फीडबैक दर्ज हुआ',
        disclaimer: 'यह केवल जोखिम अनुमान है, अंतिम निर्णय नहीं।',
        forensicsTitle: 'विजुअल प्रमाण और फोरेंसिक हीटमैप',
        xaiTitle: 'व्याख्यात्मक एआई (XAI) विश्लेषण',
        proofTitle: 'यह परिणाम क्यों आया (स्पष्ट प्रमाण)',
        proofSubtitle: 'आपके टेक्स्ट, फोटो, ऑडियो या वीडियो में मिले प्रमुख संकेतों की आसान व्याख्या।',
        techDrawerTitle: 'तकनीकी ML डायग्नोस्टिक्स और मॉडल विवरण',
        techDrawerSubtitle: 'न्यूरल मॉडल स्कोर, Log-Odds शब्द भार, DNS और DSP डेटा देखें।',
        newsOcrTitle: 'फोटो / वीडियो स्क्रीन से पढ़ा गया टेक्स्ट (OCR)',
        evidenceTitle: 'साक्ष्य स्कोर विभाजन',
        evidenceSubtitle:
          'प्रत्येक स्वतंत्र डिटेक्टर समग्र जोखिम स्कोर में अपना भारित प्रमाण योगदान देता है।',
        tokenTitle: 'शब्द और फीचर योगदान (Signed Log-Odds)',
        tokenSubtitle:
          'प्रशिक्षित मॉडल से सटीक शब्द भार: लाल जोखिम बढ़ाता है, हरा विश्वसनीयता दर्शाता है।',
        liveDnsTitle: 'लाइव DNS और HTTP लिंक जांच',
        extractedSignalsTitle: 'मीडिया से निकाले गए तकनीकी संकेत',
        liveNewsTitle: 'ताज़ा समाचार और लाइव AI तथ्य-जांच प्रमाण',
        whisperTranscriptTitle: 'Groq Whisper ऑडियो/वीडियो ट्रांसक्रिप्ट',
      },
    },
  },
  mr: {
    nav: {
      howItWorks: 'कसे कार्य करते',
      features: 'तपासणी साधने',
      languages: 'भाषा',
      liveDemo: 'लाइव्ह डेमो',
      safety: 'सुरक्षा',
      login: 'लॉग इन',
      tryFree: 'मोफत वापरा',
      openApp: 'वर्कस्पेस उघडा',
    },
    hero: {
      badge: 'भारतीय भाषांसाठी मल्टीमॉडल एआय सत्यता तपासणी',
      title1: 'फॉरवर्ड करण्यापूर्वी,',
      title2: 'पडताळणी करा.',
      subtitle:
        'मराठी, हिंदी, इंग्रजी आणि हिंग्लिशमधील फॉरवर्ड मेसेज, संशयास्पद लिंक, स्क्रीनशॉट, व्हॉइस नोट आणि डीपफेक व्हिडिओ तपासा.',
      whyTitle: 'TruthLens AI कसे प्रभावी आहे',
      whyDesc:
        'Indic EasyOCR स्क्रीनशॉट वाचते, Groq Whisper व्हॉइस नोट लिहिते, ViT + AudioSpoofNet डीपफेक ओळखतात आणि लाइव्ह बातम्या + Groq AI ताज्या घटनांची पडताळणी करतात.',
      ctaPrimary: 'मोफत तपासणी सुरू करा',
      ctaSecondary: 'साइन इन / डेमो खाते',
    },
    app: {
      newCheck: 'नवीन तपासणी',
      check: 'तपासा',
      history: 'इतिहास',
      learn: 'शिका',
      settings: 'सेटिंग्ज',
      workspaceLabel: 'मल्टीमॉडल विश्वासार्हता तपासणी केंद्र',
      guestBadge: 'मोफत तपासण्या शिल्लक',
      verifyTitle: 'फॉरवर्ड मेसेज तपासा',
      verifySubtitle:
        'मराठी, हिंदी, इंग्रजी किंवा हिंग्लिशमध्ये मजकूर, लिंक, स्क्रीनशॉट, ऑडिओ किंवा व्हिडिओ सबमिट करा.',
      reportTitle: 'विश्वासार्हता जोखीम अहवाल',
      reportSubtitle: 'संशयास्पद वाक्ये, मॉड्यूल गुण आणि तथ्य-तपासणी पुरावे पहा.',
      analyzeBtn: 'जोखीम गुण तपासा',
      privacyNote: 'FastAPI ML इंजिनशी जोडलेले · गोपनीयता-सुरक्षित प्रक्रिया',
      suites: {
        verifyNewsTitle: 'बातम्या व दावे पडताळणी',
        verifyNewsShort: 'बातमी तपासा',
        verifyNewsSubtitle:
          'मजकूर, लिंक, वर्तमानपत्राचा फोटो (Indic OCR) किंवा बातमीचा व्हिडिओ (स्क्रीन टिकर OCR + ऑडिओ भाषण) ताज्या बातम्यांशी पडताळा.',
        deepfakeTitle: 'डीपफेक ओळख (फोटो/व्हिडिओ)',
        deepfakeShort: 'डीपफेक',
        deepfakeSubtitle:
          'AI निर्मित फोटो, बनावट चेहरे आणि छेडछाड केलेले व्हिडिओ स्पष्ट व्हिज्युअल पुराव्यांसह तपासा.',
        fakeAudioTitle: 'बनावट ऑडिओ / व्हॉइस क्लोन ओळख',
        fakeAudioShort: 'फेक ऑडिओ',
        fakeAudioSubtitle:
          'AI व्हॉइस क्लोनिंग किंवा बनावट ऑडिओ क्लिप स्पष्ट पुराव्यासह लगेच ओळखा.',
      },
      tabs: {
        text: 'मजकूर',
        link: 'लिंक',
        image: 'फोटो',
        audio: 'ऑडिओ',
        video: 'व्हिडिओ',
      },
      placeholders: {
        text: 'मराठी, हिंदी, हिंग्लिश किंवा इंग्रजीतील फॉरवर्ड मेसेज येथे पेस्ट करा…',
        link: 'संशयास्पद लिंक किंवा URL पेस्ट करा (उदा. https://sbi-kyc-update.top)…',
        linkCaption: 'या लिंकसोबत आलेला मेसेज (ऐच्छिक)…',
        imageCaption: 'या फोटोसोबत आलेला मजकूर (ऐच्छिक)…',
      },
      result: {
        checkAnother: 'पुन्हा तपासा',
        highlightedPhrases: 'अधोरेखित संशयास्पद वाक्ये व संकेत',
        matchedFactCheck: 'जुळणारा फॅक्ट-चेक पुरावा',
        viewSource: 'स्रोत पहा',
        shareCard: 'रिपोर्ट कार्ड शेअर करा',
        copySummary: 'सारांश कॉपी करा',
        copied: 'कॉपी झाले',
        reportWrong: 'चुकीचा निकाल कळवा',
        reported: 'अभिप्राय नोंदवला',
        disclaimer: 'हा केवळ जोखमीचा अंदाज आहे, अंतिम निर्णय नाही.',
        forensicsTitle: 'व्हिज्युअल पुरावा आणि फॉरेन्सिक हीटमॅप',
        xaiTitle: 'स्पष्टीकरणात्मक AI (XAI) विश्लेषण',
        proofTitle: 'हा निकाल का आला (सोपे पुरावे)',
        proofSubtitle: 'तुमच्या इनपुटमध्ये आढळलेल्या पुराव्यांचे सोप्या शब्दांत स्पष्टीकरण.',
        techDrawerTitle: 'तांत्रिक ML डायग्नोस्टिक्स व मॉडेल तपशील',
        techDrawerSubtitle: 'न्यूरल गुण, Log-Odds शब्द भार, DNS व DSP तांत्रिक माहिती पहा.',
        newsOcrTitle: 'फोटो / व्हिडिओ स्क्रीनवरून वाचलेला मजकूर (OCR)',
        evidenceTitle: 'पुरावा गुण विभागणी (Evidence Score)',
        evidenceSubtitle:
          'प्रत्येक स्वतंत्र मॉडेल एकूण जोखीम स्कोअरमध्ये आपला भारांकित पुरावा जोडते.',
        tokenTitle: 'शब्द व घटक योगदान (Signed Log-Odds)',
        tokenSubtitle:
          'प्रशिक्षित मॉडेलमधील अचूक शब्द भार: लाल जोखीम वाढवते, हिरवा विश्वासार्हता दर्शवते.',
        liveDnsTitle: 'थेट DNS आणि HTTP लिंक तपासणी',
        extractedSignalsTitle: 'मीडियामधून मिळालेले तांत्रिक पुरावे',
        liveNewsTitle: 'ताज्या बातम्या आणि थेट AI तथ्य-पडताळणी पुरावे',
        whisperTranscriptTitle: 'Groq Whisper ऑडिओ/व्हिडिओ उतारा',
      },
    },
  },
};

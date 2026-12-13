import type { UILanguage } from '../types/satyacheck';

export interface LandingSectionCopy {
  suites: {
    proofLabel: string;
    cards: {
      id: 'verify-news' | 'deepfake' | 'fake-audio';
      badge: string;
      title: string;
      description: string;
      cta: string;
      inputs: string[];
      proofExample: string;
    }[];
  };
  how: {
    steps: {
      number: string;
      title: string;
      subtitle: string;
      description: string;
    }[];
  };
  bento: {
    eyebrow: string;
    title: string;
    subtitle: string;
    textBadge: string;
    textTitle: string;
    textDesc: string;
    ocrBadge: string;
    ocrTitle: string;
    ocrDesc: string;
    audioBadge: string;
    audioTitle: string;
    audioDesc: string;
    faceBadge: string;
    faceTitle: string;
    faceDesc: string;
    faceReady: string;
    linkBadge: string;
    linkTitle: string;
    linkDesc: string;
    multiBadge: string;
    multiTitle: string;
    multiDesc: string;
  };
  stats: {
    statAcc: string;
    statMods: string;
    statLangs: string;
    statClaims: string;
    card1Title: string;
    card1Desc: string;
    card2Title: string;
    card2Desc: string;
    card3Title: string;
    card3Desc: string;
    ctaTitle: string;
    ctaDesc: string;
  };
  demoPlaceholder: string;
  demoLanguageNote: string;
  demoDetected: string;
  demoRiskDisclaimer: string;
  demoMatchedLabel: string;
  demoSourceLabel: string;
}

export const LANDING_SECTION_COPY: Record<UILanguage, LandingSectionCopy> = {
  en: {
    suites: {
      proofLabel: 'Human-Friendly Evidence Proof',
      cards: [
        {
          id: 'verify-news',
          badge: 'Suite 01 · Fact-Checking & OCR',
          title: 'Verify News & Viral Claims',
          description:
            'Verify breaking forwards, suspicious URLs, newspaper cutouts, and viral news clips across Hindi, Marathi, Hinglish & English.',
          cta: 'Open News Verifier',
          inputs: ['Text Forward', 'Article Link', 'Newspaper OCR', 'News Video (OCR + Speech)'],
          proofExample:
            'Reads Hindi/Marathi headlines via EasyOCR, transcribes spoken words with Whisper AI, and cross-checks live news & PIB Fact Check with clickable citations.',
        },
        {
          id: 'deepfake',
          badge: 'Suite 02 · Visual Authenticity',
          title: 'Deepfake Image & Video Detection',
          description:
            'Expose AI-generated portraits, digitally altered photos, and synthetic face-swap videos with visual proof anyone can understand.',
          cta: 'Open Deepfake Detector',
          inputs: ['Photo / Portrait Scan', 'Face Video Scan'],
          proofExample:
            'Highlights manipulated edges via tampering heatmaps, scans facial lighting consistency across keyframes, and explains why in plain English.',
        },
        {
          id: 'fake-audio',
          badge: 'Suite 03 · Acoustic Forensics',
          title: 'Fake Audio & Voice Clone Detection',
          description:
            'Spot synthetic AI voice clones and fraud call recordings from uploaded clips or live microphone recordings in seconds.',
          cta: 'Open Fake Audio Detector',
          inputs: ['Upload or Record Audio', 'Multilingual Speech Check'],
          proofExample:
            'Analyzes natural breath, pitch stability, and harmonic patterns alongside a full speech transcript so you know instantly if a voice is real.',
        },
      ],
    },
    how: {
      steps: [
        {
          number: '01',
          title: 'Forward Any Format',
          subtitle: 'Text, links, screenshots, voice notes, or video clips',
          description:
            'Submit suspicious forwards in Hindi, Marathi, English, or Hinglish. Screenshots extract text via Indic OCR, and URLs undergo phishing inspection.',
        },
        {
          number: '02',
          title: 'Multimodal ML & Face Scan',
          subtitle: 'Calibrated Indic NLP + 468-pt facial deepfake mesh + Archive matching',
          description:
            'Character + word n-gram models analyze persuasive cues while OpenCV facial forensics measure temporal flicker and ELA tampering hotspots.',
        },
        {
          number: '03',
          title: 'Calibrated Risk + Evidence',
          subtitle: 'Low / Medium / High risk score with phrase explanations',
          description:
            'TruthLens AI returns a calibrated 0–100 credibility risk & authenticity score, plain-language proof cards, and live verified debunks.',
        },
      ],
    },
    bento: {
      eyebrow: 'Multimodal Detection Suite',
      title: 'Built for real Indian forwards across every modality',
      subtitle:
        'Verified >95% accuracy across Text, Phishing Links, Image ELA, Audio Spoofing, and Video Face Forensics.',
      textBadge: 'Indic Text Attribution · 98.8% CV',
      textTitle: 'Suspicious phrase highlighting',
      textDesc:
        'Highlights urgency pressure, fabricated health claims, and phishing hooks directly inside Hindi, Marathi, and Hinglish messages.',
      ocrBadge: 'Indic OCR + ELA Forensics',
      ocrTitle: 'Edited screenshots & AI images',
      ocrDesc:
        'Computes live Error Level Analysis (ELA) heatmaps & noise-floor disparity to spot doctored notices. Drag to compare:',
      audioBadge: 'Audio Forensics',
      audioTitle: 'Voice-clone detection',
      audioDesc:
        'Analyzes spectral flatness & ZCR jitter to distinguish human voice from flat vocoder clones.',
      faceBadge: 'OpenCV Face Scan',
      faceTitle: 'Face deepfake scanner',
      faceDesc:
        'Detects facial regions, compares border sharpness ratios, and measures temporal flicker.',
      faceReady: 'Face-swap check ready',
      linkBadge: 'Links & Debunks · 95.8% CV',
      linkTitle: 'Link & fact-check match',
      linkDesc:
        'Flags lookalike KYC/giveaway URLs and matches claims against verified archives.',
      multiBadge: 'Multilingual Core',
      multiTitle: '100% CV accuracy on Hindi, Marathi & Hinglish evaluation sets',
      multiDesc:
        'Character n-gram + word n-gram calibrated ensemble handles Devanagari scripts, Romanized Hindi/Marathi spellings, and English news bulletins cleanly.',
    },
    stats: {
      statAcc: 'Overall Evaluated Accuracy',
      statMods: 'Modalities (Text, Link, Img, Audio, Video)',
      statLangs: 'Languages (HI, MR, EN, Hinglish)',
      statClaims: 'Indexed Fact-Check Claims',
      card1Title: 'Risk bands, not binary labels',
      card1Desc:
        'Calibrated Low, Medium, and High credibility risk levels paired with source evidence let readers verify responsibly.',
      card2Title: 'Account-isolated & privacy-first',
      card2Desc:
        'Media analysis runs in memory with zero permanent third-party retention, while your verification reports stay synced per signed-in user in rules-enforced Cloud Firestore.',
      card3Title: 'Human-in-the-loop review',
      card3Desc:
        'Every report surfaces external fact-checker citations and a one-click feedback loop to correct regional dialect bias.',
      ctaTitle: 'Pause before you forward.',
      ctaDesc:
        'Verify suspicious messages, links, screenshots, voice notes, and deepfake face clips across Hindi, Marathi, English, and Hinglish.',
    },
    demoPlaceholder: 'Paste a forwarded message in Hindi, Marathi, Hinglish, or English…',
    demoLanguageNote: 'Powered by FastAPI Multilingual ML Backend (Calibrated TF-IDF + FAISS Fact-Check Index)',
    demoDetected: 'Detected:',
    demoRiskDisclaimer: 'Risk estimate, not a final truth verdict.',
    demoMatchedLabel: 'Matched Fact-Check:',
    demoSourceLabel: 'Source',
  },
  hi: {
    suites: {
      proofLabel: 'सरल और स्पष्ट साक्ष्य प्रमाण',
      cards: [
        {
          id: 'verify-news',
          badge: 'सुइट 01 · फ़ैक्ट-चेकिंग व OCR',
          title: 'समाचार व वायरल दावों की जांच',
          description:
            'हिंदी, मराठी, हिंग्लिश और अंग्रेज़ी में ब्रेकिंग फॉरवर्ड, संदिग्ध लिंक, अख़बार की कटिंग और न्यूज़ वीडियो सत्यापित करें।',
          cta: 'न्यूज़ वेरिफ़ायर खोलें',
          inputs: ['टेक्स्ट संदेश', 'आर्टिकल लिंक', 'अख़बार OCR', 'न्यूज़ वीडियो (OCR + आवाज़)'],
          proofExample:
            'EasyOCR से हिंदी/मराठी हेडलाइन पढ़ता है, Whisper AI से बोली गई बात निकालता है और ताज़ा समाचार व PIB Fact Check से मिलान करता है।',
        },
        {
          id: 'deepfake',
          badge: 'सुइट 02 · विज़ुअल प्रामाणिकता',
          title: 'डीपफेक इमेज व वीडियो जांच',
          description:
            'AI द्वारा बनाई गई तस्वीरों, एडिट की गई फोटो और फेस-स्वैप डीपफेक वीडियो को सरल प्रमाणों के साथ पहचानें।',
          cta: 'डीपफेक डिटेक्टर खोलें',
          inputs: ['फ़ोटो / पोर्ट्रेट स्कैन', 'फ़ेस वीडियो स्कैन'],
          proofExample:
            'छेड़छाड़ हीटमैप (ELA) और 4-मॉडल विज़न जांच से दिखाता है कि फ़ोटो असली कैमरे की है या AI से बनी है।',
        },
        {
          id: 'fake-audio',
          badge: 'सुइट 03 · ध्वनि फ़ोरेंसिक',
          title: 'फ़र्ज़ी ऑडियो व वॉइस क्लोन जांच',
          description:
            'अपलोड किए गए ऑडियो या लाइव माइक्रोफ़ोन रिकॉर्डिंग से सेकंडों में AI वॉइस क्लोनिंग और फ़्रॉड कॉल पकड़ें।',
          cta: 'फ़ेक ऑडियो डिटेक्टर खोलें',
          inputs: ['ऑडियो अपलोड / रिकॉर्ड', 'बहुभाषी भाषण जांच'],
          proofExample:
            'प्राकृतिक सांस, पिच स्थिरता और पूरे भाषण ट्रांसक्रिप्ट के साथ स्पष्ट प्रमाण देता है कि आवाज़ इंसान की है या AI की।',
        },
      ],
    },
    how: {
      steps: [
        {
          number: '01',
          title: 'कोई भी फ़ॉर्मेट भेजें',
          subtitle: 'टेक्स्ट, लिंक, स्क्रीनशॉट, वॉइस नोट या वीडियो क्लिप',
          description:
            'हिंदी, मराठी, अंग्रेज़ी या हिंग्लिश में फॉरवर्ड जांचें। स्क्रीनशॉट से OCR टेक्स्ट और लिंक से फ़िशिंग सुरक्षा जांची जाती है।',
        },
        {
          number: '02',
          title: 'मल्टीमॉडल ML व फ़ेस स्कैन',
          subtitle: 'Indic NLP + 468-पॉइंट डीपफेक मेश + ताज़ा न्यूज़ मिलान',
          description:
            'न्यूरल मॉडल भ्रामक संकेतों, चेहरे के फ़्लिकर और ELA संपादन को एक साथ परखते हैं।',
        },
        {
          number: '03',
          title: 'विश्वसनीयता स्कोर + प्रमाण',
          subtitle: 'सरल भाषा में प्रमाण कार्ड और लाइव फ़ैक्ट-चेक लिंक',
          description:
            'TruthLens AI 0–100 जोखिम व प्रामाणिकता स्कोर के साथ हर संदिग्ध संकेत का स्पष्ट कारण बताता है।',
        },
      ],
    },
    bento: {
      eyebrow: 'मल्टीमॉडल जांच प्रणाली',
      title: 'भारतीय भाषाओं और हर मीडिया फ़ॉर्मेट के लिए निर्मित',
      subtitle: 'टेक्स्ट, फ़िशिंग लिंक, इमेज ELA, ऑडियो स्पूफ़िंग और वीडियो फ़ोरेंसिक में 95%+ सटीकता।',
      textBadge: 'भारतीय भाषा विश्लेषण · 98.8% CV',
      textTitle: 'संदिग्ध शब्दों की हाईलाइटिंग',
      textDesc: 'हिंदी, मराठी और हिंग्लिश संदेशों में झूठी तात्कालिकता, नकली स्वास्थ्य दावे और फ़िशिंग जाल को तुरंत चिह्नित करता है।',
      ocrBadge: 'Indic OCR + ELA फ़ोरेंसिक',
      ocrTitle: 'एडिट किए स्क्रीनशॉट व AI फ़ोटो',
      ocrDesc: 'नकली नोटिस और बदली तारीख़ों को पकड़ने के लिए लाइव ELA हीटमैप की तुलना करें:',
      audioBadge: 'ऑडियो फ़ोरेंसिक',
      audioTitle: 'वॉइस-क्लोन जांच',
      audioDesc: 'असली मानवीय आवाज़ और फ्लैट AI वोकोडर क्लोन के बीच अंतर पहचानता है।',
      faceBadge: 'OpenCV फ़ेस स्कैन',
      faceTitle: 'चेहरा डीपफेक स्कैनर',
      faceDesc: 'चेहरे की सीमाओं की तीक्ष्णता और फ़्रेम फ्लिकर की सूक्ष्म जांच करता है।',
      faceReady: 'फ़ेस-स्वैप जांच तैयार',
      linkBadge: 'लिंक व फ़ैक्ट-चेक · 95.8% CV',
      linkTitle: 'लिंक व फ़ैक्ट-चेक मिलान',
      linkDesc: 'नकली KYC/रिचार्ज URL पकड़ता है और दावों का विश्वसनीय स्रोतों से मिलान करता है।',
      multiBadge: 'बहुभाषी कोर',
      multiTitle: 'हिंदी, मराठी व हिंग्लिश मूल्यांकन सेट पर 100% CV सटीकता',
      multiDesc: 'देवनागरी, रोमन हिंग्लिश और अंग्रेज़ी समाचार बुलेटिन को सटीकता से समझता है।',
    },
    stats: {
      statAcc: 'कुल मूल्यांकित सटीकता',
      statMods: 'मॉडैलिटी (टेक्स्ट, लिंक, फ़ोटो, ऑडियो, वीडियो)',
      statLangs: 'भाषाएं (हिंदी, मराठी, अंग्रेज़ी, हिंग्लिश)',
      statClaims: 'सूचीबद्ध फ़ैक्ट-चेक दावे',
      card1Title: 'सिर्फ़ हां/ना नहीं, स्पष्ट जोखिम स्तर',
      card1Desc: 'Low, Medium और High विश्वसनीयता बैंड व स्रोतों के साथ पाठक खुद सही निर्णय ले सकते हैं।',
      card2Title: 'खाता-आधारित व गोपनीयता-प्रथम',
      card2Desc: 'मीडिया जांच मेमोरी में होती है और आपका इतिहास Firestore में सुरक्षित रूप से उपयोगकर्ता-वार सहेजा जाता है।',
      card3Title: 'मानव-केंद्रित समीक्षा',
      card3Desc: 'हर रिपोर्ट के साथ सत्यापित फ़ैक्ट-चेक लिंक और फ़ीडबैक सुविधा शामिल है।',
      ctaTitle: 'फॉरवर्ड करने से पहले एक पल रुकें।',
      ctaDesc: 'हिंदी, मराठी, अंग्रेज़ी और हिंग्लिश में संदिग्ध संदेश, लिंक, स्क्रीनशॉट, ऑडियो और वीडियो तुरंत जांचें।',
    },
    demoPlaceholder: 'हिंदी, मराठी, हिंग्लिश या अंग्रेज़ी में कोई फॉरवर्ड संदेश पेस्ट करें…',
    demoLanguageNote: 'FastAPI बहुभाषी ML बैकएंड द्वारा संचालित (Calibrated TF-IDF + FAISS इंडेक्स)',
    demoDetected: 'पहचानी भाषा:',
    demoRiskDisclaimer: 'संभाव्यता आधारित विश्लेषण, अंतिम निर्णय नहीं।',
    demoMatchedLabel: 'मेल खाने वाला फ़ैक्ट-चेक:',
    demoSourceLabel: 'स्रोत',
  },
  mr: {
    suites: {
      proofLabel: 'सोप्या भाषेत अचूक पुरावे',
      cards: [
        {
          id: 'verify-news',
          badge: 'सुइट 01 · तथ्य-तपासणी व OCR',
          title: 'बातम्या व व्हायरल दाव्यांची पडताळणी',
          description:
            'मराठी, हिंदी, हिंग्लिश आणि इंग्रजीमधील संदेश, संशयास्पद लिंक्स, वर्तमानपत्र फोटो व बातम्यांचे व्हिडिओ तपासा.',
          cta: 'बातम्या पडताळक उघडा',
          inputs: ['मजकूर संदेश', 'वेब लिंक', 'वर्तमानपत्र OCR', 'न्यूज व्हिडिओ (OCR + आवाज)'],
          proofExample:
            'EasyOCR ने मराठी/हिंदी मथळे वाचतो, Whisper AI ने भाषण लिहून काढतो आणि ताज्या बातम्या व PIB Fact Check शी पडताळणी करतो.',
        },
        {
          id: 'deepfake',
          badge: 'सुइट 02 · व्हिज्युअल सत्यता',
          title: 'डीपफेक फोटो व व्हिडिओ तपासणी',
          description:
            'AI ने बनवलेले चेहरे, संपादित फोटो आणि फेस-स्वॅप डीपफेक व्हिडिओ सोप्या पुराव्यांसह ओळखा.',
          cta: 'डीपफेक डिटेक्टर उघडा',
          inputs: ['फोटो / पोर्ट्रेट स्कॅन', 'फेस व्हिडिओ स्कॅन'],
          proofExample:
            'ELA हीटमॅप आणि 4-मॉडेल व्हिजन तपासणीद्वारे फोटो खऱ्या कॅमेऱ्याचा आहे की AI चा ते पुराव्यासह दाखवतो.',
        },
        {
          id: 'fake-audio',
          badge: 'सुइट 03 · ध्वनी फॉरेन्सिक',
          title: 'बनावट ऑडिओ व व्हॉइस क्लोन तपासणी',
          description:
            'अपलोड केलेल्या ऑडिओ किंवा थेट मायक्रोफोन रेकॉर्डिंगमधून काही सेकंदांत AI आवाज क्लोनिंग व फसवणूक ओळखा.',
          cta: 'फेक ऑडिओ डिटेक्टर उघडा',
          inputs: ['ऑडिओ अपलोड / रेकॉर्ड', 'बहुभाषिक भाषण तपासणी'],
          proofExample:
            'नैसर्गिक श्वास, आवाज स्थिरता आणि संपूर्ण भाषण उताऱ्यासह आवाज खरा की बनावट याचा स्पष्ट पुरावा देतो.',
        },
      ],
    },
    how: {
      steps: [
        {
          number: '01',
          title: 'कोणताही फॉरमॅट द्या',
          subtitle: 'मजकूर, लिंक, स्क्रीनशॉट, व्हॉइस नोट किंवा व्हिडिओ',
          description:
            'मराठी, हिंदी, इंग्रजी किंवा हिंग्लिशमध्ये फॉरवर्ड द्या. स्क्रीनशॉटमधून OCR मजकूर व लिंकची सुरक्षा तपासली जाते.',
        },
        {
          number: '02',
          title: 'मल्टीमॉडल ML व फेस स्कॅन',
          subtitle: 'Indic NLP + 468-पॉइंट डीपफेक मेश + ताज्या बातम्या पडताळणी',
          description:
            'न्यूरल मॉडेल्स फसवे संकेत, चेहऱ्यातील फ्लिकर आणि ELA संपादन एकत्रित तपासतात.',
        },
        {
          number: '03',
          title: 'विश्वासार्हता गुण + पुरावे',
          subtitle: 'सोप्या शब्दांत पुरावा कार्ड आणि अधिकृत तथ्य-तपासणी लिंक्स',
          description:
            'TruthLens AI 0–100 धोका व विश्वासार्हता गुणासह प्रत्येक कारणाचा स्पष्ट अहवाल देतो.',
        },
      ],
    },
    bento: {
      eyebrow: 'मल्टीमॉडल तपासणी संच',
      title: 'भारतीय भाषांसाठी आणि सर्व मीडिया प्रकारांसाठी सज्ज',
      subtitle: 'मजकूर, फिशिंग लिंक, इमेज ELA, ऑडिओ स्पूफिंग आणि व्हिडिओ फॉरेन्सिकमध्ये 95%+ अचूकता.',
      textBadge: 'भारतीय भाषा विश्लेषण · 98.8% CV',
      textTitle: 'संशयास्पद शब्दांचे हायलाइटिंग',
      textDesc: 'मराठी, हिंदी आणि हिंग्लिश संदेशांमधील बनावट दावे, आरोग्य अफवा व फिशिंग सापळे त्वरित अधोरेखित करतो.',
      ocrBadge: 'Indic OCR + ELA फॉरेन्सिक',
      ocrTitle: 'बदललेले स्क्रीनशॉट व AI फोटो',
      ocrDesc: 'बनावट परिपत्रके आणि बदललेल्या तारखा ओळखण्यासाठी थेट ELA हीटमॅप पहा:',
      audioBadge: 'ऑडिओ फॉरेन्सिक',
      audioTitle: 'व्हॉइस-क्लोन ओळख',
      audioDesc: 'खऱ्या मानवी आवाजातील नैसर्गिक चढ-उतार आणि सपाट AI क्लोनमधील फरक स्पष्ट करतो.',
      faceBadge: 'OpenCV फेस स्कॅन',
      faceTitle: 'चेहरा डीपफेक स्कॅनर',
      faceDesc: 'चेहऱ्याच्या कडांची तीक्ष्णता आणि फ्रेम फ्लिकरची सूक्ष्म तपासणी करतो.',
      faceReady: 'फेस-स्वॅप तपासणी सज्ज',
      linkBadge: 'लिंक्स व पडताळणी · 95.8% CV',
      linkTitle: 'लिंक व तथ्य-तपासणी जुळवणी',
      linkDesc: 'बनावट KYC/रिचार्ज URL ओळखतो आणि दाव्यांची अधिकृत स्त्रोतांशी पडताळणी करतो.',
      multiBadge: 'बहुभाषिक केंद्र',
      multiTitle: 'मराठी, हिंदी व हिंग्लिश मूल्यांकन संचावर 100% CV अचूकता',
      multiDesc: 'देवनागरी मजकूर, रोमन हिंग्लिश आणि इंग्रजी बातम्या अचूकपणे हाताळतो.',
    },
    stats: {
      statAcc: 'एकूण तपासलेली अचूकता',
      statMods: 'मीडिया प्रकार (मजकूर, लिंक, फोटो, ऑडिओ, व्हिडिओ)',
      statLangs: 'भाषा (मराठी, हिंदी, इंग्रजी, हिंग्लिश)',
      statClaims: 'नोंदवलेले तथ्य-तपासणी दावे',
      card1Title: 'फक्त हो/नाही नाही, अचूक जोखीम पातळी',
      card1Desc: 'Low, Medium आणि High पातळ्या व पुराव्यांमुळे वाचक विचारपूर्वक खात्री करू शकतात.',
      card2Title: 'खाते-निहाय व गोपनीयता-प्रथम',
      card2Desc: 'मीडिया विश्लेषण मेमरीमध्ये होते व तुमचा इतिहास Firestore मध्ये तुमच्या खात्यापुरता सुरक्षित राहतो.',
      card3Title: 'मानव-केंद्रित पुनरावलोकन',
      card3Desc: 'प्रत्येक अहवालात बाह्य तथ्य-तपासणी दुवे आणि अभिप्राय सुविधा दिली आहे.',
      ctaTitle: 'फॉरवर्ड करण्यापूर्वी एक क्षण थांबा.',
      ctaDesc: 'मराठी, हिंदी, इंग्रजी व हिंग्लिशमधील संशयास्पद संदेश, लिंक्स, स्क्रीनशॉट, ऑडिओ व व्हिडिओ तपासा.',
    },
    demoPlaceholder: 'मराठी, हिंदी, हिंग्लिश किंवा इंग्रजी संदेश येथे पेस्ट करा…',
    demoLanguageNote: 'FastAPI बहुभाषिक ML बॅकएंडद्वारे संचलित (Calibrated TF-IDF + FAISS)',
    demoDetected: 'ओळखलेली भाषा:',
    demoRiskDisclaimer: 'जोखमीचा अंदाज, अंतिम निकाल नाही.',
    demoMatchedLabel: 'जुळणारी तथ्य-तपासणी:',
    demoSourceLabel: 'स्रोत',
  },
};

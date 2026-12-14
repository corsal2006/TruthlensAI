"""
Shared Explainable AI (XAI) formatting and linear attribution helpers across all modalities.
"""

from __future__ import annotations

import re
from typing import Any

import numpy as np


_FACTOR_NAME_TRANSLATIONS: dict[str, dict[str, str]] = {
    "hi": {
        "Multi-Backbone Deepfake Net (Haywood + DimaDF + SMOGY + Ateeqq)": "मल्टी-बैकबोन डीपफेक नेट (4 AI मॉडल)",
        "ImageLiteMobileNetNet (MobileNetV3-Large Dual-Crop + Spectral)": "ImageLiteMobileNetNet (MobileNetV3 डुअल-क्रॉप + स्पेक्ट्रल)",
        "ViT Deepfake Vision Transformer": "ViT डीपफेक विज़न ट्रांसफॉर्मर",
        "Image Compression & Tampering Heatmap (ELA)": "इमेज कम्प्रेशन और छेड़छाड़ हीटमैप (ELA)",
        "Optical Grain, RGB Noise & 2D-FFT Spectrum": "ऑप्टिकल ग्रेन, RGB नॉइज़ और 2D-FFT स्पेक्ट्रम",
        "Camera EXIF / AI Metadata Audit": "कैमरा EXIF और मेटाडेटा ऑडिट",
        "Indic OCR Text Risk (EasyOCR)": "स्क्रीनशॉट टेक्स्ट जोखिम (Indic OCR)",
        "Acoustic Vocoder & LFCC Voice Spoof Net": "वॉइस क्लोन और LFCC स्पूफ विश्लेषण",
        "Spectral Flatness & Zero-Crossing Variance": "स्पेक्ट्रल समतलता व ज़ीरो-क्रॉसिंग अंतर",
        "Voice Recording Duration": "ऑडियो रिकॉर्डिंग अवधि",
        "Keyframe Deepfake Vision Ensemble (ImageDeepfakeNet)": "वीडियो कीफ्रेम डीपफेक विज़न एन्सेम्बल",
        "ViT Face-Crop Deepfake Transformer": "ViT फेस-क्रॉप डीपफेक ट्रांसफॉर्मर",
        "Frame-to-Frame Lighting & Sharpness Consistency": "फ्रेम-दर-फ्रेम रोशनी व स्पष्टता स्थिरता",
        "Extracted Video Audio Track Spoof Check": "वीडियो ऑडियो ट्रैक वॉइस क्लोन जांच",
        "Live Current-Events & Groq LLM": "लाइव ताज़ा समाचार और Groq AI सत्यापन",
        "Accompanying Caption Text Risk": "साथ लिखे कैप्शन का भाषाई जोखिम",
        "Live HTTP & TLS Probe": "लाइव HTTP / SSL सुरक्षा जांच",
        "URL Structural Lexical Analysis": "URL संरचना व डोमेन जांच",
        "PyTorch ResidualMLP Text Classifier": "PyTorch न्यूरल टेक्स्ट वर्गीकरण",
        "Sparse Linear Log-Odds Calibration": "लीनियर Log-Odds शब्द भार जांच",
        "Indic Fact-Check Corpus Semantic Match": "भारतीय फैक्ट-चेक डेटाबेस मिलान",
    },
    "mr": {
        "Multi-Backbone Deepfake Net (Haywood + DimaDF + SMOGY + Ateeqq)": "मल्टी-बॅकबोन डीपफेक नेट (4 AI मॉडेल्स)",
        "ImageLiteMobileNetNet (MobileNetV3-Large Dual-Crop + Spectral)": "ImageLiteMobileNetNet (MobileNetV3 ड्युअल-क्रॉप + स्पेक्ट्रल)",
        "ViT Deepfake Vision Transformer": "ViT डीपफेक व्हिजन ट्रान्सफॉर्मर",
        "Image Compression & Tampering Heatmap (ELA)": "इमेज कम्प्रेशन व छेडछाड हीटमॅप (ELA)",
        "Optical Grain, RGB Noise & 2D-FFT Spectrum": "ऑप्टिकल ग्रेन, RGB नॉईज आणि 2D-FFT स्पेक्ट्रम",
        "Camera EXIF / AI Metadata Audit": "कॅमेरा EXIF व मेटाडेटा तपासणी",
        "Indic OCR Text Risk (EasyOCR)": "स्क्रीनशॉट मजकूर जोखीम (Indic OCR)",
        "Acoustic Vocoder & LFCC Voice Spoof Net": "व्हॉइस क्लोन आणि LFCC स्पूफ विश्लेषण",
        "Spectral Flatness & Zero-Crossing Variance": "स्पेक्ट्रल सपाटपणा व झिरो-क्रॉसिंग फरक",
        "Voice Recording Duration": "ऑडिओ रेकॉर्डिंग कालावधी",
        "Keyframe Deepfake Vision Ensemble (ImageDeepfakeNet)": "व्हिडिओ कीफ्रेम डीपफेक व्हिजन एन्सेम्बल",
        "ViT Face-Crop Deepfake Transformer": "ViT फेस-क्रॉप डीपफेक ट्रान्सफॉर्मर",
        "Frame-to-Frame Lighting & Sharpness Consistency": "फ्रेम-दर-फ्रेम प्रकाश व स्पष्टता सातत्य",
        "Extracted Video Audio Track Spoof Check": "व्हिडिओ ऑडिओ ट्रॅक व्हॉइस क्लोन तपासणी",
        "Live Current-Events & Groq LLM": "थेट ताज्या बातम्या व Groq AI पडताळणी",
        "Accompanying Caption Text Risk": "सोबत दिलेल्या मजकुराची भाषिक जोखीम",
        "Live HTTP & TLS Probe": "थेट HTTP / SSL सुरक्षा तपासणी",
        "URL Structural Lexical Analysis": "URL रचना व डोमेन तपासणी",
        "PyTorch ResidualMLP Text Classifier": "PyTorch न्यूरल मजकूर वर्गीकरण",
        "Sparse Linear Log-Odds Calibration": "लिनियर Log-Odds शब्द भार तपासणी",
        "Indic Fact-Check Corpus Semantic Match": "भारतीय फॅक्ट-चेक माहिती जुळणी",
    },
}

_PROOF_TRANSLATIONS: dict[str, dict[str, tuple[str, str]]] = {
    "hi": {
        "Live News & Fact-Check Match": ("ताज़ा समाचार और फैक्ट-चेक मिलान", ""),
        "Unencrypted Connection Warning": ("असुरक्षित HTTP कनेक्शन चेतावनी", "यह लिंक सुरक्षित HTTPS के बजाय बिना एन्क्रिप्शन वाले HTTP का उपयोग करता है।"),
        "OTP / Credential Trap Found": ("OTP / पासवर्ड जाल का पता चला", "लाइव लिंक जांच में संदिग्ध पासवर्ड, OTP या KYC फॉर्म मिला है।"),
        "Verified Web Domain": ("सत्यापित आधिकारिक वेब डोमेन", "डोमेन और HTTPS सुरक्षा जांच पूरी तरह सुरक्षित पाई गई।"),
        "Why This Image Was Flagged As AI / Manipulated": ("यह इमेज AI निर्मित / छेड़छाड़ वाली क्यों मानी गई", "मल्टी-क्रॉप विज़न डिटेक्टर और 2D-FFT/ELA विश्लेषण ने कृत्रिम जनरेटर या छेड़छाड़ के स्पष्ट संकेत पाए।"),
        "Why This Video Was Flagged As Deepfake": ("यह वीडियो डीपफेक क्यों माना गया", "कीफ्रेम और चेहरे के विश्लेषण में अस्वाभाविक ब्लेंडिंग, झिलमिलाहट या फेस-स्वैप के संकेत मिले हैं।"),
        "Why This Image Verified As Real / Authentic": ("यह तस्वीर असली / प्रामाणिक क्यों पाई गई", "प्राकृतिक ऑप्टिकल ग्रेन, RGB सेंसर नॉइज़, समान JPEG कम्प्रेशन और मल्टी-क्रॉप न्यूरल विज़न डिटेक्टर इसे वास्तविक कैमरे की तस्वीर प्रमाणित करते हैं।"),
        "Why This Video Verified As Real / Authentic": ("यह वीडियो असली / प्रामाणिक क्यों पाया गया", "सभी फ्रेम में चेहरे की रोशनी, स्पष्टता और गति स्वाभाविक वास्तविक रिकॉर्डिंग से मेल खाती है।"),
        "Heavy Compression / Mixed Visual Signals": ("अधिक कम्प्रेशन / मिश्रित दृश्य संकेत", "सोशल मीडिया कम्प्रेशन के कारण बारीक विवरण धुंधले हुए हैं; नीचे ELA हीटमैप देखें।"),
        "AI Generator Signature In Metadata": ("मेटाडेटा में AI जनरेटर का निशान मिला", "फ़ाइल हेडर या EXIF डेटा में AI इमेज टूल का सिग्नेचर मौजूद है।"),
        "Camera Hardware EXIF Verified": ("कैमरा हार्डवेयर EXIF प्रमाणित", "असली फ़ोन/कैमरा लेंस और एक्सपोज़र डेटा फ़ाइल में सुरक्षित पाया गया।"),
        "AI Voice Clone Indicators Detected": ("AI वॉइस क्लोन के संकेत मिले", "बोलने की लय, सपाट पिच और प्राकृतिक सांसों की कमी AI सिंथेटिक आवाज़ दर्शाती है।"),
        "Natural Human Voice Characteristics": ("प्राकृतिक मानव आवाज़ के लक्षण", "आवाज़ में स्वाभाविक पिच उतार-चढ़ाव और परिवेश ध्वनि असली मानव भाषण की पुष्टि करती है।"),
        "Noisy or Clipped Audio Sample": ("शोरयुक्त या कटा हुआ ऑडियो", "पृष्ठभूमि शोर के कारण आवाज़ स्पष्ट नहीं है; संदिग्ध कॉल की सीधे पुष्टि करें।"),
        "On-Screen Text Read (OCR)": ("तस्वीर/वीडियो स्क्रीन से पढ़ा गया टेक्स्ट (OCR)", ""),
        "High-Pressure / Scam Wording Flagged": ("दबाव या धोखाधड़ी वाले शब्द चिह्नित", ""),
        "Credibility Summary": ("विश्वसनीयता सारांश", ""),
        "Neural Deepfake Model Unavailable": ("न्यूरल डीपफेक मॉडल उपलब्ध नहीं है", "सीमित 512MB क्लाउड टियर पर भारी विज़न डीपफेक मॉडल सक्रिय नहीं है; केवल EXIF मेटाडेटा और ELA कम्प्रेशन जांच पूरी हुई।"),
        "Neural Voice Detector Unavailable": ("न्यूरल वॉइस डिटेक्टर उपलब्ध नहीं है", "सीमित सर्वर पर न्यूरल ऑडियो क्लोन मॉडल उपलब्ध नहीं है; अंतिम निर्णय अनिर्णित रखा गया है।"),
    },
    "mr": {
        "Live News & Fact-Check Match": ("ताज्या बातम्या व फॅक्ट-चेक जुळणी", ""),
        "Unencrypted Connection Warning": ("असुरक्षित HTTP कनेक्शन इशारा", "ही लिंक सुरक्षित HTTPS ऐवजी असुरक्षित HTTP वर उघडते."),
        "OTP / Credential Trap Found": ("OTP / पासवर्ड सापळा आढळला", "थेट तपासणीत संशयास्पद पासवर्ड, OTP किंवा KYC फॉर्म आढळला आहे."),
        "Verified Web Domain": ("प्रमाणित अधिकृत वेब डोमेन", "या वेब डोमेनने HTTPS आणि सुरक्षा तपासणी यशस्वीरीत्या पूर्ण केली."),
        "Why This Image Was Flagged As AI / Manipulated": ("हा फोटो AI निर्मित / छेडछाड केलेला का ठरला", "मल्टी-क्रॉप व्हिजन डिटेक्टर आणि 2D-FFT/ELA विश्लेषणात कृत्रिम निर्मितीचे स्पष्ट पुरावे आढळले."),
        "Why This Video Was Flagged As Deepfake": ("हा व्हिडिओ डीपफेक का ठरला", "कीफ्रेम आणि चेहऱ्याच्या तपासणीत अस्वाभाविक ब्लेंडिंग, झिलमिलाट किंवा फेस-स्वैप आढळले."),
        "Why This Image Verified As Real / Authentic": ("हा फोटो खरा / अस्सल का ठरला", "नैसर्गिक ऑप्टिकल ग्रेन, RGB सेन्सर नॉईज, समान JPEG कम्प्रेशन आणि मल्टी-क्रॉप न्यूरल व्हिजन मॉडेलनुसार हा खरा कॅमेरा फोटो आहे."),
        "Why This Video Verified As Real / Authentic": ("हा व्हिडिओ खरा / अस्सल का ठरला", "सर्व फ्रेम्समध्ये चेहऱ्यावरील प्रकाश, स्पष्टता आणि हालचाल नैसर्गिक कॅमेरा रेकॉर्डिंगशी जुळते."),
        "Heavy Compression / Mixed Visual Signals": ("जास्त कम्प्रेशन / मिश्र दृश्य संकेत", "सोशल मीडिया शेअरिंगमुळे बारकावे अस्पष्ट झाले आहेत; खाली ELA हीटमॅप तपासा."),
        "AI Generator Signature In Metadata": ("मेटाडेटा मध्ये AI जनरेटरची खूण", "फाइल मेटाडेटा मध्ये कृत्रिम AI इमेज टूलचा संदर्भ आढळला आहे."),
        "Camera Hardware EXIF Verified": ("कॅमेरा हार्डवेअर EXIF प्रमाणित", "मूळ कॅमेरा किंवा स्मार्टफोन लेन्सचा डेटा अस्सल फोटोग्राफी सिद्ध करतो."),
        "AI Voice Clone Indicators Detected": ("AI व्हॉइस क्लोनची लक्षणे आढळली", "सपाट स्वर, कृत्रिम लय आणि नैसर्गिक श्वासाचा अभाव AI आवाज दर्शवतो."),
        "Natural Human Voice Characteristics": ("नैसर्गिक मानवी आवाजाची वैशिष्ट्ये", "आवाजातील नैसर्गिक चढउतार आणि श्वासातील अंतर खऱ्या मानवी आवाजाची पुष्टी करते."),
        "Noisy or Clipped Audio Sample": ("गोंगाटयुक्त किंवा अस्पष्ट ऑडिओ", "पार्श्वभूमीच्या गोंगाटामुळे स्पष्टता कमी झाली आहे; संशयास्पद कॉल थेट तपासा."),
        "On-Screen Text Read (OCR)": ("फोटो / व्हिडिओ स्क्रीनवरून वाचलेला मजकूर (OCR)", ""),
        "High-Pressure / Scam Wording Flagged": ("दबाव आणणारे किंवा फसवे शब्द आढळले", ""),
        "Credibility Summary": ("विश्वासार्हता सारांश", ""),
        "Neural Deepfake Model Unavailable": ("न्यूरल डीपफेक मॉडेल उपलब्ध नाही", "मर्यादित 512MB क्लाउड सर्व्हरवर जड व्हिजन डीपफेक मॉडेल सक्रिय नाही; फक्त EXIF मेटाडेटा आणि ELA तपासणी पूर्ण झाली."),
        "Neural Voice Detector Unavailable": ("न्यूरल व्हॉइस डिटेक्टर उपलब्ध नाही", "मर्यादित सर्व्हरवर न्यूरल ऑडिओ क्लोन मॉडेल उपलब्ध नाही; अंतिम निर्णय अनिर्णित ठेवला आहे."),
    },
}


def localize_result_xai(payload: dict[str, Any], ui_language: str = "en") -> dict[str, Any]:
    """Localize explanations, Human Proofs, and Evidence Factor labels to Hindi/Marathi cleanly."""
    lang = (ui_language or "en").strip().lower()
    if lang not in ("hi", "mr"):
        return payload

    reliability = int(payload.get("reliabilityScore", 100 - int(payload.get("riskScore", 0))))
    risk = int(payload.get("riskScore", 0))
    modality = str(payload.get("modality") or "text")

    # 1. Translate Evidence Factor names cleanly while keeping live prose/Groq factor intact
    name_map = _FACTOR_NAME_TRANSLATIONS.get(lang, {})
    for ef in payload.get("evidenceFactors") or []:
        orig_name = str(ef.get("name") or "")
        if orig_name in name_map:
            ef["name"] = name_map[orig_name]
        fid = str(ef.get("id") or "")
        if fid == "img-vit-deepfake":
            is_lite = "mobilenetv3" in orig_name.lower() or "imagelitemobilenetnet" in orig_name.lower()
            ef["detail"] = (
                f"{'MobileNetV3 डुअल-क्रॉप + स्पेक्ट्रल CNN ने' if is_lite else '4-मॉडल मल्टी-क्रॉप विज़न एन्सेम्बल ने'} पूरे फ्रेम व चेहरे पर {ef['score']}% AI/छेड़छाड़ संभावना आंकी।"
                if lang == "hi"
                else f"{'MobileNetV3 ड्युअल-क्रॉप + स्पेक्ट्रल CNN ने' if is_lite else '4-मॉडेल मल्टी-क्रॉप व्हिजन एन्सेम्बलने'} पूर्ण फ्रेम व चेहऱ्यावर {ef['score']}% AI/छेडछाड शक्यता मोजली."
            )
        elif fid == "img-ela-splice":
            ef["detail"] = (
                f"JPEG एरर लेवल विश्लेषण (ELA) ब्लॉक असमानता {ef.get('rawValue', '')} पाई गई।"
                if lang == "hi"
                else f"JPEG एरर लेव्हल विश्लेषण (ELA) ब्लॉक असमानता {ef.get('rawValue', '')} आढळली."
            )
        elif fid == "img-texture-lap":
            ef["detail"] = (
                f"ऑप्टिकल सतह, RGB नॉइज़ सहसंबंध और 2D-FFT स्पेक्ट्रल विश्लेषण ({ef.get('rawValue', '')})।"
                if lang == "hi"
                else f"ऑप्टिकल पोत, RGB नॉईज सहसंबंध आणि 2D-FFT स्पेक्ट्रल विश्लेषण ({ef.get('rawValue', '')})."
            )
        elif fid == "aud-wav2vec":
            ef["detail"] = (
                f"AudioSpoofNet और Wav2Vec2-LA ने आवाज़ संश्लेषण जोखिम {ef['score']}% मापा।"
                if lang == "hi"
                else f"AudioSpoofNet आणि Wav2Vec2-LA ने आवाज संश्लेषण जोखीम {ef['score']}% मोजली."
            )
        elif fid == "aud-spectral":
            ef["detail"] = (
                f"आवाज़ की आवृत्ति व ठहराव भिन्नता ({ef.get('rawValue', '')}) जांची गई।"
                if lang == "hi"
                else f"आवाजाची वारंवारता व विराम फरक ({ef.get('rawValue', '')}) तपासला."
            )

    # 2. Translate Human Proof cards cleanly
    proof_map = _PROOF_TRANSLATIONS.get(lang, {})
    for hp in payload.get("humanProofs") or []:
        t = str(hp.get("title") or "")
        if t in proof_map:
            new_t, new_s = proof_map[t]
            hp["title"] = new_t
            if new_s:
                hp["summary"] = new_s

    # 3. Provide localized explanation when no live Groq rationale replaced it (e.g. Image Deepfake / Fake Audio / Offline)
    lv = payload.get("liveVerification") or {}
    if not lv.get("rationale"):
        neural_unavail = bool((payload.get("modelSummary") or {}).get("neuralUnavailableInconclusive"))
        if modality in ("image", "video"):
            neural_status = str((payload.get("modelSummary") or {}).get("neuralStatus") or "")
            is_lite_img = modality == "image" and neural_status == "mobilenetv3_dual_crop_spectral"
            if neural_unavail:
                payload["explanation"] = (
                    "सीमित 512MB क्लाउड सर्वर पर न्यूरल विज़न डीपफेक मॉडल उपलब्ध नहीं है; केवल EXIF और ELA जांच के आधार पर कोई निश्चित डीपफेक निर्णय नहीं दिया जा सकता।"
                    if lang == "hi"
                    else "मर्यादित 512MB क्लाउड सर्व्हरवर न्यूरल व्हिजन डीपफेक मॉडेल उपलब्ध नाही; फक्त EXIF आणि ELA तपासणीवर अंतिम निर्णय देता येत नाही."
                )
            elif risk >= 65:
                payload["explanation"] = (
                    f"{'यह इमेज' if modality == 'image' else 'यह वीडियो'} AI निर्मित या संपादित प्रतीत होता है (विश्वसनीयता {reliability}%, AI जोखिम {risk}%)। {'MobileNetV3 + स्पेक्ट्रल विज़न जांच' if is_lite_img else '4-मॉडल मल्टी-क्रॉप विज़न जांच'} और स्पेक्ट्रल विश्लेषण के प्रमाण नीचे देखें।"
                    if lang == "hi"
                    else f"{'हा फोटो' if modality == 'image' else 'हा व्हिडिओ'} AI निर्मित किंवा छेडछाड केलेला आढळला (विश्वासार्हता {reliability}%, AI जोखीम {risk}%). खाली {'MobileNetV3 + स्पेक्ट्रल व्हिजन पुरावे' if is_lite_img else '4-मॉडेल पुरावे'} पहा."
                )
            elif risk < 35:
                payload["explanation"] = (
                    f"{'यह तस्वीर' if modality == 'image' else 'यह वीडियो'} असली और प्रामाणिक पाया गया (प्रामाणिकता {reliability}%, जोखिम {risk}%)। प्राकृतिक कैमरा टेक्सचर और {'MobileNetV3 विज़न मॉडल' if is_lite_img else 'सभी 4 विज़न मॉडल'} इसे सुरक्षित बताते हैं।"
                    if lang == "hi"
                    else f"{'हा फोटो' if modality == 'image' else 'हा व्हिडिओ'} अस्सल आणि खरा आढळला (विश्वासार्हता {reliability}%, जोखीम {risk}%). नैसर्गिक कॅमेरा पोत व {'MobileNetV3 व्हिजन मॉडेल' if is_lite_img else 'चारही मॉडेल्स'} सुसंगत आहेत."
                )
        elif modality == "audio":
            if neural_unavail:
                payload["explanation"] = (
                    "ऑडियो क्लोन न्यूरल मॉडल उपलब्ध नहीं होने के कारण केवल ध्वनि संकेतों से निश्चित निर्णय नहीं दिया जा सका।"
                    if lang == "hi"
                    else "ऑडिओ क्लोन न्यूरल मॉडेल उपलब्ध नसल्यामुळे केवळ ध्वनी संकेतांवरून अंतिम निर्णय देता आला नाही."
                )
            elif risk >= 65:
                payload["explanation"] = (
                    f"इस ऑडियो में AI वॉइस क्लोनिंग के संकेत मिले हैं (विश्वसनीयता {reliability}%, जोखिम {risk}%)। नीचे AudioSpoofNet और ध्वनि प्रमाण देखें।"
                    if lang == "hi"
                    else f"या ऑडिओमध्ये AI व्हॉइस क्लोनिंगची लक्षणे आढळली (विश्वासार्हता {reliability}%, जोखीम {risk}%). खाली AudioSpoofNet पुरावे पहा."
                )
            elif risk < 35:
                payload["explanation"] = (
                    f"यह वास्तविक मानव आवाज़ प्रतीत होती है (प्रामाणिकता {reliability}%, जोखिम {risk}%)। आवाज़ में स्वाभाविक पिच व सांस के अंतर मौजूद हैं।"
                    if lang == "hi"
                    else f"हा नैसर्गिक मानवी आवाज आढळला (विश्वासार्हता {reliability}%, जोखीम {risk}%). आवाजात नैसर्गिक चढउतार आहेत."
                )
        elif modality == "link":
            if risk >= 65:
                payload["explanation"] = (
                    f"इस लिंक में उच्च फ़िशिंग या धोखाधड़ी जोखिम पाया गया ({risk}% जोखिम, {reliability}% विश्वसनीयता)। कृपया OTP या निजी जानकारी दर्ज न करें।"
                    if lang == "hi"
                    else f"या लिंकमध्ये उच्च फसवणूक किंवा फिशिंग जोखीम आढळली ({risk}% जोखीम, {reliability}% विश्वासार्हता). कृपया OTP किंवा माहिती देऊ नका."
                )
            else:
                payload["explanation"] = (
                    f"यह लिंक सुरक्षित और विश्वसनीय पाया गया ({reliability}% विश्वसनीयता, {risk}% जोखिम)।"
                    if lang == "hi"
                    else f"ही लिंक सुरक्षित आणि विश्वासार्ह आढळली ({reliability}% विश्वासार्हता, {risk}% जोखीम)."
                )
        elif modality == "text":
            if risk >= 65:
                payload["explanation"] = (
                    f"इस संदेश में उच्च भ्रामक / घोटाले के संकेत मिले ({risk}% जोखिम, {reliability}% विश्वसनीयता)। नीचे चिह्नित शब्द और कारण देखें।"
                    if lang == "hi"
                    else f"या संदेशात उच्च दिशाभूल / फसवणुकीचे संकेत आढळले ({risk}% जोखीम, {reliability}% विश्वासार्हता). खाली अधोरेखित शब्द पहा."
                )
            elif risk < 35:
                payload["explanation"] = (
                    f"यह संदेश विश्वसनीय प्रतीत होता है ({reliability}% विश्वसनीयता, {risk}% जोखिम); इसमें संदिग्ध दबाव या फिशिंग संकेत नहीं मिले।"
                    if lang == "hi"
                    else f"हा संदेश विश्वासार्ह वाटतो ({reliability}% विश्वासार्हता, {risk}% जोखीम); संशयास्पद दबाव किंवा फिशिंग आढळले नाही."
                )

    summary = payload.get("modelSummary")
    if isinstance(summary, dict) and summary.get("fusionFormula"):
        ff = str(summary["fusionFormula"])
        if lang == "hi":
            summary["fusionFormula"] = ff.replace("Multi-Backbone", "मल्टी-बैकबोन").replace("Live Current-Events Grounding", "ताज़ा समाचार सत्यापन")
        elif lang == "mr":
            summary["fusionFormula"] = ff.replace("Multi-Backbone", "मल्टी-बॅकबोन").replace("Live Current-Events Grounding", "ताज्या बातम्या पडताळणी")

    return payload


def risk_level_from_score(score: int) -> str:
    if score >= 70:
        return "High"
    if score >= 35:
        return "Medium"
    return "Low"


def build_evidence_factor(
    *,
    factor_id: str,
    name: str,
    category: str,
    score: float,
    weight: float,
    detail: str,
    raw_value: str | None = None,
    impact: str | None = None,
) -> dict[str, Any]:
    clamped = int(round(max(0.0, min(100.0, float(score)))))
    if impact is None:
        if clamped >= 60:
            impact = "increases_risk"
        elif clamped <= 32:
            impact = "decreases_risk"
        else:
            impact = "neutral"

    out: dict[str, Any] = {
        "id": factor_id,
        "name": name,
        "category": category,
        "score": clamped,
        "weight": round(float(weight), 3),
        "impact": impact,
        "detail": detail,
    }
    if raw_value is not None:
        out["rawValue"] = raw_value
    return out


def compute_linear_token_attributions(
    tokens: list[str],
    transform_fn: Any,
    coef_row: np.ndarray,
    intercept: float = 0.0,
    top_k: int = 8,
) -> list[dict[str, Any]]:
    """
    Compute exact signed local log-odds contributions for intact surface tokens
    (preserving Devanagari matras and URL segments) against a trained linear model.
    """
    unique_tokens: list[str] = []
    seen: set[str] = set()
    for raw in tokens:
        tok = raw.strip(".,!?;:()[]\"'“”‘’।")
        if len(tok) < 2:
            continue
        key = tok.lower()
        if key not in seen:
            seen.add(key)
            unique_tokens.append(tok)

    if not unique_tokens:
        return []

    mat = transform_fn(unique_tokens)
    # Dot product of sparse TF-IDF/n-gram features with linear weights yields signed risk log-odds
    raw_scores = np.asarray(mat @ coef_row).ravel()
    if len(raw_scores) == 0:
        return []

    max_abs = float(np.max(np.abs(raw_scores)))
    if max_abs < 1e-6:
        return []

    ranked = sorted(
        zip(unique_tokens, raw_scores.tolist()),
        key=lambda pair: abs(pair[1]),
        reverse=True,
    )

    attributions: list[dict[str, Any]] = []
    for tok, val in ranked[:top_k]:
        if abs(val) < 0.02:
            continue
        attributions.append(
            {
                "token": tok,
                "weight": round(float(val), 3),
                "direction": "risk" if val >= 0 else "safe",
            }
        )
    return attributions


def tokenize_multilingual_surface(text: str) -> list[str]:
    return re.findall(r"[^\s.,!?;:()\[\]\"'“”‘’।/]+", text)


def build_human_proofs(
    *,
    modality: str,
    suite: str,
    risk_score: int,
    explanation: str,
    forensics: dict[str, Any] | None = None,
    live_verification: dict[str, Any] | None = None,
    live_link_info: dict[str, Any] | None = None,
    highlighted_phrases: list[dict[str, Any]] | None = None,
    modality_scores: dict[str, Any] | None = None,
) -> list[dict[str, str]]:
    """Build plain-English, jargon-free proof points explaining why content was rated Reliable vs Risky."""
    proofs: list[dict[str, str]] = []
    f = forensics or {}
    lv = live_verification or {}
    m_scores = modality_scores or {}

    if lv.get("rationale"):
        ai_risk = lv.get("aiRiskScore")
        v_low = str(lv.get("verdictLabel") or "").lower()
        status = (
            "danger"
            if ("false" in v_low or (isinstance(ai_risk, int) and ai_risk >= 65))
            else (
                "verified"
                if ("verified" in v_low or "corroborat" in v_low or "no misinf" in v_low or (isinstance(ai_risk, int) and ai_risk <= 30))
                else "warning"
            )
        )
        proofs.append(
            {
                "title": "Live News & Fact-Check Match",
                "status": status,
                "summary": str(lv["rationale"]),
            }
        )

    if live_link_info:
        host = live_link_info.get("host") or "this site"
        if not live_link_info.get("tlsHttps"):
            proofs.append(
                {
                    "title": "Unencrypted Connection Warning",
                    "status": "danger",
                    "summary": f"The link ({host}) uses unencrypted HTTP instead of secure HTTPS.",
                }
            )
        elif live_link_info.get("hasPasswordOrOtpForm"):
            proofs.append(
                {
                    "title": "OTP / Credential Trap Found",
                    "status": "danger",
                    "summary": f"Live inspection detected password, OTP, or KYC input fields on {host}.",
                }
            )
        elif risk_score < 35:
            proofs.append(
                {
                    "title": "Verified Web Domain",
                    "status": "verified",
                    "summary": f"'{host}' passed security and domain authenticity checks cleanly over HTTPS.",
                }
            )

    if modality in ("image", "video"):
        if f.get("neuralUnavailableInconclusive"):
            proofs.append(
                {
                    "title": "Neural Deepfake Model Unavailable",
                    "status": "warning",
                    "summary": str(
                        f.get("unavailableReason")
                        or "The neural vision deepfake detector could not run on this server tier; non-neural EXIF metadata and JPEG ELA forensics are preserved below without an unsupported definitive deepfake verdict."
                    ),
                }
            )
        else:
            vis_score = m_scores.get("image") if modality == "image" else m_scores.get("video")
            if isinstance(vis_score, (int, float)):
                if vis_score >= 60:
                    hotspot = f.get("elaHotspotRatio")
                    summary = (
                        f"JPEG Error Level Analysis detected {hotspot}x compression disparity along region boundaries compared to the surrounding frame, alongside neural synthesis detection."
                        if modality == "image" and isinstance(hotspot, (int, float)) and hotspot >= 2.35
                        else (
                            "Multi-crop deepfake detectors spotted unnatural skin pore micro-texture, lighting balance, or 2D-FFT spectral roll-off characteristic of AI generators (Gemini/Flux/Midjourney/SDXL) or face-swaps rather than raw optical capture."
                            if modality == "image"
                            else "Keyframe inspection found unnatural facial lighting shifts, face-boundary smoothing, or temporal deepfake blending across frames."
                        )
                    )
                    proofs.append(
                        {
                            "title": "Why This Image Was Flagged As AI / Manipulated" if modality == "image" else "Why This Video Was Flagged As Deepfake",
                            "status": "danger",
                            "summary": summary,
                        }
                    )
                elif vis_score < 35:
                    proofs.append(
                        {
                            "title": "Why This Image Verified As Real / Authentic" if modality == "image" else "Why This Video Verified As Real / Authentic",
                            "status": "verified",
                            "summary": (
                                "Optical surface texture, cross-channel RGB sensor noise, uniform JPEG quantization, and multi-crop vision detectors all align cleanly with an authentic real-world photograph."
                                if modality == "image"
                                else "Consistent frame-to-frame facial lighting, stable sharpness ratios, and natural inter-frame detail align with an authentic camera recording."
                            ),
                        }
                    )
                else:
                    proofs.append(
                        {
                            "title": "Heavy Compression / Mixed Visual Signals",
                            "status": "warning",
                            "summary": "Social media recompression smoothed fine optical texture; inspect the side-by-side compression heatmap and detector breakdown carefully.",
                        }
                    )

        ai_tags = f.get("aiGeneratorTags") or []
        if ai_tags:
            proofs.append(
                {
                    "title": "AI Generator Signature In Metadata",
                    "status": "danger",
                    "summary": f"Embedded metadata contains synthetic generator reference(s): {', '.join(str(x) for x in ai_tags)}.",
                }
            )
        elif f.get("hasCameraExif") and f.get("cameraLabel"):
            proofs.append(
                {
                    "title": "Camera Hardware EXIF Verified",
                    "status": "verified",
                    "summary": f"Original hardware capture metadata ({f['cameraLabel']}) supports real physical camera photography.",
                }
            )

    if modality == "audio" or f.get("audioTrackPresent"):
        if modality == "audio" and f.get("neuralUnavailableInconclusive"):
            proofs.append(
                {
                    "title": "Neural Voice Detector Unavailable",
                    "status": "warning",
                    "summary": str(f.get("unavailableReason") or "Neural audio spoofing models are unavailable; acoustic heuristics alone remain inconclusive."),
                }
            )
        else:
            aud_score = m_scores.get("audio")
            if isinstance(aud_score, (int, float)):
                if aud_score >= 65:
                    proofs.append(
                        {
                            "title": "AI Voice Clone Indicators Detected",
                            "status": "danger",
                            "summary": "Speech cadence, flat pitch transitions, and missing natural breathing pauses match AI voice synthesis tools.",
                        }
                    )
                elif aud_score < 35:
                    proofs.append(
                        {
                            "title": "Natural Human Voice Characteristics",
                            "status": "verified",
                            "summary": "Organic vocal pitch fluctuations and authentic ambient acoustic texture indicate genuine human speech.",
                        }
                    )
                else:
                    proofs.append(
                        {
                            "title": "Noisy or Clipped Audio Sample",
                            "status": "warning",
                            "summary": "Background noise or heavy compression reduced clarity; verify sensitive calls via callback.",
                        }
                    )

    ocr_txt = str(f.get("ocrText") or "").strip()
    if ocr_txt:
        proofs.append(
            {
                "title": "On-Screen Text Read (OCR)",
                "status": "info",
                "summary": f"Extracted \"{ocr_txt[:150]}{'…' if len(ocr_txt) > 150 else ''}\" for verification.",
            }
        )

    phrases = highlighted_phrases or []
    if phrases:
        proofs.append(
            {
                "title": "High-Pressure / Scam Wording Flagged",
                "status": "danger",
                "summary": f"Highlighted phrases like \"{', '.join(str(p.get('text', '')) for p in phrases[:3])}\": {phrases[0].get('reason', '')}",
            }
        )

    if not proofs:
        proofs.append(
            {
                "title": "Credibility Summary",
                "status": "verified" if risk_score < 35 else ("danger" if risk_score >= 70 else "warning"),
                "summary": explanation,
            }
        )

    return proofs[:6]


def fuse_with_live_verification(
    *,
    local_score: int,
    local_explanation: str,
    local_confidence: int | None,
    evidence_factors: list[dict[str, Any]],
    model_summary: dict[str, Any],
    live_res: dict[str, Any] | None,
    media_score: int | None = None,
    has_strong_local_cues: bool = False,
    trusted_safe: bool = False,
) -> tuple[int, int | None, str, list[dict[str, Any]], dict[str, Any], dict[str, Any] | None]:
    """
    Fuse calibrated PyTorch/forensics local scores with real-time Google News + Groq
    reasoning verdicts while preserving synthetic media (deepfake) safety floors.
    """
    if not live_res:
        return local_score, local_confidence, local_explanation, evidence_factors, model_summary, None

    ai_score_raw = live_res.get("aiRiskScore")
    verdict = str(live_res.get("verdictLabel") or "")
    cited = live_res.get("citedArticles") or []
    rationale = str(live_res.get("rationale") or "").strip()
    fc_hits = sum(1 for a in cited if a.get("isFactChecker"))

    fused = local_score
    conf: int | None = local_confidence
    if isinstance(ai_score_raw, int):
        if has_strong_local_cues and local_score >= 70:
            fused = max(local_score, round(ai_score_raw * 0.85 + local_score * 0.15))
        elif trusted_safe and not has_strong_local_cues:
            fused = min(22, local_score)
            ai_score_raw = min(22, ai_score_raw)
            if verdict.startswith("Likely False") or verdict.startswith("Unverified"):
                verdict = "Verified / Official Trusted Domain"
                rationale = local_explanation
                live_res = {
                    **live_res,
                    "verdictLabel": verdict,
                    "aiRiskScore": ai_score_raw,
                    "rationale": rationale,
                }
        elif (
            media_score is not None
            and media_score < 25
            and local_score < 25
            and not has_strong_local_cues
            and fc_hits == 0
        ):
            # Authentic real media + neutral benign text without fact-check debunks should stay Low Risk
            fused = min(32, round(0.20 * ai_score_raw + 0.80 * local_score))
        elif verdict.startswith("Likely False") and ai_score_raw >= 70:
            fused = max(local_score, round(0.80 * ai_score_raw + 0.20 * local_score))
        elif verdict.lower().startswith(("verified", "true", "reliable", "accurate")) and ai_score_raw <= 30 and not has_strong_local_cues:
            fused = round(0.85 * ai_score_raw + 0.15 * local_score)
        elif (
            (
                verdict.lower().startswith(("no verifiable", "no misinformation"))
                or (verdict.startswith("Unverified") and len(cited) == 0)
            )
            and local_score < 35
            and not has_strong_local_cues
            and (media_score is None or media_score < 35)
        ):
            # Authentic voice/media without extraordinary claims should remain Low Risk when zero debunk articles exist
            fused = min(30, round(0.20 * ai_score_raw + 0.80 * local_score))
        else:
            fused = round(0.65 * ai_score_raw + 0.35 * local_score)

        # Preserve deepfake/synthetic media floor so true text spoken by a cloned voice or street OCR never masks deepfake media
        if media_score is not None and media_score >= 70:
            fused = max(fused, max(70, round(media_score * 0.96)))
        elif media_score is not None and media_score >= 65:
            fused = max(fused, round(media_score * 0.92))

        ai_conf = live_res.get("confidence")
        if isinstance(ai_conf, int):
            conf = max(local_confidence or 0, ai_conf)

        model_name = live_res.get("model") or "Groq Verifier"
        factor_detail = rationale or (
            f"Cross-checked live news ({len(cited)} articles, {fc_hits} fact-checks) -> {verdict}."
        )
        new_factor = build_evidence_factor(
            factor_id="live-news-groq",
            name="Live Current-Events & Groq LLM",
            category="fact-check",
            score=float(ai_score_raw),
            weight=0.45,
            impact=(
                "decreases_risk"
                if (
                    verdict.lower().startswith(("verified", "true", "no verifiable", "no misinformation"))
                    or ai_score_raw <= 25
                )
                else ("increases_risk" if ai_score_raw >= 60 else "neutral")
            ),
            raw_value=verdict[:22],
            detail=factor_detail,
        )
        updated_factors = [new_factor, *evidence_factors]
        secondary = list(model_summary.get("secondaryModels") or [])
        tag = f"Live News RSS + {model_name}"
        if tag not in secondary:
            secondary.append(tag)
        updated_summary = {
            **model_summary,
            "secondaryModels": secondary,
            "fusionFormula": f"{model_summary.get('fusionFormula', 'Local ML')} + Live Current-Events Grounding ({model_name})",
        }
        updated_explanation = rationale or local_explanation
        if media_score is not None and media_score >= 65 and rationale:
            updated_explanation = f"{rationale} Visual/acoustic media forensics also flagged {media_score}% manipulation risk."
        return fused, conf, updated_explanation, updated_factors, updated_summary, live_res

    return local_score, local_confidence, local_explanation, evidence_factors, model_summary, live_res

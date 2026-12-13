import type { DetectionSuite, ModalityType, RiskLevel, UILanguage } from '../types/satyacheck';

export interface FullUICopy {
  sidebar: {
    suitesHeading: string;
    recentChecks: string;
    userSettings: string;
    guestLeft: string;
    signIn: string;
    signInToSync: string;
    createAccount: string;
    signOut: string;
    collapseSidebar: string;
    expandSidebar: string;
    freeGuestTier: string;
    verifyNewsDesc: string;
    deepfakeDesc: string;
    fakeAudioDesc: string;
    selectEngine: string;
  };
  composer: {
    greetings: Record<DetectionSuite, string>;
    tabLabels: Record<ModalityType, string>;
    placeholders: Record<DetectionSuite, Record<ModalityType, string>>;
    attach: string;
    record: string;
    stopRec: string;
    runVerify: string;
    dragDropTitle: string;
    readyFor: string;
    evaluated: string;
    offlineFallback: string;
    footerProof: string;
    footerCloudSynced: string;
    footerLocalHistory: string;
    footerLangs: string;
    linkPrefix: string;
    submissionSuffix: string;
    unsupportedMime: string;
    micDenied: string;
    inputNeeded: string;
    guestLimitReached: string;
  };
  gauge: {
    riskCaps: string;
    reliabilitySuffix: string;
    confidenceLabel: string;
    labels: Record<RiskLevel, string>;
    verdictShort: Record<RiskLevel, string>;
  };
  result: {
    fakeImgHeadline: string;
    fakeVidHeadline: string;
    fakeAudioHeadline: string;
    fakeNewsHeadline: string;
    uncertainVisualHeadline: string;
    uncertainAudioHeadline: string;
    uncertainNewsHeadline: string;
    realImgHeadline: string;
    realVidHeadline: string;
    realAudioHeadline: string;
    realNewsHeadline: string;
    authenticTrustBadge: string;
    fastApiBadge: string;
    localEngineBadge: string;
    metricClaim: string;
    metricImage: string;
    metricAudio: string;
    metricVideo: string;
    riskSuffix: string;
    naLabel: string;
    elaTitle: string;
    elaSubtitle: string;
    faceMeshTitle: string;
    facesDetectedSuffix: string;
    statusBadges: {
      danger: string;
      verified: string;
      warning: string;
      info: string;
    };
    consensusTitle: string;
    fullLabel: string;
    cropLabel: string;
    aiLabel: string;
    modelLabels: Record<string, string>;
    decisionFusion: string;
    plusRisk: string;
    minusReal: string;
    neutral: string;
    weightLabel: string;
    targetHost: string;
    transport: string;
    redirects: string;
    credTrap: string;
    otpTrap: string;
    noneDetected: string;
    livePageTitle: string;
    unreachableLabel: string;
    claimChecked: string;
    evidencePoints: string;
    retrievedNews: string;
    queryLabel: string;
    contradiction: string;
    corroborated: string;
    context: string;
    easyOcrTitle: string;
    framesLabel: string;
    flickerLabel: string;
    audioDurLabel: string;
    elaHotspotLabel: string;
    texVarLabel: string;
    rgbCorrLabel: string;
    fftSlopeLabel: string;
    visionNetLabel: string;
    audioNetLabel: string;
  };
  learn: {
    hubBadge: string;
    pageTitle: string;
    pageSubtitle: string;
    filterAll: string;
    filterWriteup: string;
    filterReports: string;
    filterVideo: string;
    watch: string;
    readGuide: string;
    readReport: string;
    tabOverview: string;
    tabResearch: string;
    tabChecklist: string;
    keyTakeaways: string;
    methodology: string;
    sampleSize: string;
    keyFinding: string;
    benchmarkHeading: string;
    tryLiveBtn: string;
    videoCaptionsLabel: string;
  };
  history: {
    title: string;
    syncedPrefix: string;
    isolatedPrefix: string;
    guestName: string;
    newCheck: string;
    clearHistory: string;
    searchPlaceholder: string;
    all: string;
    high: string;
    medium: string;
    low: string;
    allModalities: string;
    emptyTitle: string;
    emptyFilterTitle: string;
    emptyDesc: string;
    emptyFilterDesc: string;
    reliableBadge: string;
    unverifiedBadge: string;
    notReliableBadge: string;
    trustLabel: string;
    riskLabel: string;
    openReport: string;
  };
  settings: {
    title: string;
    general: string;
    account: string;
    dataHistory: string;
    themeTitle: string;
    themeDesc: string;
    light: string;
    dark: string;
    langTitle: string;
    langDesc: string;
    particlesTitle: string;
    particlesDesc: string;
    interstellarTitle: string;
    interstellarDesc: string;
    densityTitle: string;
    densityDesc: string;
    high: string;
    balanced: string;
    minimal: string;
    motionTitle: string;
    motionDesc: string;
    displayNameTitle: string;
    save: string;
    saved: string;
    guestNote: string;
    signOut: string;
    signInFull: string;
    storedChecksTitle: string;
    storedChecksDesc: string;
    clearAll: string;
    cleared: string;
  };
  auth: {
    welcome: string;
    createTitle: string;
    loginSub: string;
    signupSub: string;
    loginTab: string;
    signupTab: string;
    signedInTitle: string;
    openingWorkspace: string;
    continueGoogle: string;
    orLabel: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    emailLabel: string;
    passwordLabel: string;
    forgotPwd: string;
    continueBtn: string;
    createAccountBtn: string;
    continueGuest: string;
    freeChecksSuffix: string;
    backToHome: string;
  };
  landing: {
    openWorkspaceBtn: string;
    signInCreateBtn: string;
    quickVerifyNews: string;
    quickDeepfake: string;
    quickFakeAudio: string;
    suitesPill: string;
    suitesTitle: string;
    suitesSub: string;
    howEyebrow: string;
    howTitle: string;
    howSub: string;
    demoEyebrow: string;
    demoTitle: string;
    demoSub: string;
    demoCheckBtn: string;
    demoChecking: string;
    ethicsEyebrow: string;
    ethicsTitle: string;
    ethicsSub: string;
    launchBtn: string;
    footerDesc: string;
    footerMobile: string;
    signUpBtn: string;
  };
}

export const UI_COPY: Record<UILanguage, FullUICopy> = {
  en: {
    sidebar: {
      suitesHeading: 'Verification Suites',
      recentChecks: 'Recent Checks',
      userSettings: 'User Settings',
      guestLeft: 'Guest',
      signIn: 'Sign in',
      signInToSync: 'Sign in / Sync History',
      createAccount: 'Create account',
      signOut: 'Log out',
      collapseSidebar: 'Collapse sidebar',
      expandSidebar: 'Expand sidebar',
      freeGuestTier: 'Free guest tier',
      verifyNewsDesc: 'Check breaking news, links, OCR & clips',
      deepfakeDesc: 'Detect AI images, portraits & face-swap videos',
      fakeAudioDesc: 'Spot AI voice cloning from clips or mic',
      selectEngine: 'Select Verification Engine',
    },
    composer: {
      greetings: {
        verify_news: 'What claim, link, or news clip should we verify?',
        deepfake: 'Drop an image or video to prove if it’s Real or AI',
        fake_audio: 'Record or drop audio to detect AI voice cloning',
      },
      tabLabels: { text: 'Text', link: 'Link', image: 'Image', video: 'Video', audio: 'Audio' },
      placeholders: {
        verify_news: {
          text: 'Paste a news headline, viral forward, or social claim (English, Hindi, Marathi, Hinglish)…',
          link: 'Paste a caption or claim about this URL (optional)…',
          image: 'Optional claim/context for this newspaper photo or screenshot…',
          audio: 'Optional context for this voice note…',
          video: 'Optional claim/caption for this news video (reads ticker OCR + spoken audio)…',
        },
        deepfake: {
          text: 'Upload or drop a photo or video to run deepfake forensics…',
          link: 'Upload or drop an image or video…',
          image: 'Attach a photo or portrait above, and add optional notes here…',
          audio: 'Upload or drop an audio clip…',
          video: 'Attach an MP4/MOV video clip above, and add optional notes here…',
        },
        fake_audio: {
          text: 'Record your voice or drop an audio file (.mp3, .wav, .flac, .webm)…',
          link: 'Drop an audio file…',
          image: 'Drop an audio file…',
          audio: 'Optional context or speaker note about this recording…',
          video: 'Drop an audio file…',
        },
      },
      attach: 'Attach',
      record: 'Record',
      stopRec: 'Stop',
      runVerify: 'Run verification',
      dragDropTitle: 'Drop file cleanly to analyze',
      readyFor: 'Ready for forensics',
      evaluated: 'Evaluated',
      offlineFallback: 'Offline Fallback',
      footerProof: 'Explainable AI + Forensic Proofs',
      footerCloudSynced: 'Cloud Firestore Synced',
      footerLocalHistory: 'User-Isolated History',
      footerLangs: 'Hindi · Marathi · English · Hinglish',
      linkPrefix: 'Link:',
      submissionSuffix: 'submission',
      unsupportedMime: 'Unsupported file type for this suite.',
      micDenied: 'Microphone permission denied. Please upload an audio file instead.',
      inputNeeded: 'Please enter a claim, URL, or drop a file to verify.',
      guestLimitReached: 'Guest trial limit reached (5/5 checks). Please sign in or create an account to continue.',
    },
    gauge: {
      riskCaps: 'FAKE / RISK SCORE',
      reliabilitySuffix: '% Reliability',
      confidenceLabel: 'Confidence',
      labels: { Low: 'LOW RISK', Medium: 'MEDIUM RISK', High: 'HIGH RISK' },
      verdictShort: {
        Low: 'Likely Reliable',
        Medium: 'Unverified / Caution',
        High: 'Not Reliable / Fake Risk',
      },
    },
    result: {
      fakeImgHeadline: 'AI-Generated or Edited Image Detected',
      fakeVidHeadline: 'Deepfake / Manipulated Video Detected',
      fakeAudioHeadline: 'AI Voice Clone / Spoofed Audio Detected',
      fakeNewsHeadline: 'Not Reliable · Likely False or Scam',
      uncertainVisualHeadline: 'Inconclusive · Mixed Visual Compression Signals',
      uncertainAudioHeadline: 'Unclear Audio · Verify Caller Directly',
      uncertainNewsHeadline: 'Unverified · Exercise Caution',
      realImgHeadline: 'Real / Authentic Photograph',
      realVidHeadline: 'Real / Authentic Video Recording',
      realAudioHeadline: 'Authentic Human Voice Recording',
      realNewsHeadline: 'Likely Reliable · Credible & Corroborated',
      authenticTrustBadge: '% Authentic / Trust',
      fastApiBadge: 'FastAPI ML + Live News',
      localEngineBadge: 'Local Engine',
      metricClaim: 'Claim & Text Risk',
      metricImage: 'AI / Deepfake Image Risk',
      metricAudio: 'Voice Clone / Audio Risk',
      metricVideo: 'Video Deepfake Risk',
      riskSuffix: '% risk',
      naLabel: 'N/A',
      elaTitle: 'Tampering & Compression Heatmap (ELA)',
      elaSubtitle:
        'Bright orange/yellow zones reveal compression edge mismatches or edited inserts; cyan/red face mesh indicates natural vs suspect facial blending.',
      faceMeshTitle: 'Face Region & Landmark Mesh',
      facesDetectedSuffix: 'detected',
      statusBadges: {
        danger: 'Warning Sign',
        verified: 'Verified Signal',
        warning: 'Caution',
        info: 'Extracted Signal',
      },
      consensusTitle: 'Multi-Backbone AI vs Real Consensus (Full Frame + Face/Detail Crop)',
      fullLabel: 'Full',
      cropLabel: 'Crop',
      aiLabel: 'AI',
      modelLabels: {
        haywood: 'Haywood SwinV2 (AI Photorealism / Diffusion)',
        dima_df: 'Dima ViT (Face-Swap & Deepfake Specialist)',
        smogy: 'SMOGY ViT (Synthetic Texture & Lighting)',
        ateeqq: 'Ateeqq SigLIP (AI vs Human Micro-Detail)',
      },
      decisionFusion: 'Decision Fusion',
      plusRisk: '+ AI / Risk',
      minusReal: '- Real / Authentic',
      neutral: 'Neutral',
      weightLabel: 'Weight',
      targetHost: 'Target Host',
      transport: 'Transport',
      redirects: 'Redirects',
      credTrap: 'Credential Form',
      otpTrap: 'Password / OTP Trap',
      noneDetected: 'None Detected',
      livePageTitle: 'Live Page Title',
      unreachableLabel: 'Unreachable / NXDOMAIN',
      claimChecked: 'Claim checked:',
      evidencePoints: 'Grounded Evidence Points',
      retrievedNews: 'Retrieved Live News & Fact-Checks',
      queryLabel: 'Query:',
      contradiction: 'Contradiction',
      corroborated: 'Corroborated',
      context: 'Context',
      easyOcrTitle: 'EasyOCR Extracted Screenshot Text',
      framesLabel: 'Frames:',
      flickerLabel: 'Flicker:',
      audioDurLabel: 'Audio:',
      elaHotspotLabel: 'ELA Hotspot:',
      texVarLabel: 'Texture Var:',
      rgbCorrLabel: 'RGB Noise Corr:',
      fftSlopeLabel: '2D-FFT Slope:',
      visionNetLabel: 'Vision Deepfake Net:',
      audioNetLabel: 'AudioSpoofNet:',
    },
    learn: {
      hubBadge: 'Media Literacy & Research Hub',
      pageTitle: 'Learn, Research & Forensic Videos',
      pageSubtitle: 'Watch playable forensic explainer videos and read research reports right inside TruthLens AI.',
      filterAll: 'All',
      filterWriteup: 'Guides',
      filterReports: 'Reports & Research',
      filterVideo: 'AI Videos',
      watch: 'Watch video',
      readGuide: 'Read guide',
      readReport: 'Read report',
      tabOverview: 'Video & Overview',
      tabResearch: 'Research & Data',
      tabChecklist: 'Key Takeaways',
      keyTakeaways: 'Practical Verification Checklist',
      methodology: 'Research Methodology',
      sampleSize: 'Dataset & Sample Scope',
      keyFinding: 'Core Empirical Finding',
      benchmarkHeading: 'Observed Benchmark Metrics',
      tryLiveBtn: 'Test in Live Workspace',
      videoCaptionsLabel: 'Interactive Explainer · Synchronized Captions On',
    },
    history: {
      title: 'Check History',
      syncedPrefix: 'Synced to Cloud Firestore for',
      isolatedPrefix: 'User-isolated history',
      guestName: 'Guest',
      newCheck: 'New check',
      clearHistory: 'Clear history',
      searchPlaceholder: 'Search checks by text, language, or fact-checker…',
      all: 'All',
      high: 'High',
      medium: 'Medium',
      low: 'Low',
      allModalities: 'All modalities',
      emptyTitle: 'No checks yet',
      emptyFilterTitle: 'No matching checks found',
      emptyDesc: 'Run your first credibility check on a forwarded text, link, image, audio, or video.',
      emptyFilterDesc: 'Try clearing your search query or risk filter.',
      reliableBadge: 'Reliable',
      unverifiedBadge: 'Unverified',
      notReliableBadge: 'Not Reliable',
      trustLabel: 'Trust',
      riskLabel: 'Risk',
      openReport: 'Open report →',
    },
    settings: {
      title: 'Settings',
      general: 'General',
      account: 'Account',
      dataHistory: 'Data & History',
      themeTitle: 'Theme',
      themeDesc: 'Choose bright daylight or deep dark workspace',
      light: 'Light',
      dark: 'Dark',
      langTitle: 'Interface & XAI Language',
      langDesc: 'Translates workspace, Learn reports & Explainable AI output',
      particlesTitle: 'Ambient Particles',
      particlesDesc: 'Floating bokeh orbs & pointer-reactive filaments in Workspace & Landing view',
      interstellarTitle: 'Space Interstellar Field',
      interstellarDesc: '3D cosmic starfield & nebula depth backdrop across Light & Dark themes',
      densityTitle: 'Space & Particle Density',
      densityDesc: 'Detail density for active Interstellar & Particle layers',
      high: 'High',
      balanced: 'Balanced',
      minimal: 'Minimal',
      motionTitle: 'Reduced Motion',
      motionDesc: 'Minimizes UI animations across workspace & landing pages',
      displayNameTitle: 'Display Name',
      save: 'Save',
      saved: 'Saved',
      guestNote: 'Sign in with Firebase Email or Google to sync your check history permanently.',
      signOut: 'Log out',
      signInFull: 'Sign in to full account',
      storedChecksTitle: 'Stored Checks',
      storedChecksDesc: 'saved in user-isolated history',
      clearAll: 'Clear History',
      cleared: 'Cleared',
    },
    auth: {
      welcome: 'Welcome back',
      createTitle: 'Create your account',
      loginSub: 'Sign in to access your TruthLens AI workspace & synced history.',
      signupSub: 'Verify news, deepfake images, videos & AI audio with cloud history.',
      loginTab: 'Log in',
      signupTab: 'Sign up',
      signedInTitle: 'Signed in to TruthLens AI',
      openingWorkspace: 'Opening your verification workspace…',
      continueGoogle: 'Continue with Google',
      orLabel: 'OR',
      fullNameLabel: 'Full Name',
      fullNamePlaceholder: 'Aarav Sharma',
      emailLabel: 'Email address',
      passwordLabel: 'Password',
      forgotPwd: 'Forgot password?',
      continueBtn: 'Continue',
      createAccountBtn: 'Create account',
      continueGuest: 'Continue as guest',
      freeChecksSuffix: '5 free checks',
      backToHome: 'Back to TruthLens AI',
    },
    landing: {
      openWorkspaceBtn: 'Open Workspace',
      signInCreateBtn: 'Sign in / Create Account',
      quickVerifyNews: 'Verify News',
      quickDeepfake: 'Deepfake Image & Video',
      quickFakeAudio: 'Fake Audio Clone',
      suitesPill: 'Three Dedicated Verification Engines',
      suitesTitle: 'Purpose-built suites. Zero guesswork.',
      suitesSub:
        'Separate tools for news verification, visual deepfake forensics, and voice-clone detection—each delivering plain-language proof you can inspect in one glance.',
      howEyebrow: 'Transparent Pipeline',
      howTitle: 'From suspicious forward to forensic verdict in 3 stages',
      howSub: 'Every signal is calibrated and explained—so readers see both what was flagged and why.',
      demoEyebrow: 'Live ML Sandbox',
      demoTitle: 'Test a forwarded message right now',
      demoSub: 'Choose a Hindi, Marathi, Hinglish, or English sample—or paste any message to run live scoring.',
      demoCheckBtn: 'Check Credibility Risk',
      demoChecking: 'Checking…',
      ethicsEyebrow: 'Ethics & Transparency',
      ethicsTitle: 'A credibility compass, not a “truth machine”',
      ethicsSub:
        'Satire, opinion, and fast-moving breaking news can mislead automated classifiers. TruthLens AI informs human judgment, never replaces it.',
      launchBtn: 'Launch TruthLens AI',
      footerDesc: 'TruthLens AI · Multimodal credibility & deepfake verification across Indian languages.',
      footerMobile: 'Mobile Ready',
      signUpBtn: 'Sign up',
    },
  },
  hi: {
    sidebar: {
      suitesHeading: 'जांच मॉड्यूल',
      recentChecks: 'हाल की जांच',
      userSettings: 'उपयोगकर्ता सेटिंग्स',
      guestLeft: 'अतिथि',
      signIn: 'साइन इन',
      signInToSync: 'साइन इन / सिंक करें',
      createAccount: 'खाता बनाएं',
      signOut: 'लॉग आउट',
      collapseSidebar: 'साइडबार छोटा करें',
      expandSidebar: 'साइडबार खोलें',
      freeGuestTier: 'मुफ्त अतिथि खाता',
      verifyNewsDesc: 'ताज़ा खबर, लिंक, OCR और वीडियो जांचें',
      deepfakeDesc: 'AI इमेज, पोर्ट्रेट और डीपफेक वीडियो पहचानें',
      fakeAudioDesc: 'क्लिप या माइक से AI वॉइस क्लोन पकड़ें',
      selectEngine: 'सत्यापन इंजन चुनें',
    },
    composer: {
      greetings: {
        verify_news: 'किस खबर, लिंक या वीडियो दावे की जांच करनी है?',
        deepfake: 'असली या AI जांचने के लिए फोटो या वीडियो डालें',
        fake_audio: 'AI वॉइस क्लोन पकड़ने के लिए ऑडियो रिकॉर्ड या अपलोड करें',
      },
      tabLabels: { text: 'टेक्स्ट', link: 'लिंक', image: 'फोटो', video: 'वीडियो', audio: 'ऑडियो' },
      placeholders: {
        verify_news: {
          text: 'कोई समाचार शीर्षक, वायरल फॉरवर्ड या दावा यहाँ पेस्ट करें (हिंदी, मराठी, अंग्रेजी, हिंग्लिश)…',
          link: 'इस लिंक के बारे में कोई कैप्शन या दावा लिखें (वैकल्पिक)…',
          image: 'अखबार की कटिंग या स्क्रीनशॉट के बारे में नोट जोड़ें (वैकल्पिक)…',
          audio: 'इस ऑडियो क्लिप के बारे में विवरण लिखें (वैकल्पिक)…',
          video: 'इस समाचार वीडियो के बारे में विवरण जोड़ें (स्क्रीन OCR + आवाज़ दोनों जांचता है)…',
        },
        deepfake: {
          text: 'डीपफेक जांच के लिए फोटो या वीडियो अपलोड / ड्रॉप करें…',
          link: 'फोटो या वीडियो अपलोड करें…',
          image: 'ऊपर फोटो या पोर्ट्रेट जोड़ें, और यहाँ वैकल्पिक विवरण लिखें…',
          audio: 'ऑडियो फ़ाइल अपलोड करें…',
          video: 'ऊपर MP4/MOV वीडियो जोड़ें, और यहाँ वैकल्पिक नोट लिखें…',
        },
        fake_audio: {
          text: 'अपनी आवाज़ रिकॉर्ड करें या ऑडियो फ़ाइल ड्रॉप करें (.mp3, .wav, .flac, .webm)…',
          link: 'ऑडियो फ़ाइल ड्रॉप करें…',
          image: 'ऑडियो फ़ाइल ड्रॉप करें…',
          audio: 'इस रिकॉर्डिंग के बारे में संदर्भ लिखें (वैकल्पिक)…',
          video: 'ऑडियो फ़ाइल ड्रॉप करें…',
        },
      },
      attach: 'फ़ाइल चुनें',
      record: 'रिकॉर्ड करें',
      stopRec: 'रोकें',
      runVerify: 'सत्यापन शुरू करें',
      dragDropTitle: 'तुरंत जांच के लिए फ़ाइल यहाँ छोड़ें',
      readyFor: 'जांच के लिए तैयार',
      evaluated: 'सटीकता प्रमाणित',
      offlineFallback: 'ऑफ़लाइन मोड',
      footerProof: 'व्याख्यात्मक AI + ठोस प्रमाण',
      footerCloudSynced: 'क्लाउड Firestore सिंक्ड',
      footerLocalHistory: 'उपयोगकर्ता-सुरक्षित इतिहास',
      footerLangs: 'हिंदी · मराठी · अंग्रेजी · हिंग्लिश',
      linkPrefix: 'लिंक:',
      submissionSuffix: 'सबमिशन',
      unsupportedMime: 'इस मॉड्यूल के लिए यह फ़ाइल प्रकार समर्थित नहीं है।',
      micDenied: 'माइक्रोफ़ोन की अनुमति नहीं मिली। कृपया ऑडियो फ़ाइल अपलोड करें।',
      inputNeeded: 'कृपया जांच के लिए कोई संदेश, URL या मीडिया फ़ाइल चुनें।',
      guestLimitReached: 'मुफ्त अतिथि सीमा (5/5 जांच) समाप्त हो गई है। जारी रखने के लिए साइन इन करें।',
    },
    gauge: {
      riskCaps: 'फर्जी / जोखिम स्कोर',
      reliabilitySuffix: '% विश्वसनीयता',
      confidenceLabel: 'विश्वास स्तर',
      labels: { Low: 'कम जोखिम', Medium: 'मध्यम जोखिम', High: 'उच्च जोखिम' },
      verdictShort: {
        Low: 'संभवतः विश्वसनीय',
        Medium: 'अपुष्ट / सावधानी रखें',
        High: 'अविश्वसनीय / फर्जी खतरा',
      },
    },
    result: {
      fakeImgHeadline: 'AI द्वारा निर्मित या संपादित इमेज मिली',
      fakeVidHeadline: 'डीपफेक या छेड़छाड़ वाला वीडियो मिला',
      fakeAudioHeadline: 'AI वॉइस क्लोन / नकली आवाज़ मिली',
      fakeNewsHeadline: 'अविश्वसनीय · संदिग्ध या झूठा दावा',
      uncertainVisualHeadline: 'अस्पष्ट · मिश्रित दृश्य संकेत',
      uncertainAudioHeadline: 'अस्पष्ट ऑडियो · सीधे कॉलर से पुष्टि करें',
      uncertainNewsHeadline: 'अपुष्ट · साझा करने से पहले जांचें',
      realImgHeadline: 'असली और प्रामाणिक तस्वीर',
      realVidHeadline: 'असली और प्रामाणिक वीडियो',
      realAudioHeadline: 'असली मानव आवाज़ रिकॉर्डिंग',
      realNewsHeadline: 'विश्वसनीय · समाचार स्रोतों द्वारा पुष्ट',
      authenticTrustBadge: '% प्रामाणिक / भरोसा',
      fastApiBadge: 'FastAPI ML + ताज़ा समाचार',
      localEngineBadge: 'लोकल इंजन',
      metricClaim: 'दावा व भाषाई जोखिम',
      metricImage: 'AI / डीपफेक इमेज जोखिम',
      metricAudio: 'वॉइस क्लोन / ऑडियो जोखिम',
      metricVideo: 'वीडियो डीपफेक जोखिम',
      riskSuffix: '% जोखिम',
      naLabel: 'लागू नहीं',
      elaTitle: 'छेड़छाड़ और कम्प्रेशन हीटमैप (ELA)',
      elaSubtitle:
        'चमकते नारंगी/पीले हिस्से अलग कम्प्रेशन या एडिटिंग दिखाते हैं; नीला/लाल फेस मेश चेहरे की प्राकृतिकता दर्शाता है।',
      faceMeshTitle: 'चेहरा क्षेत्र व लैंडमार्क मेश',
      facesDetectedSuffix: 'चेहरे मिले',
      statusBadges: {
        danger: 'चेतावनी संकेत',
        verified: 'सत्यापित प्रमाण',
        warning: 'सावधानी',
        info: 'निकाला गया संकेत',
      },
      consensusTitle: '4-मॉडल AI बनाम असली सहमति (फुल फ्रेम + फेस क्रॉप)',
      fullLabel: 'फुल',
      cropLabel: 'क्रॉप',
      aiLabel: 'AI',
      modelLabels: {
        haywood: 'Haywood SwinV2 (आधुनिक AI फोटो पहचान)',
        dima_df: 'Dima ViT (फेस-स्वैप व डीपफेक विशेषज्ञ)',
        smogy: 'SMOGY ViT (कृत्रिम रोशनी व सतह जांच)',
        ateeqq: 'Ateeqq SigLIP (मानव बनाम AI सूक्ष्म बनावट)',
      },
      decisionFusion: 'निर्णय संयोजन',
      plusRisk: '+ AI / जोखिम',
      minusReal: '- असली / प्रामाणिक',
      neutral: 'तटस्थ',
      weightLabel: 'भार',
      targetHost: 'लक्ष्य डोमेन',
      transport: 'सुरक्षा प्रोटोकॉल',
      redirects: 'रीडायरेक्ट',
      credTrap: 'पासवर्ड/OTP फ़ॉर्म',
      otpTrap: 'OTP / पासवर्ड जाल',
      noneDetected: 'कोई नहीं मिला',
      livePageTitle: 'वेब पेज शीर्षक',
      unreachableLabel: 'संपर्क असफल / NXDOMAIN',
      claimChecked: 'जांचा गया दावा:',
      evidencePoints: 'ठोस साक्ष्य बिंदु',
      retrievedNews: 'ताज़ा समाचार और फैक्ट-चेक स्रोत',
      queryLabel: 'खोज:',
      contradiction: 'खंडन / विरोधाभास',
      corroborated: 'स्रोत द्वारा पुष्ट',
      context: 'संदर्भ',
      easyOcrTitle: 'EasyOCR द्वारा पढ़ा गया स्क्रीनशॉट टेक्स्ट',
      framesLabel: 'फ्रेम:',
      flickerLabel: 'झिलमिलाहट:',
      audioDurLabel: 'अवधि:',
      elaHotspotLabel: 'ELA असमानता:',
      texVarLabel: 'बनावट अंतर:',
      rgbCorrLabel: 'RGB नॉइज़:',
      fftSlopeLabel: '2D-FFT ढलान:',
      visionNetLabel: 'विज़न डीपफेक नेट:',
      audioNetLabel: 'AudioSpoofNet:',
    },
    learn: {
      hubBadge: 'मीडिया साक्षरता एवं रिसर्च केंद्र',
      pageTitle: 'सीखें, रिसर्च रिपोर्ट और फोरेंसिक वीडियो',
      pageSubtitle: 'TruthLens AI के भीतर ही असली फोरेंसिक वीडियो देखें और विस्तृत शोध रिपोर्ट पढ़ें।',
      filterAll: 'सभी',
      filterWriteup: 'गाइड',
      filterReports: 'रिपोर्ट और रिसर्च',
      filterVideo: 'AI वीडियो',
      watch: 'वीडियो देखें',
      readGuide: 'गाइड पढ़ें',
      readReport: 'रिपोर्ट पढ़ें',
      tabOverview: 'वीडियो व विवरण',
      tabResearch: 'रिसर्च और डेटा',
      tabChecklist: 'जांच चेकलिस्ट',
      keyTakeaways: 'मुख्य सावधानियां और निष्कर्ष',
      methodology: 'शोध कार्यप्रणाली',
      sampleSize: 'डेटासेट और परीक्षण दायरा',
      keyFinding: 'प्रमुख शोध निष्कर्ष',
      benchmarkHeading: 'सत्यापित बेंचमार्क परिणाम',
      tryLiveBtn: 'लाइव कार्यक्षेत्र में परीक्षण करें',
      videoCaptionsLabel: 'इंटरैक्टिव वीडियो · हिंदी उपशीर्षक सक्रिय',
    },
    history: {
      title: 'जांच इतिहास',
      syncedPrefix: 'Cloud Firestore पर सुरक्षित:',
      isolatedPrefix: 'उपयोगकर्ता-सुरक्षित इतिहास',
      guestName: 'अतिथि',
      newCheck: 'नई जांच',
      clearHistory: 'इतिहास मिटाएं',
      searchPlaceholder: 'टेक्स्ट, भाषा या फैक्ट-चेकर से खोजें…',
      all: 'सभी',
      high: 'उच्च',
      medium: 'मध्यम',
      low: 'कम',
      allModalities: 'सभी प्रारूप',
      emptyTitle: 'अभी कोई जांच नहीं',
      emptyFilterTitle: 'कोई मिलती-जुलती रिपोर्ट नहीं मिली',
      emptyDesc: 'टेक्स्ट, लिंक, फोटो, ऑडियो या वीडियो अपलोड करके अपनी पहली जांच शुरू करें।',
      emptyFilterDesc: 'कृपया खोज शब्द या जोखिम फ़िल्टर साफ़ करें।',
      reliableBadge: 'विश्वसनीय',
      unverifiedBadge: 'अपुष्ट',
      notReliableBadge: 'अविश्वसनीय',
      trustLabel: 'भरोसा',
      riskLabel: 'जोखिम',
      openReport: 'रिपोर्ट खोलें →',
    },
    settings: {
      title: 'सेटिंग्स',
      general: 'सामान्य',
      account: 'खाता',
      dataHistory: 'डेटा व इतिहास',
      themeTitle: 'थीम',
      themeDesc: 'उज्ज्वल लाइट या गहरा डार्क मोड चुनें',
      light: 'लाइट',
      dark: 'डार्क',
      langTitle: 'इंटरफ़ेस व XAI भाषा',
      langDesc: 'पूरा ऐप, रिसर्च रिपोर्ट और व्याख्यात्मक AI परिणाम बदलें',
      particlesTitle: 'फ्लोटिंग पार्टिकल्स (Particles)',
      particlesDesc: 'कार्यक्षेत्र और होम पेज में तैरते प्रकाश कण व कनेक्शन रेखाएं',
      interstellarTitle: 'इंटरस्टेलर स्पेस (Space Interstellar)',
      interstellarDesc: 'लाइट व डार्क दोनों मोड में 3D ब्रह्मांडीय तारे और नेबुला प्रभाव',
      densityTitle: 'स्पेस और पार्टिकल घनत्व',
      densityDesc: 'सक्रिय तारा व कण प्रभाव की तीव्रता चुनें',
      high: 'उच्च',
      balanced: 'संतुलित',
      minimal: 'न्यूनतम',
      motionTitle: 'कम एनीमेशन (Reduced Motion)',
      motionDesc: 'वर्कस्पेस और लैंडिंग पेज के एनीमेशन कम करता है',
      displayNameTitle: 'प्रदर्शित नाम',
      save: 'सहेजें',
      saved: 'सहेजा गया',
      guestNote: 'अपने सभी जांच इतिहास को स्थायी रूप से सिंक करने के लिए ईमेल या Google से साइन इन करें।',
      signOut: 'लॉग आउट',
      signInFull: 'पूर्ण खाते से साइन इन करें',
      storedChecksTitle: 'संग्रहीत रिपोर्ट्स',
      storedChecksDesc: 'आपके व्यक्तिगत इतिहास में सुरक्षित हैं',
      clearAll: 'इतिहास मिटाएं',
      cleared: 'मिटाया गया',
    },
    auth: {
      welcome: 'वापसी पर स्वागत है',
      createTitle: 'अपना खाता बनाएं',
      loginSub: 'अपने TruthLens AI कार्यक्षेत्र और सिंक इतिहास तक पहुँचने के लिए साइन इन करें।',
      signupSub: 'क्लाउड इतिहास के साथ समाचार, डीपफेक फोटो, वीडियो व AI ऑडियो की जांच करें।',
      loginTab: 'लॉग इन',
      signupTab: 'साइन अप',
      signedInTitle: 'TruthLens AI में साइन इन हो गया',
      openingWorkspace: 'आपका सत्यापन कार्यक्षेत्र खुल रहा है…',
      continueGoogle: 'Google से जारी रखें',
      orLabel: 'या',
      fullNameLabel: 'पूरा नाम',
      fullNamePlaceholder: 'आरव शर्मा',
      emailLabel: 'ईमेल पता',
      passwordLabel: 'पासवर्ड',
      forgotPwd: 'पासवर्ड भूल गए?',
      continueBtn: 'जारी रखें',
      createAccountBtn: 'खाता बनाएं',
      continueGuest: 'अतिथि के रूप में जारी रखें',
      freeChecksSuffix: '5 मुफ्त जांच',
      backToHome: 'TruthLens AI पर वापस जाएं',
    },
    landing: {
      openWorkspaceBtn: 'कार्यक्षेत्र खोलें',
      signInCreateBtn: 'साइन इन / नया खाता',
      quickVerifyNews: 'समाचार जांचें',
      quickDeepfake: 'डीपफेक फोटो व वीडियो',
      quickFakeAudio: 'फेक ऑडियो पहचान',
      suitesPill: 'तीन समर्पित सत्यापन इंजन',
      suitesTitle: 'अलग-अलग कार्य, सटीक प्रमाण।',
      suitesSub:
        'समाचार सत्यापन, डीपफेक पहचान और वॉइस क्लोन जांच के लिए समर्पित उपकरण—सरल भाषा में प्रमाण सहित।',
      howEyebrow: 'पारदर्शी प्रक्रिया',
      howTitle: 'संदिग्ध संदेश से ठोस प्रमाण तक 3 आसान चरण',
      howSub: 'हर संकेत स्पष्ट रूप से दिखाया जाता है ताकि आप समझ सकें कि परिणाम क्यों आया।',
      demoEyebrow: 'लाइव ML सैंडबॉक्स',
      demoTitle: 'अभी किसी फॉरवर्ड संदेश की जांच करें',
      demoSub: 'हिंदी, मराठी, हिंग्लिश या अंग्रेजी उदाहरण चुनें—या अपना संदेश पेस्ट करें।',
      demoCheckBtn: 'विश्वसनीयता जांचें',
      demoChecking: 'जांच हो रही है…',
      ethicsEyebrow: 'नैतिकता और पारदर्शिता',
      ethicsTitle: 'निर्णय में मददगार दिशासूचक, न कि अंधविश्वास',
      ethicsSub:
        'व्यंग्य, व्यक्तिगत राय या ताज़ा घटनाओं में संदर्भ महत्वपूर्ण होता है। TruthLens AI मानवीय समझ को प्रमाण देकर सशक्त बनाता है।',
      launchBtn: 'TruthLens AI शुरू करें',
      footerDesc: 'TruthLens AI · भारतीय भाषाओं में मल्टीमॉडल समाचार व डीपफेक सत्यापन।',
      footerMobile: 'मोबाइल अनुकूल',
      signUpBtn: 'साइन अप',
    },
  },
  mr: {
    sidebar: {
      suitesHeading: 'तपासणी साधने',
      recentChecks: 'अलीकडील तपासण्या',
      userSettings: 'वापरकर्ता सेटिंग्ज',
      guestLeft: 'अतिथी',
      signIn: 'साइन इन',
      signInToSync: 'साइन इन / सिंक करा',
      createAccount: 'नवीन खाते',
      signOut: 'लॉग आउट',
      collapseSidebar: 'साइडबार लहान करा',
      expandSidebar: 'साइडबार उघडा',
      freeGuestTier: 'मोफत अतिथी खाते',
      verifyNewsDesc: 'ताज्या बातम्या, लिंक, OCR व क्लिप तपासा',
      deepfakeDesc: 'AI फोटो, चेहरे व डीपफेक व्हिडिओ ओळखा',
      fakeAudioDesc: 'ऑडिओ क्लिप किंवा माइकद्वारे व्हॉइस क्लोन तपासा',
      selectEngine: 'तपासणी इंजिन निवडा',
    },
    composer: {
      greetings: {
        verify_news: 'कोणती बातमी, लिंक किंवा क्लिप पडताळायची आहे?',
        deepfake: 'फोटो किंवा व्हिडिओ खरा की AI ते तपासा',
        fake_audio: 'AI व्हॉइस क्लोन ओळखण्यासाठी ऑडिओ रेकॉर्ड किंवा अपलोड करा',
      },
      tabLabels: { text: 'मजकूर', link: 'लिंक', image: 'फोटो', video: 'व्हिडिओ', audio: 'ऑडिओ' },
      placeholders: {
        verify_news: {
          text: 'बातमी, व्हायरल फॉरवर्ड किंवा दावा येथे पेस्ट करा (मराठी, हिंदी, इंग्रजी, हिंग्लिश)…',
          link: 'या लिंकसोबत आलेला मजकूर येथे लिहा (ऐच्छिक)…',
          image: 'वर्तमानपत्राचा फोटो किंवा स्क्रीनशॉटबद्दल संदर्भ जोडा (ऐच्छिक)…',
          audio: 'या ऑडिओबद्दल माहिती लिहा (ऐच्छिक)…',
          video: 'बातमीच्या व्हिडिओबद्दल माहिती लिहा (स्क्रीन OCR + बोललेला आवाज दोन्ही तपासते)…',
        },
        deepfake: {
          text: 'डीपफेक तपासणीसाठी फोटो किंवा व्हिडिओ अपलोड / ड्रॉप करा…',
          link: 'फोटो किंवा व्हिडिओ अपलोड करा…',
          image: 'वर फोटो किंवा चेहरा जोडा, आणि येथे ऐच्छिक माहिती लिहा…',
          audio: 'ऑडिओ फाइल अपलोड करा…',
          video: 'वर MP4/MOV व्हिडिओ अपलोड करा, आणि येथे ऐच्छिक नोंद लिहा…',
        },
        fake_audio: {
          text: 'तुमचा आवाज रेकॉर्ड करा किंवा ऑडिओ फाइल ड्रॉप करा (.mp3, .wav, .flac, .webm)…',
          link: 'ऑडिओ फाइल ड्रॉप करा…',
          image: 'ऑडिओ फाइल ड्रॉप करा…',
          audio: 'या रेकॉर्डिंगबद्दल संदर्भ लिहा (ऐच्छिक)…',
          video: 'ऑडिओ फाइल ड्रॉप करा…',
        },
      },
      attach: 'फाइल जोडा',
      record: 'रेकॉर्ड करा',
      stopRec: 'थांबवा',
      runVerify: 'तपासणी सुरू करा',
      dragDropTitle: 'तत्काळ तपासणीसाठी फाइल येथे सोडा',
      readyFor: 'तपासणीसाठी तयार',
      evaluated: 'अचूकता प्रमाणित',
      offlineFallback: 'ऑफलाइन मोड',
      footerProof: 'स्पष्टीकरणात्मक AI + ठोस पुरावे',
      footerCloudSynced: 'क्लाउड Firestore सिंक',
      footerLocalHistory: 'वापरकर्ता-सुरक्षित इतिहास',
      footerLangs: 'मराठी · हिंदी · इंग्रजी · हिंग्लिश',
      linkPrefix: 'लिंक:',
      submissionSuffix: 'सबमिशन',
      unsupportedMime: 'या विभागासाठी ही फाइल समर्थित नाही.',
      micDenied: 'मायक्रोफोन परवानगी नाकारली आहे. कृपया ऑडिओ फाइल अपलोड करा.',
      inputNeeded: 'कृपया तपासणीसाठी मजकूर, लिंक किंवा मीडिया फाइल निवडा.',
      guestLimitReached: 'मोफत अतिथी मर्यादा (5/5 तपासण्या) संपली आहे. पुढे सुरू ठेवण्यासाठी साइन इन करा.',
    },
    gauge: {
      riskCaps: 'फसवे / जोखीम गुण',
      reliabilitySuffix: '% विश्वासार्हता',
      confidenceLabel: 'खात्री स्तर',
      labels: { Low: 'कमी जोखीम', Medium: 'मध्यम जोखीम', High: 'उच्च जोखीम' },
      verdictShort: {
        Low: 'संभाव्यतः विश्वासार्ह',
        Medium: 'अपुष्ट / सावध रहा',
        High: 'अविश्वासार्ह / बनावट धोका',
      },
    },
    result: {
      fakeImgHeadline: 'AI निर्मित किंवा छेडछाड केलेला फोटो आढळला',
      fakeVidHeadline: 'डीपफेक किंवा छेडछाड केलेला व्हिडिओ आढळला',
      fakeAudioHeadline: 'AI व्हॉइस क्लोन / बनावट आवाज आढळला',
      fakeNewsHeadline: 'अविश्वासार्ह · संदिग्ध किंवा खोटा दावा',
      uncertainVisualHeadline: 'अस्पष्ट · मिश्र कम्प्रेशन संकेत',
      uncertainAudioHeadline: 'अस्पष्ट ऑडिओ · थेट परत कॉल करून खात्री करा',
      uncertainNewsHeadline: 'अपुष्ट · फॉरवर्ड करण्यापूर्वी तपासा',
      realImgHeadline: 'खरा आणि अस्सल फोटो',
      realVidHeadline: 'खरा आणि अस्सल व्हिडिओ',
      realAudioHeadline: 'नैसर्गिक मानवी आवाज रेकॉर्डिंग',
      realNewsHeadline: 'विश्वासार्ह · बातम्यांमधून पुष्ट',
      authenticTrustBadge: '% अस्सल / विश्वासार्ह',
      fastApiBadge: 'FastAPI ML + ताज्या बातम्या',
      localEngineBadge: 'स्थानिक इंजिन',
      metricClaim: 'दावा व भाषिक जोखीम',
      metricImage: 'AI / डीपफेक फोटो जोखीम',
      metricAudio: 'व्हॉइस क्लोन / ऑडिओ जोखीम',
      metricVideo: 'व्हिडिओ डीपफेक जोखीम',
      riskSuffix: '% जोखीम',
      naLabel: 'लागू नाही',
      elaTitle: 'छेडछाड व कम्प्रेशन हीटमॅप (ELA)',
      elaSubtitle:
        'चमकणारे केशरी/पिवळे भाग कम्प्रेशनमधील तफावत किंवा एडिटिंग दाखवतात; निळा/लाल फेस मेश चेहऱ्याची नैसर्गिकता तपासतो.',
      faceMeshTitle: 'चेहरा भाग व लँडमार्क मेश',
      facesDetectedSuffix: 'चेहरे आढळले',
      statusBadges: {
        danger: 'धोक्याचा इशारा',
        verified: 'प्रमाणित पुरावा',
        warning: 'सावधगिरी',
        info: 'मिळालेला संकेत',
      },
      consensusTitle: '4-मॉडेल AI विरुद्ध अस्सल सहमती (पूर्ण फ्रेम + फेस क्रॉप)',
      fullLabel: 'पूर्ण',
      cropLabel: 'क्रॉप',
      aiLabel: 'AI',
      modelLabels: {
        haywood: 'Haywood SwinV2 (आधुनिक AI फोटो ओळख)',
        dima_df: 'Dima ViT (फेस-स्वॅप व डीपफेक तज्ञ)',
        smogy: 'SMOGY ViT (कृत्रिम पोत आणि प्रकाश)',
        ateeqq: 'Ateeqq SigLIP (मानव विरुद्ध AI सूक्ष्म बारकावे)',
      },
      decisionFusion: 'निर्णय एकत्रिकरण',
      plusRisk: '+ AI / जोखीम',
      minusReal: '- खरे / अस्सल',
      neutral: 'तटस्थ',
      weightLabel: 'भार',
      targetHost: 'मूळ डोमेन',
      transport: 'सुरक्षा प्रोटोकॉल',
      redirects: 'रीडायरेक्ट्स',
      credTrap: 'पासवर्ड/OTP फॉर्म',
      otpTrap: 'OTP / पासवर्ड सापळा',
      noneDetected: 'काहीही आढळले नाही',
      livePageTitle: 'वेब पेज शीर्षक',
      unreachableLabel: 'संपर्क होत नाही / NXDOMAIN',
      claimChecked: 'तपासलेला दावा:',
      evidencePoints: 'ठोस पुरावे आणि मुद्दे',
      retrievedNews: 'ताज्या बातम्या व फॅक्ट-चेक दुवे',
      queryLabel: 'शोध:',
      contradiction: 'खंडन / विरोधाभास',
      corroborated: 'बातमीतून पुष्ट',
      context: 'संदर्भ',
      easyOcrTitle: 'EasyOCR ने वाचलेला स्क्रीनशॉट मजकूर',
      framesLabel: 'फ्रेम्स:',
      flickerLabel: 'झिलमिलाट:',
      audioDurLabel: 'कालावधी:',
      elaHotspotLabel: 'ELA तफावत:',
      texVarLabel: 'पोत फरक:',
      rgbCorrLabel: 'RGB नॉईज:',
      fftSlopeLabel: '2D-FFT उतार:',
      visionNetLabel: 'व्हिजन डीपफेक नेट:',
      audioNetLabel: 'AudioSpoofNet:',
    },
    learn: {
      hubBadge: 'माध्यम साक्षरता व संशोधन केंद्र',
      pageTitle: 'शिका, संशोधन अहवाल आणि फॉरेन्सिक व्हिडिओ',
      pageSubtitle: 'TruthLens AI मध्येच थेट फॉरेन्सिक व्हिडिओ पहा आणि सविस्तर संशोधन अहवाल वाचा.',
      filterAll: 'सर्व',
      filterWriteup: 'मार्गदर्शक',
      filterReports: 'अहवाल व संशोधन',
      filterVideo: 'AI व्हिडिओ',
      watch: 'व्हिडिओ पहा',
      readGuide: 'मार्गदर्शक वाचा',
      readReport: 'अहवाल वाचा',
      tabOverview: 'व्हिडिओ व सारांश',
      tabResearch: 'संशोधन व डेटा',
      tabChecklist: 'तपासणी सूची',
      keyTakeaways: 'महत्त्वाच्या टिप्स व निष्कर्ष',
      methodology: 'संशोधन पद्धत',
      sampleSize: 'डेटासेट व चाचणी व्याप्ती',
      keyFinding: 'मुख्य संशोधन निष्कर्ष',
      benchmarkHeading: 'नोंदवलेले अचूकता गुण',
      tryLiveBtn: 'लाइव्ह वर्कस्पेसमध्ये तपासा',
      videoCaptionsLabel: 'थेट स्पष्टीकरणात्मक व्हिडिओ · मराठी सबटायटल्स सुरू',
    },
    history: {
      title: 'तपासणी इतिहास',
      syncedPrefix: 'Cloud Firestore वर सिंक केलेले:',
      isolatedPrefix: 'वापरकर्ता-सुरक्षित इतिहास',
      guestName: 'अतिथी',
      newCheck: 'नवीन तपासणी',
      clearHistory: 'इतिहास साफ करा',
      searchPlaceholder: 'मजकूर, भाषा किंवा फॅक्ट-चेकरद्वारे शोधा…',
      all: 'सर्व',
      high: 'उच्च',
      medium: 'मध्यम',
      low: 'कमी',
      allModalities: 'सर्व प्रकार',
      emptyTitle: 'अजून कोणतीही तपासणी नाही',
      emptyFilterTitle: 'जुळणारा अहवाल सापडला नाही',
      emptyDesc: 'मजकूर, लिंक, फोटो, ऑडिओ किंवा व्हिडिओ अपलोड करून पहिली तपासणी सुरू करा.',
      emptyFilterDesc: 'कृपया शोध शब्द किंवा जोखीम फिल्टर बदला.',
      reliableBadge: 'विश्वासार्ह',
      unverifiedBadge: 'अपुष्ट',
      notReliableBadge: 'अविश्वासार्ह',
      trustLabel: 'विश्वास',
      riskLabel: 'जोखीम',
      openReport: 'अहवाल पहा →',
    },
    settings: {
      title: 'सेटिंग्ज',
      general: 'सामान्य',
      account: 'खाते',
      dataHistory: 'डेटा व इतिहास',
      themeTitle: 'थीम',
      themeDesc: 'उजळ लाइट किंवा गडद डार्क मोड निवडा',
      light: 'लाइट',
      dark: 'डार्क',
      langTitle: 'इंटरफेस व XAI भाषा',
      langDesc: 'संपूर्ण अ‍ॅप, संशोधन अहवाल आणि स्पष्टीकरणात्मक AI आउटपुट बदला',
      particlesTitle: 'फ्लोटिंग पार्टिकल्स (Particles)',
      particlesDesc: 'वर्कस्पेस आणि होम पेजवर तरंगणारे प्रकाश कण व रेषा',
      interstellarTitle: 'इंटरस्टेलर स्पेस (Space Interstellar)',
      interstellarDesc: 'लाइट व डार्क दोन्ही मोडमध्ये 3D अंतराळ तारे आणि नेबुला',
      densityTitle: 'स्पेस व पार्टिकल घनता',
      densityDesc: 'सक्रिय तारे व कणांची तीव्रता निवडा',
      high: 'उच्च',
      balanced: 'संतुलित',
      minimal: 'किमान',
      motionTitle: 'कमी अ‍ॅनिमेशन (Reduced Motion)',
      motionDesc: 'वर्कस्पेस व लँडिंग पेजवरील अ‍ॅनिमेशन कमी करते',
      displayNameTitle: 'प्रदर्शित नाव',
      save: 'जतन करा',
      saved: 'जतन झाले',
      guestNote: 'तुमचा तपासणी इतिहास कायमचा सिंक ठेवण्यासाठी ईमेल किंवा Google ने साइन इन करा.',
      signOut: 'लॉग आउट',
      signInFull: 'पूर्ण खात्यात साइन इन करा',
      storedChecksTitle: 'साठवलेले अहवाल',
      storedChecksDesc: 'तुमच्या वैयक्तिक इतिहासात जतन केले आहेत',
      clearAll: 'इतिहास पुसा',
      cleared: 'पुसले गेले',
    },
    auth: {
      welcome: 'पुन्हा स्वागत आहे',
      createTitle: 'तुमचे खाते तयार करा',
      loginSub: 'तुमच्या TruthLens AI वर्कस्पेस व सिंक इतिहासात जाण्यासाठी साइन इन करा.',
      signupSub: 'क्लाउड इतिहासासह बातम्या, डीपफेक फोटो, व्हिडिओ व AI ऑडिओ तपासा.',
      loginTab: 'लॉग इन',
      signupTab: 'साइन अप',
      signedInTitle: 'TruthLens AI मध्ये साइन इन पूर्ण झाले',
      openingWorkspace: 'तुमचे तपासणी केंद्र उघडत आहे…',
      continueGoogle: 'Google ने पुढे जा',
      orLabel: 'किंवा',
      fullNameLabel: 'पूर्ण नाव',
      fullNamePlaceholder: 'सिद्धेश नाईक',
      emailLabel: 'ईमेल पत्ता',
      passwordLabel: 'पासवर्ड',
      forgotPwd: 'पासवर्ड विसरलात?',
      continueBtn: 'पुढे जा',
      createAccountBtn: 'खाते तयार करा',
      continueGuest: 'अतिथी म्हणून पुढे जा',
      freeChecksSuffix: '5 मोफत तपासण्या',
      backToHome: 'TruthLens AI कडे परत जा',
    },
    landing: {
      openWorkspaceBtn: 'वर्कस्पेस उघडा',
      signInCreateBtn: 'साइन इन / नवीन खाते',
      quickVerifyNews: 'बातमी तपासा',
      quickDeepfake: 'डीपफेक फोटो व व्हिडिओ',
      quickFakeAudio: 'फेक ऑडिओ ओळख',
      suitesPill: 'तीन स्वतंत्र पडताळणी इंजिन',
      suitesTitle: 'अचूक साधने. शून्य संभ्रम.',
      suitesSub:
        'बातम्या पडताळणी, डीपफेक ओळख आणि व्हॉइस क्लोन तपासणीसाठी स्वतंत्र साधने—प्रत्येक निकालामागील सोप्या पुराव्यांसह.',
      howEyebrow: 'पारदर्शक प्रक्रिया',
      howTitle: 'संशयास्पद संदेशापासून ठोस पुराव्यापर्यंत 3 सोपे टप्पे',
      howSub: 'प्रत्येक सिग्नल स्पष्टपणे समजावून सांगितला जातो जेणेकरून निकाल का आला हे लगेच समजते.',
      demoEyebrow: 'लाइव्ह ML सँडबॉक्स',
      demoTitle: 'आत्ताच फॉरवर्ड मेसेज तपासून पहा',
      demoSub: 'मराठी, हिंदी, हिंग्लिश किंवा इंग्रजी नमुना निवडा—किंवा तुमचा मेसेज पेस्ट करा.',
      demoCheckBtn: 'विश्वासार्हता तपासा',
      demoChecking: 'तपासत आहे…',
      ethicsEyebrow: 'नैतिकता व पारदर्शकता',
      ethicsTitle: 'मानवी विवेकाला मदत करणारा विश्वासार्ह दिशादर्शक',
      ethicsSub:
        'व्यंग्य, मते किंवा वेगाने बदलणाऱ्या बातम्यांमध्ये संदर्भ महत्त्वाचा असतो. TruthLens AI पुराव्यांसह निर्णय घेण्यास मदत करते.',
      launchBtn: 'TruthLens AI सुरू करा',
      footerDesc: 'TruthLens AI · भारतीय भाषांसाठी मल्टीमॉडल बातम्या व डीपफेक पडताळणी.',
      footerMobile: 'मोबाईल अनुकूल',
      signUpBtn: 'साइन अप',
    },
  },
};

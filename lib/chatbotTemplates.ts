import { CHATBOT_PROJECTS, ProjectKey } from "./chatbotProjects";

export interface TemplateLink {
  label: string;
  href: string;
}

export interface TemplateResponse {
  matchedTemplateId: string;
  reply: string;
  suggestedLinks: TemplateLink[];
  richCard?: "donate" | "loginTroubleshooter" | "auditReports" | "projectDetail" | "boardMembers";
  projectKey?: ProjectKey;
}

interface ChatTemplateRule {
  id: string;
  priority: number;
  patterns: RegExp[];
  keywords: string[];
  reply: string;
  suggestedLinks: TemplateLink[];
  richCard?: "donate" | "loginTroubleshooter" | "auditReports" | "projectDetail" | "boardMembers";
  projectKey?: ProjectKey;
}

const TEMPLATE_RULES: ChatTemplateRule[] = [
  {
    id: "bot_identity",
    priority: 26,
    patterns: [
      /\bwho\s+(?:are|r)\s+(?:you|u)\b/i,
      /\b(?:what\s+is\s+your\s+name|what(?:'s|s)\s+your\s+name|tell\s+me\s+about\s+yourself|introduce\s+yourself)\b/i,
    ],
    keywords: ["who are you", "your name", "about yourself"],
    reply:
      "Hello! 👋 I am **BSPNWS Assistance**, the official AI-powered virtual assistant of **Burdwan Sadar Pyara Nutrition Welfare Society (BSPNWS)**.\n\nI am here to help you with information about our organization, social welfare initiatives, ongoing programmes, events, activities, and services.\n\nYou can ask me questions, explore our projects, learn about our community welfare activities, or get guidance whenever you need assistance.\n\n**How can I help you today? 😊**",
    suggestedLinks: [
      { label: "Explore 8 Projects", href: "/projects" },
      { label: "About BSPNWS", href: "/about" },
      { label: "Upcoming Programmes", href: "/programme/upcoming" },
      { label: "Contact Us", href: "/contact" },
    ],
  },
  {
    id: "how_are_you",
    priority: 26,
    patterns: [
      /\bhow\s+(?:are|r)\s+(?:you|u)(?:\s+doing)?\b/i,
      /\bhow\s+(?:is|s)\s+it\s+going\b/i,
    ],
    keywords: ["how are you", "how r u", "how are you doing"],
    reply:
      "I'm doing great, thank you for asking! 😊 I'm here and ready to assist you with any questions about BSPNWS and our social welfare initiatives.\n\nHow can I help you today?",
    suggestedLinks: [
      { label: "Our Projects", href: "/projects" },
      { label: "Nutrition Mission", href: "/our-nutrition-mission" },
      { label: "Become a Volunteer", href: "/volunteers/become" },
      { label: "Contact Us", href: "/contact" },
    ],
  },
  {
    id: "greeting",
    priority: 5,
    patterns: [
      /^(?:hi|hello|hey|hii+|hola|namaste|good\s*(?:morning|afternoon|evening))\b[!.\s]*$/i,
    ],
    keywords: ["hello", "hi", "hey", "namaste"],
    reply:
      "Hello! Welcome to BSPNWS (Burdwan Sadar Pyara Nutrition Welfare Society). I can help you with public information about our projects, Nutrition Mission, volunteering, scholarships, internships, donations, and contact details. How can I help you today?",
    suggestedLinks: [
      { label: "Our Projects", href: "/projects" },
      { label: "Nutrition Mission", href: "/our-nutrition-mission" },
      { label: "Become a Volunteer", href: "/volunteers/become" },
      { label: "Donate", href: "/donate" },
    ],
  },
  {
    id: "thanks",
    priority: 5,
    patterns: [/\b(?:thank\s*you|thanks|thx|grateful|awesome|great\s*help)\b/i],
    keywords: ["thanks", "thank you"],
    reply:
      "You're very welcome! Thank you for supporting BSPNWS and our mission toward a healthier community. Feel free to ask if you need links to any other section.",
    suggestedLinks: [
      { label: "Explore Projects", href: "/projects" },
      { label: "Contact Us", href: "/contact" },
    ],
  },
  {
    id: "volunteer_attendance",
    priority: 25,
    patterns: [
      /\b(?:attendance|mark\s*present|present\s*absent|attendance\s*log)\b/i,
    ],
    keywords: ["attendance", "present", "absent"],
    reply:
      "Volunteers can mark their active session attendance and view past attendance logs inside the Volunteer Portal Attendance page after signing in.",
    suggestedLinks: [
      { label: "Volunteer Attendance", href: "/volunteers/attendance" },
      { label: "Volunteer Login", href: "/login/volunteer" },
    ],
  },
  {
    id: "volunteer_membership",
    priority: 26,
    patterns: [
      /\b(?:membership\s*(?:form|plan|renewal|submit|update)?|submit\s*(?:my\s*)?membership|renewal|member\s*type|normal\s*member|executive\s*member)\b/i,
    ],
    keywords: ["membership", "membership form", "membership plan", "renewal", "member"],
    reply:
      "You can submit your BSPNWS membership form by following these steps:\n\n1. Go to the Volunteer Login Portal: Click \"Volunteer Login\" below and sign in using your Phone Number, Membership Unique Code, and Password.\n2. Open the Membership Plan Page: Inside the Volunteer Portal, open the \"Membership\" (Membership Plan) page.\n3. Submit Your Membership Form: Fill in all required details (your info, Member Type, renewal month/year, payment details, and receipt) and click Submit.",
    suggestedLinks: [
      { label: "Volunteer Login (/login/volunteer)", href: "/login/volunteer" },
    ],
  },
  {
    id: "volunteer_join",
    priority: 22,
    patterns: [
      /\b(?:volunteer|volunteering|join\s*(?:ngo|society|bspnws|team)|become\s*a\s*(?:volunteer|member)|create\s*(?:an?\s*)?volunteer\s*account)\b/i,
    ],
    keywords: ["volunteer", "volunteering", "join", "become a volunteer"],
    reply:
      "You can become a BSPNWS volunteer by following these simple steps:\n\n1. Fill Out the Application Form: Click the \"Become a Volunteer\" link below and submit your details.\n2. Receive Emails Within 24 Hours: Once reviewed, you will receive two emails in your Gmail/inbox within 24 hours:\n   • 1) Confirmation Email\n   • 2) Your Membership Unique Code\n3. Create Your Volunteer Account: Use your Membership Unique Code on the \"Create an Account\" page (linked below) to set up your volunteer account and access the Volunteer Portal.",
    suggestedLinks: [
      { label: "Become a Volunteer (/volunteers/become)", href: "/volunteers/become" },
      { label: "Create an Account (/signup/volunteer)", href: "/signup/volunteer" },
      { label: "Our Volunteers", href: "/volunteers/our" },
      { label: "Volunteer Login", href: "/login/volunteer" },
    ],
  },
  {
    id: "scholarship",
    priority: 22,
    patterns: [
      /\b(?:scholarship|scholarships|stipend|study\s*support|application\s*(?:id|number|status)|check\s*status)\b/i,
    ],
    keywords: ["scholarship", "scholarships", "student", "application number", "application id"],
    reply:
      "You can apply for the BSPNWS Educational Scholarship by following these steps:\n\n1. Open the Scholarship Portal: Click the \"Scholarship Apply\" link below to visit the official application page.\n2. Complete & Submit the Form: When applications are open, fill in your student details, upload the required documents (income certificate & marksheet), and submit the form.\n3. Save Your 10-Digit Application Number: Immediately after submission, you will receive a unique 10-digit Application ID—keep it safe (you can also download your application PDF).\n4. Check Approval Status (After 1–3 Weeks): After 1–3 weeks of committee verification, return to the Scholarship Apply page and enter your 10-digit Application ID to check whether your application is Approved, Rejected, or Pending.",
    suggestedLinks: [
      { label: "Scholarship Apply (/scholarship-apply)", href: "/scholarship-apply" },
      { label: "Student Opportunities", href: "/student-opportunities" },
    ],
  },
  {
    id: "internship",
    priority: 20,
    patterns: [/\b(?:internship|internships|intern\b|training\s*program)\b/i],
    keywords: ["internship", "intern"],
    reply:
      "Students looking for hands-on community welfare and nutrition experience can check current openings and apply online through our Internship Apply page.",
    suggestedLinks: [
      { label: "Internship Apply", href: "/internship-apply" },
      { label: "Student Opportunities", href: "/student-opportunities" },
    ],
  },
  {
    id: "funding_sources",
    priority: 26,
    patterns: [
      /\b(?:how\s+(?:do\s+|does\s+|did\s+|can\s+)?(?:they|you|bspnws|the\s+(?:ngo|organization|organisation|society))\s+(?:get|receive|raise|collect|obtain)\s+funds?|where\s+(?:do|does)\s+(?:they|you|bspnws|the\s+(?:ngo|organization|organisation|society))\s+get\s+(?:funds?|funding|money)|who\s+funds?\s+(?:bspnws|them|you|the\s+ngo)|how\s+(?:is|are)\s+(?:bspnws|they)\s+funded|(?:get|receive|source\s+of|sources\s+of)\s+funds?|funding\s*sources?)\b/i,
    ],
    keywords: ["get funds", "funding source", "funding sources", "source of funds"],
    reply:
      "Thank you for your question. I currently don't have specific information about the funding sources of BSPNWS. For accurate details, please contact our organization directly through the official contact page. Our team will be happy to assist you.",
    suggestedLinks: [
      { label: "Contact Us (/contact)", href: "/contact" },
    ],
  },
  {
    id: "donate",
    priority: 22,
    patterns: [
      /\b(?:donate|donation|contribute|charity|fund|80g|tax\s*exemption|support\s*financially|bank\s*details|qr\s*code|upi\s*id)\b/i,
    ],
    keywords: ["donate", "donation", "charity", "80g", "contribute", "qr", "bank"],
    reply:
      "Thank you for supporting BSPNWS (80G & 12A certified). You can donate directly using Option 1 (Scan QR / UPI) or Option 2 (Direct Bank Transfer) below, or visit our official Donate page:",
    richCard: "donate",
    suggestedLinks: [
      { label: "Donate Page (/donate)", href: "/donate" },
      { label: "Our Projects", href: "/projects" },
    ],
  },
  {
    id: "sam_mam_recovery",
    priority: 29,
    patterns: [
      /\b(?:how\s*many\s+(?:children|kids|child)|count|number\s+of\s+(?:children|kids))\b.*\b(?:sam|mam|malnutrition|nutri(?:tional|tion)|convert(?:ed)?|recover(?:ed|y)?|transition(?:ed)?|healthy)\b/i,
      /\b(?:sam\s*[-–/&,]*\s*(?:and\s+)?mam)\b.*\b(?:convert(?:ed|s)?|transition(?:ed|s)?|recover(?:ed|y)?|healthy|nutri(?:tional|tion)|child(?:ren)?|normal)\b/i,
      /\b(?:convert(?:ed)?|transition(?:ed)?|recover(?:ed)?)\s+(?:from\s+)?(?:sam|mam)\b/i,
    ],
    keywords: ["convert", "converted", "transitioned", "recovered", "how many children"],
    reply:
      "Through our nutrition initiatives, **15+ children have successfully transitioned from SAM (Severe Acute Malnutrition) and MAM (Moderate Acute Malnutrition) to a healthier nutritional status.**\n\nWe remain committed to improving children's health and nutrition through regular nutritional support and community care.\n\nTo learn more, visit our **Nutrition Mission** page link",
    suggestedLinks: [
      { label: "Nutrition Mission (/our-nutrition-mission)", href: "/our-nutrition-mission" },
      { label: "Donate to Mission", href: "/donate" },
    ],
  },
  {
    id: "nutrition_mission",
    priority: 25,
    patterns: [
      /\b(?:nutrition\s*mission|sam\b|mam\b|malnutrition|pregnant\s*mother|tb\s*patient|dietitian|consultation)\b/i,
    ],
    keywords: ["nutrition", "nutrition mission", "sam", "mam", "pregnant", "tb", "dietitian"],
    reply:
      "Our Nutrition Mission focuses on community nutrition care, supporting children with SAM/MAM, pregnant mothers, and TB patients, alongside dietitian guidance and nutrition awareness.",
    suggestedLinks: [
      { label: "Nutrition Mission", href: "/our-nutrition-mission" },
      { label: "Donate to Mission", href: "/donate" },
    ],
  },
  {
    id: "project_baristha_vandana",
    priority: 28,
    patterns: [/\b(?:baristha(?:\s*vandana)?|vandana)\b/i],
    keywords: ["baristha", "vandana", "baristha vandana"],
    reply: CHATBOT_PROJECTS["baristha-vandana"].description,
    richCard: "projectDetail",
    projectKey: "baristha-vandana",
    suggestedLinks: [
      { label: "All 8 Projects (/projects)", href: "/projects" },
      { label: "Donate", href: "/donate" },
    ],
  },
  {
    id: "project_annaprashana",
    priority: 28,
    patterns: [/\bannaprashan(?:a)?\b/i],
    keywords: ["annaprashan", "annaprashana"],
    reply: CHATBOT_PROJECTS.annaprashana.description,
    richCard: "projectDetail",
    projectKey: "annaprashana",
    suggestedLinks: [
      { label: "All 8 Projects (/projects)", href: "/projects" },
      { label: "Nutrition Mission", href: "/our-nutrition-mission" },
    ],
  },
  {
    id: "project_swasthya_vikas",
    priority: 28,
    patterns: [/\b(?:swasthya(?:\s*vikas[h]?)?|sastha\s*bikash|swasta\s*bikash)\b/i],
    keywords: ["swasthya", "swasthya vikas", "swasthya vikash"],
    reply: CHATBOT_PROJECTS["swasthya-vikas"].description,
    richCard: "projectDetail",
    projectKey: "swasthya-vikas",
    suggestedLinks: [
      { label: "All 8 Projects (/projects)", href: "/projects" },
      { label: "Nutrition Mission", href: "/our-nutrition-mission" },
    ],
  },
  {
    id: "project_samparker_bandhan",
    priority: 28,
    patterns: [/\b(?:samparker|somparker)(?:\s*(?:bandhan|bondhon))?\b/i, /\b(?:bandhan|bondhon)\b/i],
    keywords: ["samparker", "somparker", "bandhan", "samparker bandhan", "somparker bandhan"],
    reply: CHATBOT_PROJECTS["samparker-bandhan"].description,
    richCard: "projectDetail",
    projectKey: "samparker-bandhan",
    suggestedLinks: [
      { label: "All 8 Projects (/projects)", href: "/projects" },
      { label: "Donate", href: "/donate" },
    ],
  },
  {
    id: "project_aanandam",
    priority: 28,
    patterns: [/\ba?anandam\b/i],
    keywords: ["aanandam", "anandam"],
    reply: CHATBOT_PROJECTS.aanandam.description,
    richCard: "projectDetail",
    projectKey: "aanandam",
    suggestedLinks: [
      { label: "All 8 Projects (/projects)", href: "/projects" },
      { label: "Donate", href: "/donate" },
    ],
  },
  {
    id: "project_shyamalima",
    priority: 28,
    patterns: [/\b(?:shyamalima|syamolima|shyamolima)\b/i],
    keywords: ["shyamalima", "syamolima"],
    reply: CHATBOT_PROJECTS.shyamalima.description,
    richCard: "projectDetail",
    projectKey: "shyamalima",
    suggestedLinks: [
      { label: "All 8 Projects (/projects)", href: "/projects" },
      { label: "Become a Volunteer", href: "/volunteers/become" },
    ],
  },
  {
    id: "project_utsaho",
    priority: 28,
    patterns: [/\butsah?o\b/i],
    keywords: ["utsaho", "utsao"],
    reply: CHATBOT_PROJECTS.utsaho.description,
    richCard: "projectDetail",
    projectKey: "utsaho",
    suggestedLinks: [
      { label: "All 8 Projects (/projects)", href: "/projects" },
      { label: "Scholarship Apply", href: "/scholarship-apply" },
    ],
  },
  {
    id: "project_kutumba",
    priority: 28,
    patterns: [/\bkutumba\b/i],
    keywords: ["kutumba"],
    reply: CHATBOT_PROJECTS.kutumba.description,
    richCard: "projectDetail",
    projectKey: "kutumba",
    suggestedLinks: [
      { label: "All 8 Projects (/projects)", href: "/projects" },
      { label: "Donate", href: "/donate" },
    ],
  },
  {
    id: "projects",
    priority: 18,
    patterns: [/\b(?:projects?|initiatives?)\b/i],
    keywords: ["project", "projects"],
    reply:
      "BSPNWS runs 8 flagship community projects:\n• BARISTHA VANDANA\n• ANNAPRASHANA\n• SWASTHYA VIKAS\n• SAMPARKER BANDHAN\n• AANANDAM\n• SHYAMALIMA\n• UTSAHO\n• KUTUMBA\n\nAsk me about any project by name to see its logo, full details, programmes, and initiatives, or visit our Projects page.",
    suggestedLinks: [
      { label: "Explore 8 Projects", href: "/projects" },
      { label: "Recent Programmes", href: "/programme/recent" },
    ],
  },
  {
    id: "ngo_certificates",
    priority: 26,
    patterns: [
      /\b(?:would|does|do|is|has)\s+(?:the\s+)?(?:bspnws|ngo|society|organization|organisation)\s+(?:have|hold|got)\s+(?:any\s+)?certificates?\b/i,
      /\b(?:bspnws|ngo|society|organization|organisation)\s+certificates?\b/i,
      /\b(?:have\s+any\s+certificates?|certifications?|80g\s*(?:and|&)?\s*12a\s*certificates?|niti\s*aayog\s*certificates?|legal\s*certificates?|tax\s*exemption\s*certificates?)\b/i,
      /^certificates?\??$/i,
    ],
    keywords: ["certificate", "certificates", "certification", "certifications"],
    reply:
      "Yes! BSPNWS is registered under **80G and 12A** and is also registered with **NITI Aayog**. These registrations reflect the organization's formal recognition and compliance.\n\nPlease contact us directly if you need further details or copies of the certificates.",
    suggestedLinks: [
      { label: "Contact Us (/contact)", href: "/contact" },
      { label: "About BSPNWS", href: "/about" },
    ],
  },
  {
    id: "society_established",
    priority: 26,
    patterns: [
      /\b(?:when\s+(?:was|is|did)\s+(?:the\s+|this\s+)?(?:society|socity|soceity|ngo|organization|organisation|bspnws)\s+(?:established|establish|estd|founded|started|formed|created)|(?:society|socity|soceity|bspnws|ngo)\s+(?:was\s+|is\s+)?(?:established|establish|founded|foundation\s*date|inception|estd)|establishment\s*date|foundation\s*date)\b/i,
      /\bwhen\s+(?:the\s+|this\s+)?(?:society|socity|soceity|ngo|bspnws)\s+(?:is|was)\s+(?:established|establish|founded|started)\b/i,
      /\b(?:established|founded)\b.*\b(?:society|socity|soceity|bspnws|ngo|when)\b/i,
    ],
    keywords: ["established", "establish", "founded", "foundation date", "establishment"],
    reply:
      "Burdwan Sadar Pyara Nutrition Welfare Society (BSPNWS) has been working for social welfare since 2011. However, the society was officially registered with the government on **11th July 2022**",
    suggestedLinks: [
      { label: "About BSPNWS", href: "/about" },
      { label: "Our 8 Projects", href: "/projects" },
    ],
  },
  {
    id: "society_aim",
    priority: 25,
    patterns: [
      /\b(?:what\s+(?:is|are)\s+(?:the\s+)?(?:main\s+)?(?:aim|aims|goal|goals|objective|objectives|purpose|motto)\s+of\s+(?:this\s+|the\s+)?(?:society|ngo|organization|organisation|bspnws)|(?:society|bspnws|ngo)(?:'s)?\s+(?:aim|aims|goal|goals|objective|objectives|purpose))\b/i,
      /\b(?:aim|aims|objective|objectives|purpose)\s+of\s+(?:this|the|bspnws)\b/i,
      /\bwhat\s+(?:is|are)\s+(?:your|bspnws(?:'s)?)\s+(?:aim|goal|objective|purpose|mission)\b/i,
    ],
    keywords: ["aim", "aims", "objective", "objectives", "purpose"],
    reply:
      "The main aim of **Burdwan Sadar Pyara Nutrition Welfare Society (BSPNWS)** is to improve the lives of underprivileged and vulnerable communities through social welfare, nutrition support, healthcare, education, environmental protection, and community development.\n\nOur society works to provide essential support to people in need, promote awareness, empower women and children, care for senior citizens, and build a healthier, greener, and more inclusive society.\n\n**Our mission is to serve humanity with care, compassion, and commitment.**",
    suggestedLinks: [
      { label: "About BSPNWS", href: "/about" },
      { label: "Our 8 Projects", href: "/projects" },
      { label: "Nutrition Mission", href: "/our-nutrition-mission" },
    ],
  },
  {
    id: "about_registration",
    priority: 16,
    patterns: [
      /\b(?:about\s+(?:us|bspnws|the\s+society|the\s+ngo)|what\s+is\s+bspnws|registration|regn|niti\s*aayog|12a|mission\s*(?:and|&)\s*vision|our\s+mission|vision)\b/i,
    ],
    keywords: ["bspnws", "registration", "niti", "12a", "vision", "ngo"],
    reply:
      "Burdwan Sadar Pyara Nutrition Welfare Society (BSPNWS) is a Government-registered nutrition and welfare NGO in East Burdwan, West Bengal.\n• Society Regn. No: S0028375 (West Bengal Societies Registration Act, 1961)\n• NITI AAYOG ID: WB/2023/0347627\n• Certified under Sections 80G & 12A",
    suggestedLinks: [
      { label: "About Us", href: "/about" },
      { label: "Board of Directors", href: "/about/board-of-directors" },
      { label: "Officers", href: "/officers" },
    ],
  },
  {
    id: "board_of_directors",
    priority: 24,
    patterns: [
      /\b(?:board\s*(?:of\s*)?directors?|board\s*members?|governing\s*(?:body|board))\b/i,
      /\bwho\s+(?:is|are)\s+(?:the\s+)?(?:president|vice[\s-]*president|secretary|assistant\s+secretary|treasurer|chairman|chairperson|directors?|board)\b/i,
      /\b(?:director|directors)\s+(?:name|names|list|designation|designations)\b/i,
    ],
    keywords: ["board of directors", "board member", "board members"],
    reply:
      "You can explore the BSPNWS Board of Directors and their designations on our Board of Directors page.",
    richCard: "boardMembers",
    suggestedLinks: [
      { label: "Board of Directors", href: "/about/board-of-directors" },
      { label: "Our Officers", href: "/officers" },
    ],
  },
  {
    id: "our_officers",
    priority: 24,
    patterns: [
      /\b(?:our\s+)?officers?\b/i,
      /\bofficers?\s+(?:name|names|list|designation|designations|directory)\b/i,
    ],
    keywords: ["our officers", "officer", "officers"],
    reply:
      "You can view Our Officers and their official designations at BSPNWS on our Officers directory page.",
    richCard: "boardMembers",
    suggestedLinks: [
      { label: "Our Officers", href: "/officers" },
      { label: "Board of Directors", href: "/about/board-of-directors" },
    ],
  },
  {
    id: "designation_lookup",
    priority: 22,
    patterns: [
      /\b(?:designation|post|position|role)(?:\s+(?:of|for))?\b/i,
    ],
    keywords: ["designation", "post", "position"],
    reply:
      "You can check the official designations of our Board of Directors and Officers on our dedicated directory pages.",
    richCard: "boardMembers",
    suggestedLinks: [
      { label: "Board of Directors", href: "/about/board-of-directors" },
      { label: "Our Officers", href: "/officers" },
    ],
  },
  {
    id: "leadership",
    priority: 16,
    patterns: [/\b(?:committee|team|leader|leadership)\b/i],
    keywords: ["team", "committee", "leadership"],
    reply:
      "You can learn about the leadership, Board of Directors, and Officers guiding BSPNWS on our dedicated About pages.",
    suggestedLinks: [
      { label: "Board of Directors", href: "/about/board-of-directors" },
      { label: "Our Officers", href: "/officers" },
      { label: "About Us", href: "/about" },
    ],
  },
  {
    id: "programmes",
    priority: 16,
    patterns: [/\b(?:programme|programmes|program|events?|upcoming|recent\s*event)\b/i],
    keywords: ["programme", "programmes", "upcoming", "recent", "event"],
    reply:
      "Stay updated with our community drives and welfare events by checking our Upcoming Programmes and Recently Held Programmes pages.",
    suggestedLinks: [
      { label: "Upcoming Programmes", href: "/programme/upcoming" },
      { label: "Recently Held", href: "/programme/recent" },
    ],
  },
  {
    id: "audit_reports",
    priority: 24,
    patterns: [
      /\b(?:audit\s*reports?|audited\s*(?:report|statement|account|balance\s*sheet)s?|financial\s*audit)\b/i,
    ],
    keywords: ["audit", "audit report", "audit reports"],
    reply:
      "Transparency and financial accountability are at the heart of BSPNWS. Here are our published Audit Reports directly from our official records — click any document below to view it:",
    richCard: "auditReports",
    suggestedLinks: [
      { label: "All Reports (/notice/annual-reports)", href: "/notice/annual-reports" },
      { label: "General Notice", href: "/notice" },
    ],
  },
  {
    id: "notices_reports",
    priority: 16,
    patterns: [/\b(?:notice|notices|announcement|annual\s*report|reports?)\b/i],
    keywords: ["notice", "annual", "report", "announcement"],
    reply:
      "Official society announcements and published Annual Reports are available publicly in the Notice section.",
    suggestedLinks: [
      { label: "General Notice", href: "/notice" },
      { label: "Annual Reports", href: "/notice/annual-reports" },
    ],
  },
  {
    id: "gallery_media",
    priority: 14,
    patterns: [/\b(?:gallery|photos?|images?|videos?|media\s*coverage|news|press|reviews?)\b/i],
    keywords: ["gallery", "photo", "image", "video", "media", "reviews"],
    reply:
      "You can browse photos and videos from our field activities, check press & media coverage, or read community reviews using the links below.",
    suggestedLinks: [
      { label: "Image Gallery", href: "/gallery/image" },
      { label: "Video Gallery", href: "/gallery/video" },
      { label: "Media Coverage", href: "/media-coverage" },
      { label: "Reviews", href: "/reviews" },
    ],
  },
  {
    id: "forgot_password",
    priority: 26,
    patterns: [
      /\b(?:forgot\s*(?:my\s*)?password|forget\s*(?:my\s*)?password|reset\s*(?:my\s*)?password|change\s*(?:my\s*)?password|recover\s*(?:my\s*)?password)\b/i,
    ],
    keywords: ["forgot password", "forget password", "reset password", "change password"],
    reply:
      "To reset your password, go to the Volunteer Login page and open the Forgot Password section there — using your Membership Unique Code (along with your registered email and phone number), you can easily change your password.",
    suggestedLinks: [
      { label: "Forgot Password (/forgot-password/volunteer)", href: "/forgot-password/volunteer" },
      { label: "Volunteer Login (/login/volunteer)", href: "/login/volunteer" },
      { label: "Portal Gateway (/login)", href: "/login" },
    ],
  },
  {
    id: "login_problem",
    priority: 25,
    patterns: [
      /\b(?:login\s*(?:problem|issue|error|fail(?:ed|ing)?|trouble|not\s*working)|can(?:'|no)?t\s*log\s*in|unable\s*to\s*log\s*in|invalid\s*credentials|wrong\s*password|not\s*able\s*to\s*login)\b/i,
    ],
    keywords: ["login problem", "login issue", "login error", "cant login", "unable to login"],
    reply:
      "Please tell me your Phone Number and Membership Unique Code below (and optionally the Password you are trying), and I will check our database to find out your exact login problem:",
    richCard: "loginTroubleshooter",
    suggestedLinks: [
      { label: "Volunteer Login (/login/volunteer)", href: "/login/volunteer" },
      { label: "Create an Account (/signup/volunteer)", href: "/signup/volunteer" },
    ],
  },
  {
    id: "login_portal",
    priority: 15,
    patterns: [/\b(?:login|sign\s*in|portal|dashboard)\b/i],
    keywords: ["login", "portal", "dashboard"],
    reply:
      "You can access the BSPNWS Portal Gateway from the Login page. Volunteers can sign in directly to their dashboard, attendance, and membership tools.",
    suggestedLinks: [
      { label: "Portal Gateway", href: "/login" },
      { label: "Volunteer Login", href: "/login/volunteer" },
    ],
  },
  {
    id: "contact",
    priority: 18,
    patterns: [
      /\b(?:contact|address|location|office|where\s+are\s+you|burdwan|helpline|support|reach\s+you)\b/i,
    ],
    keywords: ["contact", "address", "location", "office", "helpline", "support"],
    reply:
      "Here is our official public contact information:\n• Address: 3 No Shankari Pukur, PO. Sripally, East Burdwan, Pin-713103, W.B., India\n• Phone: (+91) 7866022053\n• Email: bspnws@gmail.com\n\nYou can also send us a message securely using the Contact Us page.",
    suggestedLinks: [
      { label: "Contact Us", href: "/contact" },
      { label: "Privacy Policy", href: "/privacy" },
    ],
  },
  {
    id: "privacy_terms",
    priority: 14,
    patterns: [/\b(?:privacy|policy|terms|data\s*protection|safe)\b/i],
    keywords: ["privacy", "policy", "terms"],
    reply:
      "BSPNWS protects visitor privacy: this assistant only handles public questions using predefined templates, blocks personal or sensitive data locally, and does not save chat history in any database.",
    suggestedLinks: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
    ],
  },
];

const DEFAULT_TEMPLATE: TemplateResponse = {
  matchedTemplateId: "fallback",
  reply:
    "I'm sorry, but I couldn't quite understand your message. Could you please rephrase your question or provide a little more detail? I'll be happy to help you. 😊\n\nI can help you with public information about BSPNWS — including our 8 Projects, Nutrition Mission, Volunteering, Scholarships, Internships, Donations, Programmes, Notices, and Contact Details. Try picking one of the sections below or asking a specific question!",
  suggestedLinks: [
    { label: "About BSPNWS", href: "/about" },
    { label: "Our 8 Projects", href: "/projects" },
    { label: "Nutrition Mission", href: "/our-nutrition-mission" },
    { label: "Become a Volunteer", href: "/volunteers/become" },
    { label: "Donate", href: "/donate" },
    { label: "Contact Us", href: "/contact" },
  ],
};

/**
 * Matches a clean public query against BSPNWS predefined response templates
 * without calling any external LLM.
 */
export function matchChatbotTemplate(message: string): TemplateResponse {
  const normalized = message.trim().toLowerCase();
  if (!normalized) return DEFAULT_TEMPLATE;

  let bestRule: ChatTemplateRule | null = null;
  let bestScore = 0;

  for (const rule of TEMPLATE_RULES) {
    let score = 0;
    for (const pattern of rule.patterns) {
      if (pattern.test(message)) {
        score += 10 + rule.priority;
      }
    }
    for (const kw of rule.keywords) {
      if (normalized.includes(kw)) {
        score += 3;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestRule = rule;
    }
  }

  if (!bestRule || bestScore === 0) {
    return DEFAULT_TEMPLATE;
  }

  return {
    matchedTemplateId: bestRule.id,
    reply: bestRule.reply,
    suggestedLinks: bestRule.suggestedLinks,
    richCard: bestRule.richCard,
    projectKey: bestRule.projectKey,
  };
}

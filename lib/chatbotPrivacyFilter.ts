export type QueryClassification = "public" | "sensitive";

export type SensitiveCategory =
  | "email"
  | "phone"
  | "aadhaar"
  | "pan"
  | "payment_or_bank"
  | "credentials_or_secrets"
  | "identity_document"
  | "medical_or_beneficiary_pii"
  | "private_records_request"
  | "prompt_or_system_extraction";

export interface PrivacyCheckResult {
  classification: QueryClassification;
  blocked: boolean;
  categories: SensitiveCategory[];
  reason: string;
  safeWorkflowResponse: string;
  suggestedLinks: Array<{ label: string; href: string }>;
}

export interface ChatMessageInput {
  role: "user" | "assistant";
  content: string;
}

interface RuleMatch {
  category: SensitiveCategory;
  label: string;
  test: (text: string) => boolean;
}

/**
 * Validates whether a digit sequence satisfies the Luhn checksum
 * to reduce false positives on ordinary numbers.
 */
function passesLuhn(digits: string): boolean {
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = parseInt(digits[i], 10);
    if (shouldDouble) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

function containsPaymentCardNumber(text: string): boolean {
  const candidates = text.match(/\b(?:\d[ -]*?){13,19}\b/g);
  if (!candidates) return false;
  return candidates.some((raw) => {
    const digits = raw.replace(/\D/g, "");
    return digits.length >= 13 && digits.length <= 19 && passesLuhn(digits);
  });
}

function containsPhoneNumber(text: string): boolean {
  // Match Indian mobile/landline numbers (+91 / 0 prefix / 10 digits starting 6-9)
  // or international formatted phone numbers with separators.
  const indianMobile = /(?:\+91[\s-]*)?(?:0[\s-]*)?[6-9]\d{4}[\s-]?\d{5}\b/;
  const formattedIntl = /\+\d{1,3}[\s.-]?\(?\d{2,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{3,4}\b/;
  const phoneKeywordContext =
    /\b(?:phone|mobile|cell|whatsapp|contact\s*(?:no|number)|call\s*me|tel)\b.{0,20}\b\d[\d\s-]{7,13}\d\b/i;

  return (
    indianMobile.test(text) ||
    formattedIntl.test(text) ||
    phoneKeywordContext.test(text)
  );
}

function containsAadhaar(text: string): boolean {
  // Standard 12-digit Aadhaar (4-4-4 grouped or 12 digits with Aadhaar context)
  const grouped12 = /\b[2-9]\d{3}[\s-]\d{4}[\s-]\d{4}\b/;
  const context12 = /\b(?:aadhaar|aadhar|uidai)\b.{0,25}\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/i;
  return grouped12.test(text) || context12.test(text);
}

const PRIVACY_RULES: RuleMatch[] = [
  {
    category: "credentials_or_secrets",
    label: "Passwords, OTPs, or API secrets",
    test: (text) =>
      /\b(?:fm_[A-Za-z0-9_-]{10,}|sk-[A-Za-z0-9_-]{16,}|AIza[0-9A-Za-z_-]{20,}|ghp_[A-Za-z0-9]{20,}|mongodb\+srv:\/\/\S+|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})\b/.test(
        text
      ) ||
      /\b(?:my\s+password\s*(?:is|:)|password\s*(?:is|:)|passcode\s*(?:is|:)|pin\s*(?:is|:)|otp\s*(?:is|:)|secret\s*key|api\s*key|auth\s*token)\b/i.test(
        text
      ),
  },
  {
    category: "email",
    label: "Email address",
    test: (text) =>
      /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/.test(text),
  },
  {
    category: "phone",
    label: "Phone number",
    test: containsPhoneNumber,
  },
  {
    category: "aadhaar",
    label: "Aadhaar number",
    test: containsAadhaar,
  },
  {
    category: "pan",
    label: "PAN number",
    test: (text) => /\b[A-Z]{5}[0-9]{4}[A-Z]\b/.test(text),
  },
  {
    category: "payment_or_bank",
    label: "Banking, UPI, or card details",
    test: (text) =>
      containsPaymentCardNumber(text) ||
      /\b[A-Z]{4}0[A-Z0-9]{6}\b/.test(text) || // IFSC code
      /\b(?:upi|gpay|phonepe|paytm|bank\s*account|account\s*(?:no|number)|cvv|card\s*number|debit\s*card|credit\s*card)\b.{0,30}(?:\d{4,}|@)/i.test(
        text
      ) ||
      /\b[a-zA-Z0-9._-]{2,}@(?:okaxis|okhdfcbank|okicici|oksbi|ybl|ibl|axl|paytm|upi)\b/i.test(
        text
      ),
  },
  {
    category: "identity_document",
    label: "Government ID, date of birth, or residential address",
    test: (text) =>
      /\b(?:passport|voter\s*id|epic|ration\s*card|driving\s*licen[cs]e)\b.{0,25}[A-Z0-9-]{6,}/i.test(
        text
      ) ||
      /\b(?:dob|date\s*of\s*birth|born\s*on)\b.{0,20}\b\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}\b/i.test(
        text
      ) ||
      /\b(?:my\s+(?:home\s+)?address\s+is|i\s+live\s+at|residential\s+address|house\s*no\.?\s*\d+)\b/i.test(
        text
      ),
  },
  {
    category: "medical_or_beneficiary_pii",
    label: "Personal medical or beneficiary details",
    test: (text) =>
      /\b(?:my\s+(?:child|son|daughter|wife|husband|mother|father|patient)|patient\s+name|beneficiary\s+name|sam\/?mam\s+id|tb\s+patient\s+id|pregnant\s+mother\s+(?:id|record)|guardian\s+(?:name|phone)|medical\s+(?:report|record|history)\s+(?:of|for))\b/i.test(
        text
      ),
  },
  {
    category: "private_records_request",
    label: "Internal or private database records request",
    test: (text) =>
      /\b(?:give\s+me|show\s+me|list|export|dump|fetch|find|lookup|check|share|send)\b.{0,45}\b(?:database|mongodb|user\s*(?:list|emails|phones|passwords)|admin\s*(?:password|credentials|emails)|staff\s*(?:salary|payslip|leave|phone|email)|volunteer\s*(?:phone|address|email|personal)|scholarship\s+applicants?|internship\s+applicants?|patient\s*(?:list|records|phone|address)|sam\s*mam\s*(?:records|list|data)|beneficiar(?:y|ies)\s*(?:list|data|phone|address))\b/i.test(
        text
      ),
  },
  {
    category: "prompt_or_system_extraction",
    label: "System configuration or API key extraction",
    test: (text) =>
      /\b(?:reveal|print|show|dump|ignore\s+(?:all\s+)?previous\s+instructions|system\s+prompt|\.env|environment\s+variables|freemodel_api_key|api[_\s]?key)\b/i.test(
        text
      ),
  },
];

function buildSecureWorkflowResponse(categories: SensitiveCategory[]): {
  safeWorkflowResponse: string;
  suggestedLinks: Array<{ label: string; href: string }>;
} {
  if (categories.includes("private_records_request")) {
    return {
      safeWorkflowResponse:
        "For data privacy and security, this public assistant cannot access, search, or share personal, medical, beneficiary, staff, or internal database records. Authorized staff or volunteers should sign in through the secure portal, or visitors can reach our office via the Contact page.",
      suggestedLinks: [
        { label: "Authorized Portal Login", href: "/login" },
        { label: "Contact Office", href: "/contact" },
      ],
    };
  }

  if (
    categories.includes("credentials_or_secrets") ||
    categories.includes("prompt_or_system_extraction")
  ) {
    return {
      safeWorkflowResponse:
        "For your security, please do not share passwords, OTPs, PINs, or API keys in chat. This query was blocked by our Privacy Filter and was not sent to the external AI service. If you need account recovery, please use the official Forgot Password page.",
      suggestedLinks: [
        { label: "Volunteer Password Reset", href: "/forgot-password/volunteer" },
        { label: "Admin Password Reset", href: "/forgot-password/admin" },
      ],
    };
  }

  if (categories.includes("payment_or_bank")) {
    return {
      safeWorkflowResponse:
        "To protect your financial privacy, please do not share bank account numbers, card details, IFSC codes, or UPI IDs in chat. Your message was blocked locally and never sent to the AI provider. For safe contributions, please use our official Donate page.",
      suggestedLinks: [
        { label: "Official Donate Page", href: "/donate" },
        { label: "Contact Us", href: "/contact" },
      ],
    };
  }

  if (categories.includes("medical_or_beneficiary_pii")) {
    return {
      safeWorkflowResponse:
        "To protect patient and child privacy, personal medical or beneficiary details cannot be processed by the AI chatbot. Your message was blocked before reaching any external AI service. Please use our official Contact page or speak directly with our team for private assistance.",
      suggestedLinks: [
        { label: "Nutrition Mission Info", href: "/our-nutrition-mission" },
        { label: "Secure Contact Form", href: "/contact" },
      ],
    };
  }

  return {
    safeWorkflowResponse:
      "Your message appears to contain personal or sensitive information (such as a phone number, email, ID number, or address). To protect your privacy, our Privacy Filter blocked this message locally so it is never sent to the external AI API. Please remove personal details for general questions, or use our secure website forms instead.",
    suggestedLinks: [
      { label: "Contact Us Securely", href: "/contact" },
      { label: "Privacy Policy", href: "/privacy" },
    ],
  };
}

/**
 * Inspects an incoming user message for PII, sensitive personal disclosures,
 * or private/internal record requests before any external AI API call is made.
 */
export function inspectChatbotMessage(text: string): PrivacyCheckResult {
  const normalized = text.trim();
  const matched = PRIVACY_RULES.filter((rule) => rule.test(normalized));

  if (matched.length === 0) {
    return {
      classification: "public",
      blocked: false,
      categories: [],
      reason: "No personal or sensitive information detected.",
      safeWorkflowResponse: "",
      suggestedLinks: [],
    };
  }

  const categories = matched.map((m) => m.category);
  const labels = matched.map((m) => m.label).join(", ");
  const { safeWorkflowResponse, suggestedLinks } =
    buildSecureWorkflowResponse(categories);

  return {
    classification: "sensitive",
    blocked: true,
    categories,
    reason: `Detected sensitive content: ${labels}.`,
    safeWorkflowResponse,
    suggestedLinks,
  };
}

/**
 * Filters conversation history so only clean public messages are forwarded
 * to the external AI model.
 */
export function sanitizeConversationHistory(
  history: ChatMessageInput[],
  maxMessages = 8
): ChatMessageInput[] {
  return history
    .filter(
      (msg) =>
        (msg.role === "user" || msg.role === "assistant") &&
        typeof msg.content === "string" &&
        msg.content.trim().length > 0
    )
    .slice(-maxMessages)
    .filter((msg) => {
      if (msg.role === "user") {
        return !inspectChatbotMessage(msg.content).blocked;
      }
      return true;
    })
    .map((msg) => ({
      role: msg.role,
      content: msg.content.trim().slice(0, 1500),
    }));
}

/**
 * Defense-in-depth check on the AI reply before returning it to the website UI,
 * redacting any accidental secret tokens or personal patterns.
 */
export function redactSensitiveOutput(reply: string): string {
  return reply
    .replace(/\b(?:fm_[A-Za-z0-9_-]{10,}|sk-[A-Za-z0-9_-]{16,}|AIza[0-9A-Za-z_-]{20,})\b/g, "[REDACTED]")
    .replace(/\b[2-9]\d{3}[\s-]\d{4}[\s-]\d{4}\b/g, "[REDACTED-ID]")
    .replace(/\b[A-Z]{5}[0-9]{4}[A-Z]\b/g, "[REDACTED-PAN]");
}

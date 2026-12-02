import crypto from "crypto";
import ScholarshipApplication from "@/models/ScholarshipApplication";

/**
 * Generates a unique 10-digit numeric Application ID for each scholarship applicant
 * (first digit 1-9, remaining 9 digits 0-9) and verifies uniqueness against MongoDB.
 */
export async function generateUniqueScholarshipApplicationId(): Promise<string> {
    for (let attempt = 0; attempt < 25; attempt++) {
        const firstDigit = crypto.randomInt(1, 10).toString();
        const restDigits = crypto.randomInt(0, 1_000_000_000).toString().padStart(9, "0");
        const candidate = `${firstDigit}${restDigits}`;

        const exists = await ScholarshipApplication.exists({ applicationId: candidate });
        if (!exists) {
            return candidate;
        }
    }

    // Extremely unlikely fallback: deterministic 10-digit non-zero-prefixed timestamp + random suffix
    const fallbackTail = Date.now().toString().slice(-8) + crypto.randomInt(10, 99).toString();
    return `9${fallbackTail.slice(-9)}`;
}

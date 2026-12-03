import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";

interface DiagnosticLink {
  label: string;
  href: string;
}

interface RateEntry {
  count: number;
  resetAt: number;
}

const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_REQUESTS = 15;
const rateLimitMap = new Map<string, RateEntry>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || entry.resetAt <= now) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  if (entry.count >= RATE_MAX_REQUESTS) {
    return true;
  }
  entry.count += 1;
  return false;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildFlexiblePhoneRegex(rawPhone: string): RegExp | null {
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.length < 8) return null;
  const core = digits.length >= 10 ? digits.slice(-10) : digits;
  const digitPattern = core.split("").join("[\\s-]*");
  return new RegExp(`^(?:\\+?91|0)?[\\s-]*${digitPattern}[\\s-]*$`);
}

function respondDiagnostic(
  status: string,
  message: string,
  suggestedLinks: DiagnosticLink[],
  extra?: Record<string, unknown>
) {
  return NextResponse.json(
    {
      status,
      message,
      suggestedLinks,
      ...extra,
    },
    { status: 200 }
  );
}

export async function POST(req: Request) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (isRateLimited(ip)) {
      return NextResponse.json(
        {
          error:
            "Too many diagnostic checks. Please wait a few minutes and try again.",
        },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => null);
    const rawPhone = typeof body?.phone === "string" ? body.phone : "";
    const rawCode =
      typeof body?.membershipCode === "string" ? body.membershipCode : "";
    const rawPassword =
      typeof body?.password === "string" ? body.password : "";

    const trimmedPhone = rawPhone.trim();
    const trimmedCode = rawCode.trim();

    if (!trimmedPhone || !trimmedCode) {
      return NextResponse.json(
        {
          error:
            "Please provide both your Phone Number and Membership Unique Code.",
        },
        { status: 400 }
      );
    }

    const phoneRegex = buildFlexiblePhoneRegex(trimmedPhone);
    if (!phoneRegex) {
      return NextResponse.json(
        {
          error: "Please enter a valid 10-digit Phone Number.",
        },
        { status: 400 }
      );
    }

    await connectDB();

    const codeRegex = new RegExp(`^\\s*${escapeRegex(trimmedCode)}\\s*$`, "i");

    // 1) Look for exact or flexible match on phone + membership code
    const exactUser = await User.findOne({
      phone: rawPhone,
      membershipCode: rawCode,
    });

    let user = exactUser;

    if (!user) {
      // Search by flexible phone OR flexible membershipCode
      const candidates = await User.find({
        $or: [{ phone: phoneRegex }, { membershipCode: codeRegex }],
      }).limit(5);

      // Prefer a candidate matching both flexible phone and flexible code
      user =
        candidates.find(
          (u) =>
            phoneRegex.test(String(u.phone || "")) &&
            codeRegex.test(String(u.membershipCode || ""))
        ) ||
        candidates.find((u) => codeRegex.test(String(u.membershipCode || ""))) ||
        candidates.find((u) => phoneRegex.test(String(u.phone || ""))) ||
        null;
    }

    // Case 1: Account not found in database
    if (!user) {
      return respondDiagnostic(
        "not_found",
        "We could not find an account with this Phone Number and Membership Unique Code in our database. Please create your volunteer account first using the Create an Account page, and then log in.",
        [
          { label: "Create an Account (/signup/volunteer)", href: "/signup/volunteer" },
          { label: "Become a Volunteer", href: "/volunteers/become" },
          { label: "Volunteer Login", href: "/login/volunteer" },
        ]
      );
    }

    const dbPhone = String(user.phone || "");
    const dbCode = String(user.membershipCode || "");

    const phoneMatchesExact = dbPhone === rawPhone;
    const phoneMatchesFlexible = phoneRegex.test(dbPhone);
    const codeMatchesExact = dbCode === rawCode;
    const codeMatchesFlexible = codeRegex.test(dbCode);

    // Case 2: Membership Code mismatch / typo
    if (!codeMatchesExact) {
      if (codeMatchesFlexible) {
        return respondDiagnostic(
          "membership_code_format",
          "We found your account, but your Membership Unique Code has a letter-case or extra-space mismatch compared to our database. Please put your exact Membership Unique Code (check uppercase letters and remove any extra spaces) from your confirmation email.",
          [
            { label: "Volunteer Login (/login/volunteer)", href: "/login/volunteer" },
            { label: "Contact Support", href: "/contact" },
          ]
        );
      }

      return respondDiagnostic(
        "membership_code_mismatch",
        "Your phone number is registered, but the Membership Unique Code you entered does not match our database record. Please put your exact Membership Unique Code from your confirmation email and try again.",
        [
          { label: "Volunteer Login (/login/volunteer)", href: "/login/volunteer" },
          { label: "Contact Support", href: "/contact" },
        ]
      );
    }

    // Case 3: Mobile Number formatting issue (+91 or spaces in DB or input)
    if (!phoneMatchesExact) {
      if (phoneMatchesFlexible) {
        const dbHasPlus91 = /^\s*\+?91/.test(dbPhone);
        const dbHasSpaces = /\s/.test(dbPhone);
        const dbHasDash = /-/.test(dbPhone);

        const formatDetails: string[] = [];
        if (dbHasPlus91) formatDetails.push("+91 prefix");
        if (dbHasSpaces) formatDetails.push("spaces");
        if (dbHasDash) formatDetails.push("dashes");

        if (formatDetails.length > 0) {
          const joined = formatDetails.join(" and ");
          return respondDiagnostic(
            "phone_format_in_db",
            `We found your account! Your saved mobile number in our database contains ${joined}, and our login checks for an exact match.\n\nTry these 2 ways:\n1) On the Login page, enter your mobile number with the exact ${joined} format used when creating your account.\n2) After logging in (or via Contact Admin), update your phone number to a clean 10-digit number without +91 or spaces so future logins work directly.`,
            [
              { label: "Volunteer Login (/login/volunteer)", href: "/login/volunteer" },
              { label: "Contact Admin (/contact)", href: "/contact" },
            ]
          );
        }

        return respondDiagnostic(
          "phone_format_in_input",
          "We found your account! Your saved mobile number in our database is stored without +91 or spaces, whereas your input included +91, spaces, or leading 0.\n\nTry these 2 ways:\n1) Enter only your plain 10-digit mobile number (no +91 and no spaces) on the Login page.\n2) If you still face trouble, verify your Password or use Forgot Password.",
          [
            { label: "Volunteer Login (/login/volunteer)", href: "/login/volunteer" },
            { label: "Forgot Password (/forgot-password/volunteer)", href: "/forgot-password/volunteer" },
          ]
        );
      }

      return respondDiagnostic(
        "phone_mismatch",
        "Your Membership Unique Code matched an account, but the Phone Number does not match the registered phone number on that account. Please use the exact phone number you registered with, or contact Admin for help.",
        [
          { label: "Volunteer Login (/login/volunteer)", href: "/login/volunteer" },
          { label: "Contact Admin (/contact)", href: "/contact" },
        ]
      );
    }

    // Case 4: Account deactivated
    if (user.isActive === false) {
      return respondDiagnostic(
        "inactive",
        "Your account was found, but it is currently deactivated. Please contact the admin to activate your account.",
        [{ label: "Contact Admin (/contact)", href: "/contact" }]
      );
    }

    // Case 5: Password check (if password was provided)
    if (rawPassword.length > 0) {
      const isPasswordMatch = await bcrypt.compare(rawPassword, String(user.password || ""));
      if (!isPasswordMatch) {
        return respondDiagnostic(
          "password_mismatch",
          "Your Phone Number and Membership Unique Code match our database, but there is a Password Mismatch. Please apply Forgot Password on the Login page to set a new password using your Membership Unique Code.",
          [
            { label: "Forgot Password (/forgot-password/volunteer)", href: "/forgot-password/volunteer" },
            { label: "Volunteer Login (/login/volunteer)", href: "/login/volunteer" },
          ]
        );
      }

      return respondDiagnostic(
        "ok",
        "All credentials match our database! Your Phone Number, Membership Unique Code, and Password are valid. Please open the Volunteer Login page, solve the math captcha carefully, and log in.",
        [{ label: "Volunteer Login (/login/volunteer)", href: "/login/volunteer" }]
      );
    }

    // Case 6: Phone & Membership Code match (password not checked yet)
    return respondDiagnostic(
      "credentials_found",
      "Your Phone Number and Membership Unique Code match our database! If you still get 'Invalid credentials', it is likely a Password Mismatch (or math captcha error). You can enter your Password above to verify it, or apply Forgot Password using your Membership Unique Code.",
      [
        { label: "Forgot Password (/forgot-password/volunteer)", href: "/forgot-password/volunteer" },
        { label: "Volunteer Login (/login/volunteer)", href: "/login/volunteer" },
      ]
    );
  } catch (error) {
    console.error(
      "Login diagnostic error:",
      error instanceof Error ? error.message : "Unknown error"
    );
    return NextResponse.json(
      { error: "Unable to check login details right now. Please try again." },
      { status: 500 }
    );
  }
}

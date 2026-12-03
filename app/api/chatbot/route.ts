import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import AnnualReport from "@/models/AnnualReport";
import { inspectChatbotMessage } from "@/lib/chatbotPrivacyFilter";
import { matchChatbotTemplate } from "@/lib/chatbotTemplates";

const MAX_MESSAGE_LENGTH = 1500;

export interface ChatbotAuditReportItem {
  id: string;
  title: string;
  type: string;
  file: string;
  date: string;
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const rawMessage = typeof body?.message === "string" ? body.message.trim() : "";

    if (!rawMessage) {
      return NextResponse.json(
        { error: "Please enter a message before sending." },
        { status: 400 }
      );
    }

    if (rawMessage.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json(
        {
          error: `Message is too long. Please keep questions under ${MAX_MESSAGE_LENGTH} characters.`,
        },
        { status: 400 }
      );
    }

    // Step 1: Privacy Filter (checks for personal and sensitive information)
    const privacyCheck = inspectChatbotMessage(rawMessage);

    if (privacyCheck.blocked) {
      // Sensitive Query -> Block and guide via secure workflow
      return NextResponse.json(
        {
          classification: "sensitive",
          blocked: true,
          categories: privacyCheck.categories,
          reason: privacyCheck.reason,
          reply: privacyCheck.safeWorkflowResponse,
          suggestedLinks: privacyCheck.suggestedLinks,
        },
        { status: 200 }
      );
    }

    // Step 2: Public Query -> Match against BSPNWS predefined templates (no external LLM)
    const templateMatch = matchChatbotTemplate(rawMessage);

    let reply = templateMatch.reply;
    let auditReports: ChatbotAuditReportItem[] | undefined;

    if (templateMatch.matchedTemplateId === "audit_reports") {
      try {
        await connectDB();
        const docs = await AnnualReport.find({ type: "Audit Reports" })
          .sort({ createdAt: -1 })
          .limit(10)
          .lean();

        auditReports = docs.map((doc: any) => ({
          id: String(doc._id),
          title: String(doc.title || "BSPNWS Audit Report"),
          type: String(doc.type || "Audit Reports"),
          file: String(doc.file || ""),
          date: String(doc.date || ""),
        }));

        if (auditReports.length === 0) {
          reply =
            "Thank you for your interest in BSPNWS transparency! We haven't uploaded any Audit Reports yet, but you can check our Annual Reports & Notices page for all published documents.";
        }
      } catch (dbErr) {
        console.error(
          "Chatbot audit report fetch error:",
          dbErr instanceof Error ? dbErr.message : "Unknown error"
        );
        auditReports = [];
        reply =
          "I couldn't fetch the live Audit Reports list right now, but you can view all published Audit Reports and Annual Reports directly on our Annual Reports page below:";
      }
    }

    return NextResponse.json(
      {
        classification: "public",
        blocked: false,
        templateId: templateMatch.matchedTemplateId,
        reply,
        suggestedLinks: templateMatch.suggestedLinks,
        richCard: templateMatch.richCard,
        auditReports,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Chatbot API error:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json(
      {
        error: "Unable to process your chat message right now. Please try again.",
      },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import AnnualReport from "@/models/AnnualReport";
import Project from "@/models/Project";
import Programme from "@/models/Programme";
import GalleryImage from "@/models/GalleryImage";
import BoardMember from "@/models/BoardMember";
import Officer from "@/models/Officer";
import { inspectChatbotMessage } from "@/lib/chatbotPrivacyFilter";
import { matchChatbotTemplate } from "@/lib/chatbotTemplates";
import { CHATBOT_PROJECTS } from "@/lib/chatbotProjects";
import {
  ChatbotBoardMemberItem,
  DirectoryGroup,
  formatBoardMembersReply,
  matchBoardMembers,
} from "@/lib/chatbotBoardMembers";

function mapDirectoryDocs(
  docs: any[],
  directory: DirectoryGroup
): ChatbotBoardMemberItem[] {
  return docs.map((doc) => ({
    id: String(doc._id),
    name: String(doc.name || (directory === "Our Officers" ? "Officer" : "Board Member")),
    designation: String(doc.designation || "Member"),
    joiningDate:
      typeof doc.joiningDate === "string" && doc.joiningDate.trim()
        ? doc.joiningDate
        : undefined,
    image:
      typeof doc.image === "string" && doc.image.trim() ? doc.image : undefined,
    directory,
  }));
}

const MAX_MESSAGE_LENGTH = 1500;

export interface ChatbotAuditReportItem {
  id: string;
  title: string;
  type: string;
  file: string;
  date: string;
}

export interface ChatbotProjectProgrammeItem {
  id: string;
  title: string;
  date: string;
  location: string;
  type: string;
  image?: string;
  href: string;
}

export interface ChatbotProjectInitiativeItem {
  id: string;
  title: string;
  date: string;
  type: string;
  coverImage?: string;
  photoCount: number;
  href: string;
}

export interface ChatbotProjectCardPayload {
  key: string;
  name: string;
  logo: string;
  projectHref: string;
  programmes: ChatbotProjectProgrammeItem[];
  initiatives: ChatbotProjectInitiativeItem[];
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

    let templateId = templateMatch.matchedTemplateId;
    let richCard = templateMatch.richCard;
    let reply = templateMatch.reply;
    let suggestedLinks = templateMatch.suggestedLinks;
    let auditReports: ChatbotAuditReportItem[] | undefined;
    let projectCard: ChatbotProjectCardPayload | undefined;
    let boardMembers: ChatbotBoardMemberItem[] | undefined;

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
    } else if (templateMatch.projectKey) {
      const projectDef = CHATBOT_PROJECTS[templateMatch.projectKey];
      let projectHref = "/projects";
      let programmes: ChatbotProjectProgrammeItem[] = [];
      let initiatives: ChatbotProjectInitiativeItem[] = [];

      try {
        await connectDB();
        const [matchedProject, matchedProgrammes, matchedGallery] =
          await Promise.all([
            Project.findOne({ name: projectDef.dbNameRegex })
              .select("_id name")
              .lean(),
            Programme.find({ projectType: projectDef.dbNameRegex })
              .sort({ date: -1, createdAt: -1 })
              .limit(6)
              .select("_id title date location type image")
              .lean(),
            GalleryImage.find({ type: projectDef.dbNameRegex })
              .sort({ date: -1, createdAt: -1 })
              .limit(6)
              .select("_id title date type images")
              .lean(),
          ]);

        if (matchedProject && (matchedProject as any)._id) {
          projectHref = `/projects/${String((matchedProject as any)._id)}`;
        }

        programmes = (matchedProgrammes as any[]).map((prog) => ({
          id: String(prog._id),
          title: String(prog.title || "Programme"),
          date: String(prog.date || ""),
          location: String(prog.location || ""),
          type: String(prog.type || ""),
          image: typeof prog.image === "string" ? prog.image : undefined,
          href: `/programme/${String(prog._id)}`,
        }));

        initiatives = (matchedGallery as any[]).map((item) => ({
          id: String(item._id),
          title: String(item.title || "Initiative"),
          date: String(item.date || ""),
          type: String(item.type || projectDef.displayName),
          coverImage:
            Array.isArray(item.images) && item.images.length > 0
              ? String(item.images[0])
              : undefined,
          photoCount: Array.isArray(item.images) ? item.images.length : 0,
          href: `/gallery/image/${String(item._id)}`,
        }));
      } catch (dbErr) {
        console.error(
          "Chatbot project detail fetch error:",
          dbErr instanceof Error ? dbErr.message : "Unknown error"
        );
      }

      projectCard = {
        key: projectDef.key,
        name: projectDef.displayName,
        logo: projectDef.logo,
        projectHref,
        programmes,
        initiatives,
      };

      suggestedLinks = [
        { label: `Open ${projectDef.displayName} Page`, href: projectHref },
        ...templateMatch.suggestedLinks,
      ];
    } else if (
      templateMatch.matchedTemplateId === "board_of_directors" ||
      templateMatch.matchedTemplateId === "our_officers" ||
      templateMatch.matchedTemplateId === "designation_lookup" ||
      templateMatch.matchedTemplateId === "fallback"
    ) {
      try {
        await connectDB();

        const needBoard = templateMatch.matchedTemplateId !== "our_officers";
        const needOfficers =
          templateMatch.matchedTemplateId !== "board_of_directors";

        const [boardDocs, officerDocs] = await Promise.all([
          needBoard
            ? BoardMember.find({})
                .sort({ createdAt: -1 })
                .select("_id name designation joiningDate image")
                .lean()
            : Promise.resolve([]),
          needOfficers
            ? Officer.find({})
                .sort({ createdAt: -1 })
                .select("_id name designation joiningDate image")
                .lean()
            : Promise.resolve([]),
        ]);

        const boardList = mapDirectoryDocs(boardDocs as any[], "Board of Directors");
        const officerList = mapDirectoryDocs(officerDocs as any[], "Our Officers");
        const combinedMembers = [...boardList, ...officerList];

        if (
          templateMatch.matchedTemplateId === "board_of_directors" ||
          templateMatch.matchedTemplateId === "our_officers" ||
          templateMatch.matchedTemplateId === "designation_lookup"
        ) {
          const directoryLabel =
            templateMatch.matchedTemplateId === "our_officers"
              ? "Our Officers"
              : templateMatch.matchedTemplateId === "board_of_directors"
              ? "Board of Directors"
              : "Directory";

          const matchResult = matchBoardMembers(
            combinedMembers,
            rawMessage,
            true
          );
          const formatted = formatBoardMembersReply(
            combinedMembers,
            matchResult,
            directoryLabel
          );
          reply = formatted.reply;
          boardMembers =
            formatted.cards.length > 0 ? formatted.cards : undefined;
          richCard = formatted.cards.length > 0 ? "boardMembers" : undefined;
        } else {
          // Fallback: check if user asked by a Board Member or Officer name
          const matchResult = matchBoardMembers(
            combinedMembers,
            rawMessage,
            false
          );
          if (
            matchResult.mode === "specific" &&
            matchResult.matched.length > 0
          ) {
            const formatted = formatBoardMembersReply(
              combinedMembers,
              matchResult,
              "Directory"
            );
            const allOfficers = matchResult.matched.every(
              (m) => m.directory === "Our Officers"
            );
            templateId = allOfficers ? "our_officers" : "board_of_directors";
            reply = formatted.reply;
            boardMembers = formatted.cards;
            richCard = "boardMembers";
            suggestedLinks = allOfficers
              ? [
                  { label: "Our Officers", href: "/officers" },
                  { label: "Board of Directors", href: "/about/board-of-directors" },
                ]
              : [
                  { label: "Board of Directors", href: "/about/board-of-directors" },
                  { label: "Our Officers", href: "/officers" },
                ];
          }
        }
      } catch (dbErr) {
        console.error(
          "Chatbot directory fetch error:",
          dbErr instanceof Error ? dbErr.message : "Unknown error"
        );
        if (templateMatch.matchedTemplateId !== "fallback") {
          richCard = undefined;
          reply =
            templateMatch.matchedTemplateId === "our_officers"
              ? "I couldn't fetch the live Officers directory right now. You can view Our Officers and their designations on our Officers page below."
              : "I couldn't fetch the live leadership directory right now. You can view our Board of Directors and Officers pages below.";
        }
      }
    }

    return NextResponse.json(
      {
        classification: "public",
        blocked: false,
        templateId,
        reply,
        suggestedLinks,
        richCard,
        auditReports,
        projectCard,
        boardMembers,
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

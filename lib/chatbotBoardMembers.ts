export type DirectoryGroup = "Board of Directors" | "Our Officers";

export interface ChatbotBoardMemberItem {
  id: string;
  name: string;
  designation: string;
  joiningDate?: string;
  image?: string;
  directory?: DirectoryGroup;
}

export interface BoardMemberMatchResult {
  matched: ChatbotBoardMemberItem[];
  mode: "specific" | "all" | "not_found";
  searchQueryTerms: string[];
}

const HONORIFICS = new Set([
  "dr",
  "mr",
  "mrs",
  "ms",
  "miss",
  "prof",
  "sri",
  "shri",
  "smt",
  "md",
  "sk",
]);

const STOP_WORDS = new Set([
  "a",
  "about",
  "all",
  "an",
  "and",
  "any",
  "are",
  "at",
  "board",
  "bspnws",
  "can",
  "committee",
  "designation",
  "designations",
  "detail",
  "details",
  "director",
  "directors",
  "do",
  "does",
  "fetch",
  "find",
  "for",
  "from",
  "give",
  "governing",
  "his",
  "her",
  "in",
  "info",
  "information",
  "is",
  "know",
  "list",
  "me",
  "member",
  "members",
  "name",
  "names",
  "ngo",
  "of",
  "officer",
  "officers",
  "on",
  "or",
  "our",
  "please",
  "position",
  "post",
  "role",
  "roles",
  "show",
  "society",
  "tell",
  "the",
  "their",
  "they",
  "to",
  "want",
  "what",
  "whats",
  "who",
  "whose",
  "with",
  "you",
  "your",
]);

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenizeWithoutHonorifics(value: string): string[] {
  return normalizeText(value)
    .split(" ")
    .filter((token) => token.length > 0 && !HONORIFICS.has(token));
}

function extractQueryTerms(query: string): string[] {
  return tokenizeWithoutHonorifics(query).filter(
    (token) => token.length >= 2 && !STOP_WORDS.has(token)
  );
}

/**
 * Matches user queries against BSPNWS Board of Directors records by name or designation.
 */
export function matchBoardMembers(
  members: ChatbotBoardMemberItem[],
  query: string,
  allowFullList: boolean
): BoardMemberMatchResult {
  const normalizedQuery = tokenizeWithoutHonorifics(query).join(" ");
  const queryTerms = extractQueryTerms(query);

  if (queryTerms.length === 0) {
    return {
      matched: allowFullList ? members : [],
      mode: allowFullList ? "all" : "not_found",
      searchQueryTerms: [],
    };
  }

  const scored: Array<{ member: ChatbotBoardMemberItem; score: number }> = [];

  for (const member of members) {
    const nameTokens = tokenizeWithoutHonorifics(member.name);
    const nameClean = nameTokens.join(" ");
    const desigTokens = tokenizeWithoutHonorifics(member.designation).filter(
      (token) => !STOP_WORDS.has(token)
    );
    const desigClean = desigTokens.join(" ");

    let score = 0;

    if (nameClean.length >= 3 && normalizedQuery.includes(nameClean)) {
      score += 100;
    }

    if (desigClean.length >= 4 && normalizedQuery.includes(desigClean)) {
      score += 70;
    }

    let matchedTermCount = 0;
    for (const qTerm of queryTerms) {
      let termMatched = false;

      if (nameTokens.includes(qTerm)) {
        score += 35;
        termMatched = true;
      } else if (
        qTerm.length >= 3 &&
        nameTokens.some((nTok) => nTok.startsWith(qTerm) || qTerm.startsWith(nTok))
      ) {
        score += 18;
        termMatched = true;
      }

      if (!termMatched) {
        if (desigTokens.includes(qTerm)) {
          score += 25;
          termMatched = true;
        } else if (
          qTerm.length >= 4 &&
          desigTokens.some((dTok) => dTok.startsWith(qTerm))
        ) {
          score += 12;
          termMatched = true;
        }
      }

      if (termMatched) {
        matchedTermCount += 1;
      }
    }

    // Require strong confidence so unrelated fallback messages do not false-match.
    const meetsThreshold =
      score >= 35 ||
      (score >= 25 && matchedTermCount === queryTerms.length);

    if (meetsThreshold) {
      scored.push({ member, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  if (scored.length > 0) {
    // If there is a clear top exact-name hit (score >= 100), prefer exact hits
    const topScore = scored[0].score;
    const results =
      topScore >= 100
        ? scored.filter((item) => item.score >= 100).map((item) => item.member)
        : scored.map((item) => item.member);

    return {
      matched: results,
      mode: "specific",
      searchQueryTerms: queryTerms,
    };
  }

  return {
    matched: [],
    mode: "not_found",
    searchQueryTerms: queryTerms,
  };
}

export function formatBoardMembersReply(
  members: ChatbotBoardMemberItem[],
  matchResult: BoardMemberMatchResult,
  directoryLabel: DirectoryGroup | "Directory" = "Board of Directors"
): {
  reply: string;
  cards: ChatbotBoardMemberItem[];
} {
  if (members.length === 0) {
    const emptyMessage =
      directoryLabel === "Our Officers"
        ? "We are currently updating the Our Officers directory. You can check our Officers and Board of Directors pages for leadership information."
        : "We are currently updating the leadership directory records. You can check our Board of Directors and Officers pages for leadership information.";
    return {
      reply: emptyMessage,
      cards: [],
    };
  }

  if (matchResult.mode === "specific" && matchResult.matched.length === 1) {
    const [person] = matchResult.matched;
    const joinedPart = person.joiningDate ? ` (Joined: ${person.joiningDate})` : "";
    const group = person.directory || (directoryLabel === "Directory" ? "Leadership Directory" : directoryLabel);
    const phrasing =
      group === "Our Officers"
        ? `${person.name} serves as ${person.designation} at BSPNWS.${joinedPart}`
        : `${person.name} is the ${person.designation} on the ${group} of BSPNWS.${joinedPart}`;
    return {
      reply: phrasing,
      cards: matchResult.matched,
    };
  }

  if (matchResult.mode === "specific" && matchResult.matched.length > 1) {
    const lines = matchResult.matched
      .map((m) => `• ${m.name} — ${m.designation}`)
      .join("\n");
    const heading =
      directoryLabel === "Our Officers"
        ? "Here are the matching Officers and their designations at BSPNWS:"
        : directoryLabel === "Board of Directors"
        ? "Here are the matching Board of Directors members and their designations at BSPNWS:"
        : "Here are the matching BSPNWS team members and their designations:";
    return {
      reply: `${heading}\n${lines}`,
      cards: matchResult.matched,
    };
  }

  if (matchResult.mode === "all") {
    const previewMembers = members.slice(0, 20);
    const lines = previewMembers
      .map((m) => `• ${m.name} — ${m.designation}`)
      .join("\n");
    const heading =
      directoryLabel === "Our Officers"
        ? "Here are Our Officers and their designations at BSPNWS:"
        : "Here are the members of our Board of Directors and their designations at BSPNWS:";
    return {
      reply: `${heading}\n${lines}`,
      cards: previewMembers,
    };
  }

  // Explicitly asked about someone who was not matched
  const queryLabel = matchResult.searchQueryTerms.join(" ");
  const previewMembers = members.slice(0, 10);
  const lines = previewMembers
    .map((m) => `• ${m.name} — ${m.designation}`)
    .join("\n");
  const notFoundPrefix =
    directoryLabel === "Our Officers"
      ? `I couldn't find an Officer matching "${queryLabel}". Here are our current Officers and their designations:`
      : directoryLabel === "Board of Directors"
      ? `I couldn't find a Board of Directors member matching "${queryLabel}". Here are our current Board of Directors members and their designations:`
      : `I couldn't find a Board Member or Officer matching "${queryLabel}". Here are our current directory members and their designations:`;
  return {
    reply: `${notFoundPrefix}\n${lines}`,
    cards: previewMembers,
  };
}

"use client";

import React from "react";
import { usePathname } from "next/navigation";
import WebsiteChatbot from "@/components/shared/WebsiteChatbot";

export default function ConditionalChatbot() {
  const pathname = usePathname();

  // Keep public/volunteer chatbot hidden inside admin and staff portals
  const isAdminRoute = pathname?.startsWith("/admin");
  const isStaffRoute = pathname?.startsWith("/staff");

  if (isAdminRoute || isStaffRoute) {
    return null;
  }

  return <WebsiteChatbot />;
}

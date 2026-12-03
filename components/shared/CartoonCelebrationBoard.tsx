"use client";

import React from "react";

interface CartoonCelebrationBoardProps {
  message?: string;
  userName?: string;
  bodyMessage?: string;
  subMessage?: string;
  heldByHands?: boolean;
}

export default function CartoonCelebrationBoard({
  message = "Yeahhh Hooo!",
  userName,
  bodyMessage,
  subMessage = "Login Successful!",
  heldByHands = false,
}: CartoonCelebrationBoardProps) {
  const isRichMessage = Boolean(bodyMessage);

  return (
    <div className="pointer-events-none select-none flex flex-col items-center relative">
      {/* Hanging String + Brass Nail (only when wall-mounted style) */}
      {!heldByHands && (
        <svg
          width="64"
          height="22"
          viewBox="0 0 64 22"
          className="-mb-1 drop-shadow-sm"
          aria-hidden="true"
        >
          <line
            x1="32"
            y1="4"
            x2="8"
            y2="21"
            stroke="#4a2c16"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1="32"
            y1="4"
            x2="56"
            y2="21"
            stroke="#4a2c16"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle
            cx="32"
            cy="5"
            r="4"
            fill="#a1887f"
            stroke="#2d1a0d"
            strokeWidth="2"
          />
        </svg>
      )}

      {/* Cartoon Wooden Frame */}
      <div
        className={`relative ${
          heldByHands
            ? isRichMessage
              ? "w-[276px] sm:w-[328px]"
              : "w-[250px] sm:w-[290px]"
            : "w-[178px] sm:w-[200px]"
        } rounded-xl p-[8px] bg-gradient-to-br from-[#a8642d] via-[#8b4b1e] to-[#6d3712] border-[2.5px] border-[#2d1607] shadow-[0_14px_30px_rgba(45,22,7,0.45)]`}
      >
        {/* Wood grain accents */}
        <span className="pointer-events-none absolute top-1 left-3 w-5 h-[1.5px] bg-[#4a250b]/60 rounded-full" />
        <span className="pointer-events-none absolute bottom-1 right-3 w-6 h-[1.5px] bg-[#4a250b]/60 rounded-full" />

        {/* Two Robot Hands Gripping Left & Right Sides of the Board */}
        {heldByHands && (
          <>
            {/* Left Robot Hand */}
            <div
              aria-hidden="true"
              className="absolute -left-4 top-1/2 -translate-y-1/2 z-30 flex flex-col items-end gap-0.5"
            >
              <div className="w-5 h-8 rounded-l-xl rounded-r-md bg-gradient-to-r from-[#cfeff5] via-[#9fd2dd] to-[#74aebc] border-[2px] border-[#1e3a4c] shadow-md flex flex-col justify-evenly items-end pr-0.5">
                <span className="w-2.5 h-[3px] rounded-full bg-[#2b5266]/70" />
                <span className="w-2.5 h-[3px] rounded-full bg-[#2b5266]/70" />
                <span className="w-2.5 h-[3px] rounded-full bg-[#2b5266]/70" />
              </div>
            </div>

            {/* Right Robot Hand */}
            <div
              aria-hidden="true"
              className="absolute -right-4 top-1/2 -translate-y-1/2 z-30 flex flex-col items-start gap-0.5"
            >
              <div className="w-5 h-8 rounded-r-xl rounded-l-md bg-gradient-to-l from-[#cfeff5] via-[#9fd2dd] to-[#74aebc] border-[2px] border-[#1e3a4c] shadow-md flex flex-col justify-evenly items-start pl-0.5">
                <span className="w-2.5 h-[3px] rounded-full bg-[#2b5266]/70" />
                <span className="w-2.5 h-[3px] rounded-full bg-[#2b5266]/70" />
                <span className="w-2.5 h-[3px] rounded-full bg-[#2b5266]/70" />
              </div>
            </div>
          </>
        )}

        {/* Cork Inner Board */}
        <div
          className="relative rounded-[6px] px-3 py-3 border-[2px] border-[#42200a] overflow-hidden"
          style={{
            backgroundColor: "#e6b98a",
            backgroundImage:
              "radial-gradient(rgba(139, 75, 30, 0.22) 1.2px, transparent 1.2px)",
            backgroundSize: "11px 11px",
          }}
        >
          {/* Decorative Yellow Sticky Note (Top Left) with Orange Pushpin */}
          <div className="absolute -top-0.5 left-1.5 w-8 h-7 bg-[#fef08a] border border-[#a16207]/60 rounded-br-md shadow-sm -rotate-6 flex items-center justify-center">
            <span className="text-[10px]">🎉</span>
            <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-amber-400 border-[1.5px] border-[#2d1607] shadow-xs" />
          </div>

          {/* Decorative Pushpins (Top Right & Bottom Left) */}
          <div className="absolute top-1.5 right-2 flex items-center gap-0.5">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-500 border-[1.5px] border-[#2d1607] shadow-xs" />
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 border-[1.5px] border-[#2d1607] shadow-xs translate-y-1" />
          </div>
          <div className="absolute bottom-1.5 left-2 flex items-center gap-0.5">
            <span className="w-2 h-2 rounded-full bg-purple-500 border-[1.5px] border-[#2d1607]" />
            <span className="w-2 h-2 rounded-full bg-emerald-500 border-[1.5px] border-[#2d1607] translate-y-0.5" />
          </div>

          {/* Decorative Sticky Note (Bottom Right) with Green Pushpin */}
          <div className="absolute -bottom-1 right-1.5 w-7 h-6 bg-[#fef9c3] border border-[#a16207]/50 rounded-tl-sm shadow-sm rotate-6 flex items-center justify-center">
            <span className="text-[9px]">⭐</span>
            <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-emerald-500 border-[1.5px] border-[#2d1607]" />
          </div>

          {/* Main Celebration Note Card */}
          <div className="relative z-10 my-1 mx-2 bg-[#fffdf0] border-[2px] border-[#42200a] rounded-lg px-3 py-2.5 shadow-[2px_3px_0px_rgba(66,32,10,0.35)] text-center">
            {/* Top Center Red Pushpin */}
            <span className="absolute -top-2 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-red-500 border-[1.5px] border-[#2d1607] shadow-sm" />
            <p className="text-[14px] sm:text-[16px] font-black text-[#c2410c] leading-tight tracking-tight mt-0.5">
              {message}
            </p>
            {bodyMessage ? (
              <p className="text-[11px] sm:text-[12.5px] font-extrabold text-[#1e293b] leading-snug mt-1">
                {bodyMessage}
              </p>
            ) : (
              <>
                {userName && (
                  <p className="text-[13px] sm:text-[15px] font-black text-[#1e293b] leading-snug mt-0.5 truncate">
                    Welcome, {userName}!
                  </p>
                )}
                {subMessage && (
                  <p className="text-[12px] sm:text-[13px] font-extrabold text-[#047857] leading-tight mt-0.5">
                    {subMessage}
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Volume2, VolumeX } from "lucide-react";
import { playBotSound, unlockBotAudio } from "@/lib/botSounds";
import {
  BOT_CELEBRATION_EVENT,
  BotCelebrationPayload,
  clearPendingBotCelebration,
  consumePendingBotCelebration,
  resolveStoredVolunteerName,
} from "@/lib/botCelebration";
import CartoonCelebrationBoard from "@/components/shared/CartoonCelebrationBoard";

export type BotActivity =
  | "idle"
  | "walk"
  | "wave"
  | "dance"
  | "scan"
  | "jump"
  | "cheer"
  | "nap"
  | "logoToss"
  | "loginCelebrate"
  | "grabbed"
  | "thrown"
  | "fallen"
  | "waking";

interface AnimatedBotMascotProps {
  isChatOpen: boolean;
  isHome: boolean;
  isVolunteerDashboard?: boolean;
  isMuted: boolean;
  onToggleChat: () => void;
  onToggleMute: () => void;
}

const ACTIVITIES: Array<{
  type: "logoToss" | "wave" | "dance" | "scan" | "jump" | "cheer" | "nap";
  bubble: string;
  durationMs: number;
}> = [
  { type: "logoToss", bubble: "Proud of BSPNWS! 🏅", durationMs: 4600 },
  { type: "wave", bubble: "Hi! Drag or click me!", durationMs: 3000 },
  { type: "logoToss", bubble: "Catch! ✨", durationMs: 4600 },
  { type: "dance", bubble: "Ask me anything!", durationMs: 2800 },
  { type: "scan", bubble: "Privacy Guard ON", durationMs: 3000 },
  { type: "logoToss", bubble: "Empowering Nutrition! 🏅", durationMs: 4600 },
  { type: "jump", bubble: "Wheee! Let's explore!", durationMs: 2800 },
  { type: "cheer", bubble: "BSPNWS Care 💚", durationMs: 3000 },
  { type: "nap", bubble: "Zzz... Pick me up!", durationMs: 3200 },
];

function clamp(val: number, min: number, max: number): number {
  return Math.min(Math.max(val, min), max);
}

export default function AnimatedBotMascot({
  isChatOpen,
  isHome,
  isVolunteerDashboard = false,
  isMuted,
  onToggleChat,
  onToggleMute,
}: AnimatedBotMascotProps) {
  const [mounted, setMounted] = useState(false);
  const [splashActive, setSplashActive] = useState(false);
  const [floorBottom, setFloorBottom] = useState(16);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [facingLeft, setFacingLeft] = useState<boolean>(true);
  const [activity, setActivity] = useState<BotActivity>("logoToss");
  const [bubbleText, setBubbleText] = useState<string>("Proud of BSPNWS! 🏅");
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [fallDir, setFallDir] = useState<"left" | "right">("right");
  const [airRotation, setAirRotation] = useState<number>(0);
  const [celebrationData, setCelebrationData] = useState<BotCelebrationPayload>({
    headline: "Yeahhh Hooo!",
    userName: "",
    subMessage: "Login Successful!",
  });

  const botWidth = 82;

  const stateRef = useRef({
    x: 200,
    y: 0,
    vx: 0,
    vy: 0,
    airSpin: 0,
    peakY: 0,
    bounces: 0,
    fallDir: "right" as "left" | "right",
    targetX: 200,
    mode: "logoToss" as BotActivity,
    modeUntil: 0,
    lastActivityIdx: 0,
    lastStepSoundAt: 0,
    facingLeft: true,
    minX: 24,
    maxX: 600,
    vw: 1200,
    vh: 800,
  });

  const dragRef = useRef({
    active: false,
    didDrag: false,
    suppressClick: false,
    startClientX: 0,
    startClientY: 0,
    startBotX: 0,
    startBotY: 0,
    samples: [] as Array<{ t: number; cx: number; cy: number }>,
  });

  const getPatrolBounds = (vw: number, home: boolean, volunteerDash: boolean) => {
    const rightReserve = home ? 98 : 24;
    const maxX = Math.max(16, vw - botWidth - rightReserve);
    const laneWidth = vw < 640 ? Math.max(80, vw - 140) : 320;
    const sidebarReserve = volunteerDash && vw >= 1024 ? 272 : 16;
    const minX = Math.min(maxX, Math.max(sidebarReserve, maxX - laneWidth));
    return { minX, maxX };
  };

  // Initialize coordinates client-side & update bounds on resize/route change
  useEffect(() => {
    const updateBounds = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const { minX, maxX } = getPatrolBounds(vw, isHome, isVolunteerDashboard);

      setFloorBottom(isVolunteerDashboard && vw < 1024 ? 114 : 16);

      stateRef.current.vw = vw;
      stateRef.current.vh = vh;
      stateRef.current.minX = minX;
      stateRef.current.maxX = maxX;

      if (!mounted) {
        const initialX = clamp(maxX - 18, minX, maxX);
        stateRef.current.x = initialX;
        stateRef.current.y = 0;
        stateRef.current.targetX = Math.max(minX, initialX - 110);
        stateRef.current.modeUntil = performance.now() + 4600;
        setPos({ x: initialX, y: 0 });
        setMounted(true);
      } else {
        stateRef.current.x = clamp(stateRef.current.x, 10, vw - botWidth - 10);
        setPos({ x: stateRef.current.x, y: stateRef.current.y });
      }
    };

    updateBounds();
    window.addEventListener("resize", updateBounds);
    return () => window.removeEventListener("resize", updateBounds);
  }, [isHome, isVolunteerDashboard, mounted]);

  // Wait for home splash screen to finish before starting the 1st logoToss animation
  useEffect(() => {
    if (typeof document === "undefined") return;

    const syncSplash = () => {
      const hasSplash = document.body.classList.contains("splash-active");
      setSplashActive((prev) => {
        if (prev && !hasSplash) {
          // Splash just ended -> restart logoToss from the very beginning!
          stateRef.current.mode = "logoToss";
          stateRef.current.modeUntil = performance.now() + 4600;
          stateRef.current.lastActivityIdx = 0;
          setActivity("logoToss");
          setBubbleText("Proud of BSPNWS! 🏅");
        }
        return hasSplash;
      });
    };

    syncSplash();
    const observer = new MutationObserver(syncSplash);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, [isHome]);

  // Pointer drag + throw handlers
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d.active) return;

      const dx = e.clientX - d.startClientX;
      const dy = e.clientY - d.startClientY;

      if (!d.didDrag && Math.hypot(dx, dy) > 10) {
        d.didDrag = true;
        d.suppressClick = true;
        stateRef.current.mode = "grabbed";
        stateRef.current.vx = 0;
        stateRef.current.vy = 0;
        stateRef.current.airSpin = 0;
        setActivity("grabbed");
        setBubbleText("Whoa! Hold on!");
        playBotSound("pickup", true);
      }

      if (d.didDrag) {
        const s = stateRef.current;
        const nextX = clamp(d.startBotX + dx, 8, s.vw - botWidth - 8);
        const maxDragY = Math.max(
          80,
          s.vh - (isVolunteerDashboard && s.vw < 1024 ? 250 : 150)
        );
        const nextY = clamp(d.startBotY - dy, 0, maxDragY);

        const now = performance.now();
        d.samples.push({ t: now, cx: e.clientX, cy: e.clientY });
        while (d.samples.length > 1 && now - d.samples[0].t > 95) {
          d.samples.shift();
        }

        // Compute live drag tilt based on horizontal motion
        if (d.samples.length >= 2) {
          const first = d.samples[0];
          const dt = Math.max((now - first.t) / 1000, 0.016);
          const instantVx = (e.clientX - first.cx) / dt;
          const tilt = clamp(instantVx * 0.025, -26, 26);
          setAirRotation(tilt);
          if (Math.abs(instantVx) > 280) {
            setBubbleText("Wheee!");
          }
          if (Math.abs(instantVx) > 40) {
            const left = instantVx < 0;
            s.facingLeft = left;
            setFacingLeft(left);
          }
        }

        s.x = nextX;
        s.y = nextY;
        s.peakY = Math.max(s.peakY, nextY);
        setPos({ x: nextX, y: nextY });
      }
    };

    const handlePointerUp = () => {
      const d = dragRef.current;
      if (!d.active) return;
      d.active = false;

      if (!d.didDrag) {
        // Let button onClick handle regular clicks/taps cleanly
        return;
      }

      // Clear click suppression shortly after pointerup in case cursor left button
      window.setTimeout(() => {
        dragRef.current.suppressClick = false;
      }, 80);

      // Launch with throw velocity!
      const s = stateRef.current;
      const now = performance.now();
      let vx = 0;
      let vy = 0;

      if (d.samples.length >= 2) {
        const first = d.samples[0];
        const last = d.samples[d.samples.length - 1];
        const dt = Math.max((now - first.t) / 1000, 0.02);
        vx = clamp((last.cx - first.cx) / dt, -1400, 1400);
        vy = clamp(-(last.cy - first.cy) / dt, -1200, 1350);
      }

      s.vx = vx;
      s.vy = vy;
      s.bounces = 0;
      s.peakY = s.y;
      s.fallDir = vx >= 0 ? "right" : "left";
      setFallDir(s.fallDir);

      // Even a gentle release above ground triggers fall physics
      if (s.y > 12 || Math.hypot(vx, vy) > 95) {
        s.mode = "thrown";
        setActivity("thrown");
        setBubbleText(Math.hypot(vx, vy) > 450 ? "Weeeee! 🛸" : "Uh oh!");
        playBotSound("throw", true);
      } else {
        s.y = 0;
        s.mode = "walk";
        s.modeUntil = now + 2000;
        setAirRotation(0);
        setActivity("walk");
        setBubbleText("");
        setPos({ x: s.x, y: 0 });
      }
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [isVolunteerDashboard, onToggleChat]);

  // Unified physics + autonomous patrol & activity loop
  useEffect(() => {
    if (!mounted || splashActive) return;
    if (isChatOpen) {
      stateRef.current.y = 0;
      stateRef.current.vx = 0;
      stateRef.current.vy = 0;
      stateRef.current.mode = "idle";
      setAirRotation(0);
      setActivity("idle");
      return;
    }

    const prefersReducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const s = stateRef.current;

      if (s.mode === "grabbed") {
        // Position driven directly by pointermove
      } else if (s.mode === "thrown") {
        // 2D gravity + bounce + fall impact
        s.vy -= 2100 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.peakY = Math.max(s.peakY, s.y);
        s.airSpin = (s.airSpin + s.vx * 0.42 * dt) % 360;

        // Horizontal wall bounce
        const maxRightX = s.vw - botWidth - 10;
        if (s.x < 10) {
          s.x = 10;
          s.vx = Math.abs(s.vx) * 0.62;
          s.fallDir = "right";
          setFallDir("right");
          playBotSound("bounce");
        } else if (s.x > maxRightX) {
          s.x = maxRightX;
          s.vx = -Math.abs(s.vx) * 0.62;
          s.fallDir = "left";
          setFallDir("left");
          playBotSound("bounce");
        }

        // Ceiling clamp
        const maxTopY = Math.max(120, s.vh - 150);
        if (s.y > maxTopY) {
          s.y = maxTopY;
          s.vy = -Math.abs(s.vy) * 0.35;
        }

        // Floor impact check
        if (s.y <= 0) {
          s.y = 0;
          const impactVy = Math.abs(s.vy);
          const impactVx = Math.abs(s.vx);

          if (s.bounces === 0 && (impactVy > 620 || s.peakY > 170)) {
            // One energetic bounce before tumbling down
            s.bounces = 1;
            s.vy = clamp(impactVy * 0.34, 180, 360);
            s.vx *= 0.6;
            setBubbleText("Boing!");
            playBotSound("bounce");
          } else {
            // Fall down on the floor!
            s.vx = 0;
            s.vy = 0;
            s.airSpin = 0;
            setAirRotation(0);

            if (impactVy > 220 || impactVx > 90 || s.peakY > 28) {
              s.mode = "fallen";
              s.modeUntil = now + 1750;
              setActivity("fallen");
              setBubbleText("Oof! Dizzy... 💫");
              playBotSound("fall");
            } else {
              s.mode = "wave";
              s.modeUntil = now + 2200;
              setActivity("wave");
              setBubbleText("Safe landing!");
              playBotSound("wave");
            }
          }
        } else {
          setAirRotation(s.airSpin);
        }

        setPos({ x: s.x, y: s.y });
      } else if (s.mode === "fallen") {
        if (now >= s.modeUntil) {
          s.mode = "waking";
          s.modeUntil = now + 1150;
          setActivity("waking");
          setBubbleText("Getting back up... 💪");
          playBotSound("wakeup");
        }
      } else if (s.mode === "waking") {
        if (now >= s.modeUntil) {
          // Walk back toward patrol lane if thrown far away
          s.mode = "walk";
          s.modeUntil = now + 4800;
          s.targetX = clamp(
            s.x < s.minX || s.x > s.maxX
              ? s.minX + Math.random() * Math.max(40, s.maxX - s.minX)
              : s.x,
            s.minX,
            s.maxX
          );
          const shouldFaceLeft = s.targetX < s.x;
          s.facingLeft = shouldFaceLeft;
          setFacingLeft(shouldFaceLeft);
          setActivity("walk");
          setBubbleText("I'm okay! 😊");
        }
      } else if (!prefersReducedMotion && !isHovered) {
        if (s.mode === "walk") {
          const diff = s.targetX - s.x;
          const speed = 58;
          if (Math.abs(diff) <= 2.5 || now >= s.modeUntil) {
            s.x = Math.abs(diff) <= 2.5 ? s.targetX : s.x;
            const nextIdx = (s.lastActivityIdx + 1) % ACTIVITIES.length;
            s.lastActivityIdx = nextIdx;
            const chosen = ACTIVITIES[nextIdx];
            s.mode = chosen.type;
            s.modeUntil = now + chosen.durationMs;
            setActivity(chosen.type);
            setBubbleText(chosen.bubble);
            if (chosen.type !== "nap" && chosen.type !== "logoToss") {
              playBotSound(chosen.type);
            }
          } else {
            const dir = diff > 0 ? 1 : -1;
            s.x += dir * speed * dt;
            if (now - s.lastStepSoundAt > 280) {
              s.lastStepSoundAt = now;
              playBotSound("step");
            }
            const shouldFaceLeft = dir < 0;
            if (shouldFaceLeft !== s.facingLeft) {
              s.facingLeft = shouldFaceLeft;
              setFacingLeft(shouldFaceLeft);
            }
            setPos({ x: s.x, y: 0 });
          }
        } else if (now >= s.modeUntil) {
          const span = Math.max(40, s.maxX - s.minX);
          let nextTarget = s.minX + Math.random() * span;
          if (Math.abs(nextTarget - s.x) < 45) {
            nextTarget =
              s.x - s.minX > span / 2
                ? s.minX + Math.random() * (span * 0.35)
                : s.maxX - Math.random() * (span * 0.35);
          }
          s.targetX = clamp(nextTarget, s.minX, s.maxX);
          const shouldFaceLeft = s.targetX < s.x;
          s.facingLeft = shouldFaceLeft;
          setFacingLeft(shouldFaceLeft);
          s.mode = "walk";
          s.modeUntil = now + 5200;
          setActivity("walk");
          setBubbleText("");
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isChatOpen, isHovered, mounted, splashActive]);

  // Synchronized sound cues when tossing and catching the NGO logo from chest
  useEffect(() => {
    if (splashActive || isChatOpen || isHovered || activity !== "logoToss") return;
    const cues: Array<[number, "logoPop" | "logoToss" | "logoCatch"]> = [
      [120, "logoPop"],
      [580, "logoToss"],
      [1540, "logoCatch"],
      [1720, "logoToss"],
      [2740, "logoCatch"],
      [2920, "logoToss"],
      [3950, "logoCatch"],
    ];
    const timers = cues.map(([delay, sound]) =>
      window.setTimeout(() => playBotSound(sound), delay)
    );
    return () => timers.forEach(clearTimeout);
  }, [activity, isChatOpen, isHovered, splashActive]);

  // Listen for celebration events (login, attendance, membership) or pending session payload
  useEffect(() => {
    if (!mounted || typeof window === "undefined") return;

    const startCelebration = (payload: BotCelebrationPayload) => {
      clearPendingBotCelebration();
      const durationMs = payload.durationMs ?? 3000;
      const resolvedName =
        payload.userName?.trim() || resolveStoredVolunteerName() || "Volunteer";

      const s = stateRef.current;
      s.y = 0;
      s.vx = 0;
      s.vy = 0;
      s.airSpin = 0;
      s.mode = "loginCelebrate";
      s.modeUntil = performance.now() + durationMs;
      setCelebrationData({
        ...payload,
        userName: resolvedName,
      });
      setPos({ x: s.x, y: 0 });
      setAirRotation(0);
      setActivity("loginCelebrate");
      setBubbleText("");
      playBotSound("loginCelebrate", true);
    };

    const pending = consumePendingBotCelebration();
    if (pending) {
      startCelebration(pending);
    } else {
      try {
        if (window.sessionStorage.getItem("bspnws_login_celebration") === "true") {
          const fallbackName =
            window.sessionStorage.getItem("bspnws_login_user_name")?.trim() || "";
          window.sessionStorage.removeItem("bspnws_login_celebration");
          window.sessionStorage.removeItem("bspnws_login_user_name");
          startCelebration({
            headline: "Yeahhh Hooo!",
            userName: fallbackName,
            subMessage: "Login Successful!",
          });
        }
      } catch {
        // ignore storage errors
      }
    }

    const handleBotCelebration = (evt: Event) => {
      const customEvt = evt as CustomEvent<BotCelebrationPayload>;
      if (customEvt.detail) {
        startCelebration(customEvt.detail);
      }
    };

    const handleLegacyLoginSuccess = (evt: Event) => {
      const customEvt = evt as CustomEvent<{ userName?: string }>;
      startCelebration({
        headline: "Yeahhh Hooo!",
        userName: customEvt.detail?.userName,
        subMessage: "Login Successful!",
      });
    };

    window.addEventListener(BOT_CELEBRATION_EVENT, handleBotCelebration);
    window.addEventListener("bspnws:login-success", handleLegacyLoginSuccess);
    return () => {
      window.removeEventListener(BOT_CELEBRATION_EVENT, handleBotCelebration);
      window.removeEventListener("bspnws:login-success", handleLegacyLoginSuccess);
    };
  }, [isVolunteerDashboard, mounted]);

  if (!mounted) return null;

  const isPhysicsActive =
    activity === "grabbed" ||
    activity === "thrown" ||
    activity === "fallen" ||
    activity === "waking";

  const effectiveActivity: BotActivity = isChatOpen
    ? "idle"
    : isPhysicsActive
    ? activity
    : activity === "loginCelebrate"
    ? "loginCelebrate"
    : isHovered
    ? "wave"
    : activity;

  const animationClass =
    effectiveActivity === "grabbed"
      ? "animate-bot-grabbed"
      : effectiveActivity === "thrown"
      ? ""
      : effectiveActivity === "fallen"
      ? fallDir === "right"
        ? "animate-bot-fall-right"
        : "animate-bot-fall-left"
      : effectiveActivity === "waking"
      ? fallDir === "right"
        ? "animate-bot-wake-right"
        : "animate-bot-wake-left"
      : effectiveActivity === "walk"
      ? "animate-bot-walk"
      : effectiveActivity === "wave"
      ? "animate-bot-wave"
      : effectiveActivity === "dance"
      ? "animate-bot-dance"
      : effectiveActivity === "scan"
      ? "animate-bot-scan"
      : effectiveActivity === "jump"
      ? "animate-bot-jump"
      : effectiveActivity === "logoToss"
      ? "animate-bot-logo-body"
      : effectiveActivity === "loginCelebrate"
      ? "animate-bot-celebrate-jump"
      : effectiveActivity === "nap"
      ? "animate-bot-nap"
      : "animate-bot-idle";

  const displayBubble =
    isChatOpen || effectiveActivity === "loginCelebrate"
      ? ""
      : isPhysicsActive
      ? bubbleText
      : isHovered
      ? "Drag me or click to chat!"
      : bubbleText;

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (isChatOpen || (e.pointerType === "mouse" && e.button !== 0)) return;
    unlockBotAudio();
    const s = stateRef.current;
    dragRef.current = {
      active: true,
      didDrag: false,
      suppressClick: false,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startBotX: s.x,
      startBotY: s.y,
      samples: [{ t: performance.now(), cx: e.clientX, cy: e.clientY }],
    };
  };

  const handleBotClick = () => {
    if (dragRef.current.suppressClick) {
      dragRef.current.suppressClick = false;
      return;
    }
    onToggleChat();
  };

  const anchoredStyle = isChatOpen
    ? { right: isHome ? 94 : 24, bottom: floorBottom }
    : { left: `${pos.x}px`, bottom: `${floorBottom + pos.y}px` };

  const shadowScale = clamp(1 - pos.y / 320, 0.3, 1);

  if (!isChatOpen && effectiveActivity === "loginCelebrate") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none bg-slate-950/25 backdrop-blur-[2px] px-4"
      >
        <div className="relative flex flex-col items-center animate-bot-popup-3s">
          {/* Joyful Confetti Burst */}
          <span className="absolute -top-6 -left-10 text-2xl animate-bot-confetti">
            🎉
          </span>
          <span className="absolute -top-8 -right-10 text-2xl animate-bot-confetti [animation-delay:180ms]">
            🎊
          </span>
          <span className="absolute top-6 -left-14 text-xl animate-bot-confetti [animation-delay:320ms]">
            ✨
          </span>
          <span className="absolute top-4 -right-14 text-xl animate-bot-confetti [animation-delay:460ms]">
            ⭐
          </span>
          <span className="absolute bottom-14 -left-12 text-lg animate-bot-confetti [animation-delay:600ms]">
            🥳
          </span>

          {/* Centered Excited Robot (Larger Hero Size) Holding the Board With Two Hands */}
          <div className="relative w-[210px] h-[300px] sm:w-[250px] sm:h-[355px] animate-bot-celebrate-jump">
            <Image
              src="/ai-bot.png"
              alt="BSPNWS AI Bot Celebrating Login"
              fill
              sizes="260px"
              priority
              draggable={false}
              className="object-contain drop-shadow-[0_14px_28px_rgba(6,95,70,0.42)]"
            />

            {/* Board Positioned Below Chin/Head so Face Stays 100% Visible, Held by Two Hands */}
            <div className="absolute top-[44%] left-1/2 z-30 animate-bot-board-pop">
              <CartoonCelebrationBoard
                heldByHands
                message={celebrationData.headline}
                userName={celebrationData.userName}
                bodyMessage={celebrationData.bodyMessage}
                subMessage={celebrationData.subMessage}
              />
            </div>
          </div>

          {/* Ground Shadow Under Jumping Robot */}
          <div className="w-36 h-5 -mt-4 rounded-full bg-slate-950/35 blur-[3px] animate-bot-shadow" />
        </div>
      </div>
    );
  }

  return (
    <div
      style={anchoredStyle}
      className={`fixed z-40 flex flex-col items-center select-none touch-none ${
        isChatOpen ? "transition-all duration-300" : ""
      }`}
    >
      {/* Floating Speech / Activity Bubble */}
      {displayBubble && (
        <div className="mb-1.5 px-2.5 py-1 rounded-full bg-white/95 dark:bg-slate-900/95 text-gray-800 dark:text-slate-100 text-[11px] font-bold shadow-lg border border-emerald-200 dark:border-emerald-700/60 whitespace-nowrap animate-fade-in pointer-events-none relative">
          <span>{displayBubble}</span>
          <span className="absolute left-1/2 -bottom-1 -translate-x-1/2 w-2 h-2 bg-white dark:bg-slate-900 border-r border-b border-emerald-200 dark:border-emerald-700/60 rotate-45" />
        </div>
      )}

      {/* Draggable / Throwable / Clickable Bot */}
      <button
        type="button"
        onPointerDown={handlePointerDown}
        onClick={handleBotClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        aria-label={
          isChatOpen
            ? "Minimize AI Bot Chat"
            : "Pick up, throw, or click AI Bot to chat"
        }
        className={`group relative flex flex-col items-center focus:outline-none bg-transparent border-0 p-0 touch-none select-none ${
          isChatOpen
            ? "cursor-pointer"
            : effectiveActivity === "grabbed"
            ? "cursor-grabbing"
            : "cursor-grab"
        }`}
      >
        {/* Activity & Physics Visual Effects */}
        {!isChatOpen && effectiveActivity === "scan" && (
          <span className="pointer-events-none absolute inset-1 rounded-full border-2 border-cyan-400/60 animate-ping" />
        )}

        {!isChatOpen && effectiveActivity === "dance" && (
          <span className="pointer-events-none absolute -top-2 -right-1 text-sm animate-bot-prop">
            ✨
          </span>
        )}

        {!isChatOpen && effectiveActivity === "cheer" && (
          <span className="pointer-events-none absolute -top-2 right-0 text-sm animate-bot-prop">
            💚
          </span>
        )}

        {!isChatOpen && effectiveActivity === "nap" && (
          <span className="pointer-events-none absolute -top-2 right-0 text-xs font-extrabold text-cyan-600 dark:text-cyan-300 animate-bot-prop">
            Zzz
          </span>
        )}

        {!isChatOpen && effectiveActivity === "wave" && (
          <span className="pointer-events-none absolute -top-1 -left-2 text-sm animate-bounce">
            👋
          </span>
        )}

        {!isChatOpen && effectiveActivity === "fallen" && (
          <>
            <span className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 text-sm animate-bot-dizzy">
              💫
            </span>
            <span className="pointer-events-none absolute bottom-5 -left-2 text-base animate-bot-dust">
              💨
            </span>
            <span className="pointer-events-none absolute bottom-5 -right-2 text-base animate-bot-dust">
              💨
            </span>
          </>
        )}

        {!isChatOpen && effectiveActivity === "waking" && (
          <span className="pointer-events-none absolute -top-2 right-0 text-sm animate-bot-prop">
            💪
          </span>
        )}

        {/* Robot Sprite Wrapper */}
        <div
          style={
            !isChatOpen &&
            (effectiveActivity === "grabbed" || effectiveActivity === "thrown")
              ? { transform: `rotate(${airRotation}deg)` }
              : undefined
          }
          className="relative w-[70px] h-[98px] sm:w-[82px] sm:h-[114px]"
        >
          <div
            className={`w-full h-full transition-transform duration-200 ${
              !isChatOpen &&
              !isPhysicsActive &&
              !isHovered &&
              effectiveActivity !== "logoToss" &&
              effectiveActivity !== "loginCelebrate" &&
              facingLeft
                ? "-scale-x-100"
                : "scale-x-100"
            }`}
          >
            <div className={`w-full h-full relative ${animationClass}`}>
              <Image
                src="/ai-bot.png"
                alt="BSPNWS AI Bot Mascot"
                fill
                sizes="90px"
                priority
                draggable={false}
                className="object-contain pointer-events-none select-none drop-shadow-[0_6px_12px_rgba(6,95,70,0.28)] group-hover:drop-shadow-[0_10px_18px_rgba(16,185,129,0.45)] transition-all"
              />

              {/* Chest Compartment & NGO Logo Toss-and-Catch Animation */}
              {!isChatOpen && effectiveActivity === "logoToss" && (
                <>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-[54%] left-[48%] w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-cyan-300/80 border border-white shadow-[0_0_12px_rgba(34,211,238,0.9)] animate-bot-chest-hatch"
                  />
                  <div className="pointer-events-none absolute top-[54%] left-[48%] z-20 w-9 h-9 sm:w-11 sm:h-11 animate-bot-ngo-logo-toss">
                    <Image
                      src="/ngo-logo-badge.png"
                      alt="BSPNWS NGO Logo"
                      fill
                      sizes="48px"
                      priority
                      draggable={false}
                      className="object-contain drop-shadow-[0_4px_10px_rgba(15,23,42,0.35)]"
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Dynamic Ground Shadow (projected to floor when lifted/thrown) */}
        <div
          style={
            !isChatOpen && pos.y > 0
              ? {
                  transform: `translateY(${pos.y}px) scale(${shadowScale})`,
                  opacity: shadowScale * 0.35,
                }
              : undefined
          }
          className={`w-11 sm:w-14 h-2.5 -mt-1.5 rounded-full bg-slate-900/30 dark:bg-black/50 blur-[2px] pointer-events-none ${
            pos.y === 0 &&
            (effectiveActivity === "walk" ||
              effectiveActivity === "jump" ||
              effectiveActivity === "loginCelebrate")
              ? "animate-bot-shadow"
              : "opacity-30"
          }`}
        />

        {/* Compact Label Pill */}
        <span className="mt-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-[#0f172a] to-[#065f46] text-white text-[10px] font-bold tracking-wide shadow-md border border-emerald-400/30 group-hover:scale-105 transition-transform">
          {isChatOpen ? "Close Chat" : "Ask AI"}
        </span>
      </button>

      {/* Quick Sound Toggle Badge */}
      {!isChatOpen && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            unlockBotAudio();
            onToggleMute();
          }}
          title={isMuted ? "Unmute robot sound" : "Mute robot sound"}
          aria-label={isMuted ? "Unmute robot sound" : "Mute robot sound"}
          className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/90 text-gray-700 dark:text-slate-200 border border-gray-200 dark:border-slate-700 shadow-sm hover:border-emerald-400 transition-colors text-[10px] font-semibold cursor-pointer"
        >
          {isMuted ? (
            <>
              <VolumeX className="w-3 h-3 text-gray-400" />
              <span>Muted</span>
            </>
          ) : (
            <>
              <Volume2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              <span>Sound</span>
            </>
          )}
        </button>
      )}
    </div>
  );
}

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Link2,
  MessageCircle,
  MessageSquare,
  RefreshCw,
  Share2,
} from "lucide-react";
import { copyText, triggerExternalUri } from "../utils/clipboard";
import {
  buildHostInviteUrl,
  buildSmsInviteHref,
  buildViewerUrl,
  buildWhatsAppShareUrl,
  generateRoomId,
  isPrivateDevPreviewUrl,
  normalizeCustomBaseUrl,
  resolveBaseUrl,
} from "../utils/shareSession";
import { generateStandaloneHtml } from "../utils/standaloneHtml";

const CUSTOM_BASE_STORAGE_KEY = "screenSharePublicBaseUrl";

interface SetupViewProps {
  onToast: (message: string) => void;
}

export function SetupView({ onToast }: SetupViewProps) {
  const [roomId, setRoomId] = useState(() => generateRoomId());
  const [videoUrl, setVideoUrl] = useState("");
  const [copiedRecently, setCopiedRecently] = useState(false);
  const [preferCustomPanel, setPreferCustomPanel] = useState(false);

  const [customBaseInput, setCustomBaseInput] = useState(() => {
    try {
      return typeof window !== "undefined"
        ? window.localStorage.getItem(CUSTOM_BASE_STORAGE_KEY) ?? ""
        : "";
    } catch {
      return "";
    }
  });

  const baseUrl = useMemo(() => resolveBaseUrl(), []);
  const isPrivatePreview = useMemo(
    () => isPrivateDevPreviewUrl(baseUrl),
    [baseUrl]
  );
  const validCustomBase = useMemo(
    () => normalizeCustomBaseUrl(customBaseInput),
    [customBaseInput]
  );

  const effectiveBaseUrl = validCustomBase ?? baseUrl;

  const hostInviteUrl = useMemo(
    () => buildHostInviteUrl(effectiveBaseUrl, roomId, videoUrl),
    [effectiveBaseUrl, roomId, videoUrl]
  );

  const viewerUrl = useMemo(
    () => buildViewerUrl(baseUrl, roomId, Boolean(validCustomBase)),
    [baseUrl, roomId, validCustomBase]
  );

  const handleCustomBaseChange = (val: string) => {
    setCustomBaseInput(val);
    try {
      if (val.trim()) {
        window.localStorage.setItem(CUSTOM_BASE_STORAGE_KEY, val);
      } else {
        window.localStorage.removeItem(CUSTOM_BASE_STORAGE_KEY);
      }
    } catch {
      // Ignore storage failures in private browsing.
    }
  };

  const handleDownloadStandalone = () => {
    try {
      const html = generateStandaloneHtml();
      const blob = new Blob([html], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "index.html";
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      onToast("index.html Downloads වෙත save විය — එය Open නොකර Tiiny.host වෙත Upload කරන්න");
    } catch {
      onToast("ගොනුව බාගත කිරීම අසාර්ථකයි");
    }
  };

  const handleCopyStandaloneHtml = async () => {
    const html = generateStandaloneHtml();
    const copied = await copyText(html);
    if (copied) {
      onToast("HTML කේතය Copy කළා!");
    } else {
      onToast("HTML Copy කිරීම අසාර්ථකයි");
    }
  };

  const handleRegenerateRoom = () => {
    const nextRoomId = generateRoomId();
    setRoomId(nextRoomId);
    setCopiedRecently(false);
    onToast(`නව Room කේතය: ${nextRoomId}`);
  };

  const handleWhatsAppShare = () => {
    const anchor = document.createElement("a");
    anchor.href = buildWhatsAppShareUrl(hostInviteUrl);
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  const handleMessengerShare = async () => {
    const message = `මෙම Link එක Open කරන්න: ${hostInviteUrl}`;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "Host Link",
          text: message,
          url: hostInviteUrl,
        });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }
        onToast("Share කිරීම අසාර්ථකයි");
        return;
      }
    }

    const copied = await copyText(message);
    if (copied) {
      onToast("Link එක Copy කළා. Messenger එකට Paste කරන්න.");
    } else {
      onToast("Link එක Copy කළ නොහැකි වුණා");
    }
  };

  const handleSmsShare = () => {
    triggerExternalUri(buildSmsInviteHref(hostInviteUrl));
  };

  const handleCopyLink = async () => {
    const copied = await copyText(hostInviteUrl);
    if (copied) {
      setCopiedRecently(true);
      onToast("Host Link එක Copy කළා");
      window.setTimeout(() => setCopiedRecently(false), 1800);
    } else {
      onToast("Link එක Copy කළ නොහැකි වුණා");
    }
  };

  return (
    <main
      id="mode-setup"
      className="flex min-h-dvh w-full items-center justify-center overflow-y-auto bg-[#0b0f19] px-4 py-8 sm:px-8 lg:py-12"
      style={{
        backgroundImage:
          "radial-gradient(circle at top, rgba(30, 58, 138, 0.36) 0%, #0b0f19 62%)",
      }}
    >
      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-14">
        <div className="text-center lg:col-span-5 lg:text-left">
          <h1 className="font-display text-[1.7rem] font-bold tracking-[-0.01em] text-slate-50 sm:text-4xl [text-wrap:balance]">
            Screen &amp; Camera Share
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-300 sm:text-base">
            Host Link එක යවා මෙම දුරකථනයෙන්ම සජීවීව නරඹන්න
          </p>

          <ol className="mt-8 hidden space-y-4 border-t border-white/10 pt-6 text-sm text-slate-300 lg:block">
            <li className="flex items-baseline gap-3">
              <span className="font-mono text-xs font-semibold tabular-nums text-blue-400">
                01
              </span>
              <span>
                මෙම දුරකථනයෙන්ම Room කේතය ස්වයංක්‍රීයව නිර්මාණය වේ.
              </span>
            </li>
            <li className="flex items-baseline gap-3 border-t border-white/8 pt-4">
              <span className="font-mono text-xs font-semibold tabular-nums text-blue-400">
                02
              </span>
              <span>
                WhatsApp, Messenger, SMS හෝ Copy Link හරහා Host Link එක අනෙක් දුරකථනයට යවන්න.
              </span>
            </li>
            <li className="flex items-baseline gap-3 border-t border-white/8 pt-4">
              <span className="font-mono text-xs font-semibold tabular-nums text-blue-400">
                03
              </span>
              <span>
                අනෙක් දුරකථනයේ Start කළ විට, නැවත කේතයක් නොමැතිව මෙතැනින් සජීවීව බලන්න.
              </span>
            </li>
          </ol>
        </div>

        <section
          aria-label="Host Link Setup"
          className="lg:col-span-7 rounded-2xl border border-white/12 bg-[#131a2a] p-6 shadow-2xl shadow-black/50 sm:p-8"
        >
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#070b14] px-4 py-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-400">
                  ස්වයංක්‍රීය Room කේතය / Auto Room Code
                </p>
                <p
                  data-testid="auto-room-code"
                  className="mt-0.5 font-mono text-lg font-bold tracking-widest tabular-nums text-slate-50"
                >
                  {roomId}
                </p>
              </div>
              <button
                id="regenerateRoomBtn"
                type="button"
                onClick={handleRegenerateRoom}
                aria-label="නව Room කේතයක් සාදන්න"
                className="flex min-h-[44px] items-center gap-1.5 rounded-lg border border-white/12 bg-[#1a2338] px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-[#232f4b] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>නව කේතයක්</span>
              </button>
            </div>

            <div>
              <label
                htmlFor="bgVideoUrl"
                className="mb-2 block text-sm font-semibold text-slate-200"
              >
                වීඩියෝ Link එක (Optional)
              </label>
              <input
                id="bgVideoUrl"
                type="url"
                inputMode="url"
                placeholder="https://example.com/video.mp4"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-white/12 bg-[#070b14] px-4 py-3 text-base text-slate-50 placeholder:text-slate-500 transition-colors focus:border-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
              />
            </div>

            {!isPrivatePreview && !validCustomBase && (
              <div className="flex justify-end">
                <button
                  id="toggleExternalHostBtn"
                  type="button"
                  onClick={() => setPreferCustomPanel((prev) => !prev)}
                  className="cursor-pointer text-xs font-medium text-blue-400 underline-offset-2 hover:underline"
                >
                  {preferCustomPanel
                    ? "Public Hosting විකල්ප වසන්න"
                    : "වෙනත් Public Host / Standalone HTML භාවිතා කරන්න"}
                </button>
              </div>
            )}

            {(isPrivatePreview || Boolean(validCustomBase) || preferCustomPanel) && (
              <div
                data-testid="private-preview-warning"
                className="rounded-xl border border-amber-400/35 bg-amber-950/35 p-3.5 text-xs leading-relaxed text-amber-100"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-400"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <p>
                      <strong className="font-semibold text-white">
                        Google 403 / 404 නොමැතිව ඕනෑම දුරකථනයකින් විවෘත කිරීමට:
                      </strong>{" "}
                      1) <code className="font-mono text-amber-300">index.html</code> Download කරන්න (දුරකථනයෙන් කෙලින්ම Open නොකරන්න).{" "}
                      2) <strong className="font-semibold text-white">Ship.page</strong> හෝ{" "}
                      <strong className="font-semibold text-white">Tiiny.host</strong> විවෘත කර Download වූ{" "}
                      <code className="font-mono text-amber-300">index.html</code> ගොනුව Upload කර ලැබෙන{" "}
                      <code className="font-mono text-amber-300">https://...</code> Link එක පහතින් ඇතුළත් කරන්න (නැතිනම් දෙපැත්තෙම එකම Google ගිණුමෙන් Sign-in වන්න).
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        id="downloadStandaloneBtn"
                        type="button"
                        onClick={handleDownloadStandalone}
                        className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-400"
                      >
                        <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>1. index.html Download</span>
                      </button>
                      <button
                        id="copyStandaloneHtmlBtn"
                        type="button"
                        onClick={() => void handleCopyStandaloneHtml()}
                        className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-amber-300/35 bg-amber-950/70 px-3 py-1.5 text-xs font-semibold text-amber-100 transition-colors hover:bg-amber-900/70"
                      >
                        <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Copy HTML</span>
                      </button>
                      <a
                        id="openTiinyHostBtn"
                        href="https://tiiny.host"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-amber-300/35 bg-amber-950/70 px-3 py-1.5 text-xs font-semibold text-amber-100 transition-colors hover:bg-amber-900/70"
                      >
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>2. Tiiny.host</span>
                      </a>
                      <a
                        id="openShipPageBtn"
                        href="https://ship.page"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-amber-300/35 bg-amber-950/70 px-3 py-1.5 text-xs font-semibold text-amber-100 transition-colors hover:bg-amber-900/70"
                      >
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Ship.page</span>
                      </a>
                    </div>
                    <div>
                      <label
                        htmlFor="customPublicBaseUrl"
                        className="mb-1 block text-[11px] font-medium text-amber-200/90"
                      >
                        3. ලැබුණු Public HTTPS Link එක මෙතන Paste කරන්න
                      </label>
                      <input
                        id="customPublicBaseUrl"
                        type="url"
                        inputMode="url"
                        placeholder="https://your-link.ship.page/"
                        value={customBaseInput}
                        onChange={(e) => handleCustomBaseChange(e.target.value)}
                        className="min-h-[40px] w-full rounded-lg border border-amber-300/30 bg-[#070b14] px-3 py-2 text-xs text-slate-50 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div
              data-testid="invite-url-preview"
              className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#0b101d] px-3.5 py-2.5 text-xs text-slate-300"
            >
              <Link2 className="h-4 w-4 shrink-0 text-blue-400" aria-hidden="true" />
              <span className="truncate font-mono">{hostInviteUrl}</span>
            </div>

            <div>
              <p className="mb-2.5 text-xs font-semibold text-slate-400">
                Host දුරකථනයට Link එක යවන්න (Send Host Link)
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  id="shareWhatsAppBtn"
                  type="button"
                  onClick={handleWhatsAppShare}
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/12 bg-[#1c263e] px-4 py-3 text-sm font-semibold text-slate-100 transition-all duration-150 hover:bg-[#253352] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>WhatsApp</span>
                </button>

                <button
                  id="shareMessengerBtn"
                  type="button"
                  onClick={handleMessengerShare}
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/12 bg-[#1c263e] px-4 py-3 text-sm font-semibold text-slate-100 transition-all duration-150 hover:bg-[#253352] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Share2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Messenger</span>
                </button>

                <button
                  id="shareSmsBtn"
                  type="button"
                  onClick={handleSmsShare}
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/12 bg-[#1c263e] px-4 py-3 text-sm font-semibold text-slate-100 transition-all duration-150 hover:bg-[#253352] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>SMS</span>
                </button>

                <button
                  id="copyInviteBtn"
                  type="button"
                  onClick={handleCopyLink}
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/12 bg-[#1c263e] px-4 py-3 text-sm font-semibold text-slate-100 transition-all duration-150 hover:bg-[#253352] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedRecently ? (
                    <Check className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>Copy Link</span>
                </button>
              </div>
            </div>

            <div className="border-t border-white/10 pt-5">
              <a
                id="openViewerBtn"
                href={viewerUrl}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 whitespace-nowrap"
              >
                <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>සජීවීව බලන්න (Open Viewer)</span>
              </a>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

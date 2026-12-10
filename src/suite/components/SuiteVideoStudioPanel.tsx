import React, { useState, useRef, useEffect } from 'react';
import {
  Film,
  Sparkles,
  Play,
  Download,
  Copy,
  Check,
  ExternalLink,
  Loader2,
  Clapperboard,
  Wand2,
  MapPin,
  Building2,
} from 'lucide-react';
import {
  GalleryPhoto,
  SuiteItinerary,
  VideoStoryboardResult,
} from '../types';
import { useSuiteAuth } from '../context/SuiteAuthContext';
import { PRESET_GALLERY_PHOTOS } from '../data/presetGallery';

interface SuiteVideoStudioPanelProps {
  activeItinerary: SuiteItinerary | null;
  customPhotos: GalleryPhoto[];
}

type VideoTheme = 'emerald' | 'gold' | 'cinema';

const GOOGLE_VIDS_URL = 'https://vids.google.com';
const GOOGLE_FLOW_URL = 'https://labs.google/fx/tools/flow';

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export const SuiteVideoStudioPanel: React.FC<SuiteVideoStudioPanelProps> = ({
  activeItinerary,
  customPhotos,
}) => {
  const { suiteFetch, isOnline } = useSuiteAuth();

  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [secondsPerSlide, setSecondsPerSlide] = useState<number>(4);
  const [theme, setTheme] = useState<VideoTheme>('emerald');
  const [videoStyle, setVideoStyle] = useState('Cinematic Luxury Travel Documentary');
  const [musicMood, setMusicMood] = useState('Warm Tropical Acoustic & Strings');

  // Local Canvas Video Renderer state
  const [renderingVideo, setRenderingVideo] = useState(false);
  const [renderProgress, setRenderProgress] = useState(0);
  const [renderStatus, setRenderStatus] = useState('');
  const [renderError, setRenderError] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoExt, setVideoExt] = useState<'webm' | 'mp4'>('webm');

  // Google Vids & Google Flow AI Storyboard state
  const [generatingStoryboard, setGeneratingStoryboard] = useState(false);
  const [storyboardError, setStoryboardError] = useState<string | null>(null);
  const [storyboard, setStoryboard] = useState<VideoStoryboardResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const videoUrlRef = useRef<string | null>(null);
  useEffect(() => {
    return () => {
      if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current);
    };
  }, []);

  useEffect(() => {
    setStoryboard(null);
    setStoryboardError(null);
  }, [activeItinerary?.id]);

  const allPhotos = [...customPhotos, ...PRESET_GALLERY_PHOTOS];

  const resolveDayPhotoUrl = (dayIndex: number, photoId?: string, destination?: string): string => {
    if (photoId) {
      const exact = allPhotos.find((p) => p.id === photoId);
      if (exact?.imageUrl) return exact.imageUrl;
    }
    if (destination) {
      const destLower = destination.toLowerCase();
      const destMatch = allPhotos.find(
        (p) =>
          p.destination.toLowerCase().includes(destLower) ||
          destLower.includes(p.destination.toLowerCase())
      );
      if (destMatch?.imageUrl) return destMatch.imageUrl;
    }
    return PRESET_GALLERY_PHOTOS[dayIndex % PRESET_GALLERY_PHOTOS.length]?.imageUrl || '';
  };

  const handleCopyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      // Ignore clipboard failure
    }
  };

  const buildFallbackFlowPrompt = (day: SuiteItinerary['days'][number]) =>
    `Cinematic ${aspectRatio} travel film shot of ${day.destination}, Sri Lanka (${day.title}). Golden hour sunlight, slow sweeping aerial drone and stabilized gimbal motion highlighting ${day.morning.slice(0, 90)}. Luxury boutique atmosphere near ${day.accommodation}. Ultra crisp 4K color grading.`;

  const handleGenerateStoryboard = async () => {
    if (!activeItinerary) return;
    setGeneratingStoryboard(true);
    setStoryboardError(null);
    try {
      const res = await suiteFetch('/api/suite/ai/video-storyboard', {
        method: 'POST',
        body: JSON.stringify({
          itineraryId: activeItinerary.id,
          title: activeItinerary.title,
          overview: activeItinerary.overview,
          clientName: activeItinerary.clientName,
          days: activeItinerary.days,
          aspectRatio,
          style: videoStyle,
          musicMood,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Storyboard generation failed.');
      setStoryboard(data.storyboard);
    } catch (err: any) {
      setStoryboardError(err?.message || 'Unable to generate AI storyboard right now.');
    } finally {
      setGeneratingStoryboard(false);
    }
  };

  const handleRenderItineraryVideo = async () => {
    if (!activeItinerary || activeItinerary.days.length === 0) return;
    if (typeof MediaRecorder === 'undefined') {
      setRenderError('Your browser does not support in-browser video recording (MediaRecorder).');
      return;
    }

    setRenderingVideo(true);
    setRenderProgress(0);
    setRenderStatus('Preparing destination photos...');
    setRenderError(null);

    let activeStream: MediaStream | null = null;
    let activeRecorder: MediaRecorder | null = null;

    try {
      const width = aspectRatio === '16:9' ? 1280 : 720;
      const height = aspectRatio === '16:9' ? 720 : 1280;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Unable to initialize canvas rendering context.');

      // Preload slide photos
      const slideData = await Promise.all(
        activeItinerary.days.map(async (day, idx) => {
          const imgUrl = resolveDayPhotoUrl(idx, day.photoId, day.destination);
          const img = await loadImageElement(imgUrl);
          return { day, img };
        })
      );

      const accentHex =
        theme === 'gold' ? '#f59e0b' : theme === 'cinema' ? '#38bdf8' : '#10b981';

      // Prefer WebM VP9/VP8 codecs first for reliable Chromium MediaRecorder encoding, with MP4 fallback for Safari
      const candidates = [
        { mime: 'video/webm;codecs=vp9', ext: 'webm' as const },
        { mime: 'video/webm;codecs=vp8', ext: 'webm' as const },
        { mime: 'video/webm', ext: 'webm' as const },
        { mime: 'video/mp4', ext: 'mp4' as const },
      ];
      const supported = candidates.find(
        (c) => typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(c.mime)
      ) || {
        mime: '',
        ext: 'webm' as const,
      };

      const stream = canvas.captureStream(30);
      activeStream = stream;
      let recorder: MediaRecorder;
      try {
        recorder = supported.mime
          ? new MediaRecorder(stream, { mimeType: supported.mime, videoBitsPerSecond: 3_500_000 })
          : new MediaRecorder(stream);
      } catch {
        recorder = new MediaRecorder(stream);
      }
      activeRecorder = recorder;

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      const recordingDone = new Promise<Blob>((resolve, reject) => {
        recorder.onerror = () => reject(new Error('Video recording encountered an encoding error.'));
        recorder.onstop = () => {
          resolve(new Blob(chunks, { type: recorder.mimeType || supported.mime || 'video/webm' }));
        };
      });

      recorder.start(250);

      // Build sequence: Intro card (2.5s) + each day slide + Outro card (2.5s)
      const fps = 30;
      const introFrames = Math.round(2.5 * fps);
      const slideFrames = Math.max(60, Math.round(secondsPerSlide * fps));
      const outroFrames = Math.round(2.5 * fps);
      const totalFrames = introFrames + slideData.length * slideFrames + outroFrames;
      let frameIndex = 0;

      const waitFrame = () => new Promise((r) => setTimeout(r, 1000 / fps));

      const drawCoverImage = (img: HTMLImageElement | null, zoom: number, panX: number) => {
        ctx.fillStyle = '#020617';
        ctx.fillRect(0, 0, width, height);
        if (!img) return;
        const imgAspect = img.width / img.height;
        const canvasAspect = width / height;
        let drawW = width;
        let drawH = height;
        if (imgAspect > canvasAspect) {
          drawH = height * zoom;
          drawW = drawH * imgAspect;
        } else {
          drawW = width * zoom;
          drawH = drawW / imgAspect;
        }
        const offsetX = (width - drawW) / 2 + panX;
        const offsetY = (height - drawH) / 2;
        ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
      };

      // 1. Render Intro Title Card
      setRenderStatus('Rendering opening title sequence...');
      const heroImg = slideData[0]?.img || null;
      for (let f = 0; f < introFrames; f++) {
        const progress = f / introFrames;
        drawCoverImage(heroImg, 1.04 + progress * 0.06, -15 * progress);

        const grad = ctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, 'rgba(2, 6, 23, 0.72)');
        grad.addColorStop(0.5, 'rgba(2, 6, 23, 0.52)');
        grad.addColorStop(1, 'rgba(2, 6, 23, 0.88)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        const padX = aspectRatio === '16:9' ? 84 : 48;
        ctx.fillStyle = accentHex;
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText('HANSANA TOURS AND TRAVELS PVT LTD', padX, height * 0.36);

        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${aspectRatio === '16:9' ? 46 : 36}px sans-serif`;
        const titleLines = wrapCanvasText(ctx, activeItinerary.title, width - padX * 2).slice(0, 3);
        titleLines.forEach((line, li) => {
          ctx.fillText(line, padX, height * 0.44 + li * (aspectRatio === '16:9' ? 56 : 44));
        });

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '22px sans-serif';
        ctx.fillText(
          `Prepared for ${activeItinerary.clientName} · ${activeItinerary.days.length} Days · ${activeItinerary.pax} Guests`,
          padX,
          height * 0.68
        );

        frameIndex++;
        setRenderProgress(Math.round((frameIndex / totalFrames) * 100));
        await waitFrame();
      }

      // 2. Render Day Slides
      for (let idx = 0; idx < slideData.length; idx++) {
        const { day, img } = slideData[idx];
        setRenderStatus(`Rendering Day ${day.dayNumber}: ${day.destination}...`);
        const sceneMatch = storyboard?.scenes.find((s) => s.dayNumber === day.dayNumber);

        for (let f = 0; f < slideFrames; f++) {
          const t = f / slideFrames;
          const zoom = 1.03 + t * 0.08;
          const pan = (idx % 2 === 0 ? -1 : 1) * 24 * t;
          drawCoverImage(img, zoom, pan);

          const scrim = ctx.createLinearGradient(0, 0, 0, height);
          scrim.addColorStop(0, 'rgba(2, 6, 23, 0.65)');
          scrim.addColorStop(0.42, 'rgba(2, 6, 23, 0.12)');
          scrim.addColorStop(1, 'rgba(2, 6, 23, 0.92)');
          ctx.fillStyle = scrim;
          ctx.fillRect(0, 0, width, height);

          const padX = aspectRatio === '16:9' ? 68 : 42;

          // Top bar pill (dynamically sized to text width so long destinations never overflow)
          const badgeText = `DAY ${day.dayNumber} · ${day.destination.toUpperCase()}`;
          ctx.font = 'bold 16px sans-serif';
          const badgeWidth = Math.min(width - padX * 2 - 140, Math.max(150, ctx.measureText(badgeText).width + 24));
          ctx.fillStyle = accentHex;
          ctx.fillRect(padX, 46, badgeWidth, 34);
          ctx.fillStyle = '#020617';
          ctx.fillText(badgeText, padX + 12, 69, badgeWidth - 24);

          ctx.save();
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.font = '15px sans-serif';
          ctx.textAlign = 'right';
          ctx.fillText(activeItinerary.referenceCode, width - padX, 68);
          ctx.restore();

          // Bottom narrative panel
          const headlineY = height - (aspectRatio === '16:9' ? 175 : 250);
          ctx.fillStyle = '#ffffff';
          ctx.font = `bold ${aspectRatio === '16:9' ? 34 : 28}px sans-serif`;
          const headLines = wrapCanvasText(
            ctx,
            sceneMatch?.headline || day.title,
            width - padX * 2
          ).slice(0, 2);
          headLines.forEach((line, li) => {
            ctx.fillText(line, padX, headlineY + li * 40);
          });

          ctx.fillStyle = '#e2e8f0';
          ctx.font = '19px sans-serif';
          const captionText =
            sceneMatch?.onScreenCaption ||
            `${day.morning.slice(0, 105)}${day.morning.length > 105 ? '...' : ''}`;
          const capLines = wrapCanvasText(ctx, captionText, width - padX * 2).slice(0, 2);
          const captionBaseY = headlineY + Math.max(1, headLines.length) * 40 + 8;
          capLines.forEach((line, li) => {
            ctx.fillText(line, padX, captionBaseY + li * 26);
          });

          ctx.fillStyle = accentHex;
          ctx.font = 'bold 16px sans-serif';
          ctx.fillText(
            `Stay: ${day.accommodation}  ·  ${day.meals}  ·  ${day.transport}`,
            padX,
            height - 38
          );

          frameIndex++;
          setRenderProgress(Math.round((frameIndex / totalFrames) * 100));
          await waitFrame();
        }
      }

      // 3. Render Outro Card
      setRenderStatus('Finalizing video encoding...');
      for (let f = 0; f < outroFrames; f++) {
        ctx.fillStyle = '#020617';
        ctx.fillRect(0, 0, width, height);

        const padX = aspectRatio === '16:9' ? 84 : 48;
        ctx.fillStyle = accentHex;
        ctx.font = 'bold 22px sans-serif';
        ctx.fillText('BESPOKE SRI LANKA PRIVATE CIRCUITS', padX, height * 0.4);

        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${aspectRatio === '16:9' ? 44 : 34}px sans-serif`;
        ctx.fillText('Hansana Tours And Travels PVT LTD', padX, height * 0.49);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '20px sans-serif';
        ctx.fillText(
          `${activeItinerary.referenceCode} · Tailored Private Chauffeur-Guided Luxury`,
          padX,
          height * 0.58
        );

        frameIndex++;
        setRenderProgress(Math.round((frameIndex / totalFrames) * 100));
        await waitFrame();
      }

      recorder.stop();
      const blob = await recordingDone;
      if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current);
      const nextUrl = URL.createObjectURL(blob);
      videoUrlRef.current = nextUrl;
      setVideoUrl(nextUrl);
      const actualExt = blob.type.includes('mp4') ? 'mp4' : supported.ext;
      setVideoExt(actualExt);
      setRenderStatus('Video ready to play or upload into Google Vids!');
    } catch (err: any) {
      setRenderError(err?.message || 'Unable to render itinerary video.');
    } finally {
      if (activeRecorder && activeRecorder.state !== 'inactive') {
        try {
          activeRecorder.stop();
        } catch {
          // Ignore stop cleanup error
        }
      }
      if (activeStream) {
        activeStream.getTracks().forEach((track) => track.stop());
      }
      setRenderingVideo(false);
    }
  };

  if (!activeItinerary) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-xs text-slate-500">
        Select or create an itinerary under Circuits & Formats first to generate itinerary videos.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Studio Header & External Platform Connectors */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2">
              <Film className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Itinerary Video Studio · Google Vids & Google Flow</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Render a playable itinerary presentation video right here from your destination photos, or generate scene-by-scene scripts & Veo prompts for Google Vids and Google Flow
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={GOOGLE_VIDS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white text-xs font-semibold"
            >
              <Clapperboard className="w-3.5 h-3.5 text-emerald-400" />
              <span>Open Google Vids</span>
              <ExternalLink className="w-3 h-3 opacity-70" />
            </a>
            <a
              href={GOOGLE_FLOW_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Open Google Flow (Veo)</span>
              <ExternalLink className="w-3 h-3 opacity-80" />
            </a>
          </div>
        </div>

        {/* Active Itinerary Summary + Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800 items-end">
          <div className="lg:col-span-2">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Active Circuit ({activeItinerary.days.length} Scenes)
            </div>
            <div className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-bold truncate">
              {activeItinerary.referenceCode} · {activeItinerary.title}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold mb-1">Aspect Ratio</label>
            <select
              value={aspectRatio}
              onChange={(e) => setAspectRatio(e.target.value as '16:9' | '9:16')}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            >
              <option value="16:9">16:9 Widescreen (Google Vids / YouTube)</option>
              <option value="9:16">9:16 Vertical (Reels / Shorts)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold mb-1">Slide Duration & Theme</label>
            <div className="flex gap-1.5">
              <select
                value={secondsPerSlide}
                onChange={(e) => setSecondsPerSlide(Number(e.target.value))}
                className="w-20 px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              >
                <option value={3}>3s/day</option>
                <option value={4}>4s/day</option>
                <option value={5}>5s/day</option>
              </select>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as VideoTheme)}
                className="flex-1 px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              >
                <option value="emerald">Emerald</option>
                <option value="gold">Ceylon Gold</option>
                <option value="cinema">Sky Cinema</option>
              </select>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleRenderItineraryVideo}
              disabled={renderingVideo}
              className="w-full py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {renderingVideo ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              <span>{renderingVideo ? `Rendering ${renderProgress}%` : 'Create Video Now'}</span>
            </button>
          </div>
        </div>

        {renderingVideo && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
              <span>{renderStatus}</span>
              <span className="font-bold tabular-nums">{renderProgress}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-emerald-600 transition-all duration-150"
                style={{ width: `${renderProgress}%` }}
              />
            </div>
          </div>
        )}

        {renderError && <p className="text-xs text-rose-600 dark:text-rose-400">{renderError}</p>}

        {videoUrl && (
          <div className="p-4 rounded-2xl border border-emerald-500/40 bg-slate-950 text-white space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-emerald-400">{renderStatus}</div>
              <div className="flex items-center gap-2">
                <a
                  href={videoUrl}
                  download={`${activeItinerary.referenceCode.toLowerCase()}-itinerary-video.${videoExt}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Video (.{videoExt})</span>
                </a>
                <a
                  href={GOOGLE_VIDS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-xs font-semibold"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Import in Google Vids</span>
                </a>
              </div>
            </div>
            <video
              src={videoUrl}
              controls
              className="w-full max-h-[420px] rounded-xl bg-black mx-auto"
            />
          </div>
        )}
      </div>

      {/* Google Vids Script + Google Flow Scene-by-Scene Prompt Builder */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>AI Storyboard for Google Vids & Google Flow Prompts</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Generate a client voiceover script for Google Vids and cinematic scene prompts ready to paste into Google Flow
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={videoStyle}
              onChange={(e) => setVideoStyle(e.target.value)}
              placeholder="Visual style"
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs w-56"
            />
            <input
              type="text"
              value={musicMood}
              onChange={(e) => setMusicMood(e.target.value)}
              placeholder="Music mood"
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs w-48"
            />
            <button
              type="button"
              onClick={handleGenerateStoryboard}
              disabled={generatingStoryboard || !isOnline}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
            >
              {generatingStoryboard ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>
                {generatingStoryboard ? 'Generating Storyboard...' : 'Generate Script & Flow Prompts'}
              </span>
            </button>
          </div>
        </div>

        {storyboardError && (
          <p className="text-xs text-rose-600 dark:text-rose-400">{storyboardError}</p>
        )}

        {storyboard && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    {storyboard.videoTitle}
                  </div>
                  <div className="text-[11px] text-emerald-600 dark:text-emerald-400">
                    {storyboard.tagline} · Music: {storyboard.musicMood}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyText(storyboard.narrationScript, 'vids-script')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold cursor-pointer shrink-0"
                >
                  {copiedKey === 'vids-script' ? (
                    <Check className="w-3 h-3" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>
                    {copiedKey === 'vids-script' ? 'Copied Script!' : 'Copy Google Vids Script'}
                  </span>
                </button>
              </div>
              <div className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed max-h-56 overflow-y-auto">
                {storyboard.narrationScript}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  Google Vids Production Outline
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyText(storyboard.googleVidsOutline, 'vids-outline')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold cursor-pointer"
                >
                  {copiedKey === 'vids-outline' ? (
                    <Check className="w-3 h-3 text-emerald-600" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>{copiedKey === 'vids-outline' ? 'Copied!' : 'Copy Outline'}</span>
                </button>
              </div>
              <div className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed max-h-56 overflow-y-auto">
                {storyboard.googleVidsOutline}
              </div>
            </div>
          </div>
        )}

        {/* Scene Cards (Always Available per Day — Enhanced when AI Storyboard is generated) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-2">
          {activeItinerary.days.map((day, idx) => {
            const scene = storyboard?.scenes.find((s) => s.dayNumber === day.dayNumber);
            const flowPrompt = scene?.googleFlowPrompt || buildFallbackFlowPrompt(day);
            const photoUrl = resolveDayPhotoUrl(idx, day.photoId, day.destination);

            return (
              <div
                key={day.dayNumber}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex flex-col justify-between gap-3"
              >
                <div className="flex gap-3">
                  {photoUrl && (
                    <img
                      src={photoUrl}
                      alt={day.destination}
                      className="w-20 h-20 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-slate-800"
                    />
                  )}
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span>
                        Scene {day.dayNumber} · {day.destination}
                        {scene ? ` · ${scene.durationSec}s` : ''}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {scene?.headline || day.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 truncate">
                      <Building2 className="w-3 h-3 shrink-0" />
                      <span>{day.accommodation}</span>
                    </div>
                    {scene?.narration && (
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 italic line-clamp-2">
                        &ldquo;{scene.narration}&rdquo;
                      </p>
                    )}
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                      Google Flow Video Prompt
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopyText(flowPrompt, `flow-${day.dayNumber}`)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold cursor-pointer"
                      >
                        {copiedKey === `flow-${day.dayNumber}` ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>
                          {copiedKey === `flow-${day.dayNumber}` ? 'Copied!' : 'Copy Prompt'}
                        </span>
                      </button>
                      <a
                        href={GOOGLE_FLOW_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-[10px] font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Flow</span>
                      </a>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">
                    {flowPrompt}
                  </p>
                  {scene?.googleVidsCue && (
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                      Google Vids Cue: {scene.googleVidsCue}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

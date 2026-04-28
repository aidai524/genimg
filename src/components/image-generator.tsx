"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  FOUR_K_SUPPORTED_SIZES,
  IMAGE_RESOLUTIONS,
  IMAGE_SIZES,
  type ImageResolution,
  type ImageSize,
  isUnsupported4kSize,
} from "@/lib/image-options";
import { getOrCreateClientId } from "@/lib/client-id";

const RATIO_OPTIONS = IMAGE_SIZES.filter((item) => item !== "auto");

type GenerateResponse = {
  id: string;
  status: string;
};

type UploadResponse = {
  url: string;
};

type SuggestPromptResponse = {
  prompt: string;
};

async function readJsonOrThrow<T>(response: Response): Promise<T> {
  const body = (await response.json()) as unknown;

  if (!response.ok) {
    const message =
      body &&
      typeof body === "object" &&
      "error" in body &&
      typeof body.error === "string"
        ? body.error
        : "Request failed.";

    throw new Error(message);
  }

  return body as T;
}

export function ImageGenerator() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [prompt, setPrompt] = useState("");
  const [size, setSize] = useState<ImageSize>("1:1");
  const [resolution, setResolution] = useState<ImageResolution>("1k");
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isInvalid4k = isUnsupported4kSize(size, resolution);
  const canSubmit = prompt.trim().length > 0 && !isSubmitting && !isInvalid4k;
  const canSuggest = prompt.trim().length > 0 && !isSuggesting;
  const previewUrl = useMemo(
    () => (referenceFile ? URL.createObjectURL(referenceFile) : null),
    [referenceFile],
  );

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  async function uploadReferenceImage() {
    if (!referenceFile) {
      return [];
    }

    const formData = new FormData();
    formData.append("file", referenceFile);

    const response = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });
    const uploaded = await readJsonOrThrow<UploadResponse>(response);

    return [uploaded.url];
  }

  async function handleSuggestPrompt() {
    if (!canSuggest) {
      return;
    }

    setIsSuggesting(true);
    setError(null);

    try {
      const response = await fetch("/api/suggest-prompt", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          clientId: getOrCreateClientId(),
          prompt: prompt.trim(),
        }),
      });
      const suggestion = await readJsonOrThrow<SuggestPromptResponse>(response);

      setPrompt(suggestion.prompt);
    } catch (suggestError) {
      setError(suggestError instanceof Error ? suggestError.message : "AI suggestion failed.");
    } finally {
      setIsSuggesting(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canSubmit) {
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const referenceImageUrls = await uploadReferenceImage();
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: prompt.trim(),
          size,
          resolution,
          referenceImageUrls,
        }),
      });
      const generated = await readJsonOrThrow<GenerateResponse>(response);

      router.push(`/tasks/${generated.id}`);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Generation failed.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#fbfbfd] text-slate-950">
      <header className="h-14 border-b border-slate-200/80 bg-white/95 shadow-[0_1px_12px_rgba(15,23,42,0.03)]">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-950 text-white">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
                <path
                  fill="currentColor"
                  d="M12 3.5 14.1 8l4.9.7-3.5 3.4.8 4.9L12 14.7 7.7 17l.8-4.9L5 8.7 9.9 8 12 3.5Z"
                />
              </svg>
            </div>
            <span className="text-base font-semibold tracking-tight">AI Image Studio</span>
          </div>

          <nav className="hidden h-full items-center gap-12 text-sm text-slate-500 md:flex">
            <a className="flex h-full items-center border-b-2 border-indigo-500 px-3 font-medium text-indigo-600" href="#">
              创作
            </a>
            <Link className="flex h-full items-center px-3 transition hover:text-slate-900" href="/tasks">
              历史任务
            </Link>
            <a className="flex h-full items-center px-3 transition hover:text-slate-900" href="#">
              设置
            </a>
          </nav>

          <div className="flex items-center gap-4 text-slate-500">
            <button type="button" className="hidden rounded-lg bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-600 sm:block">
              ✨ 升级 Pro
            </button>
            <button type="button" className="hidden text-xl leading-none sm:block">☼</button>
            <button type="button" className="hidden text-sm sm:block">?</button>
            <button type="button" className="hidden text-sm sm:block">♧</button>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-amber-100 to-slate-200 text-sm ring-1 ring-slate-200">
              👤
            </div>
          </div>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="mx-auto max-w-5xl px-4 py-8">
        <div className="mx-auto max-w-5xl">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-indigo-500">✣</span>
                <h1 className="text-sm font-semibold">描述你的想法</h1>
              </div>
              <span className="text-xs text-slate-400">{prompt.length} 字</span>
            </div>

            <div className="rounded-xl border border-indigo-200 bg-white shadow-[0_0_0_3px_rgba(99,102,241,0.04)]">
              <textarea
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                placeholder="一只橘猫穿着白色西装站在香港夜景前，温暖的室内，电影感，柔和光线，浅景深"
                rows={5}
                className="h-28 w-full resize-none rounded-t-xl bg-transparent px-4 py-3 text-sm leading-6 text-slate-900 outline-none placeholder:text-slate-400"
              />
              <div className="flex items-center justify-between border-t border-slate-100 px-3 py-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowSettings((current) => !current)}
                    aria-expanded={showSettings}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs transition ${
                      showSettings
                        ? "border-indigo-200 bg-indigo-50 text-indigo-600"
                        : "border-slate-200 bg-white text-slate-500 hover:border-indigo-200 hover:text-indigo-600"
                    }`}
                  >
                    ☷
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSettings((current) => !current)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs transition ${
                      showSettings
                        ? "border-indigo-200 bg-indigo-50 text-indigo-600"
                        : "border-slate-200 bg-white text-slate-500 hover:border-indigo-200 hover:text-indigo-600"
                    }`}
                  >
                    {size}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSettings((current) => !current)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs uppercase transition ${
                      showSettings
                        ? "border-indigo-200 bg-indigo-50 text-indigo-600"
                        : "border-slate-200 bg-white text-slate-500 hover:border-indigo-200 hover:text-indigo-600"
                    }`}
                  >
                    {resolution}
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSuggestPrompt}
                    disabled={!canSuggest}
                    className="rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-600 transition hover:bg-indigo-100 disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400"
                  >
                    ✨ {isSuggesting ? "优化中..." : "AI 建议"}
                  </button>
                  <button
                    type="submit"
                    disabled={!canSubmit}
                    className="inline-flex h-8 min-w-[128px] items-center justify-center rounded-lg bg-indigo-600 px-5 text-xs font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
                  >
                    {isSubmitting ? "提交中..." : "立即生成"}
                    <span className="ml-4 text-[10px] opacity-70">⌘↵</span>
                  </button>
                </div>
              </div>
            </div>

            {error ? (
              <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
            ) : null}

            {showSettings ? (
              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
                <div>
                  <div className="mb-2 flex items-center gap-2">
                    <h2 className="text-sm font-semibold">参考图</h2>
                    <span className="text-xs text-slate-400">可选</span>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(event) => setReferenceFile(event.target.files?.[0] ?? null)}
                    className="hidden"
                  />
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex h-[76px] w-[184px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white text-xs text-indigo-500 transition hover:border-indigo-200 hover:bg-indigo-50/60"
                    >
                      <span className="text-lg">＋</span>
                      <span className="mt-1 font-medium">上传参考图</span>
                      <span className="mt-1 text-[10px] text-slate-400">支持 JPG / PNG，≤ 20MB</span>
                    </button>
                    {previewUrl ? (
                      <div className="relative h-[76px] w-[184px] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-sm">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={previewUrl} alt="参考图预览" className="h-full w-full object-cover" />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent p-2 text-white">
                          <p className="truncate text-xs font-medium">{referenceFile?.name}</p>
                          <p className="text-[10px] text-white/70">1.2MB</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setReferenceFile(null)}
                          className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/55 text-xs text-white"
                        >
                          ×
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="mt-5">
                  <h2 className="mb-2 text-sm font-semibold">比例</h2>
                  <div
                    className="grid overflow-hidden rounded-lg border border-slate-200"
                    style={{
                      gridTemplateColumns: `repeat(${RATIO_OPTIONS.length}, minmax(0, 1fr))`,
                    }}
                  >
                    {RATIO_OPTIONS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setSize(option)}
                        className={`border-r border-slate-200 px-2 py-2 text-xs last:border-r-0 ${
                          size === option
                            ? "bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-200"
                            : "bg-white text-slate-500 hover:bg-slate-50"
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-5">
                  <h2 className="mb-2 text-sm font-semibold">分辨率</h2>
                  <div className="grid max-w-[360px] grid-cols-3 overflow-hidden rounded-xl border border-slate-200">
                    {IMAGE_RESOLUTIONS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setResolution(option)}
                        className={`border-r border-slate-200 px-4 py-3 text-center last:border-r-0 ${
                          resolution === option
                            ? "bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-200"
                            : "bg-white text-slate-500 hover:bg-slate-50"
                        }`}
                      >
                        <span className="block text-sm font-semibold uppercase">{option}</span>
                        <span className="mt-1 block text-[10px] text-slate-400">
                          {option === "1k" ? "1024px" : option === "2k" ? "2048px" : "4096px"}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between rounded-xl border border-amber-100 bg-amber-50 px-3 py-2 text-xs text-amber-700">
                  <span>
                    ⓘ 4K 分辨率仅支持 16:9、9:16、2:1、1:2、21:9、9:21 比例
                  </span>
                  <button type="button" className="text-amber-600">查看详情⌄</button>
                </div>

                {isInvalid4k ? (
                  <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                    当前比例不支持 4K，请调整为 {FOUR_K_SUPPORTED_SIZES.join(" / ")}
                  </p>
                ) : null}
              </div>
            ) : null}
          </section>

        </div>

        <section className="mx-auto mt-4 max-w-5xl rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-indigo-500">✦</span>
              <h2 className="text-sm font-semibold">灵感示例</h2>
            </div>
            <button type="button" className="text-xs font-medium text-indigo-600">
              查看更多 ›
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            {[
              {
                title: "赛博城市",
                prompt: "Neon cyberpunk city at night, rain reflections, futuristic skyline",
                gradient: "from-fuchsia-500 via-indigo-500 to-cyan-500",
              },
              {
                title: "奇幻森林",
                prompt: "Magic forest with glowing spirits, soft mist, fantasy concept art",
                gradient: "from-emerald-700 via-teal-500 to-amber-300",
              },
              {
                title: "写真人像",
                prompt: "Portrait of a young woman in forest light, cinematic photography",
                gradient: "from-stone-500 via-amber-200 to-emerald-700",
              },
              {
                title: "极简产品",
                prompt: "Minimal architecture product render, clean geometry, soft light",
                gradient: "from-slate-200 via-zinc-100 to-slate-400",
              },
              {
                title: "未来科幻",
                prompt: "Spaceship flying through starfield, epic sci-fi cinematic scene",
                gradient: "from-slate-950 via-slate-700 to-indigo-300",
              },
              {
                title: "中国风",
                prompt: "Ink wash Chinese mountains, mist, river, monochrome landscape",
                gradient: "from-zinc-800 via-zinc-400 to-zinc-100",
              },
            ].map((example) => (
              <button
                key={example.title}
                type="button"
                onClick={() => setPrompt(example.prompt)}
                className={`relative h-24 overflow-hidden rounded-xl bg-gradient-to-br ${example.gradient} text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg`}
              >
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent p-3 text-white">
                  <p className="text-sm font-semibold">{example.title}</p>
                  <p className="mt-1 line-clamp-1 text-xs text-white/75">{example.prompt}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      </form>
    </div>
  );
}

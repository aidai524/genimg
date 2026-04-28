"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type TaskStatus = "submitted" | "processing" | "completed" | "failed";

type TaskDetails = {
  id: string;
  apimartTaskId: string;
  status: TaskStatus;
  progress: number;
  resultImageUrl: string | null;
  errorMessage: string | null;
  completedAt: string | null;
  prompt: string;
  size: string;
  resolution: string;
  referenceImageUrls: string[];
  createdAt: string;
  updatedAt: string;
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

function getStatusLabel(status?: TaskStatus) {
  if (status === "completed") {
    return "已完成";
  }

  if (status === "failed") {
    return "生成失败";
  }

  if (status === "processing") {
    return "生成中";
  }

  if (status === "submitted") {
    return "已提交";
  }

  return "加载中";
}

export function TaskView({ taskId }: { taskId: string }) {
  const [task, setTask] = useState<TaskDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isTerminal = task?.status === "completed" || task?.status === "failed";
  const progressValue = useMemo(() => {
    if (task?.status === "completed") {
      return 100;
    }

    return Math.max(task?.progress ?? 0, task ? 8 : 0);
  }, [task]);

  useEffect(() => {
    let isMounted = true;
    let timeoutId: number | undefined;

    async function fetchTask() {
      try {
        const response = await fetch(`/api/tasks/${taskId}`);
        const nextTask = await readJsonOrThrow<TaskDetails>(response);

        if (!isMounted) {
          return;
        }

        setTask(nextTask);
        setError(null);

        if (nextTask.status !== "completed" && nextTask.status !== "failed") {
          timeoutId = window.setTimeout(fetchTask, 4000);
        }
      } catch (fetchError) {
        if (!isMounted) {
          return;
        }

        setError(fetchError instanceof Error ? fetchError.message : "Task polling failed.");
        timeoutId = window.setTimeout(fetchTask, 6000);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    fetchTask();

    return () => {
      isMounted = false;

      if (timeoutId) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [taskId]);

  return (
    <div className="min-h-screen bg-[#fbfbfd] text-slate-950">
      <header className="h-14 border-b border-slate-200/80 bg-white/95 shadow-[0_1px_12px_rgba(15,23,42,0.03)]">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-5">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-950 text-white">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
                <path
                  fill="currentColor"
                  d="M12 3.5 14.1 8l4.9.7-3.5 3.4.8 4.9L12 14.7 7.7 17l.8-4.9L5 8.7 9.9 8 12 3.5Z"
                />
              </svg>
            </div>
            <span className="text-base font-semibold tracking-tight">AI Image Studio</span>
          </Link>

          <Link
            href="/"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-indigo-200 hover:text-indigo-600"
          >
            新建生成
          </Link>
          <Link
            href="/tasks"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-indigo-200 hover:text-indigo-600"
          >
            历史任务
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-indigo-500">
              Generation Task
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight">
              当前任务
            </h1>
          </div>
          <span className="rounded-full bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-600">
            {getStatusLabel(task?.status)}
          </span>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,0.62fr)_minmax(360px,0.38fr)]">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold">生成画布</h2>
              <span className="text-xs text-slate-400">
                {task?.apimartTaskId ?? taskId}
              </span>
            </div>

            <div className="flex min-h-[520px] items-center justify-center overflow-hidden rounded-2xl border border-dashed border-slate-200 bg-slate-50/60">
              {task?.resultImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={task.resultImageUrl}
                  alt="生成结果"
                  className="max-h-[520px] w-full object-contain"
                />
              ) : (
                <div className="px-6 text-center">
                  <div className="mx-auto mb-6 flex h-28 w-44 items-center justify-center rounded-3xl bg-gradient-to-br from-indigo-50 via-white to-violet-50 shadow-sm">
                    <span className="text-5xl text-indigo-400">✦</span>
                  </div>
                  <p className="text-base font-semibold text-slate-700">
                    {isLoading ? "正在读取任务..." : getStatusLabel(task?.status)}
                  </p>
                  <p className="mt-2 max-w-md text-sm leading-6 text-slate-400">
                    你可以停留在此页面查看生成过程。任务完成后，结果会自动显示在这里。
                  </p>
                </div>
              )}
            </div>

            {task?.resultImageUrl ? (
              <a
                href={task.resultImageUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
              >
                打开原图
              </a>
            ) : null}
          </section>

          <aside className="space-y-4">
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold">任务进度</h2>
                <span className="text-xs text-slate-400">{progressValue}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-indigo-500 transition-all"
                  style={{ width: `${progressValue}%` }}
                />
              </div>
              <p className="mt-3 text-sm text-slate-500">
                {task?.status === "completed"
                  ? "生成完成，可以查看结果。"
                  : task?.status === "failed"
                    ? task.errorMessage ?? "任务失败，请返回首页调整提示词后重试。"
                    : "生成中，请保持此页面打开，系统会自动刷新状态。"}
              </p>
              {error ? (
                <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </p>
              ) : null}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
              <h2 className="text-sm font-semibold">任务参数</h2>
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-slate-400">比例</span>
                  <span className="font-medium text-slate-700">{task?.size ?? "-"}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-400">分辨率</span>
                  <span className="font-medium uppercase text-slate-700">{task?.resolution ?? "-"}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-400">创建时间</span>
                  <span className="text-right font-medium text-slate-700">
                    {task?.createdAt ? new Date(task.createdAt).toLocaleString() : "-"}
                  </span>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
              <h2 className="text-sm font-semibold">提示词</h2>
              <p className="mt-3 max-h-52 overflow-auto rounded-xl bg-slate-50 p-3 text-sm leading-6 text-slate-600">
                {task?.prompt ?? "Loading..."}
              </p>
            </section>

            {task?.referenceImageUrls.length ? (
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
                <h2 className="text-sm font-semibold">参考图</h2>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {task.referenceImageUrls.map((url) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={url}
                      src={url}
                      alt="参考图"
                      className="aspect-square rounded-xl object-cover"
                    />
                  ))}
                </div>
              </section>
            ) : null}

            {isTerminal ? (
              <Link
                href="/"
                className="block rounded-2xl border border-indigo-100 bg-indigo-50 p-4 text-center text-sm font-semibold text-indigo-600 transition hover:bg-indigo-100"
              >
                再生成一张
              </Link>
            ) : null}
          </aside>
        </div>
      </main>
    </div>
  );
}

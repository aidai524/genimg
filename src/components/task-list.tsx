"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { getOrCreateClientId } from "@/lib/client-id";

type TaskListItem = {
  id: string;
  prompt: string;
  size: string;
  resolution: string;
  status: string;
  progress: number;
  resultImageUrl: string | null;
  errorMessage: string | null;
  createdAt: string;
  completedAt: string | null;
  referenceImageUrls: string[];
};

type TaskListResponse = {
  tasks: TaskListItem[];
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

function getStatusLabel(status: string) {
  if (status === "completed") {
    return "已完成";
  }

  if (status === "failed") {
    return "失败";
  }

  if (status === "processing") {
    return "生成中";
  }

  return "已提交";
}

export function TaskList() {
  const [tasks, setTasks] = useState<TaskListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchTasks() {
      try {
        const clientId = getOrCreateClientId();
        const response = await fetch(`/api/tasks?clientId=${encodeURIComponent(clientId)}`);
        const data = await readJsonOrThrow<TaskListResponse>(response);

        setTasks(data.tasks);
        setError(null);
      } catch (fetchError) {
        setError(fetchError instanceof Error ? fetchError.message : "Failed to load tasks.");
      } finally {
        setIsLoading(false);
      }
    }

    fetchTasks();
  }, []);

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

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-indigo-200 hover:text-indigo-600"
            >
              创作
            </Link>
            <span className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-600">
              历史任务
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-indigo-500">
              Task History
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight">
              历史任务
            </h1>
          </div>
          <Link
            href="/"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            新建生成
          </Link>
        </div>

        {error ? (
          <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
        ) : null}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
          {isLoading ? (
            <div className="p-8 text-center text-sm text-slate-400">正在加载历史任务...</div>
          ) : tasks.length ? (
            <div className="divide-y divide-slate-100">
              {tasks.map((task) => (
                <Link
                  key={task.id}
                  href={`/tasks/${task.id}`}
                  className="grid gap-4 p-4 transition hover:bg-slate-50 md:grid-cols-[96px_minmax(0,1fr)_160px]"
                >
                  <div className="flex h-20 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
                    {task.resultImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={task.resultImageUrl}
                        alt="生成结果"
                        className="h-full w-full object-cover"
                      />
                    ) : task.referenceImageUrls.at(0) ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={task.referenceImageUrls[0]}
                        alt="参考图"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-2xl text-indigo-200">✦</span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-600">
                        {getStatusLabel(task.status)}
                      </span>
                      <span className="text-xs text-slate-400">
                        {task.size} · {task.resolution}
                      </span>
                    </div>
                    <p className="line-clamp-2 text-sm leading-6 text-slate-700">{task.prompt}</p>
                    {task.errorMessage ? (
                      <p className="mt-2 line-clamp-1 text-xs text-red-500">{task.errorMessage}</p>
                    ) : null}
                  </div>

                  <div className="text-left text-xs text-slate-400 md:text-right">
                    <p>{new Date(task.createdAt).toLocaleString()}</p>
                    <p className="mt-2">进度 {task.status === "completed" ? 100 : task.progress}%</p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="p-10 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-indigo-50 text-2xl text-indigo-400">
                ✦
              </div>
              <p className="text-base font-semibold text-slate-700">还没有历史任务</p>
              <p className="mt-2 text-sm text-slate-400">生成第一张图片后，任务会出现在这里。</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

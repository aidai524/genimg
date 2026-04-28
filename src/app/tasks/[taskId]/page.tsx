import { TaskView } from "@/components/task-view";

type TaskPageProps = {
  params: Promise<{
    taskId: string;
  }>;
};

export default async function TaskPage({ params }: TaskPageProps) {
  const { taskId } = await params;

  return <TaskView taskId={taskId} />;
}

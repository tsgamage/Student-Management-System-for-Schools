import { TypographyH1, TypographyH2 } from "@/components/ui/typography";
import { IAcademicYear } from "@/features/academic-years";
import { IExamListItem } from "@/features/exams";
import { IGradeListItem } from "@/features/grades";
import { GraduationCapIcon, NotebookPenIcon } from "lucide-react";
import { idCache } from "@/lib/nuqs/id";
import { redirect } from "next/navigation";
import { Separator } from "@/components/shadcn/separator";
import { rpcClient } from "@/lib/orpc/client";
import { IStreamListItem } from "@/features/streams";
import EmptyState from "@/components/ui/empty-state";
import ExamCard from "./exam-card";
import ExamNewBtn from "./buttons/exam-new-btn";

export default async function ExamsDetails() {
  const gradeId = idCache.get("gradeId");
  const streamId = idCache.get("streamId");

  let activeYear: IAcademicYear | null = null;
  let grade: IGradeListItem | null = null;
  let stream: IStreamListItem | null = null;
  let exams: IExamListItem[] = [];

  const [gradeRes, activeYearRes] = await Promise.allSettled([
    gradeId ? rpcClient.grade.getListItemById({ gradeId }) : Promise.resolve(null),
    rpcClient.academicYear.getActiveYear(),
  ]);

  if (gradeRes.status === "rejected") {
    console.error("Failed to load grades:", gradeRes.reason);
    redirect("/setup/exams");
  }
  grade = gradeRes.value;

  if (activeYearRes.status === "rejected") {
    console.error("Failed to load active year:", activeYearRes.reason);
    redirect("/setup");
  }
  activeYear = activeYearRes.value;

  const [streamRes, examsRes] = await Promise.allSettled([
    grade?.useStreams && streamId ? rpcClient.stream.getListItemById({ streamId }) : Promise.resolve(null),
    gradeId ? rpcClient.exam.getList({ gradeId, streamId: streamId ?? undefined }) : Promise.resolve([]),
  ]);

  if (streamRes.status === "rejected") {
    console.error("Failed to load stream:", streamRes.reason);
    redirect("/setup/exams");
  }
  stream = streamRes.value;

  if (examsRes.status === "rejected") {
    console.error("Failed to load exams list:", examsRes.reason);
    redirect("/setup");
  }
  exams = examsRes.value;

  if (!grade) {
    return (
      <EmptyState
        icon={GraduationCapIcon}
        title="No grade selected"
        description="Please select a grade from the sidebar to view its exams."
      />
    );
  }

  return (
    <main className="flex-1 overflow-y-auto mx-auto w-full max-w-5xl space-y-6 px-8 py-8">
      <header className="flex items-start justify-between gap-4">
        <TypographyH1>
          {grade.name} {stream?.name ? stream.name : null}
        </TypographyH1>
        <ExamNewBtn grade={grade} stream={stream ?? undefined} />
      </header>
      <Separator />
      <TypographyH2>
        All Exams <span className="font-mono text-muted-foreground">({exams.length})</span>
      </TypographyH2>
      <section>
        {exams.length > 0 && (
          <div className="space-y-4">
            {exams.map((exam) => (
              <ExamCard key={exam.id} exam={exam} />
            ))}
          </div>
        )}

        {exams.length === 0 && (
          <EmptyState
            icon={NotebookPenIcon}
            title="No exams yet"
            description={`There are no exams for ${grade.name} in ${activeYear.name}.`}
          />
        )}
      </section>
    </main>
  );
}

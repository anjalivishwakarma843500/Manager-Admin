import { Card } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Calendar, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, initials } from "@/lib/auth";
import type { Project, Assignment, AppUser, TeamMember } from "@/lib/data";
import { toast } from "sonner";

const statusStyles: Record<string, string> = {
  planning: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  "in-progress": "bg-primary/10 text-primary",
  completed: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
};

const statusLabel: Record<string, string> = {
  planning: "Planning",
  "in-progress": "In progress",
  completed: "Completed",
};

interface Props {
  project: Project;
  assignments: Assignment[];
  appUsers: AppUser[];
  teamMembers: TeamMember[];
}

export function ProjectCard({ project, assignments, appUsers, teamMembers }: Props) {
  const { role, user } = useAuth();
  const isManager = role === "manager";

  const projAssign = assignments.filter((a) => a.project_id === project.id);
  const isAssignedUser = projAssign.some((a) => a.user_id === user?.id);
  const canEdit = isManager || isAssignedUser;

  const assignedDisplay = projAssign
    .map((a) => {
      if (a.user_id) {
        const u = appUsers.find((x) => x.id === a.user_id);
        return u ? { name: u.full_name, color: u.avatar_color } : null;
      }
      if (a.team_member_id) {
        const m = teamMembers.find((x) => x.id === a.team_member_id);
        return m ? { name: m.full_name, color: m.avatar_color } : null;
      }
      return null;
    })
    .filter(Boolean) as { name: string; color: string }[];

  const updateProgress = async (val: number) => {
    const status: Project["status"] =
      val >= 100 ? "completed" : val > 0 ? "in-progress" : "planning";
    const { error } = await supabase
      .from("projects")
      .update({ progress: val, status })
      .eq("id", project.id);
    if (error) toast.error(error.message);
  };

  const remove = async () => {
    const { error } = await supabase.from("projects").delete().eq("id", project.id);
    if (error) toast.error(error.message);
    else toast.success("Project deleted");
  };

  return (
    <Card className="group flex flex-col gap-4 p-5 transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-soft)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-semibold text-foreground">{project.name}</h3>
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
            {project.description || "No description"}
          </p>
        </div>
        {isManager && (
          <Button
            size="icon"
            variant="ghost"
            className="shrink-0 opacity-100 sm:opacity-0 transition-opacity sm:group-hover:opacity-100"
            onClick={remove}
            aria-label="Delete project"
          >
            <Trash2 className="h-4 w-4 text-muted-foreground" />
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className={`rounded-full px-2.5 py-1 font-medium ${statusStyles[project.status]}`}>
          {statusLabel[project.status] ?? project.status}
        </span>
        {project.due_date && (
          <span className="flex items-center gap-1 text-muted-foreground">
            <Calendar className="h-3.5 w-3.5" />
            {new Date(project.due_date).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </span>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Progress</span>
          <span className="font-semibold text-foreground">{project.progress}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${project.progress}%`, background: "var(--gradient-primary)" }}
          />
        </div>
        {canEdit ? (
          <Slider
            value={[project.progress]}
            min={0}
            max={100}
            step={5}
            onValueChange={(v) => updateProgress(v[0])}
            aria-label="Update progress"
          />
        ) : (
          <p className="text-xs text-muted-foreground">
            You can update progress only on projects you're assigned to.
          </p>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-border pt-3">
        <div className="flex -space-x-2">
          {assignedDisplay.slice(0, 4).map((m, i) => (
            <div
              key={i}
              title={m.name}
              className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-card text-xs font-semibold text-white"
              style={{ background: m.color }}
            >
              {initials(m.name)}
            </div>
          ))}
          {assignedDisplay.length > 4 && (
            <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-card bg-muted text-xs font-medium text-muted-foreground">
              +{assignedDisplay.length - 4}
            </div>
          )}
          {assignedDisplay.length === 0 && (
            <span className="text-xs text-muted-foreground">No members assigned</span>
          )}
        </div>
      </div>
    </Card>
  );
}

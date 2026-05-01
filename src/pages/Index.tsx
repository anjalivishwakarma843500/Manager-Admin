import { Link, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { useAuth, initials } from "@/lib/auth";
import { useProjects, useTeamMembers, useAppUsers, useAssignments } from "@/lib/data";
import { ProjectCard } from "@/components/ProjectCard";
import { AddProjectDialog } from "@/components/AddProjectDialog";
import { MembersDialog } from "@/components/MembersDialog";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { LayoutGrid, Shield, User, LogOut, Loader2 } from "lucide-react";

export default function Index() {
  const { session, loading, profile, role, signOut } = useAuth();
  const navigate = useNavigate();

  // Only fetch data when we actually have a session — otherwise RLS rejects
  // everything and the page shows nothing.
  const ready = !loading && !!session;

  useEffect(() => {
    if (!loading && !session) navigate("/auth", { replace: true });
  }, [session, loading, navigate]);

  const { projects, loading: projLoading } = useProjects(ready);
  const { members: teamMembers } = useTeamMembers(ready);
  const { users: appUsers } = useAppUsers(ready);
  const { assignments } = useAssignments(ready);

  if (loading || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const isManager = role === "manager";
  const totalPeople = appUsers.length + teamMembers.length;

  const stats = [
    { label: "Active", value: projects.filter((p) => p.status === "in-progress").length },
    { label: "Planning", value: projects.filter((p) => p.status === "planning").length },
    { label: "Completed", value: projects.filter((p) => p.status === "completed").length },
    { label: "People", value: totalPeople },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-card/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="flex min-w-0 items-center gap-2.5">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
              style={{ background: "var(--gradient-primary)" }}
            >
              <LayoutGrid className="h-5 w-5 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold leading-tight text-foreground">
                Projectly
              </h1>
              <p className="hidden truncate text-xs leading-tight text-muted-foreground sm:block">
                Team workspace
              </p>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <MembersDialog />
            {isManager && <AddProjectDialog />}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
                  style={{ background: profile?.avatar_color ?? "var(--gradient-primary)" }}
                  aria-label="Account menu"
                >
                  {initials(profile?.full_name ?? "?")}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="font-medium">{profile?.full_name}</div>
                  <div className="flex items-center gap-1 text-xs font-normal text-muted-foreground">
                    {isManager ? <Shield className="h-3 w-3" /> : <User className="h-3 w-3" />}
                    {isManager ? "Manager" : "Member"}
                    {profile?.position ? ` · ${profile.position}` : ""}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => signOut()}>
                  <LogOut className="mr-2 h-4 w-4" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <section className="mb-6 sm:mb-8">
          <h2 className="text-2xl font-bold text-foreground sm:text-3xl">
            {isManager
              ? `Welcome back, ${profile?.full_name?.split(" ")[0] ?? "Manager"}`
              : "Your projects"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {isManager
              ? "Create projects, manage your team, and keep work moving."
              : "Track and update progress on the projects you're part of."}
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="rounded-xl border border-border bg-card p-4">
                <div className="text-2xl font-bold text-foreground">{s.value}</div>
                <div className="text-xs text-muted-foreground">{s.label}</div>
              </div>
            ))}
          </div>
        </section>

        {projLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 p-10 text-center sm:p-16">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
              <LayoutGrid className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-foreground">No projects yet</h3>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {isManager
                ? "Click 'New Project' to create your first one."
                : "Ask your manager to create a project."}
            </p>
            {isManager && (
              <div className="mt-5">
                <AddProjectDialog />
              </div>
            )}
          </div>
        ) : (
          <div className="grid gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((p) => (
              <ProjectCard
                key={p.id}
                project={p}
                assignments={assignments}
                appUsers={appUsers}
                teamMembers={teamMembers}
              />
            ))}
          </div>
        )}
      </main>

      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        Built with Lovable
      </footer>
    </div>
  );
}

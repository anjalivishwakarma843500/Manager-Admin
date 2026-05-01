import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useAppUsers, useTeamMembers } from "@/lib/data";
import { toast } from "sonner";

export function AddProjectDialog() {
  const { user } = useAuth();
  const { users } = useAppUsers();
  const { members: teamMembers } = useTeamMembers();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [userIds, setUserIds] = useState<string[]>([]);
  const [teamIds, setTeamIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setName("");
    setDescription("");
    setDueDate("");
    setUserIds([]);
    setTeamIds([]);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const { data: created, error } = await supabase
        .from("projects")
        .insert({
          name: name.trim(),
          description: description.trim(),
          status: "planning",
          progress: 0,
          due_date: dueDate || null,
          created_by: user?.id ?? null,
        })
        .select()
        .single();
      if (error) throw error;

      // Auto-include the creating manager so they can edit later
      const allUserIds = Array.from(new Set([...userIds, user?.id].filter(Boolean) as string[]));

      const rows = [
        ...allUserIds.map((id) => ({ project_id: created.id, user_id: id })),
        ...teamIds.map((id) => ({ project_id: created.id, team_member_id: id })),
      ];
      if (rows.length > 0) {
        const { error: pmErr } = await supabase.from("project_members").insert(rows);
        if (pmErr) throw pmErr;
      }
      toast.success("Project created");
      reset();
      setOpen(false);
    } catch (err: any) {
      toast.error(err?.message ?? "Could not create project");
    } finally {
      setBusy(false);
    }
  };

  const allAssignable = [
    ...users.map((u) => ({
      id: u.id,
      kind: "user" as const,
      name: u.full_name,
      meta: u.role === "manager" ? "Manager" : u.position || "Member",
    })),
    ...teamMembers.map((m) => ({
      id: m.id,
      kind: "team" as const,
      name: m.full_name,
      meta: m.position,
    })),
  ];

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="hero" className="gap-2">
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">New Project</span>
          <span className="sm:hidden">New</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Create new project</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Project name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Marketing Campaign Q3"
              required
              autoFocus
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="desc">Description</Label>
            <Textarea
              id="desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this project about?"
              rows={3}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="due">Due date</Label>
            <Input id="due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Assign people</Label>
            <div className="grid max-h-48 grid-cols-1 gap-1 overflow-y-auto rounded-lg border border-border p-2 sm:grid-cols-2">
              {allAssignable.length === 0 && (
                <p className="col-span-full p-3 text-center text-xs text-muted-foreground">
                  No people yet — add team members from the Members panel.
                </p>
              )}
              {allAssignable.map((p) => {
                const checked =
                  p.kind === "user" ? userIds.includes(p.id) : teamIds.includes(p.id);
                return (
                  <label
                    key={`${p.kind}-${p.id}`}
                    className="flex cursor-pointer items-center gap-2 rounded-md p-2 hover:bg-muted"
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(c) => {
                        if (p.kind === "user") {
                          setUserIds((ids) =>
                            c ? [...ids, p.id] : ids.filter((x) => x !== p.id),
                          );
                        } else {
                          setTeamIds((ids) =>
                            c ? [...ids, p.id] : ids.filter((x) => x !== p.id),
                          );
                        }
                      }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{p.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">{p.meta}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="hero" disabled={busy}>
              {busy ? "Creating…" : "Create project"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

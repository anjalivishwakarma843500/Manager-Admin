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
import { Users, Trash2, UserPlus, Shield } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, initials } from "@/lib/auth";
import { useAppUsers, useTeamMembers, pickColor } from "@/lib/data";
import { toast } from "sonner";

export function MembersDialog() {
  const { role } = useAuth();
  const { users } = useAppUsers();
  const { members: teamMembers } = useTeamMembers();
  const isManager = role === "manager";
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [position, setPosition] = useState("");
  const [busy, setBusy] = useState(false);

  const totalCount = users.length + teamMembers.length;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !position.trim()) {
      toast.error("Name and position are required");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.from("team_members").insert({
        full_name: name.trim(),
        position: position.trim(),
        email: email.trim() || null,
        avatar_color: pickColor(teamMembers.length),
      });
      if (error) throw error;
      toast.success("Member added");
      setName("");
      setEmail("");
      setPosition("");
      setAdding(false);
    } catch (err: any) {
      toast.error(err?.message ?? "Could not add member");
    } finally {
      setBusy(false);
    }
  };

  const removeTeamMember = async (id: string) => {
    const { error } = await supabase.from("team_members").delete().eq("id", id);
    if (error) toast.error(error.message);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Users className="h-4 w-4" />
          <span className="hidden sm:inline">Members</span>
          <span className="ml-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
            {totalCount}
          </span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Team Members</DialogTitle>
        </DialogHeader>

        <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
          {users.map((u) => (
            <div
              key={`u-${u.id}`}
              className="flex items-center gap-3 rounded-lg border border-border p-3"
            >
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
                style={{ background: u.avatar_color }}
              >
                {initials(u.full_name)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="truncate font-medium text-foreground">{u.full_name}</span>
                  {u.role === "manager" && (
                    <span className="flex items-center gap-1 rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                      <Shield className="h-2.5 w-2.5" /> Manager
                    </span>
                  )}
                </div>
                <div className="truncate text-xs text-muted-foreground">
                  {u.position || (u.role === "manager" ? "Manager" : "Member")}
                </div>
              </div>
            </div>
          ))}
          {teamMembers.map((m) => (
            <div
              key={`t-${m.id}`}
              className="flex items-center gap-3 rounded-lg border border-border p-3"
            >
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
                style={{ background: m.avatar_color }}
              >
                {initials(m.full_name)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium text-foreground">{m.full_name}</div>
                <div className="truncate text-xs text-muted-foreground">
                  {m.position}
                  {m.email ? ` · ${m.email}` : ""}
                </div>
              </div>
              {isManager && (
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => removeTeamMember(m.id)}
                  aria-label="Remove member"
                >
                  <Trash2 className="h-4 w-4 text-muted-foreground" />
                </Button>
              )}
            </div>
          ))}

          {totalCount === 0 && (
            <p className="p-6 text-center text-sm text-muted-foreground">No members yet.</p>
          )}
        </div>

        {isManager &&
          (adding ? (
            <form onSubmit={submit} className="space-y-3 rounded-lg border border-border bg-muted/30 p-4">
              <div className="space-y-1.5">
                <Label htmlFor="mname">Name</Label>
                <Input
                  id="mname"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jane Doe"
                  required
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="mpos">Position</Label>
                  <Input
                    id="mpos"
                    value={position}
                    onChange={(e) => setPosition(e.target.value)}
                    placeholder="Designer"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="memail">Email (optional)</Label>
                  <Input
                    id="memail"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jane@team.io"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setAdding(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={busy}>
                  {busy ? "Adding…" : "Add"}
                </Button>
              </div>
            </form>
          ) : (
            <DialogFooter>
              <Button onClick={() => setAdding(true)} className="w-full gap-2 sm:w-auto">
                <UserPlus className="h-4 w-4" /> Add member
              </Button>
            </DialogFooter>
          ))}
        {!isManager && (
          <p className="text-center text-xs text-muted-foreground">
            Only Managers can add or remove team members.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

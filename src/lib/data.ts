import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export type Status = "planning" | "in-progress" | "completed";

export interface Project {
  id: string;
  name: string;
  description: string;
  status: Status;
  progress: number;
  due_date: string | null;
  created_by: string | null;
  created_at: string;
}

export interface TeamMember {
  id: string;
  full_name: string;
  position: string;
  email: string | null;
  avatar_color: string;
}

export interface AppUser {
  id: string;
  full_name: string;
  position: string | null;
  avatar_color: string;
  role: "manager" | "member" | null;
}

export interface Assignment {
  id: string;
  project_id: string;
  user_id: string | null;
  team_member_id: string | null;
}

const COLORS = [
  "hsl(0 75% 60%)",
  "hsl(145 55% 50%)",
  "hsl(200 70% 55%)",
  "hsl(295 60% 60%)",
  "hsl(35 85% 55%)",
  "hsl(330 70% 60%)",
];

export function pickColor(seed: number) {
  return COLORS[seed % COLORS.length];
}

function useRealtimeList<T>(
  table: string,
  loader: () => Promise<T[]>,
  enabled: boolean,
) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!enabled) return;
    const data = await loader();
    setItems(data);
    setLoading(false);
  }, [enabled, loader]);

  useEffect(() => {
    if (!enabled) {
      setItems([]);
      setLoading(false);
      return;
    }
    reload();
    const ch = supabase
      .channel(`${table}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table }, () => reload())
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [enabled, table, reload]);

  return { items, loading, reload };
}

export function useProjects(enabled = true) {
  const loader = useCallback(async () => {
    const { data } = await supabase
      .from("projects")
      .select("*")
      .order("created_at", { ascending: false });
    return (data ?? []) as Project[];
  }, []);
  const { items, loading, reload } = useRealtimeList<Project>("projects", loader, enabled);
  return { projects: items, loading, reload };
}

export function useTeamMembers(enabled = true) {
  const loader = useCallback(async () => {
    const { data } = await supabase
      .from("team_members")
      .select("*")
      .order("created_at", { ascending: true });
    return (data ?? []) as TeamMember[];
  }, []);
  const { items, reload } = useRealtimeList<TeamMember>("team_members", loader, enabled);
  return { members: items, reload };
}

export function useAppUsers(enabled = true) {
  const [users, setUsers] = useState<AppUser[]>([]);
  const reload = useCallback(async () => {
    if (!enabled) return;
    const [{ data: profs }, { data: roles }] = await Promise.all([
      supabase.from("profiles").select("*"),
      supabase.from("user_roles").select("user_id, role"),
    ]);
    const roleMap = new Map((roles ?? []).map((r: any) => [r.user_id, r.role]));
    setUsers(
      (profs ?? []).map((p: any) => ({
        id: p.id,
        full_name: p.full_name,
        position: p.position,
        avatar_color: p.avatar_color,
        role: roleMap.get(p.id) ?? null,
      })),
    );
  }, [enabled]);
  useEffect(() => {
    if (!enabled) {
      setUsers([]);
      return;
    }
    reload();
    const ch = supabase
      .channel(`profiles-roles-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, () => reload())
      .on("postgres_changes", { event: "*", schema: "public", table: "user_roles" }, () => reload())
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [enabled, reload]);
  return { users, reload };
}

export function useAssignments(enabled = true) {
  const loader = useCallback(async () => {
    const { data } = await supabase.from("project_members").select("*");
    return (data ?? []) as Assignment[];
  }, []);
  const { items, reload } = useRealtimeList<Assignment>("project_members", loader, enabled);
  return { assignments: items, reload };
}

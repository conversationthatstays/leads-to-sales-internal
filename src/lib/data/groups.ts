import { createClient } from "@/lib/supabase/server";

export interface GroupWithMembers {
  id: string;
  name: string;
  members: { id: string; full_name: string }[];
}

export async function getGroups(): Promise<GroupWithMembers[]> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("groups")
      .select("id, name, group_members(user:profiles(id, full_name))")
      .order("name");

    return ((data ?? []) as unknown as {
      id: string;
      name: string;
      group_members: { user: { id: string; full_name: string } | null }[];
    }[]).map((g) => ({
      id: g.id,
      name: g.name,
      members: g.group_members.flatMap((m) => (m.user ? [m.user] : [])),
    }));
  } catch (err) {
    // Table is missing until migration 0002 has been applied.
    console.error("Error in getGroups:", err);
    return [];
  }
}

type Group = {
  period: string;
  confirmed: number;
  sessions: { starts_at: string; ends_at: string }[];
};

export function personHours(groups: Group[]) {
  const totals = Array<number>(12).fill(0);
  let missing = 0;
  for (const group of groups) {
    if (!group.confirmed) continue;
    if (!group.sessions.length) {
      missing++;
      continue;
    }
    const index = Number(group.period.slice(5, 7)) - 1;
    for (const session of group.sessions) {
      const duration = Date.parse(session.ends_at) - Date.parse(session.starts_at);
      if (!(duration > 0)) throw new Error("INVALID_SESSION_DURATION");
      totals[index] += duration * group.confirmed;
    }
  }
  return { totals: totals.map(ms => ms / 3600000), missing };
}

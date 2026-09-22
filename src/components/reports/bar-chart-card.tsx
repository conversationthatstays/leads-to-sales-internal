"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { useRouter } from "next/navigation";

const PALETTE = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

interface ChartDatum {
  [key: string]: string | number;
}

export function BarChartCard({
  title, data, dataKey = "count", nameKey = "name", colorKey, linkPrefix,
}: {
  title: string;
  data: ChartDatum[];
  dataKey?: string;
  nameKey?: string;
  colorKey?: string;
  linkPrefix?: string;
}) {
  const router = useRouter();

  return (
    <Card className="card-elevated">
      <CardHeader><CardTitle className="text-base">{title}</CardTitle></CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}>
            <XAxis type="number" hide />
            <YAxis dataKey={nameKey} type="category" width={130} fontSize={12} axisLine={false} tickLine={false} stroke="var(--muted-foreground)" />
            <Tooltip
              cursor={{ fill: "var(--secondary)" }}
              contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 }}
            />
            <Bar
              dataKey={dataKey}
              radius={[0, 6, 6, 0]}
              cursor={linkPrefix ? "pointer" : "default"}
              onClick={(entry) => {
                const datum = entry as unknown as ChartDatum;
                if (linkPrefix) router.push(`${linkPrefix}${encodeURIComponent(String(datum[nameKey]))}`);
              }}
            >
              {data.map((entry, i) => (
                <Cell key={i} fill={colorKey ? String(entry[colorKey]) : PALETTE[i % PALETTE.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

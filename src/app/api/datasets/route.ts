import { NextResponse } from "next/server";
import { getPgPool } from "@/lib/db/pool";

export interface CuratedDataset {
  slug: string;
  title: string;
  description: string;
  category: string;
  rowCount: number;
  sampleSql: string;
  csvData: string;
}

const FALLBACK_DATASETS: CuratedDataset[] = [
  {
    slug: "saas-metrics-2026",
    title: "SaaS Monthly Growth Metrics",
    description: "MRR, churn, CAC, and active teams across 12 months for cohort & funnel SQL queries.",
    category: "SaaS Analytics",
    rowCount: 12,
    sampleSql:
      "SELECT month, mrr_usd, new_customers, churned_customers, ROUND(mrr_usd * 1.0 / NULLIF(active_teams, 0), 2) AS arpu FROM saas_metrics ORDER BY month;",
    csvData: `month,mrr_usd,new_customers,churned_customers,active_teams,cac_usd
2026-01,18400,22,4,142,210
2026-02,21100,26,5,163,198
2026-03,24800,31,4,190,185
2026-04,27300,24,7,207,225
2026-05,31900,35,6,236,192
2026-06,36400,39,5,270,180
2026-07,40200,34,8,296,204
2026-08,45600,42,7,331,179
2026-09,50900,46,6,371,172
2026-10,56100,44,9,406,188
2026-11,62800,51,8,449,169
2026-12,70400,58,7,500,162`,
  },
  {
    slug: "ecommerce-orders",
    title: "E-Commerce Orders & Regions",
    description: "Channel, category, unit price, and shipping region sample dataset for GROUP BY practice.",
    category: "E-Commerce",
    rowCount: 10,
    sampleSql:
      "SELECT region, category, SUM(qty * unit_price) AS revenue FROM ecommerce_orders GROUP BY region, category ORDER BY revenue DESC;",
    csvData: `order_id,order_date,region,category,product,qty,unit_price,status
1001,2026-11-02,NA,Audio,Studio Mic,2,129.00,delivered
1002,2026-11-03,EU,Video,Capture Card,1,189.00,delivered
1003,2026-11-05,APAC,Audio,Closed Headphones,3,89.00,delivered
1004,2026-11-07,NA,Lighting,LED Key Light,2,74.50,shipped
1005,2026-11-09,EU,Accessories,USB-C Hub,4,39.00,delivered
1006,2026-11-11,APAC,Video,4K Webcam,1,149.00,delivered
1007,2026-11-14,NA,Video,Capture Card,2,189.00,returned
1008,2026-11-18,EU,Audio,Studio Mic,1,129.00,delivered
1009,2026-11-22,APAC,Accessories,Tripod Stand,5,29.00,delivered
1010,2026-11-26,NA,Audio,Audio Interface,1,219.00,delivered`,
  },
  {
    slug: "web-vitals-benchmark",
    title: "Web Performance & CWV Logs",
    description: "LCP, INP, CLS, and TTFB measurements across device types and browsers.",
    category: "Engineering",
    rowCount: 8,
    sampleSql:
      "SELECT browser, device, ROUND(AVG(lcp_ms), 0) AS avg_lcp_ms, ROUND(AVG(inp_ms), 0) AS avg_inp_ms FROM web_vitals GROUP BY browser, device ORDER BY avg_lcp_ms ASC;",
    csvData: `route,device,browser,ttfb_ms,lcp_ms,inp_ms,cls
/,desktop,Chrome,180,920,42,0.01
/,mobile,Safari,260,1480,88,0.03
/media/compress-video-for-discord,desktop,Edge,170,890,39,0.01
/tools/jwt-decoder,desktop,Chrome,150,760,28,0.00
/tools/sql-practice-editor,desktop,Chrome,210,1120,64,0.02
/beam,mobile,Safari,240,1310,75,0.02
/drop,desktop,Firefox,195,980,51,0.01
/codepair,desktop,Chrome,225,1190,58,0.02`,
  },
];

export async function GET() {
  const pool = getPgPool();
  if (!pool) {
    return NextResponse.json({
      source: "static",
      datasets: FALLBACK_DATASETS,
    });
  }

  try {
    const result = await pool.query(
      `SELECT slug, title, description, category, row_count AS "rowCount", sample_sql AS "sampleSql", csv_data AS "csvData"
       FROM curated_datasets
       ORDER BY created_at ASC
       LIMIT 50`,
    );

    if (result.rows.length === 0) {
      return NextResponse.json({
        source: "static-fallback",
        datasets: FALLBACK_DATASETS,
      });
    }

    return NextResponse.json({
      source: "postgres",
      datasets: result.rows,
    });
  } catch {
    return NextResponse.json({
      source: "static-fallback",
      datasets: FALLBACK_DATASETS,
    });
  }
}

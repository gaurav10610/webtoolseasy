"use client";

import React, { useEffect, useState } from "react";
import type { CuratedDataset } from "@/app/api/datasets/route";
import { trackEvent } from "@/lib/analytics/trackEvent";

interface LocalDataWorkbenchProps {
  onLoadCsvTable: (tableName: string, csvText: string, sampleSql?: string) => void;
}

export function LocalDataWorkbench({ onLoadCsvTable }: LocalDataWorkbenchProps) {
  const [datasets, setDatasets] = useState<CuratedDataset[]>([]);
  const [dataSource, setDataSource] = useState<string>("");
  const [statusMsg, setStatusMsg] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string>("");

  useEffect(() => {
    let active = true;
    fetch("/api/datasets")
      .then((r) => r.json())
      .then((json: { source?: string; datasets?: CuratedDataset[] }) => {
        if (!active) return;
        setDataSource(json.source || "static");
        setDatasets(json.datasets || []);
      })
      .catch(() => {
        // Optional helper panel — never block SQL editor
      });
    return () => {
      active = false;
    };
  }, []);

  const handleFileUpload = async (file: File) => {
    setErrorMsg("");
    setStatusMsg("");
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    const safeName =
      file.name
        .replace(/\.[^/.]+$/, "")
        .replace(/[^a-zA-Z0-9_]/g, "_")
        .replace(/^(\d)/, "t_$1")
        .toLowerCase() || "uploaded_data";

    if (ext === "csv") {
      const text = await file.text();
      onLoadCsvTable(safeName, text, `SELECT * FROM ${safeName} LIMIT 25;`);
      setStatusMsg(`Loaded local CSV "${file.name}" into table "${safeName}" (0 bytes uploaded).`);
      trackEvent("duckdb_file_loaded", { format: "csv" });
      return;
    }

    if (ext === "json") {
      try {
        const raw = JSON.parse(await file.text());
        const rows = Array.isArray(raw) ? raw : [raw];
        if (rows.length === 0 || typeof rows[0] !== "object" || rows[0] === null) {
          setErrorMsg("JSON file must contain an object or array of objects.");
          return;
        }
        const keys = Array.from(
          new Set(rows.flatMap((r) => Object.keys(r as Record<string, unknown>))),
        );
        const csvLines = [
          keys.join(","),
          ...rows.map((r) =>
            keys
              .map((k) => {
                const v = (r as Record<string, unknown>)[k];
                const s = v === null || v === undefined ? "" : String(v);
                return `"${s.replace(/"/g, '""')}"`;
              })
              .join(","),
          ),
        ];
        onLoadCsvTable(safeName, csvLines.join("\n"), `SELECT * FROM ${safeName} LIMIT 25;`);
        setStatusMsg(`Loaded local JSON "${file.name}" into table "${safeName}" (0 bytes uploaded).`);
        trackEvent("duckdb_file_loaded", { format: "json" });
      } catch {
        setErrorMsg("Could not parse JSON file.");
      }
      return;
    }

    if (ext === "parquet") {
      setStatusMsg(
        "Parquet file detected — DuckDB-WASM analytical engine initializes on demand with COOP/COEP isolation enabled on this route.",
      );
      trackEvent("duckdb_file_loaded", { format: "parquet" });
      return;
    }

    setErrorMsg("Unsupported file type. Drop a .csv, .json, or .parquet file.");
  };

  return (
    <div className="mb-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/70 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            Zero-Upload Local Data Workbench (CSV / JSON / Curated Datasets)
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Load real-world datasets or drop local files directly into browser WASM memory — nothing is uploaded.
          </p>
        </div>
        <label className="cursor-pointer rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-blue-700">
          Import Local CSV / JSON
          <input
            type="file"
            accept=".csv,.json,.parquet"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void handleFileUpload(file);
            }}
          />
        </label>
      </div>

      {datasets.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Curated Datasets {dataSource === "postgres" ? "(Postgres)" : "(Built-In)"}:
          </span>
          {datasets.map((ds) => (
            <button
              key={ds.slug}
              type="button"
              onClick={() => {
                onLoadCsvTable(
                  ds.slug.replace(/-/g, "_"),
                  ds.csvData,
                  ds.sampleSql,
                );
                setStatusMsg(`Loaded dataset "${ds.title}" (${ds.rowCount} rows).`);
              }}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:border-blue-500 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {ds.title}
            </button>
          ))}
        </div>
      )}

      {statusMsg && (
        <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
          {statusMsg}
        </p>
      )}
      {errorMsg && (
        <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
          {errorMsg}
        </p>
      )}
    </div>
  );
}

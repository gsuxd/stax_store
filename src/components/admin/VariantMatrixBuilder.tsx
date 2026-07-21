"use client";

import React, { useState, useMemo, useCallback } from "react";
import { X, Plus, Sparkles, Trash2 } from "lucide-react";
import { slugify } from "@/lib/utils/formatters";

interface Option {
  id: string;
  name: string;
  values: string[];
}

interface VariantRow {
  attributes: Record<string, string>;
  sku: string;
  price_adjustment: number;
  cost_usd: number;
  stock: number;
}

interface VariantMatrixBuilderProps {
  baseSku?: string;
  onVariantsGenerated: (variants: any[]) => void;
}

const COMMON_OPTIONS = ["Talla", "Color", "Material", "Estilo"];

export default function VariantMatrixBuilder({
  baseSku = "",
  onVariantsGenerated,
}: VariantMatrixBuilderProps) {
  const [options, setOptions] = useState<Option[]>([]);
  const [newOptionName, setNewOptionName] = useState(COMMON_OPTIONS[0]);
  const [customOptionName, setCustomOptionName] = useState("");
  const [newValue, setNewValue] = useState("");
  const [previewRows, setPreviewRows] = useState<VariantRow[]>([]);
  const [defaultStock, setDefaultStock] = useState<number>(0);
  const [defaultPriceAdjustment, setDefaultPriceAdjustment] = useState<number>(0);
  const [defaultCostUsd, setDefaultCostUsd] = useState<number>(0);

  // ── Handlers for Options ──────────────────────────────────────────────

  const addOption = () => {
    const name = newOptionName === "Otro" ? customOptionName : newOptionName;
    if (!name.trim()) return;
    if (options.find((o) => o.name.toLowerCase() === name.toLowerCase())) return;

    setOptions([
      ...options,
      { id: Math.random().toString(36).substr(2, 9), name: name.trim(), values: [] },
    ]);
    setCustomOptionName("");
  };

  const removeOption = (id: string) => {
    setOptions(options.filter((o) => o.id !== id));
  };

  const addValueToOption = (id: string, val: string) => {
    if (!val.trim()) return;
    setOptions(
      options.map((opt) => {
        if (opt.id === id && !opt.values.includes(val.trim())) {
          return { ...opt, values: [...opt.values, val.trim()] };
        }
        return opt;
      })
    );
  };

  const removeValueFromOption = (id: string, valueToRemove: string) => {
    setOptions(
      options.map((opt) => {
        if (opt.id === id) {
          return { ...opt, values: opt.values.filter((v) => v !== valueToRemove) };
        }
        return opt;
      })
    );
  };

  // ── Cartesian Product Logic ───────────────────────────────────────────

  const generateMatrix = useCallback(() => {
    const validOptions = options.filter((o) => o.values.length > 0);
    if (validOptions.length === 0) return;

    const cartesian = (arrays: string[][]): string[][] => {
      return arrays.reduce<string[][]>(
        (acc, curr) => acc.flatMap((prev) => curr.map((item) => [...prev, item])),
        [[]]
      );
    };

    const optionValues = validOptions.map((o) => o.values);
    const combinations = cartesian(optionValues);

    const rows: VariantRow[] = combinations.map((combo) => {
      const attributes: Record<string, string> = {};
      combo.forEach((val, idx) => {
        attributes[validOptions[idx].name] = val;
      });

      const attrSlug = Object.values(attributes)
        .map((v) => slugify(v))
        .join("-")
        .toUpperCase();

      return {
        attributes,
        sku: baseSku ? `${baseSku}-${attrSlug}` : attrSlug,
        price_adjustment: defaultPriceAdjustment,
        cost_usd: defaultCostUsd,
        stock: defaultStock,
      };
    });

    setPreviewRows(rows);
  }, [options, baseSku, defaultStock, defaultPriceAdjustment, defaultCostUsd]);

  // ── Sync with Parent ──────────────────────────────────────────────────

  const handleConfirm = () => {
    const finalVariants = previewRows.map((row) => ({
      name: Object.values(row.attributes).join(" / "),
      sku: row.sku,
      stock: row.stock,
      price_adjustment: row.price_adjustment,
      cost_usd: row.cost_usd,
      attributes: row.attributes,
    }));
    onVariantsGenerated(finalVariants);
    setPreviewRows([]); // Clear after emit
  };

  // ── Render Helpers ────────────────────────────────────────────────────

  const inputClass = "h-10 rounded-xl border border-[#d3d3d3] bg-[#f8fafc] px-3 text-sm outline-none focus:border-[#0047AB] focus:ring-2 focus:ring-[#0047AB]/10 transition-all";

  return (
    <div className="space-y-6 rounded-3xl border border-[#e5e7eb] bg-white p-6 shadow-sm">
      {/* ── Section 1: Option Builder ───────────────────────────────────── */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Sparkles size={18} className="text-[#0047AB]" />
          <h3 className="text-sm font-bold text-[#1C1C1C]">Constructor de Opciones</h3>
        </div>

        <div className="grid gap-4 sm:grid-cols-[200px_1fr_auto]">
          <select
            value={newOptionName}
            onChange={(e) => setNewOptionName(e.target.value)}
            className={inputClass}
          >
            {COMMON_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
            <option value="Otro">Otro (Personalizado)...</option>
          </select>

          {newOptionName === "Otro" && (
            <input
              placeholder="Nombre de la opción (ej: Voltaje)"
              value={customOptionName}
              onChange={(e) => setCustomOptionName(e.target.value)}
              className={inputClass}
            />
          )}

          <button
            type="button"
            onClick={addOption}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#0047AB] px-4 text-xs font-bold text-white transition hover:bg-[#191970]"
          >
            <Plus size={14} /> Añadir Opción
          </button>
        </div>

        {/* Options List */}
        <div className="space-y-3">
          {options.map((opt) => (
            <div key={opt.id} className="flex flex-col gap-3 rounded-2xl bg-slate-50 p-4 border border-slate-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{opt.name}</span>
                <button type="button" onClick={() => removeOption(opt.id)} className="text-slate-400 hover:text-red-500 transition">
                  <Trash2 size={14} />
                </button>
              </div>
              
              <div className="flex flex-wrap gap-2">
                {opt.values.map((v) => (
                  <span key={v} className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-[#4A4A4A]">
                    {v}
                    <X size={12} className="cursor-pointer text-slate-400 hover:text-red-500" onClick={() => removeValueFromOption(opt.id, v)} />
                  </span>
                ))}
                <input
                  placeholder="Escribe y presiona Enter"
                  className="h-8 min-w-35 border-none bg-transparent text-xs outline-none"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addValueToOption(opt.id, (e.target as HTMLInputElement).value);
                      (e.target as HTMLInputElement).value = "";
                    }
                  }}
                  onBlur={(e) => {
                    addValueToOption(opt.id, e.target.value);
                    e.target.value = "";
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        {options.length > 0 && (
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-3 gap-4 rounded-2xl border border-slate-100 bg-slate-50/50 p-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 ml-1">Stock Inicial (por variante)</label>
                <input
                  type="number"
                  value={defaultStock}
                  onChange={(e) => setDefaultStock(parseInt(e.target.value) || 0)}
                  placeholder="0"
                  className={inputClass + " w-full bg-white"}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 ml-1">Precio de Ajuste Base (USD)</label>
                <input
                  type="number"
                  step="0.01"
                  value={defaultPriceAdjustment}
                  onChange={(e) => setDefaultPriceAdjustment(parseFloat(e.target.value) || 0)}
                  placeholder="0.00"
                  className={inputClass + " w-full bg-white"}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 ml-1">Costo Base (USD)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={defaultCostUsd}
                  onChange={(e) => setDefaultCostUsd(parseFloat(e.target.value) || 0)}
                  placeholder="0.00"
                  className={inputClass + " w-full bg-white"}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={generateMatrix}
              className="w-full inline-flex h-11 items-center justify-center rounded-xl border-2 border-dashed border-[#0047AB] bg-[#0047AB]/5 text-sm font-bold text-[#0047AB] transition hover:bg-[#0047AB]/10"
            >
              Generar Matriz de Variantes
            </button>
          </div>
        )}
      </div>

      {/* ── Section 2: Variant Preview ──────────────────────────────────── */}
      {previewRows.length > 0 && (
        <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400">Vista Previa ({previewRows.length})</h4>
            <button
               type="button"
               onClick={() => setPreviewRows([])}
               className="text-xs font-semibold text-red-500 hover:underline"
            >
              Cancelar matriz
            </button>
          </div>

          <div className="max-h-100 overflow-y-auto rounded-2xl border border-slate-200 scrollbar-thin">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-bold text-slate-500 uppercase tracking-wider">Variación</th>
                  <th className="px-4 py-3 font-bold text-slate-500 uppercase tracking-wider w-32">SKU</th>
                  <th className="px-4 py-3 font-bold text-slate-500 uppercase tracking-wider w-24">Costo</th>
                  <th className="px-4 py-3 font-bold text-slate-500 uppercase tracking-wider w-24">Precio +</th>
                  <th className="px-4 py-3 font-bold text-slate-500 uppercase tracking-wider w-24">Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {previewRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {Object.entries(row.attributes).map(([k, v]) => (
                          <span key={k} className="text-[10px] bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded border border-blue-100">
                            <strong>{k}:</strong> {v}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        value={row.sku}
                        onChange={(e) => {
                          const newRows = [...previewRows];
                          newRows[idx].sku = e.target.value;
                          setPreviewRows(newRows);
                        }}
                        className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white outline-none focus:border-[#0047AB]"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={row.cost_usd}
                        onChange={(e) => {
                          const newRows = [...previewRows];
                          newRows[idx].cost_usd = parseFloat(e.target.value) || 0;
                          setPreviewRows(newRows);
                        }}
                        className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white outline-none focus:border-[#0047AB]"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        value={row.price_adjustment}
                        onChange={(e) => {
                          const newRows = [...previewRows];
                          newRows[idx].price_adjustment = parseFloat(e.target.value) || 0;
                          setPreviewRows(newRows);
                        }}
                        className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white outline-none focus:border-[#0047AB]"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        value={row.stock}
                        onChange={(e) => {
                          const newRows = [...previewRows];
                          newRows[idx].stock = parseInt(e.target.value) || 0;
                          setPreviewRows(newRows);
                        }}
                        className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white outline-none focus:border-[#0047AB]"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            className="w-full inline-flex h-12 items-center justify-center rounded-2xl bg-[#0047AB] text-sm font-bold text-white shadow-lg shadow-blue-200 transition hover:bg-[#191970] hover:scale-[1.01] active:scale-100"
          >
            Aplicar matriz al producto
          </button>
        </div>
      )}
    </div>
  );
}

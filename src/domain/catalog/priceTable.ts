import { z } from "zod";

const itemSchema = z.object({
  code: z.string().trim().min(1).max(80),
  description: z.string().trim().min(1).max(300),
  category: z.string().trim().min(1).max(200),
  priceCents: z.number().int().nonnegative().max(100000000).nullable(),
  unit: z.enum(["kg", "un", "cx", "peça"]).nullable(),
}).strict();
const tableSchema = z.object({
  version: z.literal(1),
  supplier: z.string().trim().min(2).max(150),
  effectiveDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
    const date = new Date(value + "T00:00:00Z");
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }),
  items: z.array(itemSchema).min(1).max(5000),
}).strict().superRefine((table, ctx) => {
  const codes = new Set<string>();
  for (const item of table.items) {
    if (codes.has(item.code)) ctx.addIssue({code: z.ZodIssueCode.custom, message: "Código duplicado: " + item.code});
    codes.add(item.code);
  }
});
export type PriceTable = z.infer<typeof tableSchema>;
export type PriceItem = z.infer<typeof itemSchema>;
export function parsePriceTable(text: string): PriceTable {
  if (text.length > 2000000) throw new Error("Arquivo muito grande.");
  return tableSchema.parse(JSON.parse(text));
}
export function supplierKey(name: string): string {
  return name.trim().normalize("NFC").toLocaleLowerCase("pt-BR");
}
export function comparePrice(item: PriceItem, previous?: PriceItem): number | null {
  // Sem unidade confirmada, a comparação é nominal da tabela, não custo por kg.
  if (!previous || item.code !== previous.code || item.unit !== previous.unit || item.priceCents === null || previous.priceCents === null) return null;
  return item.priceCents - previous.priceCents;
}
export function formatPrice(cents: number | null): string {
  return cents === null ? "Sem preço" : "R$ " + (cents / 100).toFixed(2).replace(".", ",");
}

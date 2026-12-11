// Supabase `content_items`-এর প্রতিটা row-তে সাধারণত একটা করে আইটেম থাকে,
// আবার পুরনো ফরম্যাটে পুরো array-ও থাকতে পারে — দুটোই এখানে সামলানো হয়।
export function itemsOf(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  return data && typeof data === "object" ? [data] : [];
}

/** বাইরের উৎস (ওয়েবহুক, localStorage, ডাটাবেস) থেকে আসা লিংক — শুধু http/https চলবে। */
export function safeUrl(url: unknown): string {
  if (typeof url !== "string") return "";
  return /^https?:\/\//i.test(url.trim()) ? url.trim() : "";
}

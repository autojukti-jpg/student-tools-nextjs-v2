import { BASE_PATH } from "./config";

// plain <img> আর unoptimized next/image নিজে থেকে basePath যোগ করে না,
// তাই public/-এর সব ফাইল এই helper দিয়ে নিতে হবে।
export const asset = (path: string) => `${BASE_PATH}${path}`;

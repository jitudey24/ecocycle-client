// import { getApiBaseUrl } from "./api-config";
// import { authorizedFetch } from "./authenticated-fetch";
// import type { UserRole } from "./roles";

// export type AiChatRole = "user" | "assistant";

// export interface AiChatHistoryMessage {
//   role: AiChatRole;
//   text: string;
// }

// export interface AiChatResponse {
//   reply: string;
//   role: UserRole;
//   model: string;
//   timestamp: string;
// }

// const API_BASE = getApiBaseUrl();

// export async function sendAiChatMessage(params: {
//   message: string;
//   history: AiChatHistoryMessage[];
// }): Promise<AiChatResponse> {
//   const res = await authorizedFetch(`${API_BASE}/ai/chat`, {
//     method: "POST",
//     headers: {
//       "Content-Type": "application/json",
//     },
//     body: JSON.stringify({
//       message: params.message,
//       history: params.history,
//     }),
//   });

//   const payload = (await res.json().catch(() => null)) as {
//     success?: boolean;
//     message?: string;
//     data?: AiChatResponse;
//   } | null;

//   if (!res.ok || !payload?.success || !payload.data) {
//     throw new Error(
//       payload?.message ??
//         "Unable to get a response from the AI Assistant right now."
//     );
//   }

//   return payload.data;
// }

import { httpRequest } from './httpClient';

export interface AiChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiPageContext {
  path?: string;
  ui_snapshot?: string;
}

export interface AiChatResponse {
  reply: string;
  model: string;
  using_gemini: boolean;
}

export const aiApi = {
  chat(
    messages: AiChatMessage[],
    pageContext?: AiPageContext,
  ): Promise<AiChatResponse> {
    return httpRequest<AiChatResponse>('/ai/chat/', {
      method: 'POST',
      body: JSON.stringify({
        messages,
        ...(pageContext ? { page_context: pageContext } : {}),
      }),
    });
  },
};

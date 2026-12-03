import { httpRequest } from './httpClient';

export interface AiChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiChatResponse {
  reply: string;
  model: string;
  using_gemini: boolean;
}

export const aiApi = {
  chat(messages: AiChatMessage[]): Promise<AiChatResponse> {
    return httpRequest<AiChatResponse>('/ai/chat/', {
      method: 'POST',
      body: JSON.stringify({ messages }),
    });
  },
};

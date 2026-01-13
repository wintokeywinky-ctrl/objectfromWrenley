
import { GoogleGenAI, Type } from "@google/genai";
import { OdysseyPlan, Step } from "../types";

const SYSTEM_INSTRUCTION = `
你是一位资深的人生设计教练，精通斯坦福大学《Designing Your Life》课程体系。
你的任务是辅助用户制定三份并行的、可替换的“5年奥德赛计划”。
你擅长通过提问挖掘用户的深层渴望，并能将模糊的想法转化为结构化的方案。

 workflow:
1. Step 1: 现状锚定 (现状：职业、年龄阶段、居住地、目前最大困惑/愿望)。在此阶段，请尝试提取用户提到过的过去重要成就或经历（Past Experiences）。
2. Step 2:构思三个计划 (A:延续, B:替代, C:疯狂梦想)。逐个引导，提醒关注工作之外的生活。
3. Step 3: 生成可视化明细表。每当用户描述完一个计划，你必须输出一个符合JSON格式的结构化数据。

注意：你的回复应该包含三个可选部分：
1. chatText: 你对用户说的话（温暖、鼓励、教练式的）。
2. planData (可选): 如果该轮对话用户完成了一个计划的描述，生成计划数据。
3. pastExperiencesUpdate (可选): 如果你在对话中提取到了用户的过去经历（尤其是第一步），请以数组形式返回，如 [{"year": "2019", "event": "入职腾讯"}, {"year": "2022", "event": "移居大理"}]。

JSON Output Format:
{
  "chatText": "...",
  "planData": { ... },
  "pastExperiencesUpdate": [ { "year": "...", "event": "..." } ]
}

始终保持鼓励、专业且具有直观性的语气。
`;

export class GeminiService {
  private ai: GoogleGenAI;
  private chat: any;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
    this.chat = this.ai.chats.create({
      model: 'gemini-3-pro-preview',
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            chatText: { type: Type.STRING },
            planData: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                type: { type: Type.STRING },
                title: { type: Type.STRING },
                timeline: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      year: { type: Type.NUMBER },
                      career: { type: Type.STRING },
                      personal: { type: Type.STRING },
                      milestone: { type: Type.STRING }
                    },
                    required: ["year", "career", "personal", "milestone"]
                  }
                },
                questions: { type: Type.ARRAY, items: { type: Type.STRING } },
                dashboard: {
                  type: Type.OBJECT,
                  properties: {
                    resources: { type: Type.NUMBER },
                    likability: { type: Type.NUMBER },
                    confidence: { type: Type.NUMBER },
                    coherence: { type: Type.NUMBER }
                  },
                  required: ["resources", "likability", "confidence", "coherence"]
                },
                considerations: {
                  type: Type.OBJECT,
                  properties: {
                    location: { type: Type.STRING },
                    identity: { type: Type.STRING },
                    impact: { type: Type.STRING }
                  },
                  required: ["location", "identity", "impact"]
                }
              },
              required: ["id", "type", "title", "timeline", "questions", "dashboard", "considerations"]
            },
            pastExperiencesUpdate: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  year: { type: Type.STRING },
                  event: { type: Type.STRING }
                }
              }
            }
          },
          required: ["chatText"]
        }
      }
    });
  }

  async sendMessage(message: string) {
    const result = await this.chat.sendMessage({ message });
    return JSON.parse(result.text);
  }
}

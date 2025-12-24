
import { GoogleGenAI, Type } from "@google/genai";
import { DataPacket, ProtocolType } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "" });

export const analyzeAndProcessPacket = async (
  packet: Partial<DataPacket>,
  mode: 'RELAY' | 'ANALYZE' | 'TRANSFORM'
): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `
        Simulate a server processing a data packet.
        Mode: ${mode}
        Protocol: ${packet.protocol}
        Payload: ${packet.payload}

        If mode is RELAY, return the payload as if the server received it.
        If mode is ANALYZE, provide a 1-sentence technical analysis of the payload's structure and potential purpose.
        If mode is TRANSFORM, convert the data into a more secure-looking or optimized format (e.g., base64, compressed, or encrypted-looking hex).

        Return only the final processed string or analysis result.
      `,
    });

    return response.text || "No response from server simulator";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Error processing packet: " + (error as Error).message;
  }
};

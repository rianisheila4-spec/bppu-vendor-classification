
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function parseFilenames(filenames: string[]): Promise<Record<string, string>> {
  // Fix: Updated responseSchema to use an array of objects since Type.OBJECT cannot be empty. 
  // This also provides a more stable structure for dynamic filename keys.
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Extract the vendor name from these filenames. 
    The format is usually "CODE - DATE - VENDOR NAME". 
    Return a JSON array of objects, where each object has "filename" and "vendorName".
    
    Filenames:
    ${filenames.join('\n')}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            filename: {
              type: Type.STRING,
              description: "The original filename provided.",
            },
            vendorName: {
              type: Type.STRING,
              description: "The extracted vendor name.",
            },
          },
          required: ["filename", "vendorName"],
          propertyOrdering: ["filename", "vendorName"],
        },
      },
    },
  });

  try {
    const jsonStr = response.text.trim();
    const data = JSON.parse(jsonStr || '[]');
    const result: Record<string, string> = {};
    
    // Fix: Process the array response into the Record mapping expected by the caller.
    if (Array.isArray(data)) {
      data.forEach((item: any) => {
        if (item.filename && item.vendorName) {
          result[item.filename] = item.vendorName;
        }
      });
    }
    return result;
  } catch (e) {
    console.error("Failed to parse Gemini response:", e);
    // Fallback logic: simple regex-based extraction
    const fallback: Record<string, string> = {};
    filenames.forEach(name => {
      const parts = name.split(' - ');
      fallback[name] = parts.length >= 3 ? parts[parts.length - 1].replace(/\.[^/.]+$/, "").trim() : "Unknown";
    });
    return fallback;
  }
}

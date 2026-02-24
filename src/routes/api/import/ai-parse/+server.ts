import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import Anthropic from '@anthropic-ai/sdk';
import { env } from '$env/dynamic/private';

const PARSE_PROMPT = `You are parsing a personal biography or narrative text into structured life diary entries.

Extract all events, locations, and trips mentioned. For each one, output a JSON entry.

Return ONLY a JSON object in a \`\`\`json code block with this schema:
{
  "entries": [
    {
      "date": "YYYY-MM-DD or YYYY-MM or YYYY (use best guess, never null)",
      "date_precision": "day|month|year",
      "title": "short descriptive title (max 60 chars)",
      "location_name": "City, Country or specific place name",
      "dest_name": "destination city/country for trips, or empty string",
      "category": "one of: vacation|dwelling|graduation|citizenship|new_job|work_trip|camping|hiking|road_trip|boat|life_event|medical|family|other",
      "travel_mode": "one of: none|flight|drive|walk|hike|camping|boat|road_trip|work_trip",
      "description": "1-2 sentence description",
      "companions": "names of people mentioned, comma-separated, or empty string",
      "confidence": "high|medium|low",
      "parse_note": "any ambiguity or assumption made, or empty string"
    }
  ],
  "warnings": ["list of things that could not be parsed or were unclear"]
}

Rules:
- If a location is mentioned but no date, estimate the year from context and set date_precision to "year" and confidence to "low"
- If a date is mentioned but no location, omit the entry and add a warning
- For trips (vacation, road_trip, etc.) set type to the travel category and put origin in location_name and destination in dest_name
- For dwelling places, use the address or city where the person lived as location_name
- Do not invent events not mentioned in the text
- The output entries should be in chronological order
- Set date_start from the "date" field`;

const CHUNK_SIZE = 50_000;

async function parseChunk(client: Anthropic, text: string): Promise<{ entries: unknown[]; warnings: string[] }> {
  const message = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 4096,
    messages: [{
      role: 'user',
      content: PARSE_PROMPT + '\n\n---\n\n' + text,
    }],
  });

  const raw = message.content[0].type === 'text' ? message.content[0].text : '';
  const jsonMatch = raw.match(/```json\s*([\s\S]*?)\s*```/);

  if (!jsonMatch) {
    return { entries: [], warnings: ['Could not extract JSON from AI response: ' + raw.slice(0, 200)] };
  }

  try {
    const parsed = JSON.parse(jsonMatch[1]);
    return {
      entries: parsed.entries ?? [],
      warnings: parsed.warnings ?? [],
    };
  } catch {
    return { entries: [], warnings: ['Failed to parse AI JSON response'] };
  }
}

export const POST: RequestHandler = async ({ request }) => {
  if (!env.ANTHROPIC_API_KEY) {
    return json({ error: 'ANTHROPIC_API_KEY not configured' }, { status: 503 });
  }

  const body = await request.json();
  const text: string = body.text ?? '';

  if (!text || text.length === 0) {
    return json({ error: 'No text provided' }, { status: 400 });
  }

  if (text.length > 100_000) {
    return json({ error: 'Text too long. Maximum 100,000 characters.' }, { status: 400 });
  }

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

  const allEntries: unknown[] = [];
  const allWarnings: string[] = [];

  // Chunk if needed
  if (text.length > CHUNK_SIZE) {
    const chunks = [];
    for (let i = 0; i < text.length; i += CHUNK_SIZE) {
      chunks.push(text.slice(i, i + CHUNK_SIZE));
    }
    for (const chunk of chunks) {
      const result = await parseChunk(client, chunk);
      allEntries.push(...result.entries);
      allWarnings.push(...result.warnings);
    }
  } else {
    const result = await parseChunk(client, text);
    allEntries.push(...result.entries);
    allWarnings.push(...result.warnings);
  }

  return json({ entries: allEntries, warnings: allWarnings });
};

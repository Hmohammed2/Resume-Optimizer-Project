function parseOpenAIResponse(argsStr) {
  if (!argsStr || typeof argsStr !== "string") {
    throw new Error("Empty or invalid response string");
  }
  // Match from first { to last }, including newlines and whitespace
  const match = argsStr.match(/\{[\s\S]*\}/m);
  // If not found, maybe it's truncated—try matching up to end of string
  let jsonStr;
  if (match) {
    jsonStr = match[0];
    if (!jsonStr.trim().endsWith("}")) {
      throw new Error("Likely truncated JSON string");
    }
  } else {
    // Try for unterminated (starts with { but never ends)
    const braceStart = argsStr.indexOf("{");
    if (braceStart !== -1) {
      throw new Error("Likely truncated JSON string");
    }
    throw new Error("No JSON object found");
  }
  return JSON.parse(jsonStr);
}

module.exports = { parseOpenAIResponse };

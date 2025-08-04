const { parseOpenAIResponse } = require('../utils/parseOpenAIResponse');

describe('parseOpenAIResponse', () => {
  it('parses valid JSON string', () => {
    const input = '{"foo":"bar","baz":1}';
    expect(parseOpenAIResponse(input)).toEqual({ foo: "bar", baz: 1 });
  });

  it('throws error for unterminated/truncated JSON', () => {
    const input = '{"foo":"bar","baz":1';
    expect(() => parseOpenAIResponse(input)).toThrow(/truncated/i);
  });

  it('extracts JSON from extra text before object', () => {
    const input = 'Here is your result:\n{"foo":"bar"}';
    expect(parseOpenAIResponse(input)).toEqual({ foo: "bar" });
  });

  it('throws error if no JSON object is found', () => {
    const input = 'Totally not JSON';
    expect(() => parseOpenAIResponse(input)).toThrow(/no json object/i);
  });

  it('throws error for empty string', () => {
    expect(() => parseOpenAIResponse('')).toThrow(/empty or invalid/i);
  });

  it('parses JSON with trailing whitespace', () => {
    const input = '{"foo":123}\n\n';
    expect(parseOpenAIResponse(input)).toEqual({ foo: 123 });
  });

  it('throws for deeply incomplete JSON', () => {
    const input = '{';
    expect(() => parseOpenAIResponse(input)).toThrow(/truncated/i);
  });

  // Optional: Test for array root (depends on your API design)
  it('parses JSON array if needed', () => {
    const input = '[{"a":1}]';
    // If you want to support arrays, tweak the regex in the utility accordingly
    // This currently fails, as our regex expects an object
    expect(() => parseOpenAIResponse(input)).toThrow(/no json object/i);
  });
});

export interface NimClassification {
  platform: string | null;
  isGigIncome: boolean;
  confidence: number;
}

export async function classifyTransactionsWithNim(
  transactions: { description: string; amount: number }[]
): Promise<NimClassification[]> {
  const apiKey = process.env.NVIDIA_NIM_API_KEY;

  const fallbackResult = transactions.map(() => ({
    platform: null,
    isGigIncome: false,
    confidence: 40,
  }));

  if (!apiKey) {
    console.log('[NIM] No NVIDIA_NIM_API_KEY configured. Falling back to default classification.');
    return fallbackResult;
  }

  try {
    // NVIDIA NIM API URL
    const url = 'https://integrate.api.nvidia.com/v1/chat/completions';
    
    // Prepare prompt
    const prompt = `You are an expert financial classifier. Classify the following list of bank transaction descriptions into gig economy platform payouts or OTHER.
The known gig platforms are: SWIGGY, ZOMATO, UBER, RAPIDO, BLINKIT, OLA.
Only classify as gig economy if the description strongly implies a payout/income from one of these platforms.

Input transactions:
${transactions.map((t, idx) => `[${idx}] Description: "${t.description}", Amount: INR ${t.amount}`).join('\n')}

Output your classification in EXACTLY the following JSON format without any markdown wrappers or other text:
[
  { "index": 0, "platform": "SWIGGY", "is_gig_income": true, "confidence": 95 },
  ...
]
`;

    // Abort controller for 8 second timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'meta/llama-3.1-70b-instruct', // standard NIM model
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.1,
        max_tokens: 2048,
        response_format: { type: 'json_object' },
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`NIM API responded with status ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('Empty response from NIM');
    }

    // Parse classifications
    // Strip markdown code block wrappers if any
    const cleanJson = content.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleanJson);
    
    if (!Array.isArray(parsed)) {
      throw new Error('NIM output is not an array');
    }

    const classifications: NimClassification[] = transactions.map((_, idx) => {
      const match = parsed.find((item: any) => item.index === idx);
      if (match) {
        const platform = match.platform === 'OTHER' ? null : match.platform;
        return {
          platform,
          isGigIncome: !!match.is_gig_income,
          confidence: Number(match.confidence) || 50,
        };
      }
      return {
        platform: null,
        isGigIncome: false,
        confidence: 40,
      };
    });

    return classifications;

  } catch (error: any) {
    console.error('[NIM] Error or timeout during NIM transaction classification:', error.message || error);
    // Graceful degradation
    return fallbackResult;
  }
}

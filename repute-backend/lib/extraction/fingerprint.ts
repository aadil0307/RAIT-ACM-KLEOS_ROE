export const PLATFORM_FINGERPRINTS: Record<string, string[]> = {
  SWIGGY: ['SWIGGY', 'BUNDL TECHNOLOGIES', 'SWIGGY PAYOUT', 'BUNDL TECH'],
  ZOMATO: ['ZOMATO', 'ETERNAL LTD', 'ZOMATO LTD', 'ETERNAL INFR'],
  UBER: ['UBER INDIA', 'UBER PAYMENT', 'UBERPAYMENT', 'UBER.COM'],
  RAPIDO: ['RAPIDO', 'ROPPEN TRANSPORTATION', 'ROPPEN TRANSPORT'],
  BLINKIT: ['BLINKIT', 'GROFERS INDIA', 'GROFERS'],
  OLA: ['OLA', 'ANI TECHNOLOGIES', 'ANI TECH'],
};

export interface FingerprintMatch {
  platform: string;
  confidence: number;
}

export function matchPlatformFingerprint(description: string): FingerprintMatch | null {
  const upperDesc = description.toUpperCase();

  for (const [platform, patterns] of Object.entries(PLATFORM_FINGERPRINTS)) {
    for (const pattern of patterns) {
      if (upperDesc.includes(pattern)) {
        // High confidence match for explicit platform payout substrings
        return {
          platform,
          confidence: 98,
        };
      }
    }
  }

  return null;
}

import { readFileSync } from 'fs';
import { join } from 'path';

const phone = '9888888888';
const otpCode = '123456';

async function uploadStatement(token: string, filename: string) {
  const filePath = join(process.cwd(), 'public', 'test-statements', filename);
  const buffer = readFileSync(filePath);
  const blob = new Blob([buffer], { type: 'application/pdf' });
  const formData = new FormData();
  formData.append('file', blob, filename);

  const res = await fetch('http://localhost:3000/api/statements/upload', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`
    },
    body: formData
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(`Upload failed for ${filename}: ` + JSON.stringify(data));
  }
  return data.statementId;
}

async function pollStatus(token: string, statementId: string) {
  console.log(`Polling status for statement ${statementId}...`);
  for (let i = 0; i < 20; i++) {
    const res = await fetch(`http://localhost:3000/api/statements/${statementId}/status`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    console.log(`   Status: ${data.parse_status}`);
    if (data.parse_status === 'ready' || data.parse_status === 'needs_review') {
      return data.parse_status;
    }
    if (data.parse_status === 'failed') {
      throw new Error(`Statement processing failed: ` + JSON.stringify(data));
    }
    await new Promise(r => setTimeout(r, 1000));
  }
  throw new Error(`Timeout waiting for statement ${statementId}`);
}

async function getScore(token: string) {
  const res = await fetch('http://localhost:3000/api/users/me/score', {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error('Failed to fetch score: ' + JSON.stringify(data));
  }
  return { score: data.score, factors: data.factors };
}

async function run() {
  try {
    console.log('1. Signing up user +91 9888888888...');
    await fetch('http://localhost:3000/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone })
    });

    console.log('2. Verifying OTP...');
    const verifyRes = await fetch('http://localhost:3000/api/auth/otp/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, code: otpCode })
    });
    const verifyData = await verifyRes.json();
    const token = verifyData.token;

    console.log('3. Setting up profile...');
    await fetch('http://localhost:3000/api/profile', {
      method: 'PUT',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ name: 'Back To Back Tester', platforms: ['SWIGGY', 'UBER'] })
    });

    console.log('4. Uploading HDFC clean gig statement...');
    const hdfcId = await uploadStatement(token, 'hdfc_clean_gig.pdf');
    await pollStatus(token, hdfcId);
    const score1 = await getScore(token);
    console.log(`\n>>> Score after HDFC clean gig statement: ${score1.score}/100`);

    console.log('\n5. Uploading SBI salary masquerade statement...');
    const sbiId = await uploadStatement(token, 'sbi_salary_masquerade.pdf');
    await pollStatus(token, sbiId);
    const score2 = await getScore(token);
    console.log(`\n>>> Score after SBI salary masquerade statement: ${score2.score}/100`);

    if (score1.score === score2.score) {
      console.log('\n❌ ERROR: Both scores are IDENTICAL!');
    } else {
      console.log('\n✅ SUCCESS: Scores are DISTINCT!');
    }
  } catch (error) {
    console.error('Test run failed:', error);
  }
}

run();

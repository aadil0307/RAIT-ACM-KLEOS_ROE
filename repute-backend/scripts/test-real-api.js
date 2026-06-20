const phone = '9999999999';
const otpCode = '123456';

async function main() {
  try {
    // 0. Init Database first
    console.log('Initializing database...');
    const initRes = await fetch('http://localhost:3000/api/init');
    const initData = await initRes.json();
    console.log('Init Response:', initData);

    console.log('\n--- Testing Auth APIs ---');
    console.log('1. POST /api/auth/signup...');
    const signupRes = await fetch('http://localhost:3000/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone })
    });
    const signupData = await signupRes.json();
    console.log('   Response:', signupData);

    const sentOtp = signupData.otp || otpCode;

    console.log('2. POST /api/auth/otp/verify...');
    const verifyRes = await fetch('http://localhost:3000/api/auth/otp/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, code: sentOtp })
    });
    const verifyData = await verifyRes.json();
    console.log('   Response:', verifyData);

    const token = verifyData.token;

    console.log('3. GET /api/profile...');
    const profileRes = await fetch('http://localhost:3000/api/profile', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const profileData = await profileRes.json();
    console.log('   Response:', profileData);

    console.log('4. PUT /api/profile...');
    const profilePutRes = await fetch('http://localhost:3000/api/profile', {
      method: 'PUT',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ name: 'E2E Tester', platforms: ['SWIGGY', 'UBER'] })
    });
    const profilePutData = await profilePutRes.json();
    console.log('   Response:', profilePutData);

    console.log('5. POST /api/institution/login...');
    const instLoginRes = await fetch('http://localhost:3000/api/institution/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'bank@repute.demo', password: 'demo1234' })
    });
    const instLoginData = await instLoginRes.json();
    console.log('   Response:', instLoginData);

    const instToken = instLoginData.token;

    console.log('\n--- Testing Sharing APIs ---');
    console.log('6. POST /api/shares...');
    const shareRes = await fetch('http://localhost:3000/api/shares', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ institutionType: 'bank' })
    });
    const shareData = await shareRes.json();
    console.log('   Response:', shareData);

    const shareToken = shareData.shareToken;

    console.log('7. GET /api/institution/queue...');
    const queueRes = await fetch('http://localhost:3000/api/institution/queue', {
      headers: { 'Authorization': `Bearer ${instToken}` }
    });
    const queueData = await queueRes.json();
    console.log('   Response (shares count):', queueData.shares ? queueData.shares.length : queueData);

    console.log(`8. GET /api/institution/shares/${shareToken}...`);
    const instShareRes = await fetch(`http://localhost:3000/api/institution/shares/${shareToken}`, {
      headers: { 'Authorization': `Bearer ${instToken}` }
    });
    const instShareData = await instShareRes.json();
    console.log('   Response (share details):', instShareData);

    console.log(`9. POST /api/institution/shares/${shareToken}/action...`);
    const actionRes = await fetch(`http://localhost:3000/api/institution/shares/${shareToken}/action`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${instToken}`
      },
      body: JSON.stringify({ action: 'approve', notes: 'Approved via E2E API tests' })
    });
    const actionData = await actionRes.json();
    console.log('   Response:', actionData);

    console.log('10. GET /api/users/me/ledger...');
    const ledgerRes = await fetch('http://localhost:3000/api/users/me/ledger', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const ledgerData = await ledgerRes.json();
    console.log('    Response (last 2 entries):', ledgerData.ledger ? ledgerData.ledger.slice(-2) : ledgerData);

  } catch (error) {
    console.error('E2E Test failed:', error);
  }
}

main();

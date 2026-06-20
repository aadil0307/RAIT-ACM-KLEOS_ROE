const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const outputDir = path.join(process.cwd(), 'public', 'test-statements');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

function generateCleanGigStatement() {
  const doc = new PDFDocument({ margin: 50 });
  const outputPath = path.join(outputDir, 'hdfc_clean_gig.pdf');
  doc.pipe(fs.createWriteStream(outputPath));

  // HDFC Header
  doc.font('Helvetica-Bold').fontSize(16).text('HDFC BANK LTD', { align: 'center' });
  doc.font('Helvetica').fontSize(10).text('BRANCH: KORAMANGALA, BENGALURU', { align: 'center' });
  doc.text('STATEMENT OF ACCOUNT FOR THE PERIOD 01/01/2026 TO 31/05/2026', { align: 'center' });
  doc.moveDown(2);

  doc.font('Helvetica-Bold').text('DATE          DESCRIPTION                          DEBIT       CREDIT       BALANCE');
  doc.font('Helvetica').text('-----------------------------------------------------------------------------------------');

  const txs = [
    { date: '01/01/26', desc: 'OPENING BALANCE', deb: '', cred: '', bal: '2,700.00' },
    { date: '07/01/26', desc: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', deb: '', cred: '12,500.00', bal: '15,200.00' },
    { date: '14/01/26', desc: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', deb: '', cred: '14,200.00', bal: '29,400.00' },
    { date: '21/01/26', desc: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', deb: '', cred: '11,800.00', bal: '41,200.00' },
    { date: '28/01/26', desc: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', deb: '', cred: '13,100.00', bal: '54,300.00' },
    
    { date: '07/02/26', desc: 'UBER INDIA PAYOUT', deb: '', cred: '15,000.00', bal: '69,300.00' },
    { date: '14/02/26', desc: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', deb: '', cred: '14,800.00', bal: '84,100.00' },
    { date: '21/02/26', desc: 'UBER INDIA PAYOUT', deb: '', cred: '13,900.00', bal: '98,000.00' },
    { date: '28/02/26', desc: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', deb: '', cred: '12,200.00', bal: '110,200.00' },

    { date: '07/03/26', desc: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', deb: '', cred: '14,100.00', bal: '124,300.00' },
    { date: '14/03/26', desc: 'UBER INDIA PAYOUT', deb: '', cred: '15,600.00', bal: '139,900.00' },
    { date: '21/03/26', desc: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', deb: '', cred: '13,050.00', bal: '152,950.00' },
    { date: '28/03/26', desc: 'UBER INDIA PAYOUT', deb: '', cred: '14,800.00', bal: '167,750.00' },

    { date: '07/04/26', desc: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', deb: '', cred: '13,800.00', bal: '181,550.00' },
    { date: '14/04/26', desc: 'UBER INDIA PAYOUT', deb: '', cred: '15,200.00', bal: '196,750.00' },
    { date: '21/04/26', desc: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', deb: '', cred: '12,900.00', bal: '209,650.00' },
    { date: '28/04/26', desc: 'UBER INDIA PAYOUT', deb: '', cred: '14,500.00', bal: '224,150.00' },

    { date: '07/05/26', desc: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', deb: '', cred: '14,000.00', bal: '238,150.00' },
    { date: '14/05/26', desc: 'UBER INDIA PAYOUT', deb: '', cred: '15,100.00', bal: '253,250.00' },
    { date: '21/05/26', desc: 'SWIGGY PAYOUT BUNDL TECHNOLOGIES', deb: '', cred: '13,200.00', bal: '266,450.00' },
    { date: '28/05/26', desc: 'UBER INDIA PAYOUT', deb: '', cred: '14,700.00', bal: '281,150.00' },
  ];

  txs.forEach(t => {
    const spaces1 = ' '.repeat(Math.max(1, 14 - t.date.length));
    const spaces2 = ' '.repeat(Math.max(1, 38 - t.desc.length));
    const spaces3 = ' '.repeat(Math.max(1, 12 - t.deb.length));
    const spaces4 = ' '.repeat(Math.max(1, 12 - t.cred.length));
    doc.text(`${t.date}${spaces1}${t.desc}${spaces2}${t.deb}${spaces3}${t.cred}${spaces4}${t.bal}`);
  });

  doc.end();
  console.log('✓ Generated hdfc_clean_gig.pdf');
}

function generateSalaryMasqueradeStatement() {
  const doc = new PDFDocument({ margin: 50 });
  const outputPath = path.join(outputDir, 'sbi_salary_masquerade.pdf');
  doc.pipe(fs.createWriteStream(outputPath));

  // SBI Header
  doc.font('Helvetica-Bold').fontSize(16).text('STATE BANK OF INDIA', { align: 'center' });
  doc.font('Helvetica').fontSize(10).text('BRANCH: MG ROAD, BANGALORE', { align: 'center' });
  doc.text('STATEMENT OF ACCOUNT FOR THE PERIOD 01/01/2026 TO 31/03/2026', { align: 'center' });
  doc.moveDown(2);

  doc.font('Helvetica-Bold').text('DATE          DESCRIPTION                          DEBIT       CREDIT       BALANCE');
  doc.font('Helvetica').text('-----------------------------------------------------------------------------------------');

  const txs = [
    { date: '01/01/26', desc: 'OPENING BALANCE', deb: '', cred: '', bal: '5,000.00' },
    { date: '05/01/26', desc: 'UPI-FRIEND-TRANSFER-SALARY', deb: '', cred: '50,000.00', bal: '55,000.00' },
    { date: '15/01/26', desc: 'UPI-CASH-WITHDRAWAL', deb: '10,000.00', cred: '', bal: '45,000.00' },
    { date: '05/02/26', desc: 'UPI-FRIEND-TRANSFER-SALARY', deb: '', cred: '50,200.00', bal: '95,200.00' },
    { date: '18/02/26', desc: 'UPI-SHOPPING-DEBIT', deb: '5,200.00', cred: '', bal: '90,000.00' },
    { date: '05/03/26', desc: 'UPI-FRIEND-TRANSFER-SALARY', deb: '', cred: '49,800.00', bal: '139,800.00' },
  ];

  txs.forEach(t => {
    const spaces1 = ' '.repeat(Math.max(1, 14 - t.date.length));
    const spaces2 = ' '.repeat(Math.max(1, 38 - t.desc.length));
    const spaces3 = ' '.repeat(Math.max(1, 12 - t.deb.length));
    const spaces4 = ' '.repeat(Math.max(1, 12 - t.cred.length));
    doc.text(`${t.date}${spaces1}${t.desc}${spaces2}${t.deb}${spaces3}${t.cred}${spaces4}${t.bal}`);
  });

  doc.end();
  console.log('✓ Generated sbi_salary_masquerade.pdf');
}

function generateCircularLoopingStatement() {
  const doc = new PDFDocument({ margin: 50 });
  const outputPath = path.join(outputDir, 'generic_circular.pdf');
  doc.pipe(fs.createWriteStream(outputPath));

  // Axis Header
  doc.font('Helvetica-Bold').fontSize(16).text('AXIS BANK LTD', { align: 'center' });
  doc.font('Helvetica').fontSize(10).text('BRANCH: INDIRANAGAR, BANGALORE', { align: 'center' });
  doc.text('STATEMENT OF ACCOUNT FOR THE PERIOD 01/01/2026 TO 15/01/2026', { align: 'center' });
  doc.moveDown(2);

  doc.font('Helvetica-Bold').text('DATE          DESCRIPTION                          DEBIT       CREDIT       BALANCE');
  doc.font('Helvetica').text('-----------------------------------------------------------------------------------------');

  const txs = [
    { date: '01/01/26', desc: 'OPENING BALANCE', deb: '', cred: '', bal: '10,000.00' },
    // Circle 1
    { date: '02/01/26', desc: 'UPI-SELF-TRANSFER', deb: '15,000.00', cred: '', bal: '-5,000.00' },
    { date: '02/01/26', desc: 'UPI-SELF-TRANSFER', deb: '', cred: '15,000.00', bal: '10,000.00' },
    // Circle 2
    { date: '05/01/26', desc: 'UPI-LOOP-TRANSFER', deb: '20,000.00', cred: '', bal: '-10,000.00' },
    { date: '05/01/26', desc: 'UPI-LOOP-TRANSFER', deb: '', cred: '20,000.00', bal: '10,000.00' },
    // Circle 3
    { date: '09/01/26', desc: 'UPI-SELF-TRANSFER', deb: '12,000.00', cred: '', bal: '-2,000.00' },
    { date: '09/01/26', desc: 'UPI-SELF-TRANSFER', deb: '', cred: '12,000.00', bal: '10,000.00' },
    // Circle 4
    { date: '12/01/26', desc: 'UPI-LOOP-TRANSFER', deb: '18,000.00', cred: '', bal: '-8,000.00' },
    { date: '12/01/26', desc: 'UPI-LOOP-TRANSFER', deb: '', cred: '18,000.00', bal: '10,000.00' },
  ];

  txs.forEach(t => {
    const spaces1 = ' '.repeat(Math.max(1, 14 - t.date.length));
    const spaces2 = ' '.repeat(Math.max(1, 38 - t.desc.length));
    const spaces3 = ' '.repeat(Math.max(1, 12 - t.deb.length));
    const spaces4 = ' '.repeat(Math.max(1, 12 - t.cred.length));
    doc.text(`${t.date}${spaces1}${t.desc}${spaces2}${t.deb}${spaces3}${t.cred}${spaces4}${t.bal}`);
  });

  doc.end();
  console.log('✓ Generated generic_circular.pdf');
}

generateCleanGigStatement();
generateSalaryMasqueradeStatement();
generateCircularLoopingStatement();

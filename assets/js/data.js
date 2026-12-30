/* ==========================================================================
   Awadh Hospital Pharmacy — demo public record data
   --------------------------------------------------------------------------
   SINGLE SOURCE OF TRUTH for every date, licence, pharmacist, stock row,
   price row and contact detail on the site.

   Edit this file, then run:   node scripts/build.mjs
   (and node scripts/make-assets.mjs when poster/QR content changes).

   Everything in this file is FICTIONAL demo data for a demonstration record.
   Replace all of it with the real pharmacy's data before a real launch.
   ========================================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.UP_RECORD = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  return {
    site: {
      repo: 'design9',
      origin: 'https://subham460.github.io',
      basePath: '/design9/',
      recordPath: '/design9/pharmacy/',
      canonicalRecordUrl: 'https://subham460.github.io/design9/pharmacy/',
      posterVersion: 'v1.0 · 30 Dec 2026'
    },

    order: {
      letterNo: 'F.S.D.A./A.K./2026-27/838',
      dateISO: '2026-10-01',
      commissioner: 'Dr. Roshan Jacob'
    },

    pharmacy: {
      name: 'Awadh Hospital Pharmacy',
      holder: 'Smt. Meera Srivastava',
      licences: [
        { form: 'Form 20', number: 'LKO/20/2026/01847' },
        { form: 'Form 21', number: 'LKO/21/2026/01848' },
        { form: 'Form 20F', number: 'LKO/20F/2026/01849' }
      ],
      address: {
        full: 'Shop No. G-04, Ground Floor, Awadh Multispeciality Hospital, Sector 14, Gomti Nagar, Lucknow, Uttar Pradesh 226010',
        short: 'Gomti Nagar, Lucknow 226010',
        city: 'Lucknow',
        state: 'Uttar Pradesh',
        pin: '226010',
        verifiedISO: '2026-12-28'
      }
    },

    contact: {
      phoneDisplay: '+91 90000 00000',
      phoneHref: 'tel:+919000000000',
      whatsapp: 'https://wa.me/919000000000',
      email: 'records@awadhpharmacy.in',
      hoursText: {
        en: 'Monday–Saturday · 9:00 am – 6:00 pm',
        hi: 'सोमवार–शनिवार · सुबह 9:00 – शाम 6:00'
      }
    },

    pharmacists: [
      {
        id: 'ananya',
        name: 'Dr. Ananya Tripathi',
        roleKey: 'roleInCharge',
        regNo: 'UP/SPC/2014/04821',
        photo: 'assets/img/pharmacist-ananya.webp',
        consentISO: '2026-08-14'
      },
      {
        id: 'rohan',
        name: 'Rohan Srivastava',
        roleKey: 'roleHospital',
        regNo: 'UP/SPC/2018/11276',
        photo: 'assets/img/pharmacist-rohan.webp',
        consentISO: '2026-09-02'
      }
    ],

    stock: {
      updatedISO: '2026-12-28',
      nextISO: '2027-01-04',
      items: [
        { name: 'Paracetamol 650 mg', form: { en: 'Tablet · strip of 15', hi: 'गोली · 15 की पट्टी' }, category: { en: 'Pain & fever', hi: 'दर्द और बुखार' }, status: 'in' },
        { name: 'Aceclofenac 100 mg + Paracetamol 325 mg', form: { en: 'Tablet · strip of 10', hi: 'गोली · 10 की पट्टी' }, category: { en: 'Pain & fever', hi: 'दर्द और बुखार' }, status: 'in' },
        { name: 'Pantoprazole 40 mg', form: { en: 'Tablet · strip of 15', hi: 'गोली · 15 की पट्टी' }, category: { en: 'Gastro', hi: 'पेट और पाचन' }, status: 'in' },
        { name: 'Ondansetron 4 mg', form: { en: 'Tablet · strip of 10', hi: 'गोली · 10 की पट्टी' }, category: { en: 'Gastro', hi: 'पेट और पाचन' }, status: 'low' },
        { name: 'Amoxicillin 500 mg', form: { en: 'Capsule · strip of 10', hi: 'कैप्सूल · 10 की पट्टी' }, category: { en: 'Antibiotics', hi: 'एंटीबायोटिक' }, status: 'in' },
        { name: 'Azithromycin 500 mg', form: { en: 'Tablet · strip of 5', hi: 'गोली · 5 की पट्टी' }, category: { en: 'Antibiotics', hi: 'एंटीबायोटिक' }, status: 'low' },
        { name: 'Ceftriaxone 1 g', form: { en: 'Injection · vial with diluent', hi: 'इंजेक्शन · डिल्यूएंट सहित शीशी' }, category: { en: 'Antibiotics', hi: 'एंटीबायोटिक' }, status: 'in' },
        { name: 'Metronidazole 400 mg', form: { en: 'Tablet · strip of 15', hi: 'गोली · 15 की पट्टी' }, category: { en: 'Antibiotics', hi: 'एंटीबायोटिक' }, status: 'in' },
        { name: 'Metformin 500 mg', form: { en: 'Tablet · strip of 20', hi: 'गोली · 20 की पट्टी' }, category: { en: 'Diabetes', hi: 'मधुमेह' }, status: 'in' },
        { name: 'Glimepiride 2 mg', form: { en: 'Tablet · strip of 10', hi: 'गोली · 10 की पट्टी' }, category: { en: 'Diabetes', hi: 'मधुमेह' }, status: 'in' },
        { name: 'Insulin glargine 100 IU/mL', form: { en: 'Pre-filled pen · 3 mL', hi: 'प्री-फिल्ड पेन · 3 मि.ली.' }, category: { en: 'Diabetes', hi: 'मधुमेह' }, status: 'low' },
        { name: 'Atorvastatin 10 mg', form: { en: 'Tablet · strip of 15', hi: 'गोली · 15 की पट्टी' }, category: { en: 'Cardiac', hi: 'हृदय' }, status: 'in' },
        { name: 'Telmisartan 40 mg', form: { en: 'Tablet · strip of 15', hi: 'गोली · 15 की पट्टी' }, category: { en: 'Cardiac', hi: 'हृदय' }, status: 'in' },
        { name: 'Amlodipine 5 mg', form: { en: 'Tablet · strip of 15', hi: 'गोली · 15 की पट्टी' }, category: { en: 'Cardiac', hi: 'हृदय' }, status: 'in' },
        { name: 'Aspirin 75 mg', form: { en: 'Tablet · strip of 14', hi: 'गोली · 14 की पट्टी' }, category: { en: 'Cardiac', hi: 'हृदय' }, status: 'low' },
        { name: 'Salbutamol 100 mcg', form: { en: 'Inhaler · 200 metered doses', hi: 'इनहेलर · 200 मीटर्ड डोज़' }, category: { en: 'Respiratory', hi: 'श्वसन' }, status: 'in' },
        { name: 'Budesonide 200 mcg', form: { en: 'Rotacaps · pack of 30', hi: 'रोटाकैप्स · 30 का पैक' }, category: { en: 'Respiratory', hi: 'श्वसन' }, status: 'low' },
        { name: 'Montelukast 10 mg + Levocetirizine 5 mg', form: { en: 'Tablet · strip of 10', hi: 'गोली · 10 की पट्टी' }, category: { en: 'Respiratory', hi: 'श्वसन' }, status: 'in' },
        { name: 'Levothyroxine 50 mcg', form: { en: 'Tablet · strip of 30', hi: 'गोली · 30 की पट्टी' }, category: { en: 'Hormonal', hi: 'हार्मोन' }, status: 'in' },
        { name: 'Vitamin D3 60,000 IU', form: { en: 'Sachet · pack of 4', hi: 'सैशे · 4 का पैक' }, category: { en: 'Nutraceuticals', hi: 'पोषण और सप्लीमेंट' }, status: 'in' },
        { name: 'Oral rehydration salts 21.8 g', form: { en: 'Sachet · pack of 5', hi: 'सैशे · 5 का पैक' }, category: { en: 'Nutraceuticals', hi: 'पोषण और सप्लीमेंट' }, status: 'in' },
        { name: 'Iron + Folic Acid', form: { en: 'Tablet · strip of 30', hi: 'गोली · 30 की पट्टी' }, category: { en: 'Nutraceuticals', hi: 'पोषण और सप्लीमेंट' }, status: 'out' },
        { name: 'Digital thermometer', form: { en: 'Flexible tip · 1 unit', hi: 'फ्लेक्सिबल टिप · 1 यूनिट' }, category: { en: 'Medical devices', hi: 'चिकित्सा उपकरण' }, status: 'in' },
        { name: 'Glucometer test strips', form: { en: 'Pack of 25 strips', hi: '25 स्ट्रिप का पैक' }, category: { en: 'Medical devices', hi: 'चिकित्सा उपकरण' }, status: 'low' },
        { name: 'Pulse oximeter', form: { en: 'Fingertip · 1 unit', hi: 'फिंगरटिप · 1 यूनिट' }, category: { en: 'Medical devices', hi: 'चिकित्सा उपकरण' }, status: 'out' },
        { name: 'N95 respirator masks', form: { en: 'Pack of 5', hi: '5 का पैक' }, category: { en: 'Medical devices', hi: 'चिकित्सा उपकरण' }, status: 'in' },
        { name: 'Sterile gauze dressing 10 × 10 cm', form: { en: 'Pack of 5', hi: '5 का पैक' }, category: { en: 'Medical devices', hi: 'चिकित्सा उपकरण' }, status: 'in' },
        { name: 'Hand sanitizer 500 mL', form: { en: '70% alcohol · pump bottle', hi: '70% अल्कोहल · पंप बोतल' }, category: { en: 'Medical devices', hi: 'चिकित्सा उपकरण' }, status: 'in' }
      ]
    },

    prices: {
      effectiveISO: '2026-12-28',
      reviewedISO: '2026-12-28',
      items: [
        { manufacturer: 'Arogya Labs Pvt. Ltd.', brand: 'Arogya-P 650', generic: 'Paracetamol 650 mg tablet', ptr: 22.4, ptc: 26.0 },
        { manufacturer: 'Arogya Labs Pvt. Ltd.', brand: 'Arogya-Ace SP', generic: 'Aceclofenac 100 mg + Paracetamol 325 mg tablet', ptr: 74.0, ptc: 86.0 },
        { manufacturer: 'Ganga Therapeutics', brand: 'Ganga-Pant 40', generic: 'Pantoprazole 40 mg tablet', ptr: 68.5, ptc: 79.0 },
        { manufacturer: 'Ganga Therapeutics', brand: 'Ganga-On 4', generic: 'Ondansetron 4 mg tablet', ptr: 31.2, ptc: 36.0 },
        { manufacturer: 'Kashi Life Sciences', brand: 'Kashi-Mox 500', generic: 'Amoxicillin 500 mg capsule', ptr: 86.0, ptc: 99.0 },
        { manufacturer: 'Kashi Life Sciences', brand: 'Kashi-Zith 500', generic: 'Azithromycin 500 mg tablet', ptr: 112.0, ptc: 129.0 },
        { manufacturer: 'Saryu Pharma', brand: 'Saryu-Cef 1g', generic: 'Ceftriaxone 1 g injection', ptr: 348.0, ptc: 399.0 },
        { manufacturer: 'Saryu Pharma', brand: 'Saryu-Met 400', generic: 'Metronidazole 400 mg tablet', ptr: 24.0, ptc: 28.0 },
        { manufacturer: 'Awadh Biotech', brand: 'Awadh-Met 500', generic: 'Metformin 500 mg tablet', ptr: 34.5, ptc: 40.0 },
        { manufacturer: 'Awadh Biotech', brand: 'Awadh-Gli 2', generic: 'Glimepiride 2 mg tablet', ptr: 79.0, ptc: 92.0 },
        { manufacturer: 'Awadh Biotech', brand: 'Awadh-Glar 100', generic: 'Insulin glargine 100 IU/mL pen', ptr: 690.0, ptc: 780.0 },
        { manufacturer: 'Tulsipur Healthcare', brand: 'Tulsi-Stat 10', generic: 'Atorvastatin 10 mg tablet', ptr: 92.0, ptc: 105.0 },
        { manufacturer: 'Tulsipur Healthcare', brand: 'Tulsi-Tel 40', generic: 'Telmisartan 40 mg tablet', ptr: 64.0, ptc: 74.0 },
        { manufacturer: 'Tulsipur Healthcare', brand: 'Tulsi-Aml 5', generic: 'Amlodipine 5 mg tablet', ptr: 26.0, ptc: 30.0 },
        { manufacturer: 'Gomti Formulations', brand: 'Gomti-Asp 75', generic: 'Aspirin 75 mg tablet', ptr: 18.0, ptc: 21.0 },
        { manufacturer: 'Gomti Formulations', brand: 'Gomti-Sal 100', generic: 'Salbutamol 100 mcg inhaler', ptr: 138.0, ptc: 159.0 },
        { manufacturer: 'Bundelkhand Labs', brand: 'Bundel-Bud 200', generic: 'Budesonide 200 mcg rotacap', ptr: 196.0, ptc: 225.0 },
        { manufacturer: 'Bundelkhand Labs', brand: 'Bundel-Mont LC', generic: 'Montelukast 10 mg + Levocetirizine 5 mg tablet', ptr: 142.0, ptc: 164.0 },
        { manufacturer: 'Kashi Life Sciences', brand: 'Kashi-Thy 50', generic: 'Levothyroxine 50 mcg tablet', ptr: 118.0, ptc: 136.0 },
        { manufacturer: 'Arogya Labs Pvt. Ltd.', brand: 'Arogya-D3 60K', generic: 'Cholecalciferol 60,000 IU sachet', ptr: 39.0, ptc: 45.0 }
      ]
    }
  };
});
